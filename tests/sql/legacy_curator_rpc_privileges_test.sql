\set ON_ERROR_STOP on

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then execute 'create role anon'; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'create role authenticated'; end if;
end
$$;

-- Minimal function fixtures: this test verifies ACL hardening only, not
-- production function semantics or the missing schema baseline.
create or replace function public.curator_get_workspace(character varying)
returns jsonb language sql security definer as $$ select '{}'::jsonb $$;

create or replace function public.curator_login_by_npsn(character varying, character varying)
returns jsonb language sql security definer as $$ select '{}'::jsonb $$;


create or replace function public.curator_login_by_npsn(character varying, text, character varying)
returns jsonb language sql security definer as $$ select '{}'::jsonb $$;

create or replace function public.curator_submit_draft(
  character varying, uuid, character varying, character varying, character varying,
  character varying, character varying, character varying, character varying,
  character varying, character varying, text, character varying, jsonb, text,
  jsonb, jsonb, text, text, uuid, integer, jsonb, integer, character varying, jsonb
) returns jsonb language sql security definer as $$ select '{}'::jsonb $$;

create or replace function public.curator_manage_practice_schedule(
  character varying, character varying, uuid, character varying, character varying,
  character varying, integer, integer, date, date, character varying, boolean
) returns jsonb language sql security definer as $$ select '{}'::jsonb $$;

grant execute on function public.curator_get_workspace(character varying) to anon, authenticated;
grant execute on function public.curator_login_by_npsn(character varying, character varying) to anon, authenticated;

grant execute on function public.curator_login_by_npsn(character varying, text, character varying) to anon, authenticated;
grant execute on function public.curator_submit_draft(
  character varying, uuid, character varying, character varying, character varying,
  character varying, character varying, character varying, character varying,
  character varying, character varying, text, character varying, jsonb, text,
  jsonb, jsonb, text, text, uuid, integer, jsonb, integer, character varying, jsonb
) to anon, authenticated;

grant execute on function public.curator_manage_practice_schedule(
  character varying, character varying, uuid, character varying, character varying,
  character varying, integer, integer, date, date, character varying, boolean
) to anon, authenticated;

\ir ../../supabase/migrations/20261207042837_revoke_legacy_npsn_curator_rpc.sql

do $$
begin
  if has_function_privilege('anon', 'public.curator_get_workspace(character varying)', 'execute')
     or has_function_privilege('authenticated', 'public.curator_get_workspace(character varying)', 'execute') then
    raise exception 'Legacy NPSN-only curator_get_workspace must not be executable by browser roles';
  end if;

  if has_function_privilege('anon', 'public.curator_login_by_npsn(character varying, character varying)', 'execute')
     or has_function_privilege('authenticated', 'public.curator_login_by_npsn(character varying, character varying)', 'execute') then
    raise exception 'Legacy NPSN-only curator_login_by_npsn must not be executable by browser roles';
  end if;

  if has_function_privilege('anon', 'public.curator_manage_practice_schedule(character varying, character varying, uuid, character varying, character varying, character varying, integer, integer, date, date, character varying, boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.curator_manage_practice_schedule(character varying, character varying, uuid, character varying, character varying, character varying, integer, integer, date, date, character varying, boolean)', 'execute') then
    raise exception 'Legacy NPSN-only curator_manage_practice_schedule must not be executable by browser roles';
  end if;

  if has_function_privilege('anon', 'public.curator_login_by_npsn(character varying, text, character varying)', 'execute')
     or has_function_privilege('authenticated', 'public.curator_login_by_npsn(character varying, text, character varying)', 'execute') then
    raise exception 'Legacy NPSN + NIP curator_login_by_npsn must not be executable by browser roles';
  end if;

  if has_function_privilege('anon', 'public.curator_submit_draft(character varying, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, uuid, integer, jsonb, integer, character varying, jsonb)', 'execute')
     or has_function_privilege('authenticated', 'public.curator_submit_draft(character varying, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, uuid, integer, jsonb, integer, character varying, jsonb)', 'execute') then
    raise exception 'Legacy NPSN-only curator_submit_draft must not be executable by browser roles';
  end if;
end
$$;

select 'legacy curator RPC privilege tests passed' as result;
