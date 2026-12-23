-- Chapter 3 staff release. This migration contains no questions, keys or grants
-- of qualifications. The private package is installed separately, in one transaction.
create table assessor_private.chapter3_releases (
  chapter_id uuid primary key references public.training_program_chapters(id),
  curriculum_version text not null check (btrim(curriculum_version)<>''),
  reviewer text not null check (btrim(reviewer)<>''),
  issuer text not null check (btrim(issuer)<>''),
  workbook_sha256 text not null check (workbook_sha256 ~ '^[0-9a-f]{64}$'),
  activated_at timestamptz not null default now(),
  enabled boolean not null default false
);
alter table assessor_private.chapter3_releases enable row level security;
revoke all on assessor_private.chapter3_releases from public,anon,authenticated;

-- Global chapter keys do not authorize another program instance. All opens,
-- submissions, study writes, orientation and qualification use this context.
create or replace function assessor_private.exam_context(p_chapter_id uuid)
returns table(actor_id uuid,course_id uuid,chapter_key text,curriculum_version text,required_lessons jsonb,minimum_questions integer,passing_percent numeric)
language plpgsql security definer set search_path='' as $$
declare v_actor public.users;
begin
  select * into v_actor from public.current_app_user();
  if v_actor.id is null or v_actor.role<>'assessor' or v_actor.status<>'active' then raise exception 'not authorized'; end if;
  return query
    select v_actor.id,ch.course_id,ch.chapter_key,r.curriculum_version,r.required_lessons,r.minimum_questions,r.passing_percent
    from public.training_program_chapters ch
    join public.training_programs p on p.id=ch.program_id
    join public.courses c on c.id=ch.course_id
    join assessor_private.exam_requirements r on r.chapter_key=ch.chapter_key
    where ch.id=p_chapter_id and ch.availability='available' and p.content_key='bhw-reference-manual'
      and (ch.chapter_key<>'chapter-3' or (
        exists(select 1 from assessor_private.chapter3_releases rel
          where rel.chapter_id=ch.id and rel.curriculum_version=r.curriculum_version and rel.enabled)
        and not exists(select 1 from public.super_admin_personas where persona_user_id=v_actor.id)
      ))
      and p.status='published' and c.status='published'
      and (public.current_org_path() like public.org_unit_path(c.org_unit_id) || '%'
        or public.org_unit_path(c.org_unit_id) like public.current_org_path() || '%');
  if not found then raise exception 'qualifying exam unavailable for this chapter'; end if;
end;
$$;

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
alter table assessor_private.chapter3_form_items enable row level security;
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

-- Preserve all Chapter 1 and 2 study checks.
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
returns jsonb language plpgsql security definer set search_path='' as $$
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

-- Never return a private calibration key, including on a retry.
create or replace function public.rpc_assessor_orientation_submit(p_chapter_id uuid,p_answers jsonb,p_acknowledged boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_actor public.users; v_gate jsonb; v_unit assessor_private.orientation_units;
  v_case jsonb; v_answer jsonb; v_rating text; v_seen text[]:='{}'; v_correct integer:=0;
  v_critical_correct boolean:=true;
  v_feedback jsonb:='[]'::jsonb; v_passed boolean;
begin
  select * into v_actor from public.current_app_user();
  if v_actor.id is null or v_actor.role<>'assessor' or v_actor.status<>'active' then raise exception 'not authorized'; end if;
  -- Serialize concurrent submissions for the same candidate.
  perform 1 from public.users where id=v_actor.id for update;
  v_gate:=public.rpc_assessor_candidate_exam_state(p_chapter_id);
  if not (v_gate->>'orientation_ready')::boolean then raise exception 'finish chapter study and qualifying exam first'; end if;
  select * into v_unit from assessor_private.orientation_units
    where chapter_key=(select chapter_key from public.training_program_chapters where id=p_chapter_id)
      and curriculum_version=v_gate->>'curriculum_version';
  if v_unit.chapter_key is null then raise exception 'orientation unavailable for this chapter'; end if;
  if exists(select 1 from jsonb_array_elements(v_unit.lessons) l where not exists(
    select 1 from public.assessor_orientation_lesson_progress p where p.assessor_user_id=v_actor.id
      and p.chapter_id=p_chapter_id and p.curriculum_version=v_unit.curriculum_version
      and p.orientation_version=v_unit.orientation_version and p.lesson_id=l->>'id')) then
    raise exception 'complete every orientation lesson first'; end if;
  if p_acknowledged is distinct from true then raise exception 'review the scoring guide first'; end if;
  if p_answers is null or jsonb_typeof(p_answers)<>'array'
    or jsonb_array_length(p_answers)<>jsonb_array_length(v_unit.cases) then raise exception 'score every case once'; end if;
  if exists(select 1 from public.assessor_orientation_attempts a where a.assessor_user_id=v_actor.id
    and a.chapter_id=p_chapter_id and a.curriculum_version=v_unit.curriculum_version
    and a.orientation_version=v_unit.orientation_version and a.passed) then raise exception 'orientation already passed'; end if;
  for v_answer in select value from jsonb_array_elements(p_answers) loop
    if jsonb_typeof(v_answer)<>'object' or jsonb_typeof(v_answer->'id')<>'string'
      or jsonb_typeof(v_answer->'rating')<>'string' then raise exception 'invalid answer'; end if;
    if (v_answer->>'id')=any(v_seen) then raise exception 'duplicate case'; end if;
    v_seen:=v_seen||(v_answer->>'id');
    v_rating:=v_answer->>'rating';
    if v_rating not in ('kaya_na','kailangan_practice','hindi_pa') then raise exception 'invalid rating'; end if;
    select value into v_case from jsonb_array_elements(v_unit.cases) where value->>'id'=v_answer->>'id';
    if v_case is null then raise exception 'case not in this orientation'; end if;
    if v_rating=v_case->>'correct' then v_correct:=v_correct+1; end if;
    if coalesce((v_case->>'critical')::boolean,false) and v_rating<>v_case->>'correct' then v_critical_correct:=false; end if;
    v_feedback:=v_feedback||jsonb_build_array(jsonb_build_object('id',v_case->>'id','correct',v_case->>'correct','reason',v_case->'reason'));
  end loop;
  v_passed:=v_correct>=v_unit.passing_count and v_critical_correct;
  insert into public.assessor_orientation_attempts(assessor_user_id,chapter_id,curriculum_version,
    orientation_version,answers,correct_count,question_count,passed)
    values(v_actor.id,p_chapter_id,v_unit.curriculum_version,v_unit.orientation_version,p_answers,
      v_correct,jsonb_array_length(v_unit.cases),v_passed);
  return jsonb_build_object('correct_count',v_correct,'question_count',jsonb_array_length(v_unit.cases),
    'passed',v_passed,'critical_correct',v_critical_correct,'feedback',case when v_unit.chapter_key='chapter-3' then '[]'::jsonb else v_feedback end);
end;
$$;

-- Only the holder sees the attribution on their qualification.
create or replace function public.rpc_assessor_qualification_state(p_chapter_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_actor public.users; v_chapter public.training_program_chapters;
  v_unit assessor_private.orientation_units; v_qualification public.assessor_chapter_qualifications;
  v_release assessor_private.chapter3_releases;
  v_gate jsonb; v_orientation jsonb;
begin
  select * into v_actor from public.current_app_user();
  if v_actor.id is null or v_actor.role<>'assessor' or v_actor.status<>'active' then raise exception 'not authorized'; end if;
  select ch.* into v_chapter from public.training_program_chapters ch
    join public.training_programs p on p.id=ch.program_id
    join public.courses c on c.id=ch.course_id
    where ch.id=p_chapter_id and ch.availability='available' and p.status='published'
      and p.content_key='bhw-reference-manual' and c.status='published'
      and (public.current_org_path() like public.org_unit_path(c.org_unit_id) || '%'
        or public.org_unit_path(c.org_unit_id) like public.current_org_path() || '%');
  if v_chapter.id is null then raise exception 'chapter unavailable'; end if;
  select * into v_unit from assessor_private.orientation_units where chapter_key=v_chapter.chapter_key;
  if v_unit.chapter_key is null or not exists(select 1 from assessor_private.exam_requirements r
    where r.chapter_key=v_chapter.chapter_key and r.curriculum_version=v_unit.curriculum_version) then
    return jsonb_build_object('status','unavailable','next_step','await_chapter_requirements');
  end if;
  if v_chapter.chapter_key='chapter-3' then
    select * into v_release from assessor_private.chapter3_releases
      where chapter_id=p_chapter_id and curriculum_version=v_unit.curriculum_version and enabled;
    if v_release.chapter_id is null or exists(select 1 from public.super_admin_personas where persona_user_id=v_actor.id)
      then return jsonb_build_object('status','unavailable','next_step','await_chapter_requirements'); end if;
  end if;
  select * into v_qualification from public.assessor_chapter_qualifications
    where assessor_user_id=v_actor.id and chapter_id=p_chapter_id
      and curriculum_version=v_unit.curriculum_version and orientation_version=v_unit.orientation_version;
  if v_qualification.id is not null then
    return jsonb_build_object('status',v_qualification.status,'issued_at',v_qualification.issued_at,
      'curriculum_version',v_qualification.curriculum_version,'rubric_version',v_qualification.rubric_version,
      'orientation_version',v_qualification.orientation_version,'qualification_id',v_qualification.id,
      'next_step',case when v_qualification.status='active' then 'qualified' else 'contact_admin' end)
      || case when v_release.chapter_id is not null then jsonb_build_object(
        'reviewer_name',v_release.reviewer,'issuer_name',v_release.issuer) else '{}'::jsonb end;
  end if;
  v_gate:=public.rpc_assessor_candidate_exam_state(p_chapter_id);
  if not coalesce((v_gate->>'orientation_ready')::boolean,false) then
    return jsonb_build_object('status','in_progress','curriculum_version',v_unit.curriculum_version,
      'rubric_version',v_unit.curriculum_version,'next_step',
      case when not coalesce((v_gate->>'pretest_recorded')::boolean,false) then 'pretest'
        when not coalesce((v_gate->>'chapter_complete')::boolean,false) then 'study'
        else 'posttest' end);
  end if;
  v_orientation:=public.rpc_assessor_orientation_state(p_chapter_id);
  return jsonb_build_object('status','in_progress','curriculum_version',v_unit.curriculum_version,
    'rubric_version',v_unit.curriculum_version,'orientation_version',v_unit.orientation_version,
    'next_step',case when coalesce((v_orientation->>'passed')::boolean,false) then 'issue'
      when jsonb_array_length(v_orientation->'completed_lessons')<jsonb_array_length(v_orientation->'lessons')
        then 'orientation_lessons' else 'scoring_exercise' end);
end;
$$;
