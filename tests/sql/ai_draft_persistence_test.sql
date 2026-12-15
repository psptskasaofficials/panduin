-- Disposable PostgreSQL integration test for the isolated V1.1 AI draft migration.
-- Run with psql -v ON_ERROR_STOP=1 -f tests/sql/ai_draft_persistence_test.sql

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end
$$;

create table public.schools (
  id uuid primary key,
  npsn text not null
);

create table public.curator_auth_sessions (
  id uuid primary key,
  school_id uuid not null references public.schools(id),
  token_hash text not null,
  revoked_at timestamptz,
  expires_at timestamptz not null
);

create table public.tka_framework_versions (
  id uuid primary key,
  jenjang text not null,
  mapel text not null,
  status text not null
);

create table public.tka_competency_nodes (
  id uuid primary key,
  framework_version_id uuid not null references public.tka_framework_versions(id),
  node_type text not null
);

\ir ../../supabase/archive/migrations/20261205184207_tka_ai_draft_isolated_persistence.sql

insert into public.schools(id,npsn) values
  ('10000000-0000-0000-0000-000000000001','00000001');

insert into public.curator_auth_sessions(id,school_id,token_hash,expires_at) values
  ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','creator',now()+interval '1 hour'),
  ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','reviewer',now()+interval '1 hour');

insert into public.tka_framework_versions(id,jenjang,mapel,status) values
  ('30000000-0000-0000-0000-000000000001','SD','Matematika','verified');

insert into public.tka_competency_nodes(id,framework_version_id,node_type) values
  ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','subkompetensi'),
  ('40000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001','level_kognitif');

insert into public.tka_framework_versions(id,jenjang,mapel,status) values
  ('30000000-0000-0000-0000-000000000002','SMA','Matematika','verified'),
  ('30000000-0000-0000-0000-000000000003','SD','Bahasa Inggris','verified');

insert into public.tka_competency_nodes(id,framework_version_id,node_type) values
  ('40000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000002','subkompetensi'),
  ('40000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000003','subkompetensi');

do $scope$
begin
  begin
    insert into public.tka_ai_question_drafts(
      school_id,created_by_session_id,framework_version_id,competency_node_id,
      jenjang,mapel,target_mastery_level,question_type,question_payload
    ) values (
      '10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001',
      '30000000-0000-0000-0000-000000000002',
      '40000000-0000-0000-0000-000000000003',
      'SMA','Matematika','level_0','pg_tunggal','{"question":"must reject"}'::jsonb
    );
    raise exception 'FAIL: SMA draft was accepted';
  exception when check_violation then null;
  end;

  begin
    insert into public.tka_ai_question_drafts(
      school_id,created_by_session_id,framework_version_id,competency_node_id,
      jenjang,mapel,target_mastery_level,question_type,question_payload
    ) values (
      '10000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001',
      '30000000-0000-0000-0000-000000000003',
      '40000000-0000-0000-0000-000000000004',
      'SD','Bahasa Inggris','level_0','pg_tunggal','{"question":"must reject"}'::jsonb
    );
    raise exception 'FAIL: out-of-scope subject draft was accepted';
  exception when check_violation then null;
  end;
end
$scope$;

insert into public.tka_ai_question_drafts(
  id,school_id,created_by_session_id,framework_version_id,competency_node_id,
  cognitive_level_node_id,jenjang,mapel,target_mastery_level,question_type,
  question_payload,generator_metadata
) values (
  '50000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  '30000000-0000-0000-0000-000000000001',
  '40000000-0000-0000-0000-000000000001',
  '40000000-0000-0000-0000-000000000002',
  'SD','Matematika','level_0','pg_tunggal',
  '{"question":"Contoh soal uji"}'::jsonb,
  '{"review_required":true}'::jsonb
);

do $$
begin
  if (select count(*) from public.tka_ai_question_draft_events
      where draft_id='50000000-0000-0000-0000-000000000001' and event_type='generated') <> 1 then
    raise exception 'FAIL: generated event not written exactly once';
  end if;

  if not (select relrowsecurity and relforcerowsecurity
          from pg_class where oid='public.tka_ai_question_drafts'::regclass) then
    raise exception 'FAIL: draft RLS/FORCE RLS not enabled';
  end if;
  if not (select relrowsecurity and relforcerowsecurity
          from pg_class where oid='public.tka_ai_question_draft_events'::regclass) then
    raise exception 'FAIL: event RLS/FORCE RLS not enabled';
  end if;

  if has_table_privilege('anon','public.tka_ai_question_drafts','SELECT')
     or has_table_privilege('authenticated','public.tka_ai_question_drafts','SELECT')
     or has_table_privilege('anon','public.tka_ai_question_draft_events','SELECT')
     or has_table_privilege('authenticated','public.tka_ai_question_draft_events','SELECT')
     or has_table_privilege('anon','public.tka_ai_question_drafts','TRUNCATE')
     or has_table_privilege('authenticated','public.tka_ai_question_drafts','TRUNCATE') then
    raise exception 'FAIL: anon/authenticated unexpectedly have table access';
  end if;

  if not has_table_privilege('service_role','public.curator_auth_sessions','SELECT')
     or has_table_privilege('anon','public.curator_auth_sessions','SELECT')
     or has_table_privilege('authenticated','public.curator_auth_sessions','SELECT') then
    raise exception 'FAIL: curator session lookup grants are not least-privilege';
  end if;

  if has_function_privilege('anon','public.tka_ai_draft_guard_and_audit()','EXECUTE')
     or has_function_privilege('authenticated','public.tka_ai_draft_guard_and_audit()','EXECUTE')
     or has_function_privilege('anon','public.tka_ai_draft_created_event()','EXECUTE')
     or has_function_privilege('authenticated','public.tka_ai_draft_created_event()','EXECUTE') then
    raise exception 'FAIL: trigger functions are publicly executable';
  end if;

  if not has_table_privilege('service_role','public.tka_ai_question_drafts','SELECT')
     or not has_table_privilege('service_role','public.tka_ai_question_drafts','INSERT')
     or not has_table_privilege('service_role','public.tka_ai_question_drafts','UPDATE')
     or has_table_privilege('service_role','public.tka_ai_question_drafts','DELETE')
     or has_table_privilege('service_role','public.tka_ai_question_drafts','TRUNCATE') then
    raise exception 'FAIL: draft service_role grants are not least-privilege';
  end if;

  if not has_table_privilege('service_role','public.tka_ai_question_draft_events','SELECT')
     or not has_table_privilege('service_role','public.tka_ai_question_draft_events','INSERT')
     or has_table_privilege('service_role','public.tka_ai_question_draft_events','UPDATE')
     or has_table_privilege('service_role','public.tka_ai_question_draft_events','DELETE') then
    raise exception 'FAIL: event service_role grants are not append-only';
  end if;
end
$$;

update public.tka_ai_question_drafts
set status='in_review',
    reviewer_session_id='20000000-0000-0000-0000-000000000002',
    review_note='Ditinjau oleh kurator'
where id='50000000-0000-0000-0000-000000000001';

update public.tka_ai_question_drafts
set status='approved',
    reviewer_session_id='20000000-0000-0000-0000-000000000002',
    review_note='Disetujui setelah pemeriksaan'
where id='50000000-0000-0000-0000-000000000001';

do $$
begin
  if (select count(*) from public.tka_ai_question_draft_events
      where draft_id='50000000-0000-0000-0000-000000000001') <> 3 then
    raise exception 'FAIL: expected generated + two review events';
  end if;

  begin
    update public.tka_ai_question_drafts
    set status='revision_requested',
        reviewer_session_id='20000000-0000-0000-0000-000000000002',
        review_note='Coba ubah status final'
    where id='50000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: terminal approved status transition was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    update public.tka_ai_question_drafts
    set question_payload='{"question":"diubah"}'::jsonb
    where id='50000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: immutable payload update was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    update public.tka_ai_question_draft_events set note='tampered'
    where draft_id='50000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: audit event update was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    delete from public.tka_ai_question_draft_events
    where draft_id='50000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: audit event delete was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    delete from public.tka_ai_question_drafts
    where id='50000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: draft delete was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end
$$;

select 'PASS: AI draft migration, FK ordering, review transitions, immutable audit, RLS and grants' as test_result;
