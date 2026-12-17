-- PANDU TKA V1.1: lock answers at the original deadline, allow a 120-second
-- submission window, and finalize from the last server-saved answers.
-- This migration is intentionally limited to V1.1 assessment tables/RPCs.

BEGIN;

-- Autosave must stop at expires_at, but it must not mark the session expired
-- immediately: the session remains available for the 120-second submit window.
DO $migration$
DECLARE
  v_definition text;
  v_patched text;
  v_old text := $old$
  IF v_session.expires_at <= v_now THEN
    UPDATE public.tka_v1_1_student_assessment_sessions
      SET status = 'expired', updated_at = v_now
      WHERE id = p_session_id AND student_id = p_student_id;
    INSERT INTO public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
      VALUES (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    RETURN jsonb_build_object('expired', true, 'savedCount', 0);
  END IF;
$old$;
  v_new text := $new$
  IF v_session.expires_at <= v_now THEN
    RETURN jsonb_build_object('expired', true, 'savedCount', 0);
  END IF;
$new$;
BEGIN
  v_definition := pg_get_functiondef(
    'public.tka_v1_1_save_student_assessment_responses(uuid,uuid,jsonb)'::regprocedure
  );
  v_patched := replace(v_definition, v_old, v_new);
  IF v_patched = v_definition THEN
    RAISE EXCEPTION 'Could not patch V1.1 autosave expiry guard; exact source block did not match.';
  END IF;
  EXECUTE v_patched;
END;
$migration$;

-- The ordinary scoring RPC rejects client-supplied submissions at expires_at.
-- The saved-answer helper below alone may submit the server snapshot during
-- the 120-second grace window or finalize it after that window.
DO $migration$
DECLARE
  v_definition text;
  v_patched text;
  v_old text := $old$
  if v_session.expires_at <= v_now then
    update public.tka_v1_1_student_assessment_sessions
    set status = 'expired', updated_at = v_now
    where id = p_session_id;
    insert into public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
    values (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    return jsonb_build_object('alreadySubmitted', false, 'expired', true);
  end if;
$old$;
  v_new text := $new$
  if v_session.expires_at <= v_now
     and coalesce(current_setting('app.v11_auto_finalize', true), 'false') <> 'true' then
    return jsonb_build_object('alreadySubmitted', false, 'expired', true);
  end if;
$new$;
BEGIN
  v_definition := pg_get_functiondef(
    'public.tka_v1_1_submit_student_assessment(uuid,uuid,jsonb)'::regprocedure
  );
  v_patched := replace(v_definition, v_old, v_new);
  IF v_patched = v_definition THEN
    RAISE EXCEPTION 'Could not patch V1.1 submit expiry guard; exact source block did not match.';
  END IF;
  EXECUTE v_patched;
END;
$migration$;

-- Submit the last server-persisted answer snapshot. Client-supplied answers are
-- deliberately not accepted by this RPC, preventing edits during the grace window.
CREATE OR REPLACE FUNCTION public.tka_v1_1_submit_saved_assessment(
  p_session_id uuid,
  p_student_id uuid,
  p_after_grace boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_session public.tka_v1_1_student_assessment_sessions%ROWTYPE;
  v_answers jsonb;
  v_result jsonb;
  v_now timestamptz;
BEGIN
  IF p_session_id IS NULL OR p_student_id IS NULL THEN
    RAISE EXCEPTION USING errcode = '22023', message = 'invalid_assessment_identity';
  END IF;

  SELECT * INTO v_session
  FROM public.tka_v1_1_student_assessment_sessions
  WHERE id = p_session_id AND student_id = p_student_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING errcode = 'P0002', message = 'assessment_not_found';
  END IF;

  -- Read the clock after acquiring the row lock so lock wait time cannot
  -- extend the student's submission window.
  v_now := clock_timestamp();

  IF v_session.status = 'submitted' THEN
    SELECT result_payload INTO v_result
    FROM public.tka_v1_1_diagnostic_results
    WHERE session_id = p_session_id AND student_id = p_student_id;
    IF v_result IS NULL THEN
      RAISE EXCEPTION USING errcode = '55000', message = 'submitted_result_missing';
    END IF;
    RETURN jsonb_build_object('alreadySubmitted', true, 'result', v_result);
  END IF;

  IF v_session.status <> 'in_progress' THEN
    RAISE EXCEPTION USING errcode = '55000', message = 'assessment_not_in_progress';
  END IF;

  IF p_after_grace IS TRUE THEN
    IF v_session.expires_at + interval '120 seconds' > v_now THEN
      RAISE EXCEPTION USING errcode = '55000', message = 'assessment_grace_not_finished';
    END IF;
  ELSE
    IF v_session.expires_at > v_now
       OR v_session.expires_at + interval '120 seconds' <= v_now THEN
      RAISE EXCEPTION USING errcode = '55000', message = 'assessment_not_in_grace_window';
    END IF;
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'itemId', i.id,
        'answer', r.answer_payload,
        'isFlagged', false
      )
      ORDER BY i.position
    ),
    '[]'::jsonb
  )
  INTO v_answers
  FROM public.tka_v1_1_student_assessment_items i
  LEFT JOIN public.tka_v1_1_student_responses r
    ON r.session_id = i.session_id
   AND r.assessment_item_id = i.id
  WHERE i.session_id = p_session_id;

  IF jsonb_array_length(v_answers) <> 30 THEN
    RAISE EXCEPTION USING errcode = '55000', message = 'assessment_item_package_incomplete';
  END IF;

  -- Ragu-ragu markers are cleared only after the original deadline. They must
  -- not prevent automatic finalization of an exam whose editing period ended.
  UPDATE public.tka_v1_1_student_responses
  SET is_flagged = false, updated_at = v_now
  WHERE session_id = p_session_id AND is_flagged IS TRUE;

  PERFORM set_config('app.v11_auto_finalize', 'true', true);
  v_result := public.tka_v1_1_submit_student_assessment(
    p_session_id,
    p_student_id,
    v_answers
  );

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.tka_v1_1_submit_saved_assessment(uuid,uuid,boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tka_v1_1_submit_saved_assessment(uuid,uuid,boolean)
  TO service_role;

-- Server-side fallback for closed browsers/devices. pg_cron checks every
-- 10 seconds; an open browser also invokes the same finalizer at the exact end
-- of the 120-second grace countdown.
CREATE OR REPLACE FUNCTION public.tka_v1_1_finalize_expired_student_assessments()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_candidate record;
  v_result jsonb;
  v_finalized integer := 0;
  v_failed integer := 0;
BEGIN
  FOR v_candidate IN
    SELECT id, student_id
    FROM public.tka_v1_1_student_assessment_sessions
    WHERE status = 'in_progress'
      AND expires_at + interval '120 seconds' <= clock_timestamp()
    ORDER BY expires_at
    LIMIT 100
  LOOP
    BEGIN
      v_result := public.tka_v1_1_submit_saved_assessment(
        v_candidate.id,
        v_candidate.student_id,
        true
      );
      IF coalesce((v_result->>'expired')::boolean, false) IS FALSE THEN
        v_finalized := v_finalized + 1;
      ELSE
        v_failed := v_failed + 1;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
    END;
  END LOOP;

  RETURN jsonb_build_object('finalized', v_finalized, 'failed', v_failed);
END;
$function$;

REVOKE ALL ON FUNCTION public.tka_v1_1_finalize_expired_student_assessments()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tka_v1_1_finalize_expired_student_assessments()
  TO service_role;

-- The active Supabase project already has pg_cron enabled. Keep clean
-- PostgreSQL test environments (which may not bundle the extension) portable.
-- When pg_cron is present, schedule a 10-second server-side fallback.
DO $schedule$
DECLARE
  v_job_id bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND to_regnamespace('cron') IS NOT NULL THEN
    EXECUTE 'GRANT USAGE ON SCHEMA cron TO postgres';
    EXECUTE 'GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres';

    SELECT jobid INTO v_job_id
    FROM cron.job
    WHERE jobname = 'pandu-tka-v11-finalize-expired-assessments'
    LIMIT 1;

    IF v_job_id IS NOT NULL THEN
      PERFORM cron.unschedule(v_job_id);
    END IF;

    PERFORM cron.schedule(
      'pandu-tka-v11-finalize-expired-assessments',
      '10 seconds',
      'SELECT public.tka_v1_1_finalize_expired_student_assessments();'
    );
  ELSE
    RAISE NOTICE 'pg_cron is not installed; browser auto-submit remains active, but server-side fallback must be scheduled after enabling pg_cron.';
  END IF;
END;
$schedule$;

COMMIT;
