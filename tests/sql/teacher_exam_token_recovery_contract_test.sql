-- Contract checks for the official V1 teacher recovery migration.
DO $$
DECLARE
  v_search regprocedure := to_regprocedure('public.teacher_search_exam_recovery_secure(text,text,integer)');
  v_reset regprocedure := to_regprocedure('public.teacher_reset_exam_session_secure(text,uuid,uuid,text)');
  v_start regprocedure := to_regprocedure('public.student_start_exam_monitoring_session_legacy(character varying,character varying,character varying)');
  v_verify regprocedure := to_regprocedure('public.student_verify_exam_token(character varying,character varying,character varying)');
  v_cleanup regprocedure := to_regprocedure('public.cleanup_out_of_schedule_exam_tokens(uuid)');
  v_scope_search regprocedure := to_regprocedure('public.staff_search_exam_recovery_secure(text,text,uuid,uuid,integer)');
  v_scope_reset regprocedure := to_regprocedure('public.staff_reset_exam_session_secure(text,uuid,uuid,text)');
  v_reopen regprocedure := to_regprocedure('public.teacher_reopen_exam_token_secure(text,uuid,integer)');
  v_generate_windows regprocedure := to_regprocedure('public.teacher_generate_exam_token_with_windows_secure(text,uuid,character varying,character varying,integer,integer)');
  v_auto_finalize regprocedure := to_regprocedure('public.student_finalize_expired_official_exam_sessions()');
  v_question_delivery regprocedure := to_regprocedure('public.student_get_official_exam_questions_secure(character varying,character varying,character varying,text,text)');
  v_complete_secure regprocedure := to_regprocedure('public.student_complete_official_exam_secure(character varying,character varying,character varying,character varying,integer,jsonb,text)');
  v_complete_impl regprocedure := to_regprocedure('public.student_complete_official_exam_secure_impl(character varying,character varying,character varying,character varying,integer,jsonb,text)');
  v_cron_job_exists boolean := false;
BEGIN
  IF v_search IS NULL OR v_reset IS NULL OR v_start IS NULL OR v_verify IS NULL OR v_scope_search IS NULL OR v_scope_reset IS NULL OR v_reopen IS NULL OR v_generate_windows IS NULL THEN
    RAISE EXCEPTION 'Teacher/Admin/Korwil recovery RPC or updated official exam start function is missing';
  END IF;
  IF v_auto_finalize IS NULL OR v_question_delivery IS NULL OR v_complete_secure IS NULL OR v_complete_impl IS NULL THEN
    RAISE EXCEPTION 'Server-side official exam finalization RPCs or internal grading implementation are missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='exam_tokens' AND column_name='exam_duration_minutes'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='student_exam_monitoring_sessions' AND column_name='deadline_at'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='student_exam_monitoring_sessions' AND column_name='question_ids'
  ) THEN
    RAISE EXCEPTION 'Exam duration, fixed deadline and server-side question manifest columns are required';
  END IF;

  IF NOT (SELECT prosecdef FROM pg_proc WHERE oid=v_auto_finalize)
     OR has_function_privilege('anon',v_auto_finalize,'EXECUTE')
     OR has_function_privilege('authenticated',v_auto_finalize,'EXECUTE') THEN
    RAISE EXCEPTION 'Automatic finalization must be server-only and run as a security definer';
  END IF;

  IF position('question_ids' in pg_get_functiondef(v_question_delivery))=0
     OR position('student_get_official_exam_questions_legacy' in pg_get_functiondef(v_question_delivery))=0 THEN
    RAISE EXCEPTION 'The secured question delivery RPC must persist the exact official package for server finalization';
  END IF;

  IF position('student_complete_official_exam_secure_impl' in pg_get_functiondef(v_auto_finalize))=0
     OR position('for update skip locked' in lower(pg_get_functiondef(v_auto_finalize)))=0
     OR position('completed_auto' in pg_get_functiondef(v_auto_finalize))=0
     OR position('needs_review' in pg_get_functiondef(v_auto_finalize))=0
     OR position('120 seconds' in pg_get_functiondef(v_auto_finalize))=0 THEN
    RAISE EXCEPTION 'Expired sessions must be serialized and finalized from the saved official package';
  END IF;

  IF position('already_finalized' in pg_get_functiondef(v_complete_secure))=0
     OR position('verified_answers' in pg_get_functiondef(v_complete_secure))=0 THEN
    RAISE EXCEPTION 'Browser retries must receive the canonical result if the cron finalizer wins the race';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname='pg_cron') THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM cron.job WHERE jobname=''pandu-tka-auto-finalize-expired-exams'')'
      INTO v_cron_job_exists;
    IF NOT v_cron_job_exists THEN
      RAISE EXCEPTION 'Supabase Cron must schedule the expired official exam finalizer';
    END IF;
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

  IF v_cleanup IS NULL
     OR position('student_exam_monitoring_sessions' in pg_get_functiondef(v_cleanup))=0
     OR position('finalization_status' in pg_get_functiondef(v_cleanup))=0
     OR position('assessment_sessions' in pg_get_functiondef(v_cleanup))=0
     OR position('exam_token_usages' in pg_get_functiondef(v_cleanup))=0
     OR has_function_privilege('anon',v_cleanup,'EXECUTE')
     OR has_function_privilege('authenticated',v_cleanup,'EXECUTE') THEN
    RAISE EXCEPTION 'Out-of-schedule cleanup must preserve active/used official exams and remain internal-only';
  END IF;

  IF position('resume_existing_session' in pg_get_functiondef(v_verify))=0
     OR position('deadline_at' in pg_get_functiondef(v_verify))=0 THEN
    RAISE EXCEPTION 'A started exam must remain resumable until its original deadline after token expiry/closure';
  END IF;

  IF position('if coalesce(v_token.is_open, false) = false' in pg_get_functiondef(v_verify))
       = 0
     OR position('if v_token.valid_until is not null and now() > v_token.valid_until' in pg_get_functiondef(v_verify))
       = 0
     OR position('if coalesce(v_token.is_open, false) = false' in pg_get_functiondef(v_verify))
       > position('if v_token.valid_until is not null and now() > v_token.valid_until' in pg_get_functiondef(v_verify)) THEN
    RAISE EXCEPTION 'Teacher-closed status must take precedence over token expiry';
  END IF;

  IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = v_reopen)
     OR NOT has_function_privilege('anon', v_reopen, 'EXECUTE')
     OR NOT has_function_privilege('authenticated', v_reopen, 'EXECUTE') THEN
    RAISE EXCEPTION 'Token reopening RPC must be security-definer and validate the staff session internally';
  END IF;

  IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = v_generate_windows)
     OR NOT has_function_privilege('anon', v_generate_windows, 'EXECUTE')
     OR NOT has_function_privilege('authenticated', v_generate_windows, 'EXECUTE') THEN
    RAISE EXCEPTION 'Token issuance with separate validity and exam duration must use a secured RPC';
  END IF;

  IF position('p_token_validity_minutes' in pg_get_functiondef(v_generate_windows)) = 0
     OR position('exam_duration_minutes' in pg_get_functiondef(v_generate_windows)) = 0
     OR position('valid_until' in pg_get_functiondef(v_generate_windows)) = 0 THEN
    RAISE EXCEPTION 'Token issuance must persist the independent start window and exam duration';
  END IF;

  IF position('v_existing_deadline' in pg_get_functiondef(v_start)) = 0
     OR position('v_deadline := least(v_existing_deadline' in pg_get_functiondef(v_start)) = 0 THEN
    RAISE EXCEPTION 'Resuming or reopening a token must preserve an already-started exam deadline';
  END IF;

  IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = v_scope_search)
     OR NOT (SELECT prosecdef FROM pg_proc WHERE oid = v_scope_reset)
     OR NOT has_function_privilege('anon', v_scope_search, 'EXECUTE')
     OR NOT has_function_privilege('authenticated', v_scope_search, 'EXECUTE')
     OR NOT has_function_privilege('anon', v_scope_reset, 'EXECUTE')
     OR NOT has_function_privilege('authenticated', v_scope_reset, 'EXECUTE') THEN
    RAISE EXCEPTION 'Admin/Korwil recovery RPCs must be security-definer and validate staff session scope';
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


-- Exercise the real teacher search/reset and student token re-entry flow using
-- disposable fixture records. No production database is involved.
DO $$
DECLARE
  v_school_id uuid;
  v_teacher_id uuid;
  v_cycle_id uuid;
  v_schedule_id uuid;
  v_token_id uuid;
  v_student_id uuid;
  v_staff_token text := repeat('teacher-session-test-', 3);
  v_student_exam_token text;
  v_search jsonb;
  v_reset jsonb;
  v_start jsonb;
  v_new_session_id uuid;
  v_saved_answers jsonb := '{"q1":1,"q2":2}'::jsonb;
  v_progress jsonb;
  v_reopen jsonb;
  v_old_valid_until timestamptz;
  v_new_valid_until timestamptz;
  v_verify_result jsonb;
  v_deadline_before_resume timestamptz;
  v_new_student_id uuid;
  v_deadline_before_extension timestamptz;
  v_deadline_after_extension timestamptz;
BEGIN
  INSERT INTO public.schools(npsn, nama_sekolah, jenjang)
  VALUES ('99000001', 'Sekolah Recovery Test', 'SD')
  RETURNING id INTO v_school_id;

  INSERT INTO public.staff_accounts(role, login_id, nama_lengkap, school_id, is_active)
  VALUES ('teacher', 'RECOVERY-TEST', 'Guru Recovery Test', v_school_id, true)
  RETURNING id INTO v_teacher_id;

  INSERT INTO public.staff_monitoring_sessions(staff_id, token_hash, expires_at)
  VALUES (
    v_teacher_id,
    extensions.digest(convert_to(v_staff_token, 'UTF8'), 'sha256'),
    now() + interval '1 hour'
  );

  INSERT INTO public.mapping_cycles(supervisor_id, cycle_name, start_date, end_date, status)
  VALUES (
    v_teacher_id, 'Siklus Recovery Test',
    (now() at time zone 'Asia/Jakarta')::date,
    (now() at time zone 'Asia/Jakarta')::date,
    'active'
  ) RETURNING id INTO v_cycle_id;

  INSERT INTO public.school_exam_schedules(
    cycle_id, school_id, created_by, session_label, exam_date,
    start_time, end_time, is_active, mapel_list
  ) VALUES (
    v_cycle_id, v_school_id, v_teacher_id, 'Jadwal Recovery Test',
    (now() at time zone 'Asia/Jakarta')::date,
    greatest((now() at time zone 'Asia/Jakarta')::time - interval '1 hour', time '00:00:00'),
    least((now() at time zone 'Asia/Jakarta')::time + interval '3 hours', time '23:59:59'),
    true, '["Matematika"]'::jsonb
  ) RETURNING id INTO v_schedule_id;

  INSERT INTO public.exam_tokens(
    cycle_id, schedule_id, school_id, teacher_id, token_code, token_label,
    mapel_scope, valid_from, valid_until, is_open
  ) VALUES (
    v_cycle_id, v_schedule_id, v_school_id, v_teacher_id, 'RECOV123',
    'Token Recovery Test', 'Matematika', now() - interval '1 hour',
    now() + interval '1 hour', true
  ) RETURNING id INTO v_token_id;

  INSERT INTO public.students(school_id, nisn, nama_siswa, parent_access_code)
  VALUES (v_school_id, '9900000001', 'Murid Recovery Test', 'RECOV01')
  RETURNING id INTO v_student_id;

  INSERT INTO public.student_exam_monitoring_sessions(
    student_id, token_id, mapel, token_hash, expires_at
  ) VALUES (
    v_student_id, v_token_id, 'Matematika',
    extensions.digest(convert_to('old-exam-session-token-for-recovery-test', 'UTF8'), 'sha256'),
    now() + interval '1 hour'
  );

  INSERT INTO public.student_exam_progress(session_id, answers, ragu_flags, current_index)
  SELECT id, v_saved_answers, '{"q2":true}'::jsonb, 2
  FROM public.student_exam_monitoring_sessions
  WHERE student_id = v_student_id AND token_id = v_token_id;

  v_search := public.teacher_search_exam_recovery_secure(v_staff_token, '9900000001', 10);
  IF coalesce((v_search->>'success')::boolean, false) IS NOT TRUE
     OR jsonb_array_length(v_search->'results') <> 1
     OR v_search->'results'->0->>'work_status' <> 'in_progress'
     OR (v_search->'results'->0->>'answered_count')::integer <> 2 THEN
    RAISE EXCEPTION 'Teacher search did not return the expected in-progress student and saved answer count: %', v_search;
  END IF;

  v_reset := public.teacher_reset_exam_session_secure(
    v_staff_token, v_student_id, v_token_id, 'Test pemulihan'
  );
  IF coalesce((v_reset->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Teacher reset failed: %', v_reset;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.student_exam_monitoring_sessions
    WHERE student_id = v_student_id AND token_id = v_token_id AND revoked_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Reset did not revoke the old session';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.student_exam_progress p
    JOIN public.student_exam_monitoring_sessions es ON es.id = p.session_id
    WHERE es.student_id = v_student_id AND es.token_id = v_token_id
      AND p.answers = v_saved_answers
  ) THEN
    RAISE EXCEPTION 'Reset deleted or changed the saved answer progress';
  END IF;

  v_start := public.student_start_exam_monitoring_session_legacy(
    '9900000001', 'RECOV123', 'Matematika'
  );
  IF coalesce((v_start->>'success')::boolean, false) IS NOT TRUE
     OR nullif(v_start->>'exam_session_token', '') IS NULL THEN
    RAISE EXCEPTION 'Student could not re-enter token after reset: %', v_start;
  END IF;

  v_student_exam_token := v_start->>'exam_session_token';
  SELECT id INTO v_new_session_id
  FROM public.student_exam_monitoring_sessions
  WHERE student_id = v_student_id
    AND token_id = v_token_id
    AND token_hash = extensions.digest(convert_to(v_student_exam_token, 'UTF8'), 'sha256')
  ORDER BY created_at DESC
  LIMIT 1;

  SELECT deadline_at INTO v_deadline_before_resume
  FROM public.student_exam_monitoring_sessions WHERE id=v_new_session_id;

  -- Existing unfinished work may resume after the admission token closes/expires.
  UPDATE public.exam_tokens
  SET is_open=false,valid_until=now()-interval '1 minute'
  WHERE id=v_token_id;

  v_verify_result := public.student_verify_exam_token('9900000001','RECOV123','Matematika');
  IF coalesce((v_verify_result->>'success')::boolean,false) IS NOT TRUE
     OR coalesce((v_verify_result->>'resume_existing_session')::boolean,false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Existing unfinished session could not verify after token closure/expiry: %',v_verify_result;
  END IF;

  INSERT INTO public.students(school_id,nisn,nama_siswa,parent_access_code)
  VALUES(v_school_id,'9900000002','Murid Baru Recovery Test','RECOV02')
  RETURNING id INTO v_new_student_id;

  v_verify_result := public.student_verify_exam_token('9900000002','RECOV123','Matematika');
  IF coalesce((v_verify_result->>'success')::boolean,false) IS NOT FALSE
     OR v_verify_result->>'code'<>'EXAM_TOKEN_CLOSED' THEN
    RAISE EXCEPTION 'A new student must still be rejected by a closed token: %',v_verify_result;
  END IF;

  UPDATE public.exam_tokens
  SET is_open=true,valid_until=now()-interval '1 minute'
  WHERE id=v_token_id;
  v_verify_result := public.student_verify_exam_token('9900000002','RECOV123','Matematika');
  IF coalesce((v_verify_result->>'success')::boolean,false) IS NOT FALSE
     OR v_verify_result->>'code'<>'EXAM_TOKEN_EXPIRED' THEN
    RAISE EXCEPTION 'A new student must still be rejected by an expired token: %',v_verify_result;
  END IF;

  v_start := public.student_start_exam_monitoring_session_legacy('9900000001','RECOV123','Matematika');
  IF coalesce((v_start->>'success')::boolean,false) IS NOT TRUE
     OR (v_start->>'deadline_at')::timestamptz IS DISTINCT FROM v_deadline_before_resume THEN
    RAISE EXCEPTION 'Resuming after token expiry changed or lost the original exam deadline: %',v_start;
  END IF;

  v_student_exam_token := v_start->>'exam_session_token';
  SELECT id INTO v_new_session_id
  FROM public.student_exam_monitoring_sessions
  WHERE student_id=v_student_id
    AND token_id=v_token_id
    AND token_hash=extensions.digest(convert_to(v_student_exam_token,'UTF8'),'sha256')
  ORDER BY created_at DESC
  LIMIT 1;

  SELECT jsonb_build_object(
    'answers', p.answers,
    'ragu_flags', p.ragu_flags,
    'current_index', p.current_index
  ) INTO v_progress
  FROM public.student_exam_progress p
  WHERE p.session_id = v_new_session_id;

  IF v_new_session_id IS NULL
     OR v_progress->'answers' <> v_saved_answers
     OR v_progress->'ragu_flags' <> '{"q2":true}'::jsonb
     OR (v_progress->>'current_index')::integer <> 2 THEN
    RAISE EXCEPTION 'Server progress was not carried into the new session: %', v_progress;
  END IF;

  SELECT valid_until INTO v_old_valid_until FROM public.exam_tokens WHERE id = v_token_id;
  SELECT deadline_at INTO v_deadline_before_extension
  FROM public.student_exam_monitoring_sessions WHERE id = v_new_session_id;
  UPDATE public.exam_tokens SET is_open = false WHERE id = v_token_id;
  v_reopen := public.teacher_reopen_exam_token_secure(v_staff_token, v_token_id, 15);
  IF coalesce((v_reopen->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Token could not be reopened with a 15-minute extension: %', v_reopen;
  END IF;
  SELECT valid_until INTO v_new_valid_until FROM public.exam_tokens WHERE id = v_token_id;
  IF NOT (SELECT is_open FROM public.exam_tokens WHERE id = v_token_id)
     OR v_new_valid_until < greatest(v_old_valid_until, now()) + interval '14 minutes' THEN
    RAISE EXCEPTION 'Reopening token did not extend valid_until or set is_open';
  END IF;

  SELECT deadline_at INTO v_deadline_after_extension
  FROM public.student_exam_monitoring_sessions WHERE id = v_new_session_id;
  IF v_deadline_before_extension IS NULL
     OR v_deadline_after_extension IS DISTINCT FROM v_deadline_before_extension THEN
    RAISE EXCEPTION 'Extending token validity changed the deadline of an exam already in progress';
  END IF;
  -- Keep the disposable fixture isolated so later clean-schema assertions stay valid.
  DELETE FROM public.teacher_exam_recovery_events WHERE student_id = v_student_id OR token_id = v_token_id;
  DELETE FROM public.student_exam_progress WHERE session_id IN (
    SELECT id FROM public.student_exam_monitoring_sessions WHERE student_id = v_student_id AND token_id = v_token_id
  );
  DELETE FROM public.student_exam_monitoring_sessions WHERE student_id = v_student_id AND token_id = v_token_id;
  DELETE FROM public.students WHERE id = v_new_student_id;
  DELETE FROM public.students WHERE id = v_student_id;
  DELETE FROM public.exam_tokens WHERE id = v_token_id;
  DELETE FROM public.school_exam_schedules WHERE id = v_schedule_id;
  DELETE FROM public.mapping_cycles WHERE id = v_cycle_id;
  DELETE FROM public.staff_monitoring_sessions WHERE staff_id = v_teacher_id;
  DELETE FROM public.staff_accounts WHERE id = v_teacher_id;
  DELETE FROM public.schools WHERE id = v_school_id;
END
$$;
