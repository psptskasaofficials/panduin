-- Migrasi Aman & Idempotent: Sub-sistem Kurator Soal TKA, Kontrol Akses NPSN Admin, & Latihan Mandiri Tanpa Token
-- Tidak mengubah/menghapus data pada school_exam_schedules, mapping_cycles, assessment_sessions, exam_token_usages, atau question_bank eksisting.

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS curator_access_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.question_bank
  ADD COLUMN IF NOT EXISTS linked_group_id uuid DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS linked_order integer NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS public.curator_question_drafts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE,
    npsn character varying NOT NULL,
    author_name character varying NOT NULL DEFAULT 'Pendidik Sekolah',
    author_role character varying NOT NULL DEFAULT 'teacher',
    mapel character varying NOT NULL,
    jenjang character varying NOT NULL DEFAULT 'SD',
    elemen character varying,
    sub_elemen character varying,
    target_level character varying NOT NULL DEFAULT 'level_0',
    suggested_level character varying,
    question_type character varying NOT NULL DEFAULT 'pg_tunggal',
    competency_indicator text,
    stimulus_type character varying NOT NULL DEFAULT 'none',
    stimulus_data jsonb,
    question_text text NOT NULL,
    options_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    correct_answer jsonb NOT NULL DEFAULT '0'::jsonb,
    hint_text text,
    explanation_text text,
    linked_group_id uuid DEFAULT NULL,
    linked_order integer NOT NULL DEFAULT 1,
    rubric_scores_json jsonb DEFAULT '{}'::jsonb,
    rubric_total_score integer NOT NULL DEFAULT 0,
    curation_status character varying NOT NULL DEFAULT 'PERLU REVISI',
    ai_feedback_json jsonb DEFAULT '{}'::jsonb,
    is_in_practice_bank boolean NOT NULL DEFAULT false,
    promoted_question_id uuid DEFAULT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT NOW(),
    updated_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_curator_drafts_school
  ON public.curator_question_drafts(school_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_curator_drafts_linked
  ON public.curator_question_drafts(linked_group_id, linked_order);

CREATE TABLE IF NOT EXISTS public.independent_practice_schedules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    npsn character varying NOT NULL,
    title character varying NOT NULL,
    mapel character varying NOT NULL,
    jenjang character varying NOT NULL DEFAULT 'SD',
    question_count integer NOT NULL DEFAULT 15 CHECK (question_count BETWEEN 10 AND 30),
    duration_minutes integer NOT NULL DEFAULT 30,
    start_date date NOT NULL DEFAULT CURRENT_DATE,
    end_date date NOT NULL DEFAULT (CURRENT_DATE + 7),
    question_source character varying NOT NULL DEFAULT 'mixed',
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_indep_sched_school
  ON public.independent_practice_schedules(school_id, is_active, start_date DESC);

CREATE TABLE IF NOT EXISTS public.independent_practice_attempts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_id uuid NOT NULL REFERENCES public.independent_practice_schedules(id) ON DELETE CASCADE,
    school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
    student_nisn character varying NOT NULL,
    student_name character varying NOT NULL,
    mapel character varying NOT NULL,
    total_questions integer NOT NULL,
    correct_count integer NOT NULL,
    score_percentage integer NOT NULL,
    answers_summary_json jsonb DEFAULT '[]'::jsonb,
    completed_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_indep_attempts_sched
  ON public.independent_practice_attempts(schedule_id, completed_at DESC);

CREATE OR REPLACE FUNCTION public.curator_submit_draft(
    p_npsn character varying,
    p_draft_id uuid DEFAULT NULL,
    p_author_name character varying DEFAULT 'Pendidik',
    p_author_role character varying DEFAULT 'teacher',
    p_mapel character varying DEFAULT 'Bahasa Indonesia',
    p_jenjang character varying DEFAULT 'SD',
    p_elemen character varying DEFAULT NULL,
    p_sub_elemen character varying DEFAULT NULL,
    p_target_level character varying DEFAULT 'level_0',
    p_suggested_level character varying DEFAULT 'level_0',
    p_question_type character varying DEFAULT 'pg_tunggal',
    p_competency_indicator text DEFAULT '',
    p_stimulus_type character varying DEFAULT 'none',
    p_stimulus_data jsonb DEFAULT NULL,
    p_question_text text DEFAULT '',
    p_options_json jsonb DEFAULT '[]'::jsonb,
    p_correct_answer jsonb DEFAULT '0'::jsonb,
    p_hint_text text DEFAULT NULL,
    p_explanation_text text DEFAULT NULL,
    p_linked_group_id uuid DEFAULT NULL,
    p_linked_order integer DEFAULT 1,
    p_rubric_scores_json jsonb DEFAULT '{}'::jsonb,
    p_rubric_total_score integer DEFAULT 0,
    p_curation_status character varying DEFAULT 'PERLU REVISI',
    p_ai_feedback_json jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_school RECORD;
    v_min_dim INT := 0;
    v_final_status VARCHAR;
    v_in_practice BOOLEAN := FALSE;
    v_saved_id UUID;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.is_active, TRUE) = FALSE OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: NPSN sekolah belum aktif untuk kurasi soal.');
    END IF;

    SELECT COALESCE(MIN((d.value)::int), 0)
    INTO v_min_dim
    FROM jsonb_each_text(COALESCE(p_rubric_scores_json, '{}'::jsonb)) AS d(key, value);

    IF COALESCE(p_rubric_total_score, 0) >= 16
       AND v_min_dim >= 3
       AND COALESCE(TRIM(p_question_text), '') <> ''
       AND jsonb_array_length(COALESCE(p_options_json, '[]'::jsonb)) >= 2 THEN
        v_final_status := 'LAYAK';
        v_in_practice := TRUE;
    ELSIF COALESCE(p_rubric_total_score, 0) <= 10 OR v_min_dim <= 1 OR COALESCE(TRIM(p_question_text), '') = '' THEN
        v_final_status := 'TIDAK LAYAK';
        v_in_practice := FALSE;
    ELSE
        v_final_status := 'PERLU REVISI';
        v_in_practice := FALSE;
    END IF;

    IF p_draft_id IS NOT NULL THEN
        UPDATE public.curator_question_drafts
        SET author_name = COALESCE(NULLIF(TRIM(p_author_name), ''), author_name),
            mapel = p_mapel,
            jenjang = UPPER(COALESCE(NULLIF(TRIM(p_jenjang), ''), 'SD')),
            elemen = p_elemen,
            sub_elemen = p_sub_elemen,
            target_level = COALESCE(p_target_level, 'level_0'),
            suggested_level = COALESCE(p_suggested_level, p_target_level, 'level_0'),
            question_type = COALESCE(p_question_type, 'pg_tunggal'),
            competency_indicator = p_competency_indicator,
            stimulus_type = COALESCE(p_stimulus_type, 'none'),
            stimulus_data = p_stimulus_data,
            question_text = TRIM(p_question_text),
            options_json = COALESCE(p_options_json, '[]'::jsonb),
            correct_answer = COALESCE(p_correct_answer, '0'::jsonb),
            hint_text = NULLIF(TRIM(COALESCE(p_hint_text, '')), ''),
            explanation_text = NULLIF(TRIM(COALESCE(p_explanation_text, '')), ''),
            linked_group_id = p_linked_group_id,
            linked_order = COALESCE(p_linked_order, 1),
            rubric_scores_json = COALESCE(p_rubric_scores_json, '{}'::jsonb),
            rubric_total_score = COALESCE(p_rubric_total_score, 0),
            curation_status = v_final_status,
            ai_feedback_json = COALESCE(p_ai_feedback_json, '{}'::jsonb),
            is_in_practice_bank = v_in_practice,
            updated_at = NOW()
        WHERE id = p_draft_id AND school_id = v_school.id
        RETURNING id INTO v_saved_id;
    END IF;

    IF v_saved_id IS NULL THEN
        INSERT INTO public.curator_question_drafts (
            school_id, npsn, author_name, author_role, mapel, jenjang, elemen, sub_elemen,
            target_level, suggested_level, question_type, competency_indicator,
            stimulus_type, stimulus_data, question_text, options_json, correct_answer,
            hint_text, explanation_text, linked_group_id, linked_order,
            rubric_scores_json, rubric_total_score, curation_status, ai_feedback_json, is_in_practice_bank
        ) VALUES (
            v_school.id, v_school.npsn, COALESCE(NULLIF(TRIM(p_author_name), ''), 'Pendidik'),
            COALESCE(p_author_role, 'teacher'), p_mapel, UPPER(COALESCE(NULLIF(TRIM(p_jenjang), ''), 'SD')),
            p_elemen, p_sub_elemen, COALESCE(p_target_level, 'level_0'), COALESCE(p_suggested_level, p_target_level, 'level_0'),
            COALESCE(p_question_type, 'pg_tunggal'), p_competency_indicator,
            COALESCE(p_stimulus_type, 'none'), p_stimulus_data, TRIM(p_question_text),
            COALESCE(p_options_json, '[]'::jsonb), COALESCE(p_correct_answer, '0'::jsonb),
            NULLIF(TRIM(COALESCE(p_hint_text, '')), ''), NULLIF(TRIM(COALESCE(p_explanation_text, '')), ''),
            p_linked_group_id, COALESCE(p_linked_order, 1),
            COALESCE(p_rubric_scores_json, '{}'::jsonb), COALESCE(p_rubric_total_score, 0),
            v_final_status, COALESCE(p_ai_feedback_json, '{}'::jsonb), v_in_practice
        )
        RETURNING id INTO v_saved_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'draft_id', v_saved_id,
        'curation_status', v_final_status,
        'is_in_practice_bank', v_in_practice,
        'message', CASE
            WHEN v_final_status = 'LAYAK' THEN format('Draf lolos ambang kelayakan (%s/20 poin) dan otomatis masuk Bank Soal Latihan Mandiri!', p_rubric_total_score)
            ELSE format('Analisis kurasi selesai (%s/20 poin • Status: %s). Silakan perbaiki sesuai umpan balik.', p_rubric_total_score, v_final_status)
        END
    );
END;
$function$;
