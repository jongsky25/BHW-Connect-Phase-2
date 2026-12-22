-- Disposable Supabase only. Nothing from this proposed adapter is installed by migrations.
begin;
select set_config('request.jwt.claim.sub', auth_user_id::text, true)
  from public.users where id='__ACTOR_ID__';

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

do $$
declare
  payload jsonb := convert_from(decode('__PACKAGE__','base64'),'UTF8')::jsonb;
  unit jsonb := payload->'orientation';
  actor uuid := '__ACTOR_ID__';
  author uuid := (select id from public.users where username='admin.city.stable');
  area uuid := '00000000-0000-0000-0000-000000000006';
  program uuid := gen_random_uuid();
  chapter uuid := gen_random_uuid();
  course uuid := gen_random_uuid();
  module_id_local uuid;
  lesson_id_local uuid;
  revision uuid;
  item jsonb;
  attempt jsonb;
  answers jsonb;
  result jsonb;
  receipt uuid;
  target integer;
begin
  insert into public.courses(id,org_unit_id,author_user_id,title_fil,title_en,status)
    values(course,area,author,'Lokal','Local','published');
  insert into public.training_programs(id,content_key,org_unit_id,author_user_id,title_fil,title_en,status)
    values(program,'bhw-reference-manual',area,author,'Lokal','Local','published');
  insert into public.training_program_chapters(id,program_id,chapter_key,position,title_fil,title_en,course_id,availability)
    values(chapter,program,'chapter-3',2,'Lokal','Local',course,'available');
  if (public.rpc_assessor_qualification_state(chapter)->>'status') is distinct from 'unavailable' then
    raise exception 'learner publication granted staff access';
  end if;
  for item in select value from jsonb_array_elements(payload->'lessons') loop
    if item->>'index'='0' then
      insert into public.course_modules(course_id,position,type,title_fil,title_en)
        values(course,(item->>'position')::int,'text','Lokal','Local') returning id into module_id_local;
    end if;
    insert into public.course_lessons(module_id,lesson_key,position,title_fil,title_en,objectives_fil,objectives_en)
      values(module_id_local,item->>'key',(item->>'index')::int,'Lokal','Local',array['Lokal'],array['Local'])
      returning id into lesson_id_local;
    insert into public.course_lesson_revisions(lesson_id,revision_key,content_hash,read_sections,slides,coverage,sources,created_by)
      values(lesson_id_local,'local',repeat('a',64),'[{}]','[{}]','[]','[]',author) returning id into revision;
    update public.course_lessons set published_revision_id=revision where id=lesson_id_local;
  end loop;
  insert into assessor_private.exam_requirements(chapter_key,curriculum_version,required_lessons,minimum_questions,passing_percent)
    select 'chapter-3',payload->>'version',jsonb_agg(l-'index'),24,(payload->>'passing_percent')::numeric
    from jsonb_array_elements(payload->'lessons') l;
  insert into assessor_private.orientation_units(chapter_key,curriculum_version,orientation_version,title,guide,lessons,cases,passing_count)
    values('chapter-3',payload->>'version',payload->>'version',unit->'title',unit->'guide',unit->'lessons',unit->'cases',(unit->>'passing_count')::int);
  begin
    perform public.rpc_assessor_exam_open(chapter,'pretest');
    raise exception 'empty bank opened';
  exception when raise_exception then
    if sqlerrm <> 'reviewed chapter exam bank unavailable' then raise; end if;
  end;
  insert into public.course_test_questions(course_id,position,module_position,prompt_en,prompt_fil,options,correct_option_index)
    select course,n-1,split_part(q->>'lesson','.',2)::int-1,q->'prompt'->>'en',q->'prompt'->>'fil',
      q->'options',(q->>'correct_option_index')::int
    from jsonb_array_elements(payload->'questions') with ordinality qs(q,n);
  attempt := public.rpc_assessor_exam_open(chapter,'pretest');
  if jsonb_array_length(attempt->'questions')<>24 or attempt::text like '%correct_option_index%' then
    raise exception 'diagnostic content or key exposure';
  end if;
  select jsonb_agg(jsonb_build_object('question_id',id,'selected_option_index',correct_option_index))
    into answers from public.course_test_questions_current where course_id=course;
  result := public.rpc_assessor_exam_submit((attempt->>'attempt_id')::uuid,answers);
  if result->>'passed' is distinct from 'false' then raise exception 'diagnostic qualified candidate'; end if;
  begin
    perform public.rpc_assessor_exam_open(chapter,'posttest');
    raise exception 'study requirement bypassed';
  exception when raise_exception then
    if sqlerrm <> 'complete the full chapter before the posttest' then raise; end if;
  end;
  for lesson_id_local,revision in
    select l.id,l.published_revision_id from public.course_lessons l join public.course_modules m on m.id=l.module_id
    where m.course_id=course
  loop
    perform public.rpc_assessor_lesson_complete(chapter,lesson_id_local,revision);
  end loop;
  if (select count(*) from public.assessor_lesson_progress where chapter_id=chapter and assessor_user_id=actor)<>65 then
    raise exception 'incomplete study record';
  end if;
  foreach target in array array[19,20] loop
    attempt := public.rpc_assessor_exam_open(chapter,'posttest');
    select jsonb_agg(jsonb_build_object('question_id',id,'selected_option_index',
      (correct_option_index+case when position<target then 0 else 1 end)%3))
      into answers from public.course_test_questions_current where course_id=course;
    result := public.rpc_assessor_exam_submit((attempt->>'attempt_id')::uuid,answers);
    if (result->>'passed')::boolean is distinct from (target=20) then raise exception 'unexpected exam threshold'; end if;
  end loop;
  for item in select value from jsonb_array_elements(unit->'lessons') loop
    perform public.rpc_assessor_orientation_lesson_complete(chapter,item->>'id');
  end loop;
  -- Miss one critical rating, then pass with the exact minimum of ten.
  foreach target in array array[11,10] loop
    select jsonb_agg(jsonb_build_object('id',c->>'id','rating',
      case when target=11 and n=3 then 'kaya_na' when target=10 and n in (1,2) then 'hindi_pa' else c->>'correct' end))
      into answers from jsonb_array_elements(unit->'cases') with ordinality cs(c,n);
    result := public.rpc_assessor_orientation_submit(chapter,answers,true);
    if (result->>'correct_count')::int is distinct from target or (result->>'passed')::boolean is distinct from (target=10)
      then raise exception 'unexpected orientation result'; end if;
    if (select count(*) from public.assessor_chapter_qualifications where chapter_id=chapter and assessor_user_id=actor)
      <> (case when target=10 then 1 else 0 end) then raise exception 'incorrect automatic issuance'; end if;
  end loop;
  receipt:=public.rpc_assessor_qualification_ensure(chapter);
  if receipt is null or receipt is distinct from public.rpc_assessor_qualification_ensure(chapter)
    or (select count(*) from public.assessor_chapter_qualifications where chapter_id=chapter)<>1
    or exists(select 1 from public.course_test_attempts where course_id=course) then
    raise exception 'qualification recovery or role separation failed';
  end if;
end;
$$;
rollback;
select 'Chapter 3 rehearsal rolled back';
