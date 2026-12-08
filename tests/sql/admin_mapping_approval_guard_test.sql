-- Disposable PostgreSQL test for the V1.1 Admin-only mapping approval guard.
do $roles$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then execute 'create role anon nologin'; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then execute 'create role authenticated nologin'; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then execute 'create role service_role nologin bypassrls'; end if;
end
$roles$;

create table public.staff_accounts (
  id uuid primary key,
  role text not null,
  is_active boolean not null
);
create table public.question_bank (
  id uuid primary key,
  jenjang text not null,
  mapel text not null,
  is_active boolean not null
);
create table public.tka_v1_1_question_release_gate (
  question_id uuid primary key,
  review_status text not null
);
create table public.tka_framework_versions (
  id uuid primary key,
  status text not null,
  jenjang text not null,
  mapel text not null
);
create table public.tka_competency_nodes (
  id uuid primary key,
  framework_version_id uuid not null,
  node_type text not null
);
create table public.tka_question_competency_mappings (
  id uuid primary key,
  question_id uuid not null,
  competency_node_id uuid not null,
  mapping_role text not null,
  mapping_status text not null,
  reviewer_ref text,
  review_note text
);

\ir ../../supabase/migrations/20261207042816_pandu_tka_v1_1_admin_mapping_approval_guard.sql

insert into public.staff_accounts(id,role,is_active) values
 ('00000000-0000-4000-8000-000000000001','super_admin',true),
 ('00000000-0000-4000-8000-000000000002','teacher',true);
insert into public.tka_framework_versions(id,status,jenjang,mapel) values
 ('00000000-0000-4000-8000-000000000010','verified','SD','Bahasa Indonesia');
insert into public.tka_competency_nodes(id,framework_version_id,node_type) values
 ('00000000-0000-4000-8000-000000000020','00000000-0000-4000-8000-000000000010','subkompetensi');
insert into public.question_bank(id,jenjang,mapel,is_active) values
 ('00000000-0000-4000-8000-000000000030','SD','Bahasa Indonesia',true),
 ('00000000-0000-4000-8000-000000000031','SD','Bahasa Indonesia',true);
insert into public.tka_v1_1_question_release_gate(question_id,review_status) values
 ('00000000-0000-4000-8000-000000000030','content_pass'),
 ('00000000-0000-4000-8000-000000000031','hold_visual');
insert into public.tka_question_competency_mappings(id,question_id,competency_node_id,mapping_role,mapping_status) values
 ('00000000-0000-4000-8000-000000000040','00000000-0000-4000-8000-000000000030','00000000-0000-4000-8000-000000000020','primary','proposed'),
 ('00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000000030','00000000-0000-4000-8000-000000000020','primary','proposed'),
 ('00000000-0000-4000-8000-000000000042','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000020','primary','proposed');

-- A verified active Admin Dinas can approve an eligible primary mapping.
update public.tka_question_competency_mappings
set mapping_status='approved', reviewer_ref='admin:00000000-0000-4000-8000-000000000001'
where id='00000000-0000-4000-8000-000000000040';

-- A teacher cannot approve a mapping, even with a correctly formatted staff ID.
do $test$
begin
  begin
    update public.tka_question_competency_mappings
    set mapping_status='approved', reviewer_ref='admin:00000000-0000-4000-8000-000000000002'
    where id='00000000-0000-4000-8000-000000000041';
    raise exception 'Expected non-admin approval to be rejected.';
  exception when others then
    if sqlerrm = 'Expected non-admin approval to be rejected.' then raise; end if;
  end;
end
$test$;

-- Even an Admin cannot approve a question that has not passed the content gate.
do $test$
begin
  begin
    update public.tka_question_competency_mappings
    set mapping_status='approved', reviewer_ref='admin:00000000-0000-4000-8000-000000000001'
    where id='00000000-0000-4000-8000-000000000042';
    raise exception 'Expected held question approval to be rejected.';
  exception when others then
    if sqlerrm = 'Expected held question approval to be rejected.' then raise; end if;
  end;
end
$test$;

do $assert$
begin
  if (select mapping_status from public.tka_question_competency_mappings where id='00000000-0000-4000-8000-000000000040') <> 'approved' then
    raise exception 'Eligible Admin approval did not persist.';
  end if;
  if (select mapping_status from public.tka_question_competency_mappings where id='00000000-0000-4000-8000-000000000041') <> 'proposed' then
    raise exception 'Non-admin mapping status unexpectedly changed.';
  end if;
  if (select mapping_status from public.tka_question_competency_mappings where id='00000000-0000-4000-8000-000000000042') <> 'proposed' then
    raise exception 'Held question mapping status unexpectedly changed.';
  end if;
end
$assert$;

select 'admin_mapping_approval_guard_test: PASS' as result;
