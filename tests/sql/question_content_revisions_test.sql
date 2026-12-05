\set ON_ERROR_STOP on

-- Disposable PostgreSQL test only. No Supabase production data is used.
do $roles$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then execute 'create role anon nologin'; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'create role authenticated nologin'; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then execute 'create role service_role nologin'; end if;
end
$roles$;

create table public.question_bank (
  id uuid primary key,
  is_active boolean not null default true
);

insert into public.question_bank (id) values
('373b130b-2436-41d4-b024-a4bc2f9f2411'),
('60cc947c-482e-41e1-8afc-9fd3d70c6906'),
('703474d0-c87f-4cdc-95aa-91f28ceffe72'),
('e872085d-1ee3-45cb-857d-6b801eefbc02'),
('13f9aace-e7e8-4c4c-8015-a0c0d2130b5f'),
('019a8c57-4deb-4491-b732-5aa5cb0ac469'),
('0317891e-97a4-4781-9da8-9eccf78a562a'),
('033cc80b-6f2e-43d6-ba04-8213a922bc06'),
('2ab93a12-2964-452d-8826-d4769680ef2c');

\i supabase/migrations/20261206120000_pandu_tka_v1_1_question_content_revision_proposals.sql

do $$
declare
  proposal_count integer;
  source_count integer;
  rls_enabled boolean;
begin
  select count(*) into proposal_count
  from public.tka_question_content_revisions;
  if proposal_count <> 9 then
    raise exception 'Expected 9 revision proposals, found %', proposal_count;
  end if;

  if exists (
    select 1 from public.tka_question_content_revisions
    where review_status <> 'proposed'
  ) then
    raise exception 'Every inserted revision must start as proposed';
  end if;

  select count(*) into source_count from public.question_bank;
  if source_count <> 9 then
    raise exception 'Source question rows changed unexpectedly: %', source_count;
  end if;

  select relrowsecurity into rls_enabled
  from pg_class
  where oid = 'public.tka_question_content_revisions'::regclass;
  if not rls_enabled then
    raise exception 'RLS is not enabled on revision proposal table';
  end if;

  if has_table_privilege('anon', 'public.tka_question_content_revisions', 'SELECT')
     or has_table_privilege('authenticated', 'public.tka_question_content_revisions', 'SELECT') then
    raise exception 'Client roles unexpectedly have SELECT access';
  end if;

  if not has_table_privilege('service_role', 'public.tka_question_content_revisions', 'SELECT')
     or not has_table_privilege('service_role', 'public.tka_question_content_revisions', 'INSERT') then
    raise exception 'service_role is missing required table access';
  end if;
end $$;

select 'question_content_revisions_test_passed' as result,
       count(*) as proposal_count
from public.tka_question_content_revisions;
