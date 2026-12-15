CREATE OR REPLACE FUNCTION public.curator_save_draft_manual(
  p_session_token text,
  p_draft_id uuid DEFAULT NULL,
  p_author_name varchar DEFAULT 'Pendidik Sekolah',
  p_question jsonb DEFAULT '{}'::jsonb
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_school public.schools%ROWTYPE;
  v_saved_id uuid;
  v_question jsonb := COALESCE(p_question, '{}'::jsonb);
  v_options jsonb;
  v_question_text text;
  v_question_type text;
  v_min_options integer;
BEGIN
  SELECT s.* INTO v_school
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(COALESCE(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND cs.revoked_at IS NULL AND cs.expires_at > now()
    AND s.is_active = true AND s.curator_password_changed_at IS NOT NULL
    AND public.school_has_active_premium(s.id)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau akses Premium sekolah tidak aktif.');
  END IF;

  v_question_text := btrim(COALESCE(v_question->>'questionText', ''));
  v_question_type := COALESCE(v_question->>'questionType', 'pg_tunggal');
  v_options := CASE WHEN jsonb_typeof(v_question->'options') = 'array' THEN v_question->'options' ELSE '[]'::jsonb END;
  v_min_options := CASE WHEN v_question_type = 'pgk_kategori' THEN 2 ELSE 3 END;
  IF v_question_text = '' OR jsonb_array_length(v_options) < v_min_options THEN
    RETURN jsonb_build_object('success', false, 'message', 'Pertanyaan dan opsi jawaban wajib lengkap sebelum draf disimpan.');
  END IF;

  IF p_draft_id IS NOT NULL THEN
    UPDATE public.curator_question_drafts
    SET author_name = COALESCE(NULLIF(btrim(COALESCE(p_author_name, '')), ''), author_name),
        mapel = COALESCE(NULLIF(v_question->>'mapel', ''), mapel),
        jenjang = upper(COALESCE(NULLIF(v_question->>'jenjang', ''), v_school.jenjang, 'SD')),
        elemen = NULLIF(v_question->>'elemen', ''),
        sub_elemen = NULLIF(v_question->>'competencyIndicator', ''),
        target_level = COALESCE(NULLIF(v_question->>'targetLevel', ''), 'level_0'),
        suggested_level = NULL, question_type = v_question_type,
        competency_indicator = COALESCE(v_question->>'competencyIndicator', ''),
        stimulus_type = COALESCE(NULLIF(v_question->>'stimulusType', ''), 'none'),
        stimulus_data = v_question->'stimulusData', question_text = v_question_text,
        options_json = v_options, correct_answer = COALESCE(v_question->'correctAnswer', '0'::jsonb),
        hint_text = NULLIF(v_question->>'hintText', ''),
        explanation_text = NULLIF(v_question->>'explanationText', ''),
        linked_group_id = CASE WHEN NULLIF(v_question->>'linkedGroupId', '') IS NULL THEN NULL ELSE (v_question->>'linkedGroupId')::uuid END,
        linked_order = GREATEST(1, COALESCE((v_question->>'linkedOrder')::integer, 1)),
        rubric_scores_json = '{}'::jsonb, rubric_total_score = 0,
        curation_status = 'DRAF', ai_feedback_json = '{}'::jsonb,
        is_in_practice_bank = false, updated_at = now()
    WHERE id = p_draft_id AND school_id = v_school.id AND COALESCE(is_active, true) = true
    RETURNING id INTO v_saved_id;
    IF v_saved_id IS NULL THEN
      RETURN jsonb_build_object('success', false, 'message', 'Draf tidak ditemukan pada sekolah ini.');
    END IF;
  ELSE
    INSERT INTO public.curator_question_drafts (
      school_id, npsn, author_name, author_role, mapel, jenjang, elemen, sub_elemen,
      target_level, suggested_level, question_type, competency_indicator, stimulus_type,
      stimulus_data, question_text, options_json, correct_answer, hint_text, explanation_text,
      linked_group_id, linked_order, rubric_scores_json, rubric_total_score, curation_status,
      ai_feedback_json, is_in_practice_bank
    ) VALUES (
      v_school.id, v_school.npsn, COALESCE(NULLIF(btrim(COALESCE(p_author_name, '')), ''), 'Pendidik Sekolah'),
      'teacher', COALESCE(NULLIF(v_question->>'mapel', ''), 'Bahasa Indonesia'),
      upper(COALESCE(NULLIF(v_question->>'jenjang', ''), v_school.jenjang, 'SD')),
      NULLIF(v_question->>'elemen', ''), NULLIF(v_question->>'competencyIndicator', ''),
      COALESCE(NULLIF(v_question->>'targetLevel', ''), 'level_0'), NULL,
      v_question_type, COALESCE(v_question->>'competencyIndicator', ''),
      COALESCE(NULLIF(v_question->>'stimulusType', ''), 'none'), v_question->'stimulusData',
      v_question_text, v_options, COALESCE(v_question->'correctAnswer', '0'::jsonb),
      NULLIF(v_question->>'hintText', ''), NULLIF(v_question->>'explanationText', ''),
      CASE WHEN NULLIF(v_question->>'linkedGroupId', '') IS NULL THEN NULL ELSE (v_question->>'linkedGroupId')::uuid END,
      GREATEST(1, COALESCE((v_question->>'linkedOrder')::integer, 1)),
      '{}'::jsonb, 0, 'DRAF', '{}'::jsonb, false
    ) RETURNING id INTO v_saved_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'draft_id', v_saved_id, 'curation_status', 'DRAF',
    'is_in_practice_bank', false,
    'message', 'Draf berhasil disimpan. Draf belum dinilai AI dan belum masuk Bank Soal Latihan.');
END;
$fn$;

REVOKE ALL ON FUNCTION public.curator_save_draft_manual(text, uuid, varchar, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.curator_save_draft_manual(text, uuid, varchar, jsonb) TO service_role;
