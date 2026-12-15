\set ON_ERROR_STOP on
create extension if not exists pgcrypto;

do $premium$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls; end if;
end $premium$;
alter role service_role bypassrls;

create table public.schools (
  id uuid primary key,
  npsn varchar not null,
  nama_sekolah varchar not null,
  jenjang varchar,
  is_active boolean not null default true
);
create table public.curator_auth_sessions (id uuid primary key);

\ir ../../supabase/migrations/20261207042821_school_premium_question_workflow.sql

insert into public.schools(id,npsn,nama_sekolah,jenjang)
values ('10000000-0000-4000-8000-000000000001','10000001','Sekolah Uji A','SD'),
       ('10000000-0000-4000-8000-000000000002','10000002','Sekolah Uji B','SMP');
insert into public.curator_auth_sessions(id)
values ('20000000-0000-4000-8000-000000000001');

insert into public.school_premium_subscriptions(school_id,status,starts_at,ends_at)
values ('10000000-0000-4000-8000-000000000001','active',now(),now()+interval '30 days');

do $$ begin
  begin
    insert into public.school_premium_subscriptions(school_id,status,starts_at,ends_at)
    values ('10000000-0000-4000-8000-000000000001','active',now(),now()+interval '60 days');
    raise exception 'FAIL: duplicate active subscription unexpectedly allowed';
  exception when unique_violation then null;
  end;
end $$;

insert into public.school_premium_questions(
  id,school_id,npsn,created_by_session_id,jenjang,mapel,question_payload,ai_evaluation,
  school_status,central_status
) values (
  '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001','10000001',
  '20000000-0000-4000-8000-000000000001','SD','Bahasa Indonesia',
  '{"questionText":"Contoh soal?","options":["A","B","C"],"correctAnswer":0}',
  '{"status":"LAYAK","totalScore":18}',
  'pending_school_review','queued'
);

insert into public.school_premium_question_events(
  question_id,school_id,actor_type,event_type,new_status,note
) values (
  '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001','system','submitted','pending_school_review','Uji audit event'
);

do $$ begin
  begin
    update public.school_premium_question_events set note='changed';
    raise exception 'FAIL: audit event update unexpectedly allowed';
  exception when raise_exception then
    if sqlerrm = 'FAIL: audit event update unexpectedly allowed' then raise; end if;
  end;
  begin
    delete from public.school_premium_questions where id='30000000-0000-4000-8000-000000000001';
    raise exception 'FAIL: premium question delete unexpectedly allowed';
  exception when raise_exception then
    if sqlerrm = 'FAIL: premium question delete unexpectedly allowed' then raise; end if;
  end;
end $$;

do $$ begin
  if not (select relrowsecurity and relforcerowsecurity from pg_class where oid='public.school_premium_questions'::regclass) then
    raise exception 'FAIL: RLS and FORCE RLS must be enabled';
  end if;
  if has_table_privilege('anon','public.school_premium_questions','select') then
    raise exception 'FAIL: anon unexpectedly has SELECT privilege';
  end if;
  if not has_table_privilege('service_role','public.school_premium_questions','select') then
    raise exception 'FAIL: service_role is missing SELECT privilege';
  end if;
end $$;

select 'school premium question workflow migration tests passed' as result;
