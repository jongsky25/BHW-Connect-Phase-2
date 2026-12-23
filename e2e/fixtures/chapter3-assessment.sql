-- Disposable Supabase only. Exercise the migrated adapter with a private package and roll back.
begin;
select set_config('request.jwt.claim.sub', auth_user_id::text, true)
  from public.users where id='__ACTOR_ID__';

__OFFLINE_PLATFORM__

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
  form_phase text;
  diagnostic jsonb;
begin
  insert into public.courses(id,org_unit_id,author_user_id,title_fil,title_en,status)
    values(course,area,author,'Lokal','Local','published');
  -- __PRIOR_PROGRAM__
  if not exists(select 1 from public.training_programs where id=program) then
    insert into public.training_programs(id,content_key,org_unit_id,author_user_id,title_fil,title_en,status)
    values(program,'bhw-reference-manual',area,author,'Lokal','Local','published');
  end if;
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
  payload := payload || jsonb_build_object('reviewer','Test reviewer','workbook_sha256',repeat('b',64),
    'issuer',jsonb_build_object('organization','Test pilot','signatory','Test issuer','title','Pilot issuer'));
  __INSTALL__
  -- __CHAPTER_TWO__
  update assessor_private.chapter3_releases set enabled=false where chapter_id=chapter;
  if public.rpc_assessor_qualification_state(chapter)->>'status' is distinct from 'unavailable'
    then raise exception 'paused chapter exposed'; end if;
  begin
    perform public.rpc_assessor_exam_open(chapter,'pretest');
    raise exception 'paused exam opened';
  exception when raise_exception then
    if sqlerrm <> 'qualifying exam unavailable for this chapter' then raise; end if;
  end;
  update assessor_private.chapter3_releases set enabled=true where chapter_id=chapter;
  if has_table_privilege('authenticated','assessor_private.chapter3_form_items','select')
    or has_table_privilege('anon','assessor_private.chapter3_form_items','select')
    or has_function_privilege('authenticated','assessor_private.chapter3_form(uuid,text,text)','execute')
    then raise exception 'private forms accessible'; end if;
  foreach form_phase in array array['pretest','posttest'] loop
    begin
      delete from assessor_private.chapter3_form_items where chapter_id=chapter and phase=form_phase;
      perform public.rpc_assessor_exam_open(chapter,'pretest');
      raise exception 'opened an incomplete pair';
    exception when raise_exception then
      if sqlerrm <> 'reviewed chapter exam bank unavailable' then raise; end if;
    end;
  end loop;
  begin
    update assessor_private.chapter3_form_items set options=jsonb_set(options,'{0,correct}','true')
      where chapter_id=chapter and phase='pretest' and position=0;
    raise exception 'extra answer metadata allowed';
  exception when check_violation then null;
  end;
  begin
    update assessor_private.chapter3_form_items set prompt_fil=(
      select prompt_fil from assessor_private.chapter3_form_items
        where chapter_id=chapter and phase='pretest' and position=0)
      where chapter_id=chapter and phase='posttest' and position=0;
    raise exception 'repeated translated prompt allowed';
  exception when unique_violation then null;
  end;
  begin
    perform public.rpc_assessor_lesson_complete(chapter,lesson_id_local,revision);
    raise exception 'study before diagnostic';
  exception when raise_exception then
    if sqlerrm <> 'take the diagnostic pretest first' then raise; end if;
  end;
  result := public.rpc_assessor_qualification_state(chapter);
  if result->>'next_step' is distinct from 'pretest' or result->>'status' is distinct from 'in_progress'
    or result->>'curriculum_version' is distinct from 'c3-assessor-v2'
    or result->>'rubric_version' is distinct from 'c3-assessor-v2'
    then raise exception 'incompatible study release'; end if;
  diagnostic := public.rpc_assessor_exam_open(chapter,'pretest');
  if jsonb_array_length(diagnostic->'questions')<>24 or diagnostic::text like '%correct_option_index%'
    or diagnostic is distinct from public.rpc_assessor_exam_open(chapter,'pretest') then
    raise exception 'diagnostic content, resume or key exposure';
  end if;
  select jsonb_agg(jsonb_build_object('question_id',id,'selected_option_index',correct_option_index))
    into answers from assessor_private.chapter3_form_items where chapter_id=chapter and phase='pretest';
  result := public.rpc_assessor_exam_submit((diagnostic->>'attempt_id')::uuid,answers);
  if result->>'passed' is distinct from 'false' or (result->>'score_percent')::numeric is distinct from 100 then
    raise exception 'diagnostic scoring or qualification error'; end if;
  begin
    perform public.rpc_assessor_exam_open(chapter,'posttest');
    raise exception 'study requirement bypassed';
  exception when raise_exception then
    if sqlerrm <> 'complete the full chapter before the posttest' then raise; end if;
  end;
  begin
    perform public.rpc_assessor_exam_open(chapter,'pretest');
    raise exception 'submitted diagnostic reopened';
  exception when raise_exception then
    if sqlerrm <> 'diagnostic pretest already submitted' then raise; end if;
  end;
  if public.rpc_assessor_qualification_state(chapter)->>'next_step' is distinct from 'study'
    then raise exception 'diagnostic did not unlock study'; end if;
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
    if public.rpc_assessor_qualification_state(chapter)->>'next_step' is distinct from 'posttest'
      then raise exception 'qualifying attempt unavailable'; end if;
    attempt := public.rpc_assessor_exam_open(chapter,'posttest');
    if jsonb_array_length(attempt->'questions')<>24 or attempt::text like '%correct_option_index%'
      or exists(select 1 from jsonb_array_elements(diagnostic->'questions') a,
        jsonb_array_elements(attempt->'questions') b where a->>'id'=b->>'id'
          or a->>'prompt_fil'=b->>'prompt_fil' or a->>'prompt_en'=b->>'prompt_en')
      then raise exception 'qualifying form overlap or key exposure'; end if;
    if target=19 then
      begin
        perform public.rpc_assessor_exam_submit((attempt->>'attempt_id')::uuid,answers);
        raise exception 'diagnostic answers accepted on qualifying exam';
      exception when raise_exception then
        if sqlerrm <> 'question not in this attempt' then raise; end if;
      end;
    end if;
    select jsonb_agg(jsonb_build_object('question_id',id,'selected_option_index',
      (correct_option_index+case when position<target then 0 else 1 end)%3))
      into answers from assessor_private.chapter3_form_items where chapter_id=chapter and phase='posttest';
    result := public.rpc_assessor_exam_submit((attempt->>'attempt_id')::uuid,answers);
    if (result->>'passed')::boolean is distinct from (target=20) then raise exception 'unexpected exam threshold'; end if;
  end loop;
  begin
    perform public.rpc_assessor_exam_open(chapter,'posttest');
    raise exception 'passed qualifying exam reopened';
  exception when raise_exception then
    if sqlerrm <> 'qualifying exam already passed' then raise; end if;
  end;
  result := public.rpc_assessor_qualification_state(chapter);
  if result->>'next_step' is distinct from 'orientation_lessons'
    or result->>'orientation_version' is distinct from 'c3-assessor-v2'
    then raise exception 'orientation release mismatch'; end if;
  result := public.rpc_assessor_orientation_state(chapter);
  if jsonb_array_length(result->'lessons') is distinct from 6 or jsonb_array_length(result->'cases') is distinct from 12
    or (select count(*) from jsonb_array_elements(result->'cases') c where c->>'critical'='true')<>6
    or exists(select 1 from jsonb_array_elements(result->'cases') c where c ?| array['correct','reason'])
    then raise exception 'orientation payload or key exposure'; end if;
  for item in select value from jsonb_array_elements(unit->'lessons') loop
    perform public.rpc_assessor_orientation_lesson_complete(chapter,item->>'id');
  end loop;
  -- Fail with each single critical miss, fail at nine, then pass at exactly ten.
  for target in
    select n::int from jsonb_array_elements(unit->'cases') with ordinality cs(c,n)
    where (c->>'critical')::boolean
  loop
    select jsonb_agg(jsonb_build_object('id',c->>'id','rating',
      case when n<>target then c->>'correct' when c->>'correct'='kaya_na' then 'hindi_pa' else 'kaya_na' end))
      into answers from jsonb_array_elements(unit->'cases') with ordinality cs(c,n);
    result := public.rpc_assessor_orientation_submit(chapter,answers,true);
    if result->'feedback' is distinct from '[]'::jsonb then raise exception 'private calibration key leaked'; end if;
    if (result->>'correct_count')::int is distinct from 11 or result->>'passed' is distinct from 'false'
      or exists(select 1 from public.assessor_chapter_qualifications where chapter_id=chapter)
      then raise exception 'critical miss did not block qualification'; end if;
  end loop;
  foreach target in array array[9,10] loop
    select jsonb_agg(jsonb_build_object('id',c->>'id','rating',
      case when n not in (1,2) and (target<>9 or n<>5) then c->>'correct'
        when c->>'correct'='kaya_na' then 'hindi_pa' else 'kaya_na' end))
      into answers from jsonb_array_elements(unit->'cases') with ordinality cs(c,n);
    result := public.rpc_assessor_orientation_submit(chapter,answers,true);
    if result->'feedback' is distinct from '[]'::jsonb then raise exception 'private calibration key leaked'; end if;
    if (result->>'correct_count')::int is distinct from target or (result->>'passed')::boolean is distinct from (target=10)
      then raise exception 'unexpected orientation result'; end if;
    if (select count(*) from public.assessor_chapter_qualifications where chapter_id=chapter and assessor_user_id=actor)
      <> (case when target=10 then 1 else 0 end) then raise exception 'incorrect automatic issuance'; end if;
  end loop;
  if public.rpc_assessor_qualification_state(chapter)->>'next_step' is distinct from 'qualified'
    then raise exception 'unexpected qualification state'; end if;
  result := public.rpc_assessor_qualification_state(chapter);
  if result->>'issuer_name' is distinct from 'Test issuer' or result->>'reviewer_name' is distinct from 'Test reviewer'
    then raise exception 'missing issuer or reviewer'; end if;
  receipt:=public.rpc_assessor_qualification_ensure(chapter);
  if receipt is null or receipt is distinct from public.rpc_assessor_qualification_ensure(chapter)
    or (select count(*) from public.assessor_chapter_qualifications where chapter_id=chapter)<>1
    or exists(select 1 from public.course_test_questions_current where course_id=course)
    or exists(select 1 from public.course_test_attempts where course_id=course) then
    raise exception 'qualification recovery or role separation failed';
  end if;
  -- __CHECK_OVERALL__
end;
$$;
rollback;
select 'Chapter 3 rehearsal rolled back';
