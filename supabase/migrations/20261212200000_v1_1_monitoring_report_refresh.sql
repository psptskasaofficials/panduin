-- Refresh the V1.1 monitoring/report RPCs with combined legacy + V1.1 totals,
-- then apply the sequential mastery classifier used by the student report.
-- Include V1.1 submitted diagnostic sessions in staff monitoring and student reports.
-- Keeps legacy sessions readable while making V1.1 results visible to all authorized staff roles.
BEGIN;

-- Shared five-level mastery classifier for V1.1 reports and monitoring.
CREATE OR REPLACE FUNCTION public.tka_v1_1_session_mastery_level(p_session_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  WITH level_order(level_key, sort_order) AS (
    VALUES ('intervensi', 1), ('level_0', 2), ('level_1_2', 3), ('cakap', 4), ('mahir', 5)
  ),
  evidence AS (
    SELECT
      CASE lower(coalesce(i.question_payload->>'levelCode', i.question_payload->>'level_code',
                          q.level_code, q.level, q.cognitive_level::text, ''))
        WHEN 'prasyarat' THEN 'intervensi'
        WHEN 'level_1' THEN 'level_1_2'
        ELSE lower(coalesce(i.question_payload->>'levelCode', i.question_payload->>'level_code',
                            q.level_code, q.level, q.cognitive_level::text, ''))
      END AS level_key,
      count(*)::integer AS total,
      count(*) FILTER (WHERE r.is_correct IS TRUE)::integer AS correct
    FROM public.tka_v1_1_student_assessment_items i
    JOIN public.tka_v1_1_student_responses r
      ON r.session_id = i.session_id AND r.assessment_item_id = i.id
    LEFT JOIN public.question_bank q ON q.id = i.question_id
    WHERE i.session_id = p_session_id
      AND r.is_correct IS NOT NULL
    GROUP BY 1
  ),
  first_failed AS (
    SELECT min(lo.sort_order) AS sort_order
    FROM level_order lo
    LEFT JOIN evidence e ON e.level_key = lo.level_key
    WHERE coalesce(e.total, 0) < 2
       OR coalesce(e.correct, 0) < ceil(coalesce(e.total, 0)::numeric * 0.5)
  )
  SELECT CASE
    WHEN f.sort_order IS NULL THEN 'mahir'
    WHEN f.sort_order = 5 THEN 'cakap'
    ELSE lo.level_key
  END
  FROM first_failed f
  LEFT JOIN level_order lo ON lo.sort_order = f.sort_order;
$function$;

REVOKE ALL ON FUNCTION public.tka_v1_1_session_mastery_level(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.staff_get_monitoring_overview(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_auth jsonb;
  v_staff public.staff_accounts%ROWTYPE;
  v_result jsonb;
  v_student jsonb;
  v_students jsonb := '[]'::jsonb;
  v_sessions_count integer;
  v_avg_score integer;
  v_legacy_sessions_count integer := 0;
  v_legacy_avg_score integer;
  v_combined_avg_score integer;
  v_levels jsonb := '{}'::jsonb;
  v_v11_total integer := 0;
  v_active_cycle_id uuid;
  v_active_schedule_id uuid;
  v_active_schedule_cycle_id uuid;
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

  v_result := public.staff_get_monitoring_overview(v_staff.id);
  IF COALESCE((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN v_result;
  END IF;

  v_active_cycle_id := NULLIF(v_result->'scope_info'->>'active_cycle_id', '')::uuid;
  v_active_schedule_id := NULLIF(v_result->'scope_info'->>'active_schedule_id', '')::uuid;
  IF v_active_schedule_id IS NOT NULL THEN
    SELECT s.cycle_id INTO v_active_schedule_cycle_id
    FROM public.school_exam_schedules s WHERE s.id = v_active_schedule_id;
  END IF;

  FOR v_student IN
    SELECT value FROM jsonb_array_elements(COALESCE(v_result->'students', '[]'::jsonb))
  LOOP
    SELECT
      COUNT(*)::integer,
      CASE WHEN COUNT(*) = 0 THEN NULL
        ELSE ROUND(AVG(
          CASE WHEN totals.item_count > 0
            THEN (totals.correct_count::numeric / totals.item_count::numeric) * 100
            ELSE NULL END
        ))::integer
      END
    INTO v_sessions_count, v_avg_score
    FROM public.tka_v1_1_student_assessment_sessions sess
    JOIN public.students st ON st.id = sess.student_id
    LEFT JOIN LATERAL (
      SELECT COUNT(*)::integer AS item_count,
             COUNT(*) FILTER (WHERE r.is_correct IS TRUE)::integer AS correct_count
      FROM public.tka_v1_1_student_assessment_items i
      LEFT JOIN public.tka_v1_1_student_responses r
        ON r.assessment_item_id = i.id AND r.session_id = sess.id
      WHERE i.session_id = sess.id
    ) totals ON true
    WHERE sess.student_id = (v_student->>'id')::uuid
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

    v_legacy_sessions_count := COALESCE(NULLIF(v_student->>'scoped_sessions_count', '')::integer, 0);
    v_legacy_avg_score := NULLIF(v_student->>'scoped_avg_score', '')::integer;
    v_student := jsonb_set(v_student, '{scoped_sessions_count}',
      to_jsonb(v_legacy_sessions_count + COALESCE(v_sessions_count, 0)), true);
    IF v_avg_score IS NOT NULL THEN
      IF v_legacy_avg_score IS NOT NULL AND v_legacy_sessions_count > 0 THEN
        v_combined_avg_score := ROUND(
          ((v_legacy_avg_score::numeric * v_legacy_sessions_count)
            + (v_avg_score::numeric * COALESCE(v_sessions_count, 0)))
          / NULLIF(v_legacy_sessions_count + COALESCE(v_sessions_count, 0), 0)
        )::integer;
      ELSE
        v_combined_avg_score := v_avg_score;
      END IF;
      v_student := jsonb_set(v_student, '{scoped_avg_score}', to_jsonb(v_combined_avg_score), true);
    END IF;

    SELECT COALESCE(jsonb_object_agg(latest.mapel, latest.mastery_level), '{}'::jsonb)
    INTO v_levels
    FROM (
      SELECT DISTINCT ON (sess.mapel)
        sess.mapel,
        public.tka_v1_1_session_mastery_level(sess.id) AS mastery_level
      FROM public.tka_v1_1_student_assessment_sessions sess
      WHERE sess.student_id = (v_student->>'id')::uuid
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
        )
      ORDER BY sess.mapel, COALESCE(sess.submitted_at, sess.started_at) DESC
    ) latest
    WHERE latest.mastery_level IS NOT NULL;

    IF v_levels ? 'Bahasa Indonesia' THEN
      v_student := jsonb_set(v_student, '{active_level_bindo}', v_levels->'Bahasa Indonesia', true);
    END IF;
    IF v_levels ? 'Matematika' THEN
      v_student := jsonb_set(v_student, '{active_level_mtk}', v_levels->'Matematika', true);
    END IF;
    IF v_levels ? 'Bahasa Inggris' THEN
      v_student := jsonb_set(v_student, '{active_level_bing}', v_levels->'Bahasa Inggris', true);
    END IF;

    v_students := v_students || jsonb_build_array(v_student);
  END LOOP;

  SELECT COUNT(*)::integer INTO v_v11_total
  FROM public.tka_v1_1_student_assessment_sessions sess
  WHERE sess.status = 'submitted'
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

  v_result := jsonb_set(v_result, '{students}', v_students, true);
  v_result := jsonb_set(
    v_result,
    '{scope_info,scoped_sessions_total}',
    to_jsonb(COALESCE(NULLIF(v_result->'scope_info'->>'scoped_sessions_total','')::integer,0) + v_v11_total),
    true
  );

  -- Never expose parent access codes through monitoring.
  SELECT jsonb_set(v_result, '{students}',
    COALESCE(jsonb_agg(item - 'parent_access_code'), '[]'::jsonb))
  INTO v_result
  FROM jsonb_array_elements(COALESCE(v_result->'students', '[]'::jsonb)) item;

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

  v_active_schedule_id := NULLIF(v_result->'scope_info'->>'active_schedule_id', '')::uuid;
  IF v_active_schedule_id IS NOT NULL THEN
    SELECT s.cycle_id INTO v_active_schedule_cycle_id
    FROM public.school_exam_schedules s WHERE s.id = v_active_schedule_id;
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

COMMIT;

BEGIN;
CREATE OR REPLACE FUNCTION public.tka_v1_1_session_mastery_level(p_session_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  WITH level_order(level_key, sort_order) AS (
    VALUES ('intervensi', 1), ('level_0', 2), ('level_1_2', 3), ('cakap', 4), ('mahir', 5)
  ),
  evidence AS (
    SELECT
      CASE lower(coalesce(i.question_payload->>'levelCode', i.question_payload->>'level_code',
                          q.level_code, q.level, q.cognitive_level::text, ''))
        WHEN 'prasyarat' THEN 'intervensi'
        WHEN 'level_1' THEN 'level_1_2'
        ELSE lower(coalesce(i.question_payload->>'levelCode', i.question_payload->>'level_code',
                            q.level_code, q.level, q.cognitive_level::text, ''))
      END AS level_key,
      count(*)::integer AS total,
      count(*) FILTER (WHERE r.is_correct IS TRUE)::integer AS correct
    FROM public.tka_v1_1_student_assessment_items i
    JOIN public.tka_v1_1_student_responses r
      ON r.session_id = i.session_id AND r.assessment_item_id = i.id
    LEFT JOIN public.question_bank q ON q.id = i.question_id
    WHERE i.session_id = p_session_id AND r.is_correct IS NOT NULL
    GROUP BY 1
  ),
  first_failed AS (
    SELECT min(lo.sort_order) AS sort_order
    FROM level_order lo
    LEFT JOIN evidence e ON e.level_key = lo.level_key
    WHERE coalesce(e.total, 0) < 2
       OR coalesce(e.correct, 0) < ceil(coalesce(e.total, 0)::numeric * 0.5)
  )
  SELECT CASE
    WHEN f.sort_order IS NULL THEN 'mahir'
    WHEN f.sort_order = 5 THEN 'cakap'
    ELSE lo.level_key
  END
  FROM first_failed f
  LEFT JOIN level_order lo ON lo.sort_order = f.sort_order;
$function$;
REVOKE ALL ON FUNCTION public.tka_v1_1_session_mastery_level(uuid) FROM PUBLIC, anon, authenticated;
COMMIT;