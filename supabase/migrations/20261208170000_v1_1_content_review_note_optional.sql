-- Make Admin content-review notes optional while preserving the append-only audit trail.
alter table public.tka_v1_1_question_review_audit
  alter column review_note set default '';

alter table public.tka_v1_1_question_review_audit
  drop constraint if exists tka_v1_1_question_review_audit_review_note_check;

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
