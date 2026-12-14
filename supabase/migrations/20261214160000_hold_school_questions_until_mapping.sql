-- Pending school-origin question copies must not appear in the shared Bank Soal
-- or any legacy exam/drill pool before both Admin gates pass.
CREATE OR REPLACE FUNCTION public.tka_hold_school_question_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $fn$
BEGIN
  IF NEW.origin_school_id IS NOT NULL THEN
    NEW.school_id := NULL;
    NEW.is_active := false;
    NEW.is_official_exam := false;
    NEW.is_drill_available := false;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_tka_hold_school_question_on_insert ON public.question_bank;
CREATE TRIGGER trg_tka_hold_school_question_on_insert
BEFORE INSERT ON public.question_bank
FOR EACH ROW EXECUTE FUNCTION public.tka_hold_school_question_on_insert();

CREATE OR REPLACE FUNCTION public.tka_sync_school_question_release_flags(p_question_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_ready boolean;
BEGIN
  SELECT
    EXISTS (
      SELECT 1 FROM public.tka_v1_1_question_release_gate g
      WHERE g.question_id = p_question_id AND g.review_status = 'content_pass'
    )
    AND EXISTS (
      SELECT 1 FROM public.tka_question_competency_mappings m
      WHERE m.question_id = p_question_id
        AND m.mapping_role = 'primary'
        AND m.mapping_status = 'approved'
    )
  INTO v_ready;

  UPDATE public.question_bank q
  SET is_active = v_ready,
      is_official_exam = v_ready,
      is_drill_available = v_ready
  WHERE q.id = p_question_id
    AND q.origin_school_id IS NOT NULL;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.admin_review_v1_1_question_content(
  p_question_id uuid,
  p_decision text,
  p_review_note text,
  p_reviewer_staff_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_gate public.tka_v1_1_question_release_gate%ROWTYPE;
  v_note text := btrim(COALESCE(p_review_note,''));
  v_reviewer_ref text := 'admin:' || p_reviewer_staff_id::text;
BEGIN
  IF p_question_id IS NULL OR p_reviewer_staff_id IS NULL THEN
    RAISE EXCEPTION 'Identitas soal atau pemeriksa tidak valid';
  END IF;
  IF p_decision NOT IN ('content_pass','revised_pending_recheck','hold_visual','hold_source','hold_evidence','hold_safety') THEN
    RAISE EXCEPTION 'Keputusan pemeriksaan konten tidak valid';
  END IF;

  SELECT * INTO v_gate FROM public.tka_v1_1_question_release_gate
  WHERE question_id = p_question_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Gerbang pemeriksaan soal tidak ditemukan'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE q.id = p_question_id
      AND q.jenjang = v_gate.jenjang
      AND q.mapel = v_gate.mapel
      AND q.school_id IS NULL
      AND (
        (q.origin_school_id IS NULL AND q.is_official_exam = true AND q.is_active = true)
        OR (q.origin_school_id IS NOT NULL AND q.is_official_exam = false AND q.is_drill_available = false)
      )
  ) THEN
    RAISE EXCEPTION 'Soal tidak termasuk bank resmi atau salinan soal sekolah yang menunggu kurasi';
  END IF;

  UPDATE public.tka_v1_1_question_release_gate
  SET review_status = p_decision, review_note = v_note,
      reviewed_at = now(), reviewed_by = v_reviewer_ref, updated_at = now()
  WHERE question_id = p_question_id;

  INSERT INTO public.tka_v1_1_question_review_audit (
    question_id, previous_status, new_status, review_note, reviewer_staff_id, reviewer_ref
  ) VALUES (p_question_id, v_gate.review_status, p_decision, v_note, p_reviewer_staff_id, v_reviewer_ref);

  RETURN jsonb_build_object('success', true, 'question_id', p_question_id,
    'previous_status', v_gate.review_status, 'review_status', p_decision,
    'reviewed_at', now(), 'reviewed_by', v_reviewer_ref);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.tka_enforce_admin_mapping_approval()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, extensions, pg_temp
AS $fn$
DECLARE
  v_admin_id uuid;
  v_valid_admin boolean := false;
  v_valid_mapping boolean := false;
BEGIN
  IF NEW.mapping_status <> 'approved' OR OLD.mapping_status IS NOT DISTINCT FROM NEW.mapping_status THEN
    RETURN NEW;
  END IF;

  IF OLD.mapping_status <> 'proposed'
     OR COALESCE(NEW.mapping_role, '') <> 'primary'
     OR COALESCE(NEW.reviewer_ref, '') !~ '^admin:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  THEN
    RAISE EXCEPTION 'Only an active Admin can approve a proposed primary mapping.';
  END IF;

  v_admin_id := substring(NEW.reviewer_ref from 7)::uuid;
  SELECT EXISTS (
    SELECT 1 FROM public.staff_accounts s
    WHERE s.id = v_admin_id AND s.role = 'super_admin' AND s.is_active = true
  ) INTO v_valid_admin;
  IF NOT v_valid_admin THEN
    RAISE EXCEPTION 'The approving Admin account is not active or valid.';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.question_bank q
    JOIN public.tka_v1_1_question_release_gate g ON g.question_id = q.id
    JOIN public.tka_competency_nodes n ON n.id = NEW.competency_node_id
    JOIN public.tka_framework_versions f ON f.id = n.framework_version_id
    WHERE q.id = NEW.question_id
      AND (q.is_active = true OR q.origin_school_id IS NOT NULL)
      AND upper(q.jenjang) IN ('SD','SMP')
      AND q.mapel IN ('Bahasa Indonesia','Matematika')
      AND g.review_status = 'content_pass'
      AND n.node_type IN ('subkompetensi','subelemen')
      AND f.status = 'verified'
      AND f.jenjang = upper(q.jenjang)
      AND f.mapel = q.mapel
  ) INTO v_valid_mapping;
  IF NOT v_valid_mapping THEN
    RAISE EXCEPTION 'Mapping cannot be approved until content and verified framework gates match.';
  END IF;
  RETURN NEW;
END;
$fn$;

REVOKE ALL ON FUNCTION public.tka_hold_school_question_on_insert() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tka_hold_school_question_on_insert() TO service_role;
