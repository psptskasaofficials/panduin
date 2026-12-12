-- Disposable PostgreSQL test for session-bound student password rotation.
do $roles$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then execute 'create role anon nologin'; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then execute 'create role authenticated nologin'; end if;
end
$roles$;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.students (
  id uuid primary key,
  nisn text not null,
  student_password text,
  must_change_password boolean not null default true
);
create table public.student_auth_sessions (
  id uuid primary key,
  student_id uuid not null,
  token_hash bytea not null,
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create table public.student_exam_monitoring_sessions (
  id uuid primary key,
  student_id uuid not null,
  revoked_at timestamptz
);

-- Legacy entry points exist in the baseline but must no longer be browser-callable.
create function public.student_change_password(character varying, character varying, character varying)
returns jsonb language sql as $$ select '{}'::jsonb $$;
create function public.student_change_password_legacy(character varying, character varying, character varying)
returns jsonb language sql as $$ select '{}'::jsonb $$;

insert into public.students(id,nisn,student_password,must_change_password)
values (
  '10000000-0000-4000-8000-000000000001',
  '1234567890',
  extensions.crypt('oldpass88',extensions.gen_salt('bf',12)),
  true
);
insert into public.student_auth_sessions(id,student_id,token_hash,expires_at)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  extensions.digest(pg_catalog.convert_to('valid-session-token','UTF8'),'sha256'),
  pg_catalog.now() + interval '1 hour'
);
insert into public.student_exam_monitoring_sessions(id,student_id)
values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001');

\ir ../../supabase/migrations/20261207042842_secure_student_password_change_session.sql

do $tests$
declare
  v_result jsonb;
  v_hash text;
begin
  v_result := public.student_change_password('not-a-session'::text,'oldpass88'::text,'newpass88'::text);
  if coalesce((v_result->>'success')::boolean,false) then
    raise exception 'Invalid session unexpectedly changed the password.';
  end if;

  v_result := public.student_change_password('valid-session-token'::text,'wrongpass'::text,'newpass88'::text);
  if coalesce((v_result->>'success')::boolean,false) then
    raise exception 'Wrong old password unexpectedly succeeded.';
  end if;

  v_result := public.student_change_password('valid-session-token'::text,'oldpass88'::text,'short'::text);
  if coalesce((v_result->>'success')::boolean,false) then
    raise exception 'Short new password unexpectedly succeeded.';
  end if;

  v_result := public.student_change_password('valid-session-token'::text,'oldpass88'::text,'newpass88'::text);
  if not coalesce((v_result->>'success')::boolean,false) then
    raise exception 'Valid password change failed: %', v_result;
  end if;

  select student_password into v_hash from public.students
  where id='10000000-0000-4000-8000-000000000001';
  if v_hash !~ '^\$2[aby]\$' or extensions.crypt('newpass88',v_hash) is distinct from v_hash then
    raise exception 'New password was not stored as a valid bcrypt hash.';
  end if;
  if (select must_change_password from public.students where id='10000000-0000-4000-8000-000000000001') then
    raise exception 'must_change_password was not cleared.';
  end if;
  if exists(select 1 from public.student_auth_sessions where revoked_at is null) then
    raise exception 'Student auth sessions were not revoked.';
  end if;
  if exists(select 1 from public.student_exam_monitoring_sessions where revoked_at is null) then
    raise exception 'Monitoring sessions were not revoked.';
  end if;
  if has_function_privilege('anon','public.student_change_password(character varying,character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.student_change_password(character varying,character varying,character varying)','EXECUTE')
     or has_function_privilege('anon','public.student_change_password_legacy(character varying,character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.student_change_password_legacy(character varying,character varying,character varying)','EXECUTE') then
    raise exception 'Legacy password RPC remains executable by browser roles.';
  end if;
  if not has_function_privilege('anon','public.student_change_password(text,text,text)','EXECUTE')
     or not has_function_privilege('authenticated','public.student_change_password(text,text,text)','EXECUTE') then
    raise exception 'Session-bound password RPC is not executable by browser roles.';
  end if;
end
$tests$;

select 'student_password_session_guard_test: PASS' as result;
