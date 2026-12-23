-- Small in-memory fixture extending assessor-study-platform.sql for the shared rehearsal.
grant select on public.users,public.org_units to authenticated;
alter table users add column username text;
alter table courses add column author_user_id uuid, add column title_fil text, add column title_en text;
alter table training_programs add column author_user_id uuid, add column title_fil text, add column title_en text;
alter table training_program_chapters add column position integer, add column title_fil text, add column title_en text;
alter table course_modules alter column id set default gen_random_uuid(), add column position integer,
  add column type text, add column title_fil text, add column title_en text;
alter table course_lessons alter column id set default gen_random_uuid(), add column lesson_key text,
  add column required boolean default true, add column position integer, add column title_fil text,
  add column title_en text, add column objectives_fil text[], add column objectives_en text[];
alter table course_lesson_revisions alter column id set default gen_random_uuid(), add column revision_key text,
  add column content_hash text, add column coverage jsonb, add column sources jsonb, add column created_by uuid;
create table course_test_attempts(id uuid primary key default gen_random_uuid(),course_id uuid);
create table course_test_questions_current(id uuid primary key,course_id uuid,position integer,prompt_fil text,
  prompt_en text,options jsonb,correct_option_index integer);
create table audit_events(id uuid primary key default gen_random_uuid(),actor_user_id uuid,event_type text,
  subject_type text,subject_id uuid,metadata jsonb default '{}',plain_summary_fil text,plain_summary_en text,created_at timestamptz default now());
insert into org_units select id,id::text||'.' from (values ('00000000-0000-0000-0000-000000000006'::uuid)) a(id);
insert into users select '00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001',
  'assessor','active',id,'candidate' from org_units;
insert into users select gen_random_uuid(),gen_random_uuid(),'admin','active',id,'admin.city.stable' from org_units;
create table public.super_admin_personas(persona_user_id uuid primary key);
create schema assessor_rollout_private;
create table assessor_rollout_private.overall_award_contracts(
  program_id uuid primary key,rule_version text,chapter_requirements jsonb,
  review_reference text,enabled boolean,issuer_snapshot jsonb);
