-- V1.1 content-review audit trail and atomic Admin decision.
create table if not exists public.tka_v1_1_question_review_audit (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.question_bank(id) on delete restrict,
  previous_status text not null,
  new_status text not null check (new_status in (
    'content_pass','revised_pending_recheck','hold_visual','hold_source',
    'hold_evidence','hold_safety'
  )),
  review_note text not null check (length(btrim(review_note)) >= 12),
  reviewer_staff_id uuid not null,
  reviewer_ref text not null,
  created_at timestamptz not null default now()
);

create index if not exists tka_v1_1_question_review_audit_question_created_idx
  on public.tka_v1_1_question_review_audit(question_id, created_at desc);

alter table public.tka_v1_1_question_review_audit enable row level security;
revoke all on public.tka_v1_1_question_review_audit from anon, authenticated;
grant select, insert on public.tka_v1_1_question_review_audit to service_role;

create or replace function public.admin_review_v1_1_question_content(
  p_question_id uuid,
  p_decision text,
  p_review_note text,
  p_reviewer_staff_id uuid
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_gate public.tka_v1_1_question_release_gate%rowtype;
  v_note text := btrim(coalesce(p_review_note, ''));
  v_reviewer_ref text := 'admin:' || p_reviewer_staff_id::text;
begin
  if p_question_id is null or p_reviewer_staff_id is null then
    raise exception 'Identitas soal atau pemeriksa tidak valid';
  end if;
  if p_decision not in (
    'content_pass','revised_pending_recheck','hold_visual',
    'hold_source','hold_evidence','hold_safety'
  ) then
    raise exception 'Keputusan pemeriksaan konten tidak valid';
  end if;
  if length(v_note) < 12 then
    raise exception 'Catatan pemeriksaan minimal 12 karakter';
  end if;

  select * into v_gate
  from public.tka_v1_1_question_release_gate
  where question_id = p_question_id
  for update;

  if not found then
    raise exception 'Gerbang pemeriksaan soal tidak ditemukan';
  end if;

  if not exists (
    select 1 from public.question_bank q
    where q.id = p_question_id
      and q.jenjang = v_gate.jenjang
      and q.mapel = v_gate.mapel
      and q.is_active = true
      and q.is_official_exam = true
      and q.school_id is null
  ) then
    raise exception 'Soal tidak aktif atau di luar bank resmi bersama V1.1';
  end if;

  update public.tka_v1_1_question_release_gate
  set review_status = p_decision,
      review_note = v_note,
      reviewed_at = now(),
      reviewed_by = v_reviewer_ref,
      updated_at = now()
  where question_id = p_question_id;

  insert into public.tka_v1_1_question_review_audit (
    question_id, previous_status, new_status, review_note,
    reviewer_staff_id, reviewer_ref
  ) values (
    p_question_id, v_gate.review_status, p_decision, v_note,
    p_reviewer_staff_id, v_reviewer_ref
  );

  return jsonb_build_object(
    'success', true,
    'question_id', p_question_id,
    'previous_status', v_gate.review_status,
    'review_status', p_decision,
    'reviewed_at', now(),
    'reviewed_by', v_reviewer_ref
  );
end;
$$;

revoke all on function public.admin_review_v1_1_question_content(uuid,text,text,uuid) from public, anon, authenticated;
grant execute on function public.admin_review_v1_1_question_content(uuid,text,text,uuid) to service_role;

-- Audit records are append-only, including for service-role callers.
create or replace function public.prevent_v1_1_question_review_audit_mutation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'Riwayat pemeriksaan konten bersifat append-only';
end;
$$;

drop trigger if exists tka_v1_1_question_review_audit_immutable on public.tka_v1_1_question_review_audit;
create trigger tka_v1_1_question_review_audit_immutable
before update or delete on public.tka_v1_1_question_review_audit
for each row execute function public.prevent_v1_1_question_review_audit_mutation();
