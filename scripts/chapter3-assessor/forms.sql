-- Candidate adapter for the rollback-only Chapter 3 rehearsal. No live migration.
-- Only these two fields of each option may reach the exam response.
create function assessor_private.valid_choices(choices jsonb) returns boolean
language sql immutable set search_path='' as $$
  select case when jsonb_typeof(choices)='array' then
    jsonb_array_length(choices)=3 and
    (select count(distinct lower(btrim(o->>'en')))=3 and count(distinct lower(btrim(o->>'fil')))=3
      and bool_and(jsonb_typeof(o->'en')='string' and jsonb_typeof(o->'fil')='string'
        and btrim(o->>'en')<>'' and btrim(o->>'fil')<>'' and o - 'fil' - 'en'='{}'::jsonb)
      from jsonb_array_elements(choices) o)
  else false end;
$$;
revoke all on function assessor_private.valid_choices(jsonb) from public,anon,authenticated;

create table assessor_private.chapter3_form_items (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.training_program_chapters,
  curriculum_version text not null,
  phase text not null check (phase in ('pretest','posttest')),
  position integer not null check (position between 0 and 23),
  lesson_code text not null check (lesson_code ~ '^3[.][1-9][0-9]*[.][1-9][0-9]*$'
    and split_part(lesson_code,'.',2)::int=1+position/2),
  prompt_en text not null check (btrim(prompt_en)<>''),
  prompt_fil text not null check (btrim(prompt_fil)<>''),
  options jsonb not null check (assessor_private.valid_choices(options)),
  correct_option_index integer not null check (correct_option_index between 0 and 2),
  unique (chapter_id,curriculum_version,phase,position),
  unique (chapter_id,curriculum_version,phase,lesson_code)
);
create unique index distinct_english_prompts on assessor_private.chapter3_form_items
  (chapter_id,curriculum_version,lower(btrim(prompt_en)));
create unique index distinct_filipino_prompts on assessor_private.chapter3_form_items
  (chapter_id,curriculum_version,lower(btrim(prompt_fil)));
revoke all on assessor_private.chapter3_form_items from public,anon,authenticated;

-- A missing or mismatched pair cannot fall through to the learner bank.
create function assessor_private.chapter3_form(p_chapter uuid,p_version text,p_phase text)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_agg(jsonb_build_object('id',q.id,'prompt_fil',q.prompt_fil,'prompt_en',q.prompt_en,
    'options',q.options,'correct_option_index',q.correct_option_index) order by q.position)
  from assessor_private.chapter3_form_items q join assessor_private.chapter3_form_items other
    using(chapter_id,curriculum_version,position,lesson_code)
  where q.chapter_id=p_chapter and q.curriculum_version=p_version and q.phase=p_phase
    and other.phase<>q.phase
  having count(*)=24;
$$;
revoke all on function assessor_private.chapter3_form(uuid,text,text) from public,anon,authenticated;

-- The shipped study_context accepts only Chapters 1 and 2. Exercise the
-- additional branch inside this one transaction with the reviewed-path gates.
alter function assessor_private.study_context(uuid,uuid,uuid) rename to study_context_before_c3;
create function assessor_private.study_context(p_chapter_id uuid,p_lesson_id uuid,p_revision_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare ctx record;
begin
  if not exists(select 1 from public.training_program_chapters where id=p_chapter_id and chapter_key='chapter-3') then
    return assessor_private.study_context_before_c3(p_chapter_id,p_lesson_id,p_revision_id);
  end if;
  select * into ctx from assessor_private.exam_context(p_chapter_id);
  if not exists(select 1 from public.assessor_exam_attempts a
    where a.assessor_user_id=ctx.actor_id and a.chapter_id=p_chapter_id
      and a.curriculum_version=ctx.curriculum_version and a.phase='pretest' and a.status='submitted')
    then raise exception 'take the diagnostic pretest first'; end if;
  if not public.training_lesson_visible(p_lesson_id) or not exists(
    select 1 from public.course_lessons l join public.course_modules m on m.id=l.module_id
    join assessor_private.orientation_units u on u.chapter_key=ctx.chapter_key and u.curriculum_version=ctx.curriculum_version
    where m.course_id=ctx.course_id and l.id=p_lesson_id and l.published_revision_id=p_revision_id
      and l.required and ctx.required_lessons @> jsonb_build_array(jsonb_build_object('position',m.position,'key',l.lesson_key))
  ) then raise exception 'chapter or lesson unavailable; reload the lesson'; end if;
  return ctx.actor_id;
end;
$$;
revoke all on function assessor_private.study_context(uuid,uuid,uuid) from public,anon,authenticated;

-- Based on 20261012152647. Change only the question source for new Chapter 3 attempts.
create or replace function public.rpc_assessor_exam_open(p_chapter_id uuid,p_phase text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_ctx record; v_attempt public.assessor_exam_attempts; v_questions jsonb; v_public_questions jsonb;
  v_count integer; v_late boolean; v_exam_id text;
begin
  if p_phase is null or p_phase not in ('pretest','posttest') then raise exception 'invalid exam phase'; end if;
  select * into v_ctx from assessor_private.exam_context(p_chapter_id);
  -- Serialize starts and retakes for this actor, including concurrent tabs.
  perform 1 from public.users where id=v_ctx.actor_id for update;
  v_exam_id:=v_ctx.chapter_key || ':' || p_phase;
  if p_phase='pretest' then
    if exists(select 1 from public.assessor_exam_attempts a where a.assessor_user_id=v_ctx.actor_id
      and a.chapter_id=p_chapter_id and a.curriculum_version=v_ctx.curriculum_version
      and a.phase='pretest' and a.status='submitted') then raise exception 'diagnostic pretest already submitted'; end if;
  else
    if not exists(select 1 from public.assessor_exam_attempts a where a.assessor_user_id=v_ctx.actor_id
      and a.chapter_id=p_chapter_id and a.curriculum_version=v_ctx.curriculum_version
      and a.phase='pretest' and a.status='submitted') then raise exception 'take the diagnostic pretest first'; end if;
    if not assessor_private.chapter_lessons_complete(v_ctx.actor_id,p_chapter_id,v_ctx.course_id,v_ctx.required_lessons) then
      raise exception 'complete the full chapter before the posttest'; end if;
    if exists(select 1 from public.assessor_exam_attempts a where a.assessor_user_id=v_ctx.actor_id
      and a.chapter_id=p_chapter_id and a.curriculum_version=v_ctx.curriculum_version
      and a.phase='posttest' and a.passed) then raise exception 'qualifying exam already passed'; end if;
  end if;
  select * into v_attempt from public.assessor_exam_attempts a where a.assessor_user_id=v_ctx.actor_id
    and a.chapter_id=p_chapter_id and a.curriculum_version=v_ctx.curriculum_version and a.phase=p_phase and a.status='open';
  if v_attempt.id is null then
    if v_ctx.chapter_key = 'chapter-1' and assessor_private.chapter1_shared_form_active() then
      raise exception 'Chapter 1 uses the shared assessment'; end if;
    if v_ctx.chapter_key='chapter-3' then
      if v_ctx.minimum_questions<>24 or v_ctx.passing_percent<>80 or jsonb_array_length(v_ctx.required_lessons)<>65
        or not exists(select 1 from assessor_private.orientation_units u
          where u.chapter_key=v_ctx.chapter_key and u.curriculum_version=v_ctx.curriculum_version
            and u.orientation_version=v_ctx.curriculum_version and u.passing_count=10)
        then raise exception 'chapter configuration unavailable'; end if;
      v_questions:=assessor_private.chapter3_form(p_chapter_id,v_ctx.curriculum_version,p_phase);
      v_count:=coalesce(jsonb_array_length(v_questions),0);
    else
      select count(*),jsonb_agg(jsonb_build_object('id',q.id,'prompt_fil',q.prompt_fil,'prompt_en',q.prompt_en,
        'options',q.options,'correct_option_index',q.correct_option_index) order by q.position)
        into v_count,v_questions from public.course_test_questions_current q where q.course_id=v_ctx.course_id;
    end if;
    if v_count<v_ctx.minimum_questions then raise exception 'reviewed chapter exam bank unavailable'; end if;
    if exists(select 1 from jsonb_array_elements(v_questions) q where jsonb_array_length(q->'options')<2
      or (q->>'correct_option_index')::integer not between 0 and jsonb_array_length(q->'options')-1) then
      raise exception 'invalid chapter exam bank'; end if;
    v_late:=p_phase='pretest' and exists(select 1 from public.assessor_lesson_progress lp
      where lp.assessor_user_id=v_ctx.actor_id and lp.chapter_id=p_chapter_id);
    insert into public.assessor_exam_attempts(assessor_user_id,chapter_id,curriculum_version,exam_id,phase,
      question_set_hash,question_count,passing_percent,pretest_late)
      values(v_ctx.actor_id,p_chapter_id,v_ctx.curriculum_version,v_exam_id,p_phase,md5(v_questions::text),v_count,
        case when p_phase='posttest' then v_ctx.passing_percent else null end,v_late)
      returning * into v_attempt;
    insert into assessor_private.exam_snapshots(attempt_id,questions) values(v_attempt.id,v_questions);
  else
    select s.questions into v_questions from assessor_private.exam_snapshots s where s.attempt_id=v_attempt.id;
  end if;
  select jsonb_agg(q.value - 'correct_option_index' order by q.ordinality) into v_public_questions
    from jsonb_array_elements(v_questions) with ordinality q(value,ordinality);
  return jsonb_build_object('attempt_id',v_attempt.id,'phase',p_phase,'questions',v_public_questions,
    'passing_percent',v_attempt.passing_percent,'pretest_late',v_attempt.pretest_late);
end;
$$;
