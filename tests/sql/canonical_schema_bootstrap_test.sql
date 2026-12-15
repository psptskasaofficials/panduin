-- Clean-room PostgreSQL 17 replay test for the canonical schema-only bootstrap.
-- This disposable database supplies only the minimal Supabase auth/extension contracts
-- referenced by the schema. It contains no production or personal data.

do $roles$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then execute 'create role anon nologin'; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then execute 'create role authenticated nologin'; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then execute 'create role service_role nologin'; end if;
end
$roles$;

create schema auth;
create schema extensions;
create extension pgcrypto with schema extensions;
create extension "uuid-ossp" with schema extensions;

create table auth.users (id uuid primary key);
create function auth.uid()
returns uuid
language sql
stable
as $function$ select null::uuid $function$;

\ir ../../supabase/schema.sql

do $assertions$
declare
  v_table_count integer;
  v_function_count integer;
  v_policy_count integer;
  v_rls_count integer;
  v_force_rls_count integer;
  v_nonempty_tables integer := 0;
  v_bad_browser_table_grants integer;
  v_table record;
  v_has_rows boolean;
begin
  select count(*) into v_table_count
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r';

  select count(*) into v_function_count
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public';

  select count(*) into v_policy_count
  from pg_policy p join pg_class c on c.oid=p.polrelid
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public';

  select count(*) into v_rls_count
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r' and c.relrowsecurity;

  select count(*) into v_force_rls_count
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r' and c.relforcerowsecurity;

  if v_table_count <> 45 then raise exception 'Expected 45 public tables, found %',v_table_count; end if;
  if v_function_count <> 144 then raise exception 'Expected 144 public functions, found %',v_function_count; end if;
  if v_policy_count <> 7 then raise exception 'Expected 7 public policies, found %',v_policy_count; end if;
  if v_rls_count <> 28 then raise exception 'Expected 28 RLS-enabled tables, found %',v_rls_count; end if;
  if v_force_rls_count <> 10 then raise exception 'Expected 10 FORCE RLS tables, found %',v_force_rls_count; end if;

  -- The canonical snapshot is schema-only: all public tables must start empty.
  for v_table in
    select schemaname, tablename from pg_tables where schemaname='public'
  loop
    execute format('select exists (select 1 from %I.%I limit 1)',v_table.schemaname,v_table.tablename)
      into v_has_rows;
    if v_has_rows then
      v_nonempty_tables := v_nonempty_tables + 1;
    end if;
  end loop;
  if v_nonempty_tables > 0 then
    raise exception 'Canonical schema bootstrap unexpectedly contains table rows in % table(s).',v_nonempty_tables;
  end if;

  -- No broad direct table grants to browser roles; one narrow published column is intentional.
  select count(*) into v_bad_browser_table_grants
  from information_schema.table_privileges
  where table_schema='public'
    and grantee in ('anon','authenticated')
    and privilege_type in ('SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER')
    and table_name <> 'landing_editor_packages';
  if v_bad_browser_table_grants > 0 then
    raise exception 'Unexpected direct table privileges granted to anon/authenticated.';
  end if;

  if not has_column_privilege('anon','public.landing_editor_packages','published_packages','SELECT')
     or not has_column_privilege('authenticated','public.landing_editor_packages','published_packages','SELECT') then
    raise exception 'Expected published_packages column read grant is missing.';
  end if;

  if has_function_privilege('anon','public.student_change_password(character varying,character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.student_change_password(character varying,character varying,character varying)','EXECUTE') then
    raise exception 'Legacy NISN-only password-change RPC is browser-callable.';
  end if;

  if not has_function_privilege('anon','public.staff_login_with_pin(character varying,character varying)','EXECUTE')
     or not has_function_privilege('anon','public.staff_validate_monitoring_session(text)','EXECUTE')
     or not has_function_privilege('anon','public.curator_manage_practice_schedule(text,character varying,uuid,character varying,character varying,character varying,integer,integer,date,date,character varying,boolean)','EXECUTE')
     or not has_function_privilege('anon','public.curator_logout(text)','EXECUTE') then
    raise exception 'Required browser session RPC EXECUTE grants are missing.';
  end if;

  if not has_table_privilege('service_role','public.question_bank','SELECT') then
    raise exception 'service_role table access is missing.';
  end if;
end
$assertions$;

select 'canonical_schema_bootstrap_test: PASS' as result;
