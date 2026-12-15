\set ON_ERROR_STOP on

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then execute 'create role anon'; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'create role authenticated'; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then execute 'create role service_role'; end if;
end
$$;

create table public.question_bank (
  id uuid primary key,
  jenjang text not null,
  mapel text not null,
  is_active boolean not null default true
);
create table public.tka_framework_versions (
  id uuid primary key,
  status text not null
);
create table public.tka_competency_nodes (
  id uuid primary key,
  framework_version_id uuid not null references public.tka_framework_versions(id)
);
create table public.tka_question_competency_mappings (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.question_bank(id),
  competency_node_id uuid not null references public.tka_competency_nodes(id),
  mapping_role text not null,
  mapping_status text not null
);

insert into public.question_bank (id, jenjang, mapel, is_active) values
  ('11111111-1111-4111-8111-111111111111', 'SD', 'Matematika', true),
  ('22222222-2222-4222-8222-222222222222', 'SMP', 'Bahasa Indonesia', true),
  ('33333333-3333-4333-8333-333333333333', 'SMA', 'Matematika', true);

\ir ../../supabase/archive/migrations/20261205233107_v1_1_question_release_gate.sql

do $$
declare
  v_count integer;
  v_events integer;
  v_releasable boolean;
  v_force_rls boolean;
begin
  select count(*) into v_count from public.tka_v1_1_question_release_gate;
  if v_count <> 2 then raise exception 'Expected 2 in-scope gate rows, got %', v_count; end if;

  select count(*) into v_events from public.tka_v1_1_question_release_gate_events;
  if v_events <> 2 then raise exception 'Expected 2 initial audit events, got %', v_events; end if;

  if exists (select 1 from public.tka_v1_1_question_release_gate where review_status <> 'pending_review') then
    raise exception 'Initial gate rows must fail closed';
  end if;

  select c.relforcerowsecurity into v_force_rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'tka_v1_1_question_release_gate';
  if v_force_rls is distinct from true then raise exception 'FORCE RLS must be enabled'; end if;

  if has_table_privilege('anon', 'public.tka_v1_1_question_release_gate', 'select')
     or has_table_privilege('authenticated', 'public.tka_v1_1_question_release_gate', 'select') then
    raise exception 'Client roles must not read the gate table';
  end if;

  if has_function_privilege('anon', 'public.tka_v1_1_question_is_releasable(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.tka_v1_1_question_is_releasable(uuid)', 'execute') then
    raise exception 'Client roles must not execute the release function';
  end if;

  update public.tka_v1_1_question_release_gate
  set review_status = 'content_pass',
      reviewed_at = now(),
      reviewed_by = 'ci-test',
      review_note = 'Synthetic fixture only'
  where question_id = '11111111-1111-4111-8111-111111111111';

  insert into public.tka_framework_versions (id, status)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'verified');
  insert into public.tka_competency_nodes (id, framework_version_id)
  values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  insert into public.tka_question_competency_mappings
    (question_id, competency_node_id, mapping_role, mapping_status)
  values
    ('11111111-1111-4111-8111-111111111111',
     'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'primary', 'approved');

  select public.tka_v1_1_question_is_releasable('11111111-1111-4111-8111-111111111111')
    into v_releasable;
  if v_releasable is distinct from true then raise exception 'Fully approved fixture should be releasable'; end if;

  select public.tka_v1_1_question_is_releasable('22222222-2222-4222-8222-222222222222')
    into v_releasable;
  if v_releasable is distinct from false then raise exception 'Pending fixture must remain blocked'; end if;

  select public.tka_v1_1_question_is_releasable('33333333-3333-4333-8333-333333333333')
    into v_releasable;
  if v_releasable is distinct from false then raise exception 'Out-of-scope fixture must remain blocked'; end if;

  select count(*) into v_events from public.tka_v1_1_question_release_gate_events;
  if v_events <> 3 then raise exception 'Status update must append an audit event'; end if;
end
$$;

select 'question release gate migration tests passed' as result;
