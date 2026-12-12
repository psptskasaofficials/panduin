-- Separate official TKA cognitive classification from competency mapping and student mastery.
-- This migration is intentionally staged only; do not apply to hosted Supabase without approval.

create table if not exists public.tka_question_cognitive_classifications (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null unique references public.question_bank(id) on delete restrict,
  framework_version_id uuid not null references public.tka_framework_versions(id) on delete restrict,
  official_cognitive_node_id uuid not null references public.tka_competency_nodes(id) on delete restrict,
  classification_status text not null default 'proposed'
    check (classification_status in ('proposed', 'approved', 'rejected')),
  rationale text not null,
  evidence_note text not null,
  reviewer_ref text,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Existing V1.1 data may contain multiple historical primary rows; do not add a uniqueness constraint here.

create index if not exists idx_tka_question_cognitive_classifications_status
  on public.tka_question_cognitive_classifications(classification_status, created_at);

create table if not exists public.tka_question_cognitive_classification_events (
  id uuid primary key default gen_random_uuid(),
  classification_id uuid not null references public.tka_question_cognitive_classifications(id) on delete restrict,
  previous_status text check (previous_status is null or previous_status in ('proposed', 'approved', 'rejected')),
  new_status text not null check (new_status in ('proposed', 'approved', 'rejected')),
  reviewer_ref text not null,
  review_note text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_tka_question_cognitive_classification_events_classification
  on public.tka_question_cognitive_classification_events(classification_id, created_at);

alter table public.tka_question_cognitive_classifications enable row level security;
alter table public.tka_question_cognitive_classifications force row level security;
alter table public.tka_question_cognitive_classification_events enable row level security;
alter table public.tka_question_cognitive_classification_events force row level security;

revoke all on public.tka_question_cognitive_classifications from anon, authenticated;
revoke all on public.tka_question_cognitive_classification_events from anon, authenticated;
grant select, insert, update on public.tka_question_cognitive_classifications to service_role;
grant select, insert on public.tka_question_cognitive_classification_events to service_role;

create or replace function public.tka_validate_question_cognitive_classification()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  q record;
  f record;
  n record;
  gate_status text;
  approved_primary_count integer;
begin
  select id, jenjang, mapel, is_active, is_official_exam, school_id
    into q from public.question_bank where id = new.question_id;
  if not found or q.is_active is distinct from true or q.is_official_exam is distinct from true
     or q.school_id is not null or upper(q.jenjang) not in ('SD', 'SMP')
     or q.mapel not in ('Bahasa Indonesia', 'Matematika') then
    raise exception 'Question is outside active official SD/SMP TKA scope';
  end if;

  select id, jenjang, mapel, status into f
    from public.tka_framework_versions where id = new.framework_version_id;
  if not found or f.status <> 'verified'
     or f.jenjang <> upper(q.jenjang) or f.mapel <> q.mapel then
    raise exception 'Cognitive classification framework does not match the official question';
  end if;

  select id, framework_version_id, node_type into n
    from public.tka_competency_nodes where id = new.official_cognitive_node_id;
  if not found or n.framework_version_id <> f.id then
    raise exception 'Selected node is not part of the verified framework';
  end if;
  if (q.mapel = 'Matematika' and n.node_type <> 'level_kognitif')
     or (q.mapel = 'Bahasa Indonesia' and n.node_type <> 'kompetensi') then
    raise exception 'Selected official classification node does not match the subject framework';
  end if;

  if new.classification_status = 'approved' then
    select review_status into gate_status from public.tka_v1_1_question_release_gate
      where question_id = new.question_id;
    select count(*) into approved_primary_count from public.tka_question_competency_mappings
      where question_id = new.question_id and mapping_role = 'primary' and mapping_status = 'approved';
    if gate_status <> 'content_pass' or approved_primary_count <> 1 then
      raise exception 'Cognitive classification approval requires content_pass and one approved primary competency mapping';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_tka_validate_question_cognitive_classification
  on public.tka_question_cognitive_classifications;
create trigger trg_tka_validate_question_cognitive_classification
before insert or update on public.tka_question_cognitive_classifications
for each row execute function public.tka_validate_question_cognitive_classification();

create or replace function public.tka_log_question_cognitive_classification_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.tka_question_cognitive_classification_events
      (classification_id, previous_status, new_status, reviewer_ref, review_note)
    values (new.id, null, new.classification_status,
      coalesce(new.reviewer_ref, 'system'), coalesce(new.review_note, 'Usulan klasifikasi kognitif dibuat.'));
    return new;
  end if;

  if new.classification_status is distinct from old.classification_status
     or new.official_cognitive_node_id is distinct from old.official_cognitive_node_id
     or new.rationale is distinct from old.rationale
     or new.evidence_note is distinct from old.evidence_note then
    insert into public.tka_question_cognitive_classification_events
      (classification_id, previous_status, new_status, reviewer_ref, review_note)
    values (new.id, old.classification_status, new.classification_status,
      coalesce(new.reviewer_ref, 'system'), coalesce(new.review_note, 'Klasifikasi kognitif diperbarui.'));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tka_log_question_cognitive_classification_event
  on public.tka_question_cognitive_classifications;
create trigger trg_tka_log_question_cognitive_classification_event
after insert or update on public.tka_question_cognitive_classifications
for each row execute function public.tka_log_question_cognitive_classification_event();

create or replace function public.tka_prevent_cognitive_classification_event_mutation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  raise exception 'Cognitive classification audit events are immutable';
end;
$$;

drop trigger if exists trg_tka_prevent_cognitive_classification_event_mutation
  on public.tka_question_cognitive_classification_events;
create trigger trg_tka_prevent_cognitive_classification_event_mutation
before update or delete on public.tka_question_cognitive_classification_events
for each row execute function public.tka_prevent_cognitive_classification_event_mutation();

revoke all on function public.tka_validate_question_cognitive_classification() from public, anon, authenticated;
revoke all on function public.tka_log_question_cognitive_classification_event() from public, anon, authenticated;
revoke all on function public.tka_prevent_cognitive_classification_event_mutation() from public, anon, authenticated;
