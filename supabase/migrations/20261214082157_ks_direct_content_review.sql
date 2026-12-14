-- Direct school approval -> existing V1.1 Content Review.
-- Preview feature: school-owned source draft remains private for practice; a separate
-- pending question_bank copy is held out of exams/drills until mapping approval.
ALTER TABLE public.curator_question_drafts
  ADD COLUMN IF NOT EXISTS ks_review_status text NOT NULL DEFAULT 'pending'
    CHECK (ks_review_status IN ('pending','approved','revision','rejected')),
  ADD COLUMN IF NOT EXISTS ks_reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS ks_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS ks_review_note text,
  ADD COLUMN IF NOT EXISTS review_question_id uuid;

ALTER TABLE public.question_bank
  ADD COLUMN IF NOT EXISTS origin_school_id uuid REFERENCES public.schools(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS origin_curator_draft_id uuid REFERENCES public.curator_question_drafts(id) ON DELETE RESTRICT;

CREATE UNIQUE INDEX IF NOT EXISTS question_bank_origin_curator_draft_uidx
  ON public.question_bank(origin_curator_draft_id)
  WHERE origin_curator_draft_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS curator_question_drafts_ks_review_idx
  ON public.curator_question_drafts(school_id, ks_review_status, created_at DESC)
  WHERE is_active = true;

CREATE OR REPLACE FUNCTION public.headmaster_list_curator_drafts(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_session jsonb;
  v_school_id uuid;
  v_items jsonb;
BEGIN
  v_session := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_session->>'success')::boolean, false) IS NOT TRUE
     OR v_session->'staff'->>'role' <> 'headmaster'
     OR NULLIF(v_session->'staff'->>'school_id','') IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Hanya Kepala Sekolah dengan sesi aktif yang dapat meninjau soal sekolah.');
  END IF;
  v_school_id := (v_session->'staff'->>'school_id')::uuid;

  SELECT COALESCE(jsonb_agg(to_jsonb(d) ORDER BY d.created_at DESC), '[]'::jsonb)
    INTO v_items
  FROM (
    SELECT id, npsn, author_name, jenjang, mapel, elemen, sub_elemen,
      target_level, question_type, competency_indicator, stimulus_type, stimulus_data,
      question_text, options_json, correct_answer, hint_text, explanation_text,
      linked_group_id, linked_order, curation_status, ks_review_status,
      ks_reviewed_at, ks_review_note, review_question_id, created_at, updated_at
    FROM public.curator_question_drafts
    WHERE school_id = v_school_id AND is_active = true
    ORDER BY created_at DESC
    LIMIT 250
  ) d;

  RETURN jsonb_build_object('success', true, 'items', v_items);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.headmaster_review_curator_draft(
  p_session_token text,
  p_draft_id uuid,
  p_decision text,
  p_review_note text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_session jsonb;
  v_school_id uuid;
  v_staff_id uuid;
  v_draft public.curator_question_drafts%ROWTYPE;
  v_question_id uuid;
  v_note text := btrim(COALESCE(p_review_note, ''));
  v_stimulus_type text;
  v_min_options integer;
BEGIN
  v_session := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_session->>'success')::boolean, false) IS NOT TRUE
     OR v_session->'staff'->>'role' <> 'headmaster'
     OR NULLIF(v_session->'staff'->>'school_id','') IS NULL
     OR NULLIF(v_session->'staff'->>'id','') IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Hanya Kepala Sekolah dengan sesi aktif yang dapat meninjau soal sekolah.');
  END IF;
  v_school_id := (v_session->'staff'->>'school_id')::uuid;
  v_staff_id := (v_session->'staff'->>'id')::uuid;

  IF p_decision NOT IN ('approved','revision','rejected') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Keputusan KS tidak valid.');
  END IF;
  IF p_decision IN ('revision','rejected') AND length(v_note) < 8 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Catatan revisi atau penolakan minimal 8 karakter.');
  END IF;

  SELECT d.* INTO v_draft
  FROM public.curator_question_drafts d
  WHERE d.id = p_draft_id AND d.school_id = v_school_id AND d.is_active = true
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Draf tidak ditemukan pada sekolah ini.');
  END IF;
  IF v_draft.ks_review_status = 'approved' THEN
    RETURN jsonb_build_object('success', true, 'draft_id', v_draft.id,
      'question_id', v_draft.review_question_id, 'ks_review_status', 'approved',
      'message', 'Soal ini sudah disetujui KS sebelumnya.');
  END IF;

  IF p_decision = 'approved' THEN
    IF NOT public.school_has_active_premium(v_school_id) THEN
      RETURN jsonb_build_object('success', false, 'message', 'Akses Premium sekolah tidak aktif.');
    END IF;
    v_min_options := CASE WHEN v_draft.question_type = 'pgk_kategori' THEN 2 ELSE 3 END;
    IF length(btrim(COALESCE(v_draft.question_text,''))) < 10
       OR jsonb_typeof(v_draft.options_json) <> 'array'
       OR jsonb_array_length(v_draft.options_json) < v_min_options THEN
      RETURN jsonb_build_object('success', false, 'message', 'Soal belum lengkap untuk disetujui.');
    END IF;

    v_stimulus_type := CASE lower(COALESCE(v_draft.stimulus_type,'none'))
      WHEN 'text' THEN 'teks'
      WHEN 'table' THEN 'tabel_json'
      WHEN 'chart' THEN 'chart_json'
      WHEN 'teks' THEN 'teks'
      WHEN 'tabel_json' THEN 'tabel_json'
      WHEN 'chart_json' THEN 'chart_json'
      WHEN 'gambar_url' THEN 'gambar_url'
      ELSE 'none'
    END;

    IF v_draft.review_question_id IS NULL THEN
      INSERT INTO public.question_bank (
        jenjang, mapel, elemen, sub_elemen, question_type, stimulus_type,
        stimulus_payload, pertanyaan, opsi_kunci_json, is_curated, school_id,
        competency_indicator, stimulus_data, hint_text, explanation_text,
        is_official_exam, is_drill_available, level_code, question_text,
        options_json, correct_answer, stimulus_content, is_active, level,
        linked_group_id, linked_order, origin_school_id, origin_curator_draft_id
      ) VALUES (
        upper(v_draft.jenjang), v_draft.mapel,
        COALESCE(NULLIF(v_draft.elemen,''),'Belum ditentukan'),
        COALESCE(NULLIF(v_draft.sub_elemen,''),NULLIF(v_draft.competency_indicator,''),'Belum ditentukan'),
        v_draft.question_type::public.question_type_enum,
        v_stimulus_type::public.stimulus_type_enum,
        v_draft.stimulus_data, v_draft.question_text, v_draft.options_json,
        true, NULL, v_draft.competency_indicator, v_draft.stimulus_data,
        v_draft.hint_text, v_draft.explanation_text,
        false, false, COALESCE(v_draft.target_level,'level_0'), v_draft.question_text,
        v_draft.options_json, v_draft.correct_answer, v_draft.stimulus_data,
        true, v_draft.target_level, v_draft.linked_group_id, v_draft.linked_order,
        v_school_id, v_draft.id
      )
      ON CONFLICT (origin_curator_draft_id) WHERE origin_curator_draft_id IS NOT NULL
      DO NOTHING
      RETURNING id INTO v_question_id;

      IF v_question_id IS NULL THEN
        SELECT id INTO v_question_id FROM public.question_bank
        WHERE origin_curator_draft_id = v_draft.id;
      END IF;

      INSERT INTO public.tka_v1_1_question_release_gate(question_id, jenjang, mapel, review_status)
      VALUES (v_question_id, upper(v_draft.jenjang), v_draft.mapel, 'pending_review')
      ON CONFLICT (question_id) DO NOTHING;
    ELSE
      v_question_id := v_draft.review_question_id;
    END IF;

    UPDATE public.curator_question_drafts
    SET ks_review_status = 'approved', ks_reviewed_by = v_staff_id,
        ks_reviewed_at = now(), ks_review_note = NULLIF(v_note,''),
        is_in_practice_bank = true, curation_status = 'KS DISETUJUI',
        review_question_id = v_question_id, updated_at = now()
    WHERE id = v_draft.id;

    RETURN jsonb_build_object('success', true, 'draft_id', v_draft.id,
      'question_id', v_question_id, 'ks_review_status', 'approved',
      'is_in_practice_bank', true,
      'message', 'Soal disetujui KS, tersedia untuk Latihan Mandiri sekolah, dan diteruskan ke Review Konten Admin. Belum masuk Bank Soal atau ujian resmi.');
  END IF;

  UPDATE public.curator_question_drafts
  SET ks_review_status = p_decision, ks_reviewed_by = v_staff_id,
      ks_reviewed_at = now(), ks_review_note = v_note,
      is_in_practice_bank = false,
      curation_status = CASE WHEN p_decision = 'revision' THEN 'PERLU REVISI KS' ELSE 'DITOLAK KS' END,
      updated_at = now()
  WHERE id = v_draft.id;

  RETURN jsonb_build_object('success', true, 'draft_id', v_draft.id,
    'ks_review_status', p_decision, 'is_in_practice_bank', false,
    'message', CASE WHEN p_decision = 'revision'
      THEN 'Soal dikembalikan kepada penyusun untuk revisi.'
      ELSE 'Soal ditolak KS dan tidak diterbitkan ke Latihan Mandiri.' END);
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
      AND q.jenjang = v_gate.jenjang AND q.mapel = v_gate.mapel
      AND q.is_active = true AND q.school_id IS NULL
      AND (
        (q.is_official_exam = true AND q.origin_school_id IS NULL)
        OR (q.is_official_exam = false AND q.origin_school_id IS NOT NULL)
      )
  ) THEN
    RAISE EXCEPTION 'Soal tidak aktif atau bukan soal resmi/soal sekolah yang masuk alur kurasi';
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

CREATE OR REPLACE FUNCTION public.tka_publish_school_question_after_mapping_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
BEGIN
  IF NEW.mapping_role = 'primary' AND NEW.mapping_status = 'approved'
     AND OLD.mapping_status IS DISTINCT FROM NEW.mapping_status THEN
    UPDATE public.question_bank q
    SET is_official_exam = true, is_drill_available = true
    WHERE q.id = NEW.question_id
      AND q.origin_school_id IS NOT NULL
      AND q.is_active = true
      AND EXISTS (
        SELECT 1 FROM public.tka_v1_1_question_release_gate g
        WHERE g.question_id = q.id AND g.review_status = 'content_pass'
      );
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_tka_publish_school_question_after_mapping_approval
  ON public.tka_question_competency_mappings;
CREATE TRIGGER trg_tka_publish_school_question_after_mapping_approval
AFTER UPDATE OF mapping_status ON public.tka_question_competency_mappings
FOR EACH ROW EXECUTE FUNCTION public.tka_publish_school_question_after_mapping_approval();

REVOKE ALL ON FUNCTION public.headmaster_list_curator_drafts(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.headmaster_review_curator_draft(text, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.headmaster_list_curator_drafts(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.headmaster_review_curator_draft(text, uuid, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.tka_publish_school_question_after_mapping_approval() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tka_publish_school_question_after_mapping_approval() TO service_role;


-- Prevent an approved school question from silently diverging from its Admin review copy.
CREATE OR REPLACE FUNCTION public.curator_guard_ks_approved_draft_edit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $fn$
BEGIN
  IF OLD.ks_review_status = 'approved' AND (
    NEW.ks_review_status IS DISTINCT FROM 'approved'
    OR ROW(NEW.question_text, NEW.options_json, NEW.correct_answer, NEW.stimulus_data,
      NEW.question_type, NEW.mapel, NEW.jenjang, NEW.competency_indicator,
      NEW.hint_text, NEW.explanation_text)
      IS DISTINCT FROM
      ROW(OLD.question_text, OLD.options_json, OLD.correct_answer, OLD.stimulus_data,
      OLD.question_type, OLD.mapel, OLD.jenjang, OLD.competency_indicator,
      OLD.hint_text, OLD.explanation_text)
  ) THEN
    RAISE EXCEPTION 'Soal yang sudah disetujui KS terkunci agar salinan Review Konten tetap konsisten. Hubungi Admin untuk koreksi.';
  END IF;

  IF OLD.ks_review_status IN ('revision','rejected') AND (
    ROW(NEW.question_text, NEW.options_json, NEW.correct_answer, NEW.stimulus_data,
      NEW.question_type, NEW.mapel, NEW.jenjang, NEW.competency_indicator,
      NEW.hint_text, NEW.explanation_text)
      IS DISTINCT FROM
    ROW(OLD.question_text, OLD.options_json, OLD.correct_answer, OLD.stimulus_data,
      OLD.question_type, OLD.mapel, OLD.jenjang, OLD.competency_indicator,
      OLD.hint_text, OLD.explanation_text)
  ) THEN
    NEW.ks_review_status := 'pending';
    NEW.ks_reviewed_by := NULL;
    NEW.ks_reviewed_at := NULL;
    NEW.ks_review_note := NULL;
    NEW.review_question_id := NULL;
    NEW.is_in_practice_bank := false;
    NEW.curation_status := 'DRAF';
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_curator_guard_ks_approved_draft_edit ON public.curator_question_drafts;
CREATE TRIGGER trg_curator_guard_ks_approved_draft_edit
BEFORE UPDATE ON public.curator_question_drafts
FOR EACH ROW EXECUTE FUNCTION public.curator_guard_ks_approved_draft_edit();

REVOKE ALL ON FUNCTION public.curator_guard_ks_approved_draft_edit() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.curator_guard_ks_approved_draft_edit() TO service_role;
