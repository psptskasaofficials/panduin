-- Teacher-side search and recovery for the official V1 exam path.
-- Additive only: keeps answer progress and finalized assessment results intact.

CREATE TABLE IF NOT EXISTS public.teacher_exam_recovery_events (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  teacher_id uuid NOT NULL,
  student_id uuid NOT NULL,
  token_id uuid NOT NULL,
  mapel text NOT NULL,
  action text NOT NULL CHECK (action IN ('session_reset')),
  reason text NOT NULL DEFAULT 'Pemulihan sesi ujian',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.teacher_exam_recovery_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.teacher_exam_recovery_events FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.teacher_search_exam_recovery_secure(
  p_session_token text,
  p_query text,
  p_limit integer DEFAULT 20
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_teacher_id uuid;
  v_staff public.staff_accounts%rowtype;
  v_query text := trim(coalesce(p_query, ''));
  v_rows jsonb := '[]'::jsonb;
BEGIN
  v_teacher_id := public.staff_require_role_session(p_session_token, 'teacher');
  SELECT * INTO v_staff FROM public.staff_accounts WHERE id = v_teacher_id AND is_active = true;
  IF NOT FOUND OR v_staff.school_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akun Guru atau sekolah tidak valid.');
  END IF;
  IF length(v_query) < 3 THEN
    RETURN jsonb_build_object('success', false, 'code', 'QUERY_TOO_SHORT', 'message', 'Masukkan minimal 3 karakter nama atau NISN.');
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.nama_siswa, q.exam_date DESC, q.mapel), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      st.id AS student_id,
      st.nama_siswa,
      st.nisn,
      st.kelas,
      t.id AS token_id,
      t.token_code,
      t.token_label,
      t.mapel_scope AS mapel,
      t.schedule_id,
      sch.session_label,
      sch.exam_date,
      mc.cycle_name,
      coalesce(sess.session_state, 'not_started') AS session_state,
      sess.session_id,
      sess.session_created_at,
      sess.session_expires_at,
      sess.progress_updated_at,
      reset_event.last_reset_at,
      coalesce(sess.answered_count, 0) AS answered_count,
      CASE
        WHEN EXISTS (
          SELECT 1 FROM public.assessment_sessions a
          WHERE a.student_id = st.id
            AND lower(trim(a.mapel)) = lower(trim(t.mapel_scope))
            AND coalesce(a.token_code, '') <> ''
            AND (
              upper(trim(a.token_code)) = upper(trim(t.token_code))
              OR (t.cycle_id IS NOT NULL AND a.cycle_id = t.cycle_id)
            )
        ) OR EXISTS (
          SELECT 1 FROM public.exam_token_usages u
          LEFT JOIN public.exam_tokens used_token ON used_token.id = u.token_id
          WHERE u.student_id = st.id
            AND lower(trim(u.mapel)) = lower(trim(t.mapel_scope))
            AND (
              u.token_id = t.id
              OR (t.cycle_id IS NOT NULL AND used_token.cycle_id = t.cycle_id)
            )
        ) THEN 'submitted'
        WHEN sess.session_id IS NOT NULL AND sess.session_state = 'in_progress' THEN 'in_progress'
        WHEN sess.session_id IS NOT NULL THEN 'interrupted'
        ELSE 'not_started'
      END AS work_status
    FROM public.students st
    JOIN public.exam_tokens t
      ON t.school_id = st.school_id
     AND t.teacher_id = v_teacher_id
    LEFT JOIN public.school_exam_schedules sch ON sch.id = t.schedule_id
    LEFT JOIN public.mapping_cycles mc ON mc.id = t.cycle_id
    LEFT JOIN LATERAL (
      SELECT
        s.id AS session_id,
        s.created_at AS session_created_at,
        s.expires_at AS session_expires_at,
        CASE WHEN s.revoked_at IS NULL AND s.expires_at > now()
             THEN 'in_progress' ELSE 'interrupted' END AS session_state,
        p.updated_at AS progress_updated_at,
        CASE WHEN p.answers IS NULL THEN 0
             ELSE (SELECT count(*) FROM jsonb_each(p.answers) e WHERE e.value IS NOT NULL AND e.value <> 'null'::jsonb)
        END AS answered_count
      FROM public.student_exam_monitoring_sessions s
      LEFT JOIN public.student_exam_progress p ON p.session_id = s.id
      WHERE s.student_id = st.id AND s.token_id = t.id
        AND lower(trim(s.mapel)) = lower(trim(t.mapel_scope))
      ORDER BY s.created_at DESC
      LIMIT 1
    ) sess ON true
    LEFT JOIN LATERAL (
      SELECT max(e.created_at) AS last_reset_at
      FROM public.teacher_exam_recovery_events e
      WHERE e.student_id = st.id AND e.token_id = t.id
        AND lower(trim(e.mapel)) = lower(trim(t.mapel_scope))
    ) reset_event ON true
    WHERE st.school_id = v_staff.school_id
      AND (st.nama_siswa ILIKE '%' || v_query || '%' OR st.nisn ILIKE '%' || v_query || '%')
    ORDER BY st.nama_siswa, sch.exam_date DESC, t.mapel_scope
    LIMIT greatest(1, least(coalesce(p_limit, 20), 50))
  ) q;

  RETURN jsonb_build_object('success', true, 'results', v_rows);
END;
$$;

CREATE OR REPLACE FUNCTION public.teacher_reset_exam_session_secure(
  p_session_token text,
  p_student_id uuid,
  p_token_id uuid,
  p_reason text DEFAULT 'Pemulihan sesi ujian'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_teacher_id uuid;
  v_staff public.staff_accounts%rowtype;
  v_token public.exam_tokens%rowtype;
  v_mapel text;
  v_revoked integer := 0;
BEGIN
  v_teacher_id := public.staff_require_role_session(p_session_token, 'teacher');
  SELECT * INTO v_staff FROM public.staff_accounts WHERE id = v_teacher_id AND is_active = true;
  IF NOT FOUND OR v_staff.school_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akun Guru atau sekolah tidak valid.');
  END IF;

  SELECT * INTO v_token
  FROM public.exam_tokens
  WHERE id = p_token_id AND teacher_id = v_teacher_id AND school_id = v_staff.school_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'code', 'TOKEN_NOT_FOUND', 'message', 'Token tidak ditemukan atau bukan milik Guru ini.');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.students st
    WHERE st.id = p_student_id AND st.school_id = v_staff.school_id
  ) THEN
    RETURN jsonb_build_object('success', false, 'code', 'STUDENT_NOT_FOUND', 'message', 'Murid tidak ditemukan di sekolah Anda.');
  END IF;

  v_mapel := v_token.mapel_scope;
  IF EXISTS (
    SELECT 1 FROM public.assessment_sessions a
    WHERE a.student_id = p_student_id
      AND lower(trim(a.mapel)) = lower(trim(v_mapel))
      AND coalesce(a.token_code, '') <> ''
      AND (
        upper(trim(a.token_code)) = upper(trim(v_token.token_code))
        OR (v_token.cycle_id IS NOT NULL AND a.cycle_id = v_token.cycle_id)
      )
  ) OR EXISTS (
    SELECT 1 FROM public.exam_token_usages u
    LEFT JOIN public.exam_tokens used_token ON used_token.id = u.token_id
    WHERE u.student_id = p_student_id
      AND lower(trim(u.mapel)) = lower(trim(v_mapel))
      AND (
        u.token_id = v_token.id
        OR (v_token.cycle_id IS NOT NULL AND used_token.cycle_id = v_token.cycle_id)
      )
  ) THEN
    RETURN jsonb_build_object('success', false, 'code', 'SESSION_FINALIZED', 'message', 'Hasil ujian sudah final. Reset tidak diizinkan.');
  END IF;

  UPDATE public.student_exam_monitoring_sessions
  SET revoked_at = coalesce(revoked_at, now())
  WHERE student_id = p_student_id
    AND token_id = p_token_id
    AND lower(trim(mapel)) = lower(trim(v_mapel))
    AND revoked_at IS NULL;
  GET DIAGNOSTICS v_revoked = ROW_COUNT;

  IF v_revoked = 0 THEN
    RETURN jsonb_build_object('success', false, 'code', 'SESSION_ALREADY_RESET', 'message', 'Sesi ini sudah dinonaktifkan. Murid dapat memasukkan token kembali untuk melanjutkan progres.');
  END IF;

  INSERT INTO public.teacher_exam_recovery_events(teacher_id, student_id, token_id, mapel, action, reason)
  VALUES (v_teacher_id, p_student_id, p_token_id, v_mapel, 'session_reset',
          left(coalesce(nullif(trim(p_reason), ''), 'Pemulihan sesi ujian'), 250));

  RETURN jsonb_build_object(
    'success', true,
    'revoked_sessions', v_revoked,
    'message', 'Sesi lama berhasil dinonaktifkan. Progres tersimpan tetap dipertahankan; murid dapat memasukkan token kembali.'
  );
END;
$$;

-- Re-entering the same token creates a fresh session credential. Carry the last
-- server-side answer snapshot forward so the existing secure load RPC can resume it.
CREATE OR REPLACE FUNCTION public.student_start_exam_monitoring_session_legacy(
  p_nisn character varying,
  p_token_code character varying,
  p_mapel character varying
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = 'public', 'extensions', 'pg_temp'
AS $$
DECLARE
  v_verification jsonb;
  v_student_id uuid;
  v_token_id uuid;
  v_expires_at timestamptz;
  v_session_token text;
  v_new_session_id uuid;
BEGIN
  v_verification := public.student_verify_exam_token(p_nisn, p_token_code, p_mapel);
  IF coalesce((v_verification->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN v_verification;
  END IF;

  v_student_id := (SELECT id FROM public.students WHERE trim(nisn) = trim(p_nisn) LIMIT 1);
  v_token_id := nullif(v_verification->>'token_id', '')::uuid;
  SELECT least(coalesce(valid_until, now() + interval '3 hours'), now() + interval '3 hours')
    INTO v_expires_at
  FROM public.exam_tokens WHERE id = v_token_id;

  v_session_token := encode(extensions.gen_random_bytes(32), 'hex');
  INSERT INTO public.student_exam_monitoring_sessions(student_id, token_id, mapel, token_hash, expires_at)
  VALUES (
    v_student_id, v_token_id, p_mapel,
    extensions.digest(convert_to(v_session_token, 'UTF8'), 'sha256'),
    coalesce(v_expires_at, now() + interval '3 hours')
  )
  RETURNING id INTO v_new_session_id;

  INSERT INTO public.student_exam_progress(session_id, answers, ragu_flags, current_index, updated_at)
  SELECT v_new_session_id, p.answers, p.ragu_flags, p.current_index, p.updated_at
  FROM public.student_exam_monitoring_sessions old_s
  JOIN public.student_exam_progress p ON p.session_id = old_s.id
  WHERE old_s.student_id = v_student_id
    AND old_s.token_id = v_token_id
    AND lower(trim(old_s.mapel)) = lower(trim(p_mapel))
    AND old_s.id <> v_new_session_id
  ORDER BY old_s.created_at DESC
  LIMIT 1
  ON CONFLICT (session_id) DO NOTHING;

  RETURN v_verification || jsonb_build_object(
    'exam_session_token', v_session_token,
    'session_expires_at', coalesce(v_expires_at, now() + interval '3 hours')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.teacher_search_exam_recovery_secure(text, text, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.teacher_reset_exam_session_secure(text, uuid, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.student_start_exam_monitoring_session_legacy(character varying, character varying, character varying) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.teacher_search_exam_recovery_secure(text, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.teacher_reset_exam_session_secure(text, uuid, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.student_start_exam_monitoring_session_legacy(character varying, character varying, character varying) TO anon, authenticated;
