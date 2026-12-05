-- PANDU TKA V1.1 isolated AI draft persistence.
-- Additive only: does not alter legacy curator RPCs or question-bank tables.

-- Composite uniqueness required by the provenance foreign keys.
create unique index if not exists tka_competency_nodes_framework_id_uidx
  on public.tka_competency_nodes(framework_version_id, id);

create table if not exists public.tka_ai_question_drafts (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  created_by_session_id uuid not null references public.curator_auth_sessions(id) on delete restrict,
  framework_version_id uuid not null references public.tka_framework_versions(id) on delete restrict,
  competency_node_id uuid not null references public.tka_competency_nodes(id) on delete restrict,
  cognitive_level_node_id uuid references public.tka_competency_nodes(id) on delete restrict,
  jenjang text not null check (jenjang in ('SD','SMP','SMA','SMK','MA','MAK')),
  mapel text not null,
  target_mastery_level text not null check (target_mastery_level in ('intervensi','level_0','level_1_2','cakap','mahir')),
  question_type text not null check (question_type in ('pg_tunggal','pgk_mcma','pgk_kategori')),
  question_payload jsonb not null check (jsonb_typeof(question_payload) = 'object'),
  evaluation_payload jsonb,
  generator_metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(generator_metadata) = 'object'),
  status text not null default 'generated_unreviewed'
    check (status in ('generated_unreviewed','in_review','revision_requested','approved','rejected')),
  reviewer_session_id uuid references public.curator_auth_sessions(id) on delete restrict,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz,
  constraint tka_ai_draft_framework_node_fk
    foreign key (framework_version_id, competency_node_id)
    references public.tka_competency_nodes(framework_version_id, id)
    deferrable initially immediate,
  constraint tka_ai_draft_cognitive_node_fk
    foreign key (framework_version_id, cognitive_level_node_id)
    references public.tka_competency_nodes(framework_version_id, id)
    deferrable initially immediate
);

create index if not exists tka_ai_question_drafts_school_status_idx
  on public.tka_ai_question_drafts(school_id, status, created_at desc);

create table if not exists public.tka_ai_question_draft_events (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.tka_ai_question_drafts(id) on delete restrict,
  school_id uuid not null references public.schools(id) on delete restrict,
  actor_session_id uuid not null references public.curator_auth_sessions(id) on delete restrict,
  event_type text not null check (event_type in ('generated','review_status_changed')),
  previous_status text,
  new_status text not null check (new_status in ('generated_unreviewed','in_review','revision_requested','approved','rejected')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists tka_ai_question_draft_events_draft_idx
  on public.tka_ai_question_draft_events(draft_id, created_at);

alter table public.tka_ai_question_drafts enable row level security;
alter table public.tka_ai_question_drafts force row level security;
alter table public.tka_ai_question_draft_events enable row level security;
alter table public.tka_ai_question_draft_events force row level security;

revoke all on public.tka_ai_question_drafts from anon, authenticated;
revoke all on public.tka_ai_question_draft_events from anon, authenticated;
grant select on public.curator_auth_sessions to service_role;
-- The Edge Function uses service_role only to resolve the already-validated curator session ID.
revoke all on public.tka_ai_question_drafts from anon, authenticated;
revoke all on public.tka_ai_question_draft_events from anon, authenticated;
grant select, insert, update on public.tka_ai_question_drafts to service_role;
revoke delete, truncate on public.tka_ai_question_drafts from service_role;
grant select, insert on public.tka_ai_question_draft_events to service_role;
revoke update, delete, truncate on public.tka_ai_question_draft_events from service_role;

create or replace function public.tka_ai_draft_guard_and_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.curator_auth_sessions%rowtype;
  v_framework public.tka_framework_versions%rowtype;
  v_node public.tka_competency_nodes%rowtype;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'generated_unreviewed' or new.reviewer_session_id is not null
       or new.review_note is not null or new.reviewed_at is not null then
      raise exception 'Draf AI wajib dimulai sebagai generated_unreviewed tanpa reviewer';
    end if;

    select * into v_session from public.curator_auth_sessions
      where id = new.created_by_session_id and school_id = new.school_id
        and revoked_at is null and expires_at > now();
    if not found then raise exception 'Sesi pembuat tidak aktif atau sekolah tidak cocok'; end if;

    select * into v_framework from public.tka_framework_versions
      where id = new.framework_version_id and status = 'verified'
        and jenjang = new.jenjang and mapel = new.mapel;
    if not found then raise exception 'Kerangka belum verified atau tidak cocok'; end if;

    select * into v_node from public.tka_competency_nodes
      where id = new.competency_node_id and framework_version_id = new.framework_version_id
        and node_type in ('subkompetensi','subelemen');
    if not found then raise exception 'Node kompetensi tidak valid'; end if;

    if new.cognitive_level_node_id is not null and not exists (
      select 1 from public.tka_competency_nodes
      where id = new.cognitive_level_node_id and framework_version_id = new.framework_version_id
        and node_type = 'level_kognitif'
    ) then raise exception 'Node level kognitif tidak valid'; end if;

    return new;
  elsif tg_op = 'UPDATE' then
    if new.id <> old.id or new.school_id <> old.school_id
       or new.created_by_session_id <> old.created_by_session_id
       or new.framework_version_id <> old.framework_version_id
       or new.competency_node_id <> old.competency_node_id
       or new.cognitive_level_node_id is distinct from old.cognitive_level_node_id
       or new.jenjang <> old.jenjang or new.mapel <> old.mapel
       or new.target_mastery_level <> old.target_mastery_level
       or new.question_type <> old.question_type
       or new.question_payload <> old.question_payload
       or new.evaluation_payload is distinct from old.evaluation_payload
       or new.generator_metadata <> old.generator_metadata
       or new.created_at <> old.created_at then
      raise exception 'Konten dan provenance draf bersifat immutable';
    end if;

    if new.status = old.status then
      raise exception 'Perubahan hanya diperbolehkan untuk transisi status review';
    end if;

    if not (
      (old.status = 'generated_unreviewed' and new.status in ('in_review','revision_requested','rejected')) or
      (old.status = 'in_review' and new.status in ('approved','revision_requested','rejected')) or
      (old.status = 'revision_requested' and new.status in ('in_review','rejected'))
    ) then raise exception 'Transisi status review tidak diizinkan'; end if;

    if new.reviewer_session_id is null or length(trim(coalesce(new.review_note,''))) < 8 then
      raise exception 'Review manusia wajib memiliki sesi reviewer dan catatan minimal 8 karakter';
    end if;

    select * into v_session from public.curator_auth_sessions
      where id = new.reviewer_session_id and school_id = new.school_id
        and revoked_at is null and expires_at > now();
    if not found then raise exception 'Sesi reviewer tidak aktif atau sekolah tidak cocok'; end if;

    new.reviewed_at := now();
    new.updated_at := now();
    insert into public.tka_ai_question_draft_events
      (draft_id, school_id, actor_session_id, event_type, previous_status, new_status, note)
    values (new.id, new.school_id, new.reviewer_session_id, 'review_status_changed',
      old.status, new.status, new.review_note);
    return new;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_tka_ai_draft_guard_and_audit on public.tka_ai_question_drafts;
create trigger trg_tka_ai_draft_guard_and_audit
before insert or update on public.tka_ai_question_drafts
for each row execute function public.tka_ai_draft_guard_and_audit();

create or replace function public.tka_ai_draft_created_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.tka_ai_question_draft_events
    (draft_id, school_id, actor_session_id, event_type, previous_status, new_status, note)
  values (new.id, new.school_id, new.created_by_session_id, 'generated', null,
    'generated_unreviewed', 'Draf AI disimpan; belum ditinjau manusia.');
  return new;
end;
$$;

drop trigger if exists trg_tka_ai_draft_created_event on public.tka_ai_question_drafts;
create trigger trg_tka_ai_draft_created_event
after insert on public.tka_ai_question_drafts
for each row execute function public.tka_ai_draft_created_event();

create or replace function public.tka_ai_draft_events_immutable()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  raise exception 'Event audit draf AI bersifat append-only';
end;
$$;

revoke execute on function public.tka_ai_draft_guard_and_audit() from public, anon, authenticated;
revoke execute on function public.tka_ai_draft_created_event() from public, anon, authenticated;
revoke execute on function public.tka_ai_draft_events_immutable() from public, anon, authenticated;

drop trigger if exists trg_tka_ai_draft_events_immutable on public.tka_ai_question_draft_events;
create trigger trg_tka_ai_draft_events_immutable
before update or delete on public.tka_ai_question_draft_events
for each row execute function public.tka_ai_draft_events_immutable();

drop trigger if exists trg_tka_ai_draft_no_delete on public.tka_ai_question_drafts;
create trigger trg_tka_ai_draft_no_delete
before delete on public.tka_ai_question_drafts
for each row execute function public.tka_ai_draft_events_immutable();

comment on table public.tka_ai_question_drafts is
  'Isolated PANDU TKA V1.1 AI drafts. Never a practice or official exam bank.';
comment on table public.tka_ai_question_draft_events is
  'Append-only human review audit trail for isolated V1.1 AI drafts.';
