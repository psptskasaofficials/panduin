-- Pastikan Latihan Mandiri berjalan di portal murid PANDU TKA tanpa pengisian ulang & tanpa duplikasi baris murid per jadwal.

CREATE OR REPLACE FUNCTION public.student_get_practice_schedules(
    p_npsn character varying,
    p_student_nisn character varying DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_school RECORD;
    v_schedules JSONB := '[]'::jsonb;
    v_attempts JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.is_active, TRUE) = FALSE OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', false,
            'code', 'CURATOR_DISABLED',
            'message', 'Layanan Latihan Mandiri NPSN sekolah Anda belum diaktifkan oleh Admin Dinas.'
        );
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(s) ORDER BY s.created_at DESC), '[]'::jsonb)
    INTO v_schedules
    FROM public.independent_practice_schedules s
    WHERE s.school_id = v_school.id
      AND s.is_active = TRUE
      AND CURRENT_DATE BETWEEN s.start_date AND s.end_date;

    IF NULLIF(TRIM(COALESCE(p_student_nisn, '')), '') IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(a) ORDER BY a.completed_at DESC), '[]'::jsonb)
        INTO v_attempts
        FROM (
            SELECT DISTINCT ON (schedule_id)
                id, schedule_id, student_nisn, student_name, mapel,
                total_questions, correct_count, score_percentage, completed_at
            FROM public.independent_practice_attempts
            WHERE school_id = v_school.id
              AND TRIM(student_nisn) = TRIM(p_student_nisn)
            ORDER BY schedule_id, completed_at DESC
        ) a;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'school', jsonb_build_object(
            'id', v_school.id,
            'npsn', v_school.npsn,
            'nama_sekolah', v_school.nama_sekolah,
            'jenjang', COALESCE(v_school.jenjang, 'SD')
        ),
        'schedules', v_schedules,
        'my_attempts', v_attempts
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.student_submit_practice_attempt(
    p_npsn character varying,
    p_schedule_id uuid,
    p_student_nisn character varying,
    p_student_name character varying,
    p_mapel character varying,
    p_total_questions integer,
    p_correct_count integer,
    p_score_percentage integer,
    p_answers_summary jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_school RECORD;
    v_student_id UUID;
    v_clean_nisn VARCHAR;
    v_clean_name VARCHAR;
    v_attempt_id UUID;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses latihan mandiri NPSN ini tidak aktif.');
    END IF;

    v_clean_nisn := COALESCE(NULLIF(TRIM(p_student_nisn), ''), 'LATIHAN');
    v_clean_name := COALESCE(NULLIF(TRIM(p_student_name), ''), 'Peserta Latihan');

    SELECT id INTO v_student_id
    FROM public.students
    WHERE school_id = v_school.id AND TRIM(nisn) = v_clean_nisn
    LIMIT 1;

    -- Cegah duplikasi baris murid pada jadwal latihan yang sama: perbarui jika sudah ada
    SELECT id INTO v_attempt_id
    FROM public.independent_practice_attempts
    WHERE schedule_id = p_schedule_id
      AND school_id = v_school.id
      AND TRIM(student_nisn) = v_clean_nisn
    ORDER BY completed_at DESC
    LIMIT 1;

    IF v_attempt_id IS NOT NULL THEN
        UPDATE public.independent_practice_attempts
        SET student_id = COALESCE(v_student_id, student_id),
            student_name = v_clean_name,
            mapel = p_mapel,
            total_questions = GREATEST(1, COALESCE(p_total_questions, 10)),
            correct_count = GREATEST(0, COALESCE(p_correct_count, 0)),
            score_percentage = GREATEST(0, LEAST(100, COALESCE(p_score_percentage, 0))),
            answers_summary_json = COALESCE(p_answers_summary, '[]'::jsonb),
            completed_at = NOW()
        WHERE id = v_attempt_id;
    ELSE
        INSERT INTO public.independent_practice_attempts (
            schedule_id, school_id, student_id, student_nisn, student_name, mapel,
            total_questions, correct_count, score_percentage, answers_summary_json
        ) VALUES (
            p_schedule_id, v_school.id, v_student_id,
            v_clean_nisn, v_clean_name, p_mapel,
            GREATEST(1, COALESCE(p_total_questions, 10)),
            GREATEST(0, COALESCE(p_correct_count, 0)),
            GREATEST(0, LEAST(100, COALESCE(p_score_percentage, 0))),
            COALESCE(p_answers_summary, '[]'::jsonb)
        )
        RETURNING id INTO v_attempt_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'attempt_id', v_attempt_id,
        'message', 'Hasil latihan mandiri berhasil dicatat tanpa memengaruhi pemetaan siklus resmi.'
    );
END;
$function$;
