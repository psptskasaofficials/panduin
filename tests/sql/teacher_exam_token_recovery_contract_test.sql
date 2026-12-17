-- Contract checks for the official V1 teacher recovery migration.
DO $$
DECLARE
  v_search regprocedure := to_regprocedure('public.teacher_search_exam_recovery_secure(text,text,integer)');
  v_reset regprocedure := to_regprocedure('public.teacher_reset_exam_session_secure(text,uuid,uuid,text)');
  v_start regprocedure := to_regprocedure('public.student_start_exam_monitoring_session_legacy(character varying,character varying,character varying)');
BEGIN
  IF v_search IS NULL OR v_reset IS NULL OR v_start IS NULL THEN
    RAISE EXCEPTION 'Teacher recovery RPC or updated official exam start function is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'teacher_exam_recovery_events'
      AND c.relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'Recovery audit table must have RLS enabled';
  END IF;

  IF NOT has_function_privilege('anon', v_search, 'EXECUTE')
     OR NOT has_function_privilege('authenticated', v_search, 'EXECUTE')
     OR NOT has_function_privilege('anon', v_reset, 'EXECUTE')
     OR NOT has_function_privilege('authenticated', v_reset, 'EXECUTE') THEN
    RAISE EXCEPTION 'Recovery RPCs must be callable by browser roles and validate the custom staff session token internally';
  END IF;

  IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = v_search)
     OR NOT (SELECT prosecdef FROM pg_proc WHERE oid = v_reset) THEN
    RAISE EXCEPTION 'Recovery RPCs must run with their secured definer context';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE oid = v_reset
      AND pg_get_functiondef(oid) ILIKE '%SESSION_FINALIZED%'
      AND pg_get_functiondef(oid) ILIKE '%revoked_at%'
      AND pg_get_functiondef(oid) NOT ILIKE '%DELETE FROM public.student_exam_progress%'
  ) THEN
    RAISE EXCEPTION 'Reset must reject finalized results and preserve saved progress';
  END IF;
END
$$;
