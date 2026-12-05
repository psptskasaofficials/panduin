-- PANDU TKA V1.1 competency mapping foundation
-- Additive only: existing V1 tables, rows, RPCs, and Edge Functions are not modified.
-- The four tables are intentionally inaccessible to anon/authenticated until
-- reviewed application endpoints and policies are implemented.

create table if not exists public.tka_framework_versions (
  id uuid primary key default gen_random_uuid(),
  jenjang text not null check (jenjang in ('SD','SMP','SMA','SMK','MA','MAK')),
  mapel text not null,
  version_label text not null,
  source_name text not null,
  source_url text,
  source_document_date date,
  status text not null default 'draft' check (status in ('draft','verified','superseded')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (jenjang, mapel, version_label)
);

create table if not exists public.tka_competency_nodes (
  id uuid primary key default gen_random_uuid(),
  framework_version_id uuid not null references public.tka_framework_versions(id) on delete restrict,
  parent_id uuid references public.tka_competency_nodes(id) on delete restrict,
  node_type text not null check (node_type in ('elemen','subelemen','kompetensi','subkompetensi','indikator','level_kognitif')),
  code text not null,
  label text not null,
  description text,
  source_page text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (framework_version_id, code)
);

create table if not exists public.tka_question_competency_mappings (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.question_bank(id) on delete restrict,
  competency_node_id uuid not null references public.tka_competency_nodes(id) on delete restrict,
  mapping_role text not null default 'primary' check (mapping_role in ('primary','secondary')),
  mapping_status text not null default 'proposed' check (mapping_status in ('proposed','in_review','approved','rejected')),
  confidence numeric(4,3) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  rationale text,
  evidence_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (question_id, competency_node_id)
);

create unique index if not exists tka_question_one_approved_primary_mapping
  on public.tka_question_competency_mappings(question_id)
  where mapping_role = 'primary' and mapping_status = 'approved';

create index if not exists tka_competency_nodes_parent_idx
  on public.tka_competency_nodes(framework_version_id, parent_id, sort_order);

create index if not exists tka_question_mappings_question_idx
  on public.tka_question_competency_mappings(question_id, mapping_status);

create index if not exists tka_question_mappings_competency_idx
  on public.tka_question_competency_mappings(competency_node_id, mapping_status);

create table if not exists public.tka_mapping_review_events (
  id uuid primary key default gen_random_uuid(),
  mapping_id uuid not null references public.tka_question_competency_mappings(id) on delete restrict,
  previous_status text check (previous_status is null or previous_status in ('proposed','in_review','approved','rejected')),
  new_status text not null check (new_status in ('proposed','in_review','approved','rejected')),
  reviewer_ref text,
  review_note text,
  created_at timestamptz not null default now()
);

create index if not exists tka_mapping_review_events_mapping_idx
  on public.tka_mapping_review_events(mapping_id, created_at desc);

alter table public.tka_framework_versions enable row level security;
alter table public.tka_competency_nodes enable row level security;
alter table public.tka_question_competency_mappings enable row level security;
alter table public.tka_mapping_review_events enable row level security;

revoke all on table public.tka_framework_versions from public, anon, authenticated;
revoke all on table public.tka_competency_nodes from public, anon, authenticated;
revoke all on table public.tka_question_competency_mappings from public, anon, authenticated;
revoke all on table public.tka_mapping_review_events from public, anon, authenticated;

grant all on table public.tka_framework_versions to service_role;
grant all on table public.tka_competency_nodes to service_role;
grant all on table public.tka_question_competency_mappings to service_role;
grant all on table public.tka_mapping_review_events to service_role;

comment on table public.tka_framework_versions is 'V1.1: versioned official TKA framework references; additive and isolated from V1 tables.';
comment on table public.tka_competency_nodes is 'V1.1: hierarchical competency taxonomy nodes sourced from verified framework versions.';
comment on table public.tka_question_competency_mappings is 'V1.1: proposed/reviewed mapping of existing question_bank rows to competency nodes; does not modify question_bank.';
comment on table public.tka_mapping_review_events is 'V1.1: append-only review history for question competency mapping decisions.';
