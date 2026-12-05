-- PANDU TKA V1.1 — enforce review history for competency mappings.
-- Additive: no question-bank or student-result data is changed.

alter table public.tka_question_competency_mappings
  add column if not exists reviewer_ref text,
  add column if not exists review_note text;

create or replace function public.tka_log_mapping_review_event()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  if tg_op = 'INSERT' then
    insert into public.tka_mapping_review_events
      (mapping_id, previous_status, new_status, reviewer_ref, review_note)
    values
      (new.id, null, new.mapping_status, new.reviewer_ref,
       coalesce(new.review_note, 'Initial proposal recorded; not approved.'));
    return new;
  end if;

  if old.mapping_status is distinct from new.mapping_status then
    insert into public.tka_mapping_review_events
      (mapping_id, previous_status, new_status, reviewer_ref, review_note)
    values
      (new.id, old.mapping_status, new.mapping_status, new.reviewer_ref,
       coalesce(new.review_note, 'Status transition recorded.'));
  end if;

  return new;
end;
$function$;

drop trigger if exists trg_tka_log_mapping_review_event
  on public.tka_question_competency_mappings;

create trigger trg_tka_log_mapping_review_event
after insert or update of mapping_status
on public.tka_question_competency_mappings
for each row execute function public.tka_log_mapping_review_event();

create or replace function public.tka_prevent_review_event_mutation()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  raise exception 'Review events are immutable; record a new event instead.';
end;
$function$;

drop trigger if exists trg_tka_review_events_immutable
  on public.tka_mapping_review_events;

create trigger trg_tka_review_events_immutable
before update or delete
on public.tka_mapping_review_events
for each row execute function public.tka_prevent_review_event_mutation();

create or replace function public.tka_prevent_mapping_delete()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  raise exception 'Question competency mappings cannot be deleted; change mapping_status instead.';
end;
$function$;

drop trigger if exists trg_tka_mapping_no_delete
  on public.tka_question_competency_mappings;

create trigger trg_tka_mapping_no_delete
before delete
on public.tka_question_competency_mappings
for each row execute function public.tka_prevent_mapping_delete();

-- Backfill one initial proposal event for mappings created before the trigger existed.
insert into public.tka_mapping_review_events
  (mapping_id, previous_status, new_status, reviewer_ref, review_note)
select m.id, null, m.mapping_status, 'system:initial-proposal',
       'Initial proposal imported from V1.1 audit batch; requires human review and is not approved.'
from public.tka_question_competency_mappings m
where not exists (
  select 1 from public.tka_mapping_review_events e
  where e.mapping_id=m.id and e.previous_status is null
);

revoke all on function public.tka_log_mapping_review_event() from public, anon, authenticated;
revoke all on function public.tka_prevent_review_event_mutation() from public, anon, authenticated;
revoke all on function public.tka_prevent_mapping_delete() from public, anon, authenticated;
grant execute on function public.tka_log_mapping_review_event() to service_role;
grant execute on function public.tka_prevent_review_event_mutation() to service_role;
grant execute on function public.tka_prevent_mapping_delete() to service_role;
