-- Require attributable reviewer notes for every reviewed mapping state.
create or replace function public.tka_log_mapping_review_event()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  if tg_op = 'INSERT' then
    if new.mapping_status <> 'proposed'
       and (nullif(trim(new.reviewer_ref), '') is null or nullif(trim(new.review_note), '') is null) then
      raise exception 'A reviewer reference and review note are required before a mapping can enter a reviewed state.';
    end if;

    insert into public.tka_mapping_review_events
      (mapping_id, previous_status, new_status, reviewer_ref, review_note)
    values
      (new.id, null, new.mapping_status, new.reviewer_ref,
       coalesce(new.review_note, 'Initial proposal recorded; not approved.'));
    return new;
  end if;

  if old.mapping_status is distinct from new.mapping_status then
    if new.mapping_status <> 'proposed'
       and (nullif(trim(new.reviewer_ref), '') is null or nullif(trim(new.review_note), '') is null) then
      raise exception 'A reviewer reference and review note are required before a mapping can enter a reviewed state.';
    end if;

    insert into public.tka_mapping_review_events
      (mapping_id, previous_status, new_status, reviewer_ref, review_note)
    values
      (new.id, old.mapping_status, new.mapping_status, new.reviewer_ref,
       coalesce(new.review_note, 'Status transition recorded.'));
  end if;

  return new;
end;
$function$;
