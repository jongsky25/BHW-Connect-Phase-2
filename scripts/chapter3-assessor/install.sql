-- Shared by the disposable rehearsal and the reviewed, private package.
-- This block runs inside one DO statement. It never replaces an existing release.
declare
  v_unit jsonb := payload->'orientation';
  v_version text := payload->>'version';
  v_phase text;
  v_issuer jsonb := payload->'issuer';
  v_expected jsonb;
  v_actual jsonb;
begin
  if v_version is distinct from 'c3-assessor-v2'
    or (payload->>'passing_percent')::int is distinct from 80
    or jsonb_array_length(payload->'lessons') is distinct from 65
    or jsonb_array_length(v_unit->'lessons') is distinct from 6
    or jsonb_array_length(v_unit->'cases') is distinct from 12
    or (v_unit->>'passing_count')::int is distinct from 10
    or (select count(*) from jsonb_array_elements(v_unit->'cases') c where c->>'critical'='true')<>6
    or exists(select 1 from jsonb_array_elements(v_unit->'cases') with ordinality cs(c,n)
      where c->>'id' is distinct from 'c3v2-case-'||lpad(n::text,2,'0')
        or coalesce(c->>'correct','') not in ('kaya_na','kailangan_practice','hindi_pa')
        or (c->>'critical')::boolean is distinct from (n in (3,4,7,9,10,11))
        or c - array['id','case','indicator','lesson','critical','correct','reason'] <> '{}'::jsonb)
    or nullif(btrim(v_issuer->>'organization'),'') is null
    or nullif(btrim(v_issuer->>'title'),'') is null
    then raise exception 'invalid staff package'; end if;

  perform 1 from public.training_program_chapters ch
    join public.training_programs p on p.id=ch.program_id
    join public.courses c on c.id=ch.course_id
    where ch.id=chapter and p.id=program and c.id=course and ch.chapter_key='chapter-3'
      and ch.availability='available' and c.status='published' and p.status='published'
      and p.content_key='bhw-reference-manual' for update of ch;
  if not found then raise exception 'chapter publication mismatch'; end if;
  select jsonb_agg(l order by n) into v_expected from jsonb_array_elements(payload->'lessons') with ordinality ls(l,n);
  select jsonb_agg(jsonb_build_object('position',m.position,'index',l.position,'key',l.lesson_key)
    order by m.position,l.position) into v_actual
    from public.course_modules m join public.course_lessons l on l.module_id=m.id
    join public.course_lesson_revisions rev on rev.id=l.published_revision_id and rev.lesson_id=l.id
    where m.course_id=course and l.required;
  if v_expected is distinct from v_actual
    or exists(select 1 from public.course_test_questions_current where course_id=course)
    or exists(select 1 from public.assessor_exam_attempts where chapter_id=chapter)
    or exists(select 1 from public.assessor_chapter_qualifications where chapter_id=chapter)
    then raise exception 'chapter release preconditions failed'; end if;

  insert into assessor_private.chapter3_releases(chapter_id,curriculum_version,reviewer,issuer,workbook_sha256)
    values(chapter,v_version,payload->>'reviewer',v_issuer->>'signatory',payload->>'workbook_sha256');
  foreach v_phase in array array['pretest','posttest'] loop
    insert into assessor_private.chapter3_form_items(chapter_id,curriculum_version,phase,position,lesson_code,
      prompt_en,prompt_fil,options,correct_option_index)
      select chapter,v_version,v_phase,n-1,q->>'lesson',q->'prompt'->>'en',q->'prompt'->>'fil',
        q->'options',(q->>'correct_option_index')::int
      from jsonb_array_elements(payload->v_phase) with ordinality qs(q,n);
  end loop;
  if assessor_private.chapter3_form(chapter,v_version,'pretest') is null
    or assessor_private.chapter3_form(chapter,v_version,'posttest') is null
    then raise exception 'private form pair incomplete'; end if;
  insert into assessor_private.exam_requirements(chapter_key,curriculum_version,required_lessons,minimum_questions,passing_percent)
    select 'chapter-3',v_version,jsonb_agg(l-'index' order by n),24,80
    from jsonb_array_elements(v_expected) with ordinality ls(l,n);
  insert into assessor_private.orientation_units(chapter_key,curriculum_version,orientation_version,title,guide,lessons,cases,passing_count)
    values('chapter-3',v_version,v_version,v_unit->'title',v_unit->'guide',v_unit->'lessons',v_unit->'cases',10);
  insert into assessor_rollout_private.overall_award_contracts(
    program_id,rule_version,chapter_requirements,review_reference,enabled,issuer_snapshot)
    values(program,'pilot-three-chapters-v2',jsonb_build_object(
      'chapter-1',jsonb_build_object('kind','combined','requirementsVersion','chapter-1:c1af25.pilot-1','awardRuleVersion','c1af25.combined-1'),
      'chapter-2',jsonb_build_object('kind','legacy','curriculumVersion','2026-09-28.1','rubricVersion','2026-09-28.1','orientationVersion','2026-09-29.2'),
      'chapter-3',jsonb_build_object('kind','legacy','curriculumVersion',v_version,'rubricVersion',v_version,'orientationVersion',v_version)),
      'Chapter 3 pilot approval / '||(payload->>'workbook_sha256'),true,v_issuer);
  update assessor_private.chapter3_releases set enabled=true where chapter_id=chapter;
end;
