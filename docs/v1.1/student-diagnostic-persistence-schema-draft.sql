-- V1.1 student diagnostic persistence foundation.
-- DRAFT ONLY: apply only after a dedicated V1.1 database environment is confirmed.
-- Do not apply to the shared/production Supabase project.

begin;

-- The existing V1 login/session function body remains unchanged.
-- Only the isolated V1.1 server function may resolve the opaque student token.
revoke all on function public.student_session_student_id(text) from public, anon, authenticated;
grant execute on function public.student_session_student_id(text) to service_role;

create table public.tka_v1_1_student_assessment_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id),
  school_id uuid not null references public.schools(id),
  jenjang text not null check (jenjang in ('SD', 'SMP')),
  mapel text not null check (mapel in ('Bahasa Indonesia', 'Matematika')),
  framework_version_id uuid not null references public.tka_framework_versions(id),
  status text not null default 'in_progress'
    check (status in ('in_progress', 'submitted', 'expired', 'cancelled')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expires_at > started_at),
  check ((status = 'submitted') = (submitted_at is not null))
);

create unique index tka_v11_one_open_session_per_student_subject
  on public.tka_v1_1_student_assessment_sessions(student_id, mapel)
  where status = 'in_progress';

create index tka_v11_sessions_school_recent
  on public.tka_v1_1_student_assessment_sessions(school_id, created_at desc);

create table public.tka_v1_1_student_assessment_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.tka_v1_1_student_assessment_sessions(id) on delete cascade,
  question_id uuid not null references public.question_bank(id),
  mapping_id uuid not null references public.tka_question_competency_mappings(id),
  competency_node_id uuid not null references public.tka_competency_nodes(id),
  position smallint not null check (position between 1 and 60),
  question_payload jsonb not null,
  answer_key jsonb not null,
  created_at timestamptz not null default now(),
  unique (session_id, position),
  unique (session_id, question_id)
);

create table public.tka_v1_1_student_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.tka_v1_1_student_assessment_sessions(id) on delete cascade,
  assessment_item_id uuid not null references public.tka_v1_1_student_assessment_items(id),
  answer_payload jsonb,
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, assessment_item_id)
);

create table public.tka_v1_1_diagnostic_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.tka_v1_1_student_assessment_sessions(id),
  student_id uuid not null references public.students(id),
  school_id uuid not null references public.schools(id),
  jenjang text not null check (jenjang in ('SD', 'SMP')),
  mapel text not null check (mapel in ('Bahasa Indonesia', 'Matematika')),
  eligible_evidence integer not null default 0 check (eligible_evidence >= 0),
  is_preliminary boolean not null default true,
  result_payload jsonb not null,
  created_at timestamptz not null default now()
);

create index tka_v11_results_student_recent
  on public.tka_v1_1_diagnostic_results(student_id, created_at desc);
create index tka_v11_results_school_recent
  on public.tka_v1_1_diagnostic_results(school_id, created_at desc);

create table public.tka_v1_1_diagnostic_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.tka_v1_1_student_assessment_sessions(id),
  student_id uuid references public.students(id),
  event_type text not null check (event_type in (
    'session_started', 'response_saved', 'session_submitted',
    'session_expired', 'result_created', 'session_cancelled'
  )),
  event_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- All V1.1 student records are server-only. No browser role gets table access.
do $$
declare
  t text;
begin
  foreach t in array array[
    'tka_v1_1_student_assessment_sessions',
    'tka_v1_1_student_assessment_items',
    'tka_v1_1_student_responses',
    'tka_v1_1_diagnostic_results',
    'tka_v1_1_diagnostic_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to service_role', t);
    execute format(
      'create policy %I on public.%I for all to service_role using (true) with check (true)',
      t || '_service_role_only', t
    );
  end loop;
end $$;

-- Audit events are append-only even for the server API role.
revoke update, delete on table public.tka_v1_1_diagnostic_events from service_role;
grant select, insert on table public.tka_v1_1_diagnostic_events to service_role;

commit;
