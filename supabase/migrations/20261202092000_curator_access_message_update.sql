-- Samakan pesan penolakan akses NPSN pada RPC Kurator sesuai permintaan UI

CREATE OR REPLACE FUNCTION public.curator_login_by_npsn(
    p_npsn character varying,
    p_author_name character varying DEFAULT 'Pendidik Sekolah'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_school RECORD;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'NPSN tidak ditemukan di Data Sekolah PANDU TKA.');
    END IF;

    IF COALESCE(v_school.is_active, TRUE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses Di Tolak : Silahkan hubungi Admin untuk membuka akses');
    END IF;

    IF COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', false,
            'code', 'CURATOR_DISABLED',
            'message', 'Akses Di Tolak : Silahkan hubungi Admin untuk membuka akses'
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'school', jsonb_build_object(
            'id', v_school.id,
            'npsn', v_school.npsn,
            'nama_sekolah', v_school.nama_sekolah,
            'jenjang', COALESCE(v_school.jenjang, 'SD'),
            'kecamatan', v_school.kecamatan,
            'kabupaten', v_school.kabupaten,
            'curator_access_active', v_school.curator_access_active
        ),
        'author_name', COALESCE(NULLIF(TRIM(p_author_name), ''), 'Pendidik ' || v_school.nama_sekolah)
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.curator_get_workspace(p_npsn character varying)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_school RECORD;
    v_drafts JSONB := '[]'::jsonb;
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
            'message', 'Akses Di Tolak : Silahkan hubungi Admin untuk membuka akses'
        );
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(d) ORDER BY COALESCE(d.linked_group_id::text, d.id::text), d.linked_order ASC, d.created_at DESC), '[]'::jsonb)
    INTO v_drafts
    FROM public.curator_question_drafts d
    WHERE d.school_id = v_school.id AND COALESCE(d.is_active, TRUE) = TRUE;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', s.id,
            'school_id', s.school_id,
            'npsn', s.npsn,
            'title', s.title,
            'mapel', s.mapel,
            'jenjang', s.jenjang,
            'question_count', s.question_count,
            'duration_minutes', s.duration_minutes,
            'start_date', s.start_date,
            'end_date', s.end_date,
            'question_source', s.question_source,
            'is_active', s.is_active,
            'created_at', s.created_at,
            'attempt_count', (SELECT COUNT(*) FROM public.independent_practice_attempts a WHERE a.schedule_id = s.id)
        ) ORDER BY s.created_at DESC
    ), '[]'::jsonb)
    INTO v_schedules
    FROM public.independent_practice_schedules s
    WHERE s.school_id = v_school.id;

    SELECT COALESCE(jsonb_agg(row_to_json(a) ORDER BY a.completed_at DESC), '[]'::jsonb)
    INTO v_attempts
    FROM (
        SELECT id, schedule_id, student_nisn, student_name, mapel, total_questions, correct_count, score_percentage, completed_at
        FROM public.independent_practice_attempts
        WHERE school_id = v_school.id
        ORDER BY completed_at DESC
        LIMIT 100
    ) a;

    RETURN jsonb_build_object(
        'success', true,
        'school', jsonb_build_object(
            'id', v_school.id,
            'npsn', v_school.npsn,
            'nama_sekolah', v_school.nama_sekolah,
            'jenjang', COALESCE(v_school.jenjang, 'SD'),
            'curator_access_active', v_school.curator_access_active
        ),
        'drafts', v_drafts,
        'schedules', v_schedules,
        'attempts', v_attempts
    );
END;
$function$;
