-- Premium school-owned question workflow, isolated by school_id.
-- This migration does not alter V1 question banks or legacy curator workflows.

create table if not exists public.school_premium_subscriptions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  plan_code text not null default 'premium' check (plan_code = 'premium'),
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  granted_by_staff_id uuid,
  activation_source text not null default 'admin_manual'
    check (activation_source in ('admin_manual','payment_verified','migration')),
  internal_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'active' and starts_at is not null and (ends_at is null or ends_at > starts_at))
    or status <> 'active'
  )
);

create unique index if not exists school_premium_subscriptions_one_active_idx
  on public.school_premium_subscriptions(school_id)
  where status = 'active';
create index if not exists school_premium_subscriptions_school_status_idx
  on public.school_premium_subscriptions(school_id, status, ends_at);

create table if not exists public.school_premium_questions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  npsn varchar not null,
  created_by_session_id uuid not null references public.curator_auth_sessions(id) on delete restrict,
  author_name text not null default 'Pendidik Sekolah',
  jenjang text not null check (jenjang in ('SD','SMP')),
  mapel text not null check (mapel in ('Bahasa Indonesia','Matematika')),
  question_payload jsonb not null,
  ai_evaluation jsonb not null,
  ai_status text not null default 'reviewed'
    check (ai_status in ('reviewed','needs_revision','not_eligible')),
  school_status text not null default 'pending_school_review'
    check (school_status in ('pending_school_review','school_approved','school_rejected')),
  school_review_session_id uuid references public.curator_auth_sessions(id) on delete restrict,
  school_review_note text,
  school_reviewed_at timestamptz,
  central_status text not null default 'queued'
    check (central_status in ('queued','approved_for_shared_curation','rejected')),
  central_review_staff_id uuid,
  central_review_note text,
  central_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (school_status = 'pending_school_review' or
    (school_review_session_id is not null and school_reviewed_at is not null and length(coalesce(school_review_note,'')) >= 8)),
  check (central_status = 'queued' or
    (central_review_staff_id is not null and central_reviewed_at is not null and length(coalesce(central_review_note,'')) >= 8))
);

create index if not exists school_premium_questions_school_idx
  on public.school_premium_questions(school_id, created_at desc);
create index if not exists school_premium_questions_central_queue_idx
  on public.school_premium_questions(central_status, created_at)
  where central_status = 'queued';

create table if not exists public.school_premium_question_events (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.school_premium_questions(id) on delete restrict,
  school_id uuid not null references public.schools(id) on delete restrict,
  actor_type text not null check (actor_type in ('school','admin','system')),
  actor_session_id uuid references public.curator_auth_sessions(id) on delete restrict,
  actor_staff_id uuid,
  event_type text not null,
  previous_status text,
  new_status text not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists school_premium_question_events_question_idx
  on public.school_premium_question_events(question_id, created_at);

create or replace function public.school_premium_question_events_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Audit event soal Premium bersifat append-only';
end;
$$;

drop trigger if exists trg_school_premium_question_events_immutable
  on public.school_premium_question_events;
create trigger trg_school_premium_question_events_immutable
before update or delete on public.school_premium_question_events
for each row execute function public.school_premium_question_events_immutable();

create or replace function public.school_premium_question_no_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Soal Premium sekolah tidak dapat dihapus melalui operasi biasa';
end;
$$;

drop trigger if exists trg_school_premium_question_no_delete
  on public.school_premium_questions;
create trigger trg_school_premium_question_no_delete
before delete on public.school_premium_questions
for each row execute function public.school_premium_question_no_delete();

alter table public.school_premium_subscriptions enable row level security;
alter table public.school_premium_subscriptions force row level security;
alter table public.school_premium_questions enable row level security;
alter table public.school_premium_questions force row level security;
alter table public.school_premium_question_events enable row level security;
alter table public.school_premium_question_events force row level security;

revoke all on public.school_premium_subscriptions from public, anon, authenticated;
revoke all on public.school_premium_questions from public, anon, authenticated;
revoke all on public.school_premium_question_events from public, anon, authenticated;
grant all on public.school_premium_subscriptions to service_role;
grant all on public.school_premium_questions to service_role;
grant all on public.school_premium_question_events to service_role;

revoke execute on function public.school_premium_question_events_immutable() from public, anon, authenticated;
revoke execute on function public.school_premium_question_no_delete() from public, anon, authenticated;

comment on table public.school_premium_subscriptions is
  'Premium entitlement per school. Active entitlement is required for the isolated school question workflow.';
comment on table public.school_premium_questions is
  'Private Premium questions owned by one school. School approval never publishes to the shared bank.';
comment on table public.school_premium_question_events is
  'Append-only audit history for school and central review decisions.';
