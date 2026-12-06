-- PANDU TKA V1.1: only an active Admin Dinas may approve a primary mapping.
-- Additive guard. Does not alter V1 RPCs, questions, answers, or student history.

create or replace function public.tka_enforce_admin_mapping_approval()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $function$
declare
  v_admin_id uuid;
  v_valid_admin boolean := false;
  v_valid_mapping boolean := false;
begin
  if new.mapping_status <> 'approved' or old.mapping_status is not distinct from new.mapping_status then
    return new;
  end if;

  if old.mapping_status <> 'proposed'
     or coalesce(new.mapping_role, '') <> 'primary'
     or coalesce(new.reviewer_ref, '') !~ '^admin:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  then
    raise exception 'Only an Admin Dinas can approve a proposed primary mapping.';
  end if;

  v_admin_id := substring(new.reviewer_ref from 7)::uuid;
  select exists (
    select 1 from public.staff_accounts s
    where s.id = v_admin_id and s.role = 'super_admin' and s.is_active = true
  ) into v_valid_admin;

  if not v_valid_admin then
    raise exception 'The approving Admin Dinas account is not active or valid.';
  end if;

  select exists (
    select 1
    from public.question_bank q
    join public.tka_v1_1_question_release_gate g on g.question_id = q.id
    join public.tka_competency_nodes n on n.id = new.competency_node_id
    join public.tka_framework_versions f on f.id = n.framework_version_id
    where q.id = new.question_id
      and q.is_active = true
      and upper(q.jenjang) in ('SD', 'SMP')
      and q.mapel in ('Bahasa Indonesia', 'Matematika')
      and g.review_status = 'content_pass'
      and n.node_type in ('subkompetensi', 'subelemen')
      and f.status = 'verified'
      and f.jenjang = upper(q.jenjang)
      and f.mapel = q.mapel
  ) into v_valid_mapping;

  if not v_valid_mapping then
    raise exception 'Mapping cannot be approved until the active question, content gate, and verified framework all match.';
  end if;

  return new;
end;
$function$;

drop trigger if exists trg_tka_enforce_admin_mapping_approval
  on public.tka_question_competency_mappings;

create trigger trg_tka_enforce_admin_mapping_approval
before update of mapping_status
on public.tka_question_competency_mappings
for each row
execute function public.tka_enforce_admin_mapping_approval();

revoke all on function public.tka_enforce_admin_mapping_approval() from public, anon, authenticated;
grant execute on function public.tka_enforce_admin_mapping_approval() to service_role;
