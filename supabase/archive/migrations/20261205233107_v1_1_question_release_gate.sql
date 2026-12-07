-- PANDU TKA V1.1 question release gate
-- Additive and isolated: does not change question_bank, V1 RPCs, or student history.
-- Fail-closed backfill: all active SD/SMP BI/Mathematics questions start pending_review.
-- Only content_pass + verified official framework + approved primary mapping may be released.

create table if not exists public.tka_v1_1_question_release_gate (
  question_id uuid primary key references public.question_bank(id) on delete restrict,
  jenjang text not null check (jenjang in ('SD','SMP')),
  mapel text not null check (mapel in ('Bahasa Indonesia','Matematika')),
  review_status text not null default 'pending_review'
    check (review_status in (
      'pending_review',
      'content_pass',
      'revised_pending_recheck',
      'hold_visual',
      'hold_source',
      'hold_evidence',
      'hold_safety'
    )),
  audit_batch text,
  review_note text,
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tka_v1_1_question_release_gate_status_idx
  on public.tka_v1_1_question_release_gate(review_status, jenjang, mapel);

create table if not exists public.tka_v1_1_question_release_gate_events (
  id bigint generated always as identity primary key,
  question_id uuid not null references public.question_bank(id) on delete restrict,
  previous_status text,
  new_status text not null,
  audit_batch text,
  review_note text,
  actor_ref text,
  created_at timestamptz not null default now()
);

create index if not exists tka_v1_1_question_release_gate_events_question_idx
  on public.tka_v1_1_question_release_gate_events(question_id, created_at desc);

alter table public.tka_v1_1_question_release_gate enable row level security;
alter table public.tka_v1_1_question_release_gate force row level security;
alter table public.tka_v1_1_question_release_gate_events enable row level security;
alter table public.tka_v1_1_question_release_gate_events force row level security;

revoke all on table public.tka_v1_1_question_release_gate from public, anon, authenticated;
revoke all on table public.tka_v1_1_question_release_gate_events from public, anon, authenticated;
grant select, insert, update on table public.tka_v1_1_question_release_gate to service_role;
grant select, insert on table public.tka_v1_1_question_release_gate_events to service_role;
grant usage, select on sequence public.tka_v1_1_question_release_gate_events_id_seq to service_role;

create or replace function public.tka_v1_1_log_question_release_gate_event()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog
as $$
begin
  insert into public.tka_v1_1_question_release_gate_events
    (question_id, previous_status, new_status, audit_batch, review_note, actor_ref)
  values
    (new.question_id, case when tg_op = 'INSERT' then null else old.review_status end,
     new.review_status, new.audit_batch, new.review_note, new.reviewed_by);
  return new;
end;
$$;

revoke all on function public.tka_v1_1_log_question_release_gate_event() from public, anon, authenticated, service_role;

create trigger tka_v1_1_question_release_gate_audit
after insert or update of review_status, audit_batch, review_note, reviewed_by
on public.tka_v1_1_question_release_gate
for each row execute function public.tka_v1_1_log_question_release_gate_event();

insert into public.tka_v1_1_question_release_gate
  (question_id, jenjang, mapel, review_status, review_note)
select q.id, q.jenjang, q.mapel, 'pending_review',
       'Fail-closed registration; item-level audit manifest has not yet been imported.'
from public.question_bank q
where q.is_active is true
  and q.jenjang in ('SD','SMP')
  and q.mapel in ('Bahasa Indonesia','Matematika')
on conflict (question_id) do nothing;

create or replace function public.tka_v1_1_question_is_releasable(p_question_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.question_bank q
    join public.tka_v1_1_question_release_gate g
      on g.question_id = q.id
    join public.tka_question_competency_mappings m
      on m.question_id = q.id
     and m.mapping_role = 'primary'
     and m.mapping_status = 'approved'
    join public.tka_competency_nodes n
      on n.id = m.competency_node_id
    join public.tka_framework_versions f
      on f.id = n.framework_version_id
     and f.status = 'verified'
    where q.id = p_question_id
      and q.is_active is true
      and q.jenjang in ('SD','SMP')
      and q.mapel in ('Bahasa Indonesia','Matematika')
      and g.review_status = 'content_pass'
  );
$$;

revoke all on function public.tka_v1_1_question_is_releasable(uuid) from public, anon, authenticated;
grant execute on function public.tka_v1_1_question_is_releasable(uuid) to service_role;

comment on table public.tka_v1_1_question_release_gate is
  'V1.1-only fail-closed content review gate. Does not alter shared question_bank active status or V1 history.';
comment on table public.tka_v1_1_question_release_gate_events is
  'Append-only event log for V1.1 question release gate status changes.';
comment on function public.tka_v1_1_question_is_releasable(uuid) is
  'True only for active SD/SMP BI/Mathematics questions with content_pass, verified framework, and approved primary mapping.';
