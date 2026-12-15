\set ON_ERROR_STOP on

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.student_login_attempts (
  nisn_hash bytea primary key,
  attempt_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
create table public.schools (id uuid primary key, is_active boolean);
create table public.students (id uuid primary key, nisn text, school_id uuid references public.schools(id));
create function public.student_login_and_profile_legacy(varchar, varchar)
returns jsonb language sql as $$
  select jsonb_build_object('success', true, 'student', jsonb_build_object('nisn', $1))
$$;

\ir ../../docs/v1.1/student-login-no-token-and-school-active-draft.sql

insert into public.schools values
 ('10000000-0000-4000-8000-000000000001', true),
 ('10000000-0000-4000-8000-000000000002', false),
 ('10000000-0000-4000-8000-000000000003', null);
insert into public.students values
 ('20000000-0000-4000-8000-000000000001', '1234567890', '10000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000002', '1234567891', '10000000-0000-4000-8000-000000000002'),
 ('20000000-0000-4000-8000-000000000003', '1234567892', '10000000-0000-4000-8000-000000000003');

do $$
declare
  v jsonb;
begin
  v := public.student_login_and_profile('1234567890', 'password');
  if v->>'success' <> 'true' then raise exception 'Active school should allow login'; end if;
  if v ? 'student_session_token' or v ? 'session_token' then
    raise exception 'Normal login must not issue a student test-session token';
  end if;

  v := public.student_login_and_profile('1234567891', 'password');
  if v->>'success' <> 'false' then raise exception 'Inactive school must block login'; end if;

  v := public.student_login_and_profile('1234567892', 'password');
  if v->>'success' <> 'false' then raise exception 'NULL school active status must block login'; end if;
end $$;

select 'Student login active-school and no-login-token tests passed' as result;
