-- Preserve exam tokens that have already been used by a student assessment session.
-- Cycle/schedule cleanup may still remove unused stale tokens, but must never
-- delete a token referenced by tka_v1_1_student_assessment_sessions.

CREATE OR REPLACE FUNCTION public.cleanup_out_of_schedule_exam_tokens(
    p_school_id uuid DEFAULT NULL::uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
    v_cur_time TIME := (NOW() AT TIME ZONE 'Asia/Jakarta')::TIME;
    v_deleted_count INT := 0;
BEGIN
    DELETE FROM public.exam_tokens t
    WHERE (p_school_id IS NULL OR t.school_id = p_school_id)
      -- Keep historical tokens: a student assessment session still references them.
      AND NOT EXISTS (
          SELECT 1
          FROM public.tka_v1_1_student_assessment_sessions sess
          WHERE sess.exam_token_id = t.id
      )
      AND NOT EXISTS (
          SELECT 1
          FROM public.school_exam_schedules s
          JOIN public.mapping_cycles c ON c.id = s.cycle_id
          WHERE s.id = t.schedule_id
            AND s.school_id = t.school_id
            AND COALESCE(s.is_active, TRUE) = TRUE
            AND c.status = 'active'
            AND v_today >= c.start_date
            AND v_today <= c.end_date
            AND s.exam_date = v_today
            AND v_cur_time >= s.start_time
            AND v_cur_time <= s.end_time
            AND (t.valid_until IS NULL OR NOW() <= t.valid_until)
      );

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    RETURN v_deleted_count;
END;
$function$;

COMMENT ON FUNCTION public.cleanup_out_of_schedule_exam_tokens(uuid) IS
'Deletes only unused out-of-schedule exam tokens. Tokens referenced by student assessment sessions are retained as historical records.';
