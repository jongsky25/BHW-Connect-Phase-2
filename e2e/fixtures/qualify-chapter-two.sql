-- Nested in chapter3-assessment.sql for the combined journey only.
declare
  c2 uuid := gen_random_uuid();
  course2 uuid := gen_random_uuid();
  module2 uuid;
  lesson2 uuid;
  revision2 uuid;
  req assessor_private.exam_requirements;
  scoring assessor_private.orientation_units;
  progress jsonb;
begin
  insert into public.courses(id,org_unit_id,author_user_id,title_fil,title_en,status)
    values(course2,area,author,'Kabanata II','Chapter II','published');
  insert into public.training_program_chapters(id,program_id,chapter_key,position,title_fil,title_en,course_id,availability)
    values(c2,program,'chapter-2',1,'Kabanata II','Chapter II',course2,'available');
  progress := public.rpc_assessor_overall_progress(program);
  if progress->>'qualifiedCount' is distinct from '1' or progress->>'nextStep' is distinct from 'complete_chapter-2'
    then raise exception 'missing first award'; end if;
  select * into strict req from assessor_private.exam_requirements where chapter_key='chapter-2';
  select * into strict scoring from assessor_private.orientation_units where chapter_key='chapter-2';
  insert into public.course_test_questions(course_id,position,prompt_fil,prompt_en,options,correct_option_index)
    select course2,n,'Tanong '||n,'Question '||n,'[{"fil":"Oo","en":"Yes"},{"fil":"Hindi","en":"No"}]'::jsonb,0
    from generate_series(0,req.minimum_questions-1) n;
  attempt := public.rpc_assessor_exam_open(c2,'pretest');
  select jsonb_agg(jsonb_build_object('question_id',id,'selected_option_index',0)) into answers
    from public.course_test_questions where course_id=course2;
  perform public.rpc_assessor_exam_submit((attempt->>'attempt_id')::uuid,answers);
  for item in select value from jsonb_array_elements(req.required_lessons) loop
    select id into module2 from public.course_modules where course_id=course2 and position=(item->>'position')::int;
    if module2 is null then
      insert into public.course_modules(course_id,position,type,title_fil,title_en)
        values(course2,(item->>'position')::int,'text','Lokal','Local') returning id into module2;
    end if;
    insert into public.course_lessons(module_id,lesson_key,position,title_fil,title_en,objectives_fil,objectives_en)
      values(module2,item->>'key',(select count(*) from public.course_lessons where module_id=module2),
        'Lokal','Local',array['Lokal'],array['Local']) returning id into lesson2;
    insert into public.course_lesson_revisions(lesson_id,revision_key,content_hash,read_sections,slides,coverage,sources,created_by)
      values(lesson2,'local',repeat('b',64),'[{}]','[{}]','[]','[]',author) returning id into revision2;
    update public.course_lessons set published_revision_id=revision2 where id=lesson2;
    perform public.rpc_assessor_lesson_complete(c2,lesson2,revision2);
  end loop;
  attempt := public.rpc_assessor_exam_open(c2,'posttest');
  perform public.rpc_assessor_exam_submit((attempt->>'attempt_id')::uuid,answers);
  for item in select value from jsonb_array_elements(scoring.lessons) loop
    perform public.rpc_assessor_orientation_lesson_complete(c2,item->>'id');
  end loop;
  select jsonb_agg(jsonb_build_object('id',value->>'id','rating',value->>'correct'))
    into answers from jsonb_array_elements(scoring.cases);
  perform public.rpc_assessor_orientation_submit(c2,answers,true);
  progress := public.rpc_assessor_overall_progress(program);
  if progress->>'qualifiedCount' is distinct from '2' or progress->>'nextStep' is distinct from 'complete_chapter-3'
    or progress->'awards' is distinct from '[]'::jsonb then raise exception 'incorrect second chapter progression'; end if;
end;
