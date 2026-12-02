-- Kunci aksi Edit & Hapus Bank Soal agar tidak bisa diakses oleh Guru dan Kepala Sekolah
-- Serta tambahkan RPC on-demand ringan staff_get_question_preview untuk fitur Tinjau Monitoring Murid

CREATE OR REPLACE FUNCTION public.staff_delete_question(p_staff_id uuid, p_question_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_staff RECORD;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    IF v_staff.role NOT IN ('super_admin', 'supervisor') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat menghapus butir soal.');
    END IF;

    UPDATE public.question_bank
    SET is_active = FALSE,
        is_official_exam = FALSE,
        is_drill_available = FALSE
    WHERE id = p_question_id;

    RETURN jsonb_build_object('success', true, 'message', 'Butir soal berhasil dinonaktifkan/dihapus dari Bank Soal.');
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_questions_v2(
    p_staff_id uuid,
    p_mapel character varying DEFAULT NULL::character varying,
    p_jenjang character varying DEFAULT NULL::character varying
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_staff RECORD;
    v_items JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(q) ORDER BY q.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND (q.school_id IS NULL OR q.school_id = v_staff.school_id OR v_staff.role IN ('super_admin', 'supervisor'))
      AND (p_mapel IS NULL OR p_mapel = 'Semua' OR LOWER(TRIM(q.mapel)) = LOWER(TRIM(p_mapel)))
      AND (p_jenjang IS NULL OR UPPER(TRIM(p_jenjang)) = 'SEMUA' OR UPPER(TRIM(COALESCE(q.jenjang, 'SEMUA'))) IN ('SEMUA', UPPER(TRIM(p_jenjang))));

    RETURN jsonb_build_object('success', true, 'questions', v_items);
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_upsert_question_v3(
    p_staff_id uuid,
    p_question_id uuid DEFAULT NULL::uuid,
    p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying,
    p_level_code character varying DEFAULT 'level_0'::character varying,
    p_question_type character varying DEFAULT 'pg_tunggal'::character varying,
    p_competency_indicator text DEFAULT ''::text,
    p_stimulus_type character varying DEFAULT 'none'::character varying,
    p_stimulus_data jsonb DEFAULT NULL::jsonb,
    p_question_text text DEFAULT ''::text,
    p_options_json jsonb DEFAULT '[]'::jsonb,
    p_correct_answer jsonb DEFAULT '0'::jsonb,
    p_hint_text text DEFAULT ''::text,
    p_explanation_text text DEFAULT ''::text,
    p_is_official_exam boolean DEFAULT true,
    p_is_drill_available boolean DEFAULT true,
    p_elemen character varying DEFAULT NULL::character varying,
    p_sub_elemen character varying DEFAULT NULL::character varying,
    p_jenjang character varying DEFAULT 'SEMUA'::character varying
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_staff RECORD;
    v_mapped_stim VARCHAR;
    v_elemen VARCHAR;
    v_sub_elemen VARCHAR;
    v_jenjang VARCHAR;
    v_q_level public.question_level_enum;
    v_creator_user_id UUID;
    v_saved_id UUID;
    v_opsi_kunci JSONB;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    IF p_question_id IS NOT NULL AND v_staff.role NOT IN ('super_admin', 'supervisor') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat mengubah butir soal yang sudah ada.');
    END IF;

    SELECT user_id INTO v_creator_user_id
    FROM public.user_profiles
    WHERE user_id = v_staff.id
    LIMIT 1;

    v_mapped_stim := CASE
        WHEN p_stimulus_type = 'text' THEN 'teks'
        WHEN p_stimulus_type = 'table' THEN 'tabel_json'
        WHEN p_stimulus_type = 'chart' THEN 'chart_json'
        ELSE COALESCE(p_stimulus_type, 'none')
    END;

    v_q_level := CASE
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) IN ('intervensi', 'prasyarat') THEN 'prasyarat'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'level_0' THEN 'level_0'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'level_1_2' THEN 'level_1_2'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'cakap' THEN 'cakap'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'mahir' THEN 'mahir'::public.question_level_enum
        ELSE 'level_0'::public.question_level_enum
    END;

    v_elemen := COALESCE(
        NULLIF(TRIM(COALESCE(p_elemen, '')), ''),
        CASE
            WHEN LOWER(TRIM(p_mapel)) LIKE '%matematika%' THEN 'Bilangan'
            WHEN LOWER(TRIM(p_mapel)) LIKE '%inggris%' THEN 'Reading Comprehension'
            ELSE 'Teks Informasi'
        END
    );
    v_sub_elemen := COALESCE(
        NULLIF(TRIM(COALESCE(p_sub_elemen, '')), ''),
        LEFT(COALESCE(NULLIF(TRIM(p_competency_indicator), ''), 'Kompetensi TKA'), 120)
    );
    v_jenjang := UPPER(COALESCE(NULLIF(TRIM(COALESCE(p_jenjang, '')), ''), 'SEMUA'));
    v_opsi_kunci := jsonb_build_object(
        'opsi', COALESCE(p_options_json, '[]'::jsonb),
        'kunci', COALESCE(p_correct_answer, '0'::jsonb)
    );

    IF p_question_id IS NOT NULL THEN
        UPDATE public.question_bank
        SET mapel = p_mapel,
            jenjang = v_jenjang,
            elemen = v_elemen,
            sub_elemen = v_sub_elemen,
            level_code = p_level_code,
            level = p_level_code,
            cognitive_level = v_q_level,
            question_type = p_question_type::public.question_type_enum,
            competency_indicator = TRIM(p_competency_indicator),
            stimulus_type = v_mapped_stim::public.stimulus_type_enum,
            stimulus_data = p_stimulus_data,
            stimulus_content = p_stimulus_data,
            stimulus_payload = p_stimulus_data,
            question_text = TRIM(p_question_text),
            pertanyaan = TRIM(p_question_text),
            options_json = COALESCE(p_options_json, '[]'::jsonb),
            correct_answer = COALESCE(p_correct_answer, '0'::jsonb),
            opsi_kunci_json = v_opsi_kunci,
            hint_text = NULLIF(TRIM(p_hint_text), ''),
            petunjuk_visual = NULLIF(TRIM(p_hint_text), ''),
            explanation_text = NULLIF(TRIM(p_explanation_text), ''),
            is_official_exam = p_is_official_exam,
            is_drill_available = p_is_drill_available,
            is_active = TRUE
        WHERE id = p_question_id;

        RETURN jsonb_build_object('success', true, 'question_id', p_question_id, 'message', 'Butir soal berhasil diperbarui.');
    ELSE
        INSERT INTO public.question_bank (
            school_id, created_by, created_by_staff_id, mapel, jenjang, elemen, sub_elemen,
            level_code, level, cognitive_level, question_type,
            competency_indicator, stimulus_type, stimulus_data, stimulus_content, stimulus_payload,
            question_text, pertanyaan, options_json, correct_answer, opsi_kunci_json,
            hint_text, petunjuk_visual, explanation_text,
            is_official_exam, is_drill_available, is_active
        ) VALUES (
            v_staff.school_id, v_creator_user_id, v_staff.id, p_mapel, v_jenjang, v_elemen, v_sub_elemen,
            p_level_code, p_level_code, v_q_level, p_question_type::public.question_type_enum,
            TRIM(p_competency_indicator), v_mapped_stim::public.stimulus_type_enum, p_stimulus_data, p_stimulus_data, p_stimulus_data,
            TRIM(p_question_text), TRIM(p_question_text),
            COALESCE(p_options_json, '[]'::jsonb), COALESCE(p_correct_answer, '0'::jsonb), v_opsi_kunci,
            NULLIF(TRIM(p_hint_text), ''), NULLIF(TRIM(p_hint_text), ''), NULLIF(TRIM(p_explanation_text), ''),
            p_is_official_exam, p_is_drill_available, TRUE
        )
        RETURNING id INTO v_saved_id;

        RETURN jsonb_build_object('success', true, 'question_id', v_saved_id, 'message', 'Butir soal baru berhasil disimpan ke Bank Soal.');
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_question_preview(
    p_staff_id uuid,
    p_question_ids text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_staff RECORD;
    v_uuid_ids uuid[];
    v_items JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    SELECT COALESCE(array_agg(DISTINCT id_str::uuid), ARRAY[]::uuid[])
    INTO v_uuid_ids
    FROM unnest(COALESCE(p_question_ids, ARRAY[]::text[])) AS id_str
    WHERE TRIM(id_str) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

    IF COALESCE(array_length(v_uuid_ids, 1), 0) = 0 THEN
        RETURN jsonb_build_object('success', true, 'questions', '[]'::jsonb);
    END IF;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', q.id,
            'mapel', q.mapel,
            'jenjang', COALESCE(q.jenjang, 'SEMUA'),
            'elemen', q.elemen,
            'sub_elemen', q.sub_elemen,
            'level_code', COALESCE(q.level_code, q.level, 'level_0'),
            'question_type', q.question_type::text,
            'competency_indicator', q.competency_indicator,
            'stimulus_type', COALESCE(q.stimulus_type::text, 'none'),
            'stimulus_data', COALESCE(q.stimulus_data, q.stimulus_content, q.stimulus_payload),
            'stimulus_content', COALESCE(q.stimulus_content, q.stimulus_data, q.stimulus_payload),
            'question_text', COALESCE(q.question_text, q.pertanyaan, ''),
            'options_json', COALESCE(q.options_json, q.opsi_kunci_json->'opsi', '[]'::jsonb),
            'correct_answer', COALESCE(q.correct_answer, q.opsi_kunci_json->'kunci', '0'::jsonb),
            'hint_text', COALESCE(q.hint_text, q.petunjuk_visual),
            'explanation_text', q.explanation_text
        )
    ), '[]'::jsonb)
    INTO v_items
    FROM public.question_bank q
    WHERE q.id = ANY(v_uuid_ids)
      AND (q.school_id IS NULL OR q.school_id = v_staff.school_id OR v_staff.role IN ('super_admin', 'supervisor'));

    RETURN jsonb_build_object('success', true, 'questions', v_items);
END;
$function$;
