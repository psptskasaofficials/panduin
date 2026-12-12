CREATE OR REPLACE FUNCTION public.staff_get_student_diagnostic_report(
  p_session_token text,
  p_student_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_auth jsonb;
  v_staff public.staff_accounts%ROWTYPE;
  v_student_school uuid;
  v_student_supervisor uuid;
  v_result jsonb;
  v_active_schedule_id uuid;
  v_active_schedule_cycle_id uuid;
  v_v11_sessions jsonb := '[]'::jsonb;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_auth->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'message',
      COALESCE(v_auth->>'message', 'Sesi staf tidak valid atau telah berakhir.'));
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
  IF COALESCE((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN v_result;
  END IF;

  -- The legacy report does not provide scope_info. Resolve the active schedule
  -- directly from the student's school and active mapping cycle instead.
  IF v_staff.role IN ('headmaster', 'teacher') THEN
    SELECT ses.id, ses.cycle_id
    INTO v_active_schedule_id, v_active_schedule_cycle_id
    FROM public.school_exam_schedules ses
    JOIN public.mapping_cycles mc ON mc.id = ses.cycle_id
    WHERE ses.school_id = v_student_school
      AND ses.is_active = true
      AND mc.status = 'active'
    ORDER BY ses.exam_date DESC, ses.id DESC
    LIMIT 1;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', sess.id,
      'mapel', sess.mapel,
      'token_code', et.token_code,
      'determined_level', public.tka_v1_1_session_mastery_level(sess.id),
      'score_percentage', CASE WHEN score.item_count > 0
        THEN ROUND((score.correct_count::numeric / score.item_count::numeric) * 100)::integer
        ELSE 0 END,
      'answers_detail', COALESCE(answers.items, '[]'::jsonb),
      'cognitive_analysis', NULL,
      'created_at', COALESCE(sess.submitted_at, sess.started_at)
    ) ORDER BY COALESCE(sess.submitted_at, sess.started_at) DESC
  ), '[]'::jsonb)
  INTO v_v11_sessions
  FROM public.tka_v1_1_student_assessment_sessions sess
  LEFT JOIN public.exam_tokens et ON et.id = sess.exam_token_id
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::integer AS item_count,
           COUNT(*) FILTER (WHERE r.is_correct IS TRUE)::integer AS correct_count
    FROM public.tka_v1_1_student_assessment_items i
    LEFT JOIN public.tka_v1_1_student_responses r
      ON r.assessment_item_id = i.id AND r.session_id = sess.id
    WHERE i.session_id = sess.id
  ) score ON true
  LEFT JOIN LATERAL (
    SELECT jsonb_agg(
      jsonb_build_object(
        'no', i.position,
        'question_id', i.question_id,
        'question_type', COALESCE(i.question_payload->>'questionType', 'pg_tunggal'),
        'competency', COALESCE(i.question_payload->>'competencyLabel', 'Kompetensi belum tersedia'),
        'competency_indicator', COALESCE(i.question_payload->>'competencyLabel', 'Kompetensi belum tersedia'),
        'level_code', COALESCE(i.question_payload->>'levelCode', i.question_payload->>'level_code', q.level_code, q.level, q.cognitive_level::text),
        'user_answer', r.answer_payload,
        'is_correct', r.is_correct,
        'elemen', COALESCE(i.question_payload->>'elemen', i.question_payload->>'element', 'Umum'),
        'sub_elemen', COALESCE(i.question_payload->>'subElemen', i.question_payload->>'sub_elemen', '')
      ) ORDER BY i.position
    ) AS items
    FROM public.tka_v1_1_student_assessment_items i
    LEFT JOIN public.tka_v1_1_student_responses r
      ON r.assessment_item_id = i.id AND r.session_id = sess.id
    LEFT JOIN public.question_bank q ON q.id = i.question_id
    WHERE i.session_id = sess.id
  ) answers ON true
  WHERE sess.student_id = p_student_id
    AND sess.status = 'submitted'
    AND (
      (v_staff.role = 'super_admin' AND EXISTS (
        SELECT 1 FROM public.mapping_cycles mc
        WHERE mc.id = sess.cycle_id AND mc.status = 'active'
      ))
      OR (v_staff.role = 'supervisor' AND EXISTS (
        SELECT 1 FROM public.mapping_cycles mc
        WHERE mc.id = sess.cycle_id AND mc.supervisor_id = v_staff.id AND mc.status = 'active'
      ))
      OR (v_staff.role IN ('headmaster','teacher') AND sess.school_id = v_staff.school_id AND (
        (v_active_schedule_id IS NOT NULL AND sess.schedule_id = v_active_schedule_id)
        OR (sess.schedule_id IS NULL AND (
          v_active_schedule_cycle_id IS NULL OR sess.cycle_id = v_active_schedule_cycle_id
        ))
      ))
    );

  v_result := jsonb_set(
    v_result,
    '{sessions}',
    COALESCE(v_result->'sessions', '[]'::jsonb) || v_v11_sessions,
    true
  );

  RETURN v_result;
END;
$function$;
