-- Route staff monitoring RPC authentication through the canonical session validator.
-- This keeps expiry, revocation, active-account, and active-school checks consistent.
BEGIN;

CREATE OR REPLACE FUNCTION public.staff_get_monitoring_overview(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
  v_result jsonb;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_auth->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', COALESCE(v_auth->>'message', 'Sesi staf tidak valid atau telah berakhir.')
    );
  END IF;

  v_staff_id := NULLIF(v_auth->'staff'->>'id', '')::uuid;
  IF v_staff_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;

  v_result := public.staff_get_monitoring_overview(v_staff_id);
  IF COALESCE((v_result->>'success')::boolean, false) THEN
    SELECT pg_catalog.jsonb_set(
      v_result,
      '{students}',
      COALESCE(
        pg_catalog.jsonb_agg(item - 'parent_access_code'),
        '[]'::jsonb
      )
    )
    INTO v_result
    FROM pg_catalog.jsonb_array_elements(
      COALESCE(v_result->'students', '[]'::jsonb)
    ) item;
  END IF;

  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_student_diagnostic_report(
  p_session_token text,
  p_student_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_auth jsonb;
  v_staff public.staff_accounts%ROWTYPE;
  v_student_school uuid;
  v_student_supervisor uuid;
  v_result jsonb;
  v_student jsonb;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_auth->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', COALESCE(v_auth->>'message', 'Sesi staf tidak valid atau telah berakhir.')
    );
  END IF;

  SELECT s.* INTO v_staff
  FROM public.staff_accounts s
  WHERE s.id = NULLIF(v_auth->'staff'->>'id', '')::uuid
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;

  SELECT st.school_id, sc.supervisor_id
  INTO v_student_school, v_student_supervisor
  FROM public.students st
  LEFT JOIN public.schools sc ON sc.id = st.school_id
  WHERE st.id = p_student_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
  END IF;

  IF NOT (
    v_staff.role = 'super_admin'
    OR (v_staff.role = 'supervisor' AND v_student_supervisor IS NOT DISTINCT FROM v_staff.id)
    OR (v_staff.role IN ('headmaster', 'teacher') AND v_student_school = v_staff.school_id)
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses laporan murid ditolak.');
  END IF;

  v_result := public.staff_get_student_diagnostic_report(v_staff.id, p_student_id);
  IF COALESCE((v_result->>'success')::boolean, false) THEN
    v_student := v_result->'student';
    v_result := pg_catalog.jsonb_set(v_result, '{student}', jsonb_build_object(
      'id', v_student->'id',
      'nisn', v_student->'nisn',
      'nama_siswa', v_student->'nama_siswa',
      'kelas', v_student->'kelas',
      'school_id', v_student->'school_id',
      'nama_sekolah', v_student->'nama_sekolah',
      'npsn', v_student->'npsn',
      'active_level_bindo', v_student->'active_level_bindo',
      'active_level_mtk', v_student->'active_level_mtk',
      'active_level_bing', v_student->'active_level_bing',
      'nama_orang_tua', v_student->'nama_orang_tua'
    ));
  END IF;

  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_question_preview(
  p_session_token text,
  p_question_ids text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_auth->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', COALESCE(v_auth->>'message', 'Sesi staf tidak valid atau telah berakhir.')
    );
  END IF;

  v_staff_id := NULLIF(v_auth->'staff'->>'id', '')::uuid;
  IF v_staff_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;

  RETURN public.staff_get_question_preview(v_staff_id, p_question_ids);
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_live_exam_monitoring(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_auth jsonb;
  v_staff public.staff_accounts%ROWTYPE;
  v_students jsonb := '[]'::jsonb;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_auth->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', COALESCE(v_auth->>'message', 'Sesi staf berakhir. Silakan masuk kembali.')
    );
  END IF;

  SELECT s.* INTO v_staff
  FROM public.staff_accounts s
  WHERE s.id = NULLIF(v_auth->'staff'->>'id', '')::uuid
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf berakhir. Silakan masuk kembali.');
  END IF;

  SELECT COALESCE(pg_catalog.jsonb_agg(
    jsonb_build_object(
      'student_id', st.id,
      'nisn', st.nisn,
      'nama_siswa', st.nama_siswa,
      'kelas', st.kelas,
      'school_id', st.school_id,
      'nama_sekolah', sc.nama_sekolah,
      'mapel', live.mapel,
      'last_seen_at', live.last_seen_at,
      'is_visible', live.is_visible,
      'status', CASE
        WHEN live.student_id IS NULL THEN 'belum_mulai'
        WHEN EXISTS (
          SELECT 1 FROM public.assessment_sessions a
          WHERE a.student_id = st.id
            AND LOWER(TRIM(a.mapel)) = LOWER(TRIM(live.mapel))
            AND UPPER(TRIM(COALESCE(a.token_code, ''))) = UPPER(TRIM(et.token_code))
        ) THEN 'selesai'
        WHEN live.last_seen_at >= now() - interval '90 seconds' THEN 'aktif'
        ELSE 'terputus'
      END
    ) ORDER BY sc.nama_sekolah, st.kelas, st.nama_siswa
  ), '[]'::jsonb)
  INTO v_students
  FROM public.students st
  JOIN public.schools sc ON sc.id = st.school_id
  LEFT JOIN LATERAL (
    SELECT p.student_id, p.token_id, p.mapel, p.last_seen_at, p.is_visible
    FROM public.student_exam_presence p
    WHERE p.student_id = st.id
    ORDER BY p.last_seen_at DESC
    LIMIT 1
  ) live ON true
  LEFT JOIN public.exam_tokens et ON et.id = live.token_id
  WHERE
    v_staff.role = 'super_admin'
    OR (v_staff.role = 'supervisor' AND sc.supervisor_id = v_staff.id)
    OR (v_staff.role = 'headmaster' AND st.school_id = v_staff.school_id)
    OR (
      v_staff.role = 'teacher'
      AND st.school_id = v_staff.school_id
      AND (st.teacher_id = v_staff.id OR st.teacher_id IS NULL OR st.kelas = v_staff.kelas_binaan)
    );

  RETURN jsonb_build_object('success', true, 'students', v_students, 'refreshed_at', now());
END;
$function$;

COMMIT;
