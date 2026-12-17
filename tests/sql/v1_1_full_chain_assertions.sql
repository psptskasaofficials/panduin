-- Assertions after a complete canonical V1.1 migration replay.
DO $assertions$
DECLARE
  v_count integer;
  v_login text;
  v_default_login text;
  v_staff_id uuid;
  v_hash text;
  v_result jsonb;
  v_token_one text;
  v_token_two text;
  v_revoked_at timestamptz;
  v_school_id uuid;
  v_scope_school_id uuid;
  v_school_staff_id uuid;
  v_school_session_token text;
  v_session_result jsonb;
  v_signature text;
  v_proc regprocedure;
  v_function_def text;
  v_attempt_count integer;
  v_locked_until timestamptz;
  v_expired_token text;
  v_inactive_token text;
  v_auth_error boolean;
BEGIN
  SELECT count(*) INTO v_count
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity;
  -- V1.2.1 adds public.news_articles; its migration explicitly enables RLS.
  IF v_count <> 59 THEN RAISE EXCEPTION 'Expected 59 public tables with RLS enabled, found %',v_count; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='student_exam_monitoring_sessions' AND column_name='session_version'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='student_exam_monitoring_sessions' AND column_name='submission_result'
  ) THEN
    RAISE EXCEPTION 'V1.2.1 session version and idempotent submission columns must exist.';
  END IF;

  IF to_regprocedure('public.student_get_exam_progress_versioned_secure(character varying,text,text,character varying,integer)') IS NULL
     OR to_regprocedure('public.student_save_exam_progress_versioned_secure(character varying,text,text,character varying,integer,jsonb,jsonb,integer)') IS NULL THEN
    RAISE EXCEPTION 'Version-aware exam progress RPCs must exist.';
  END IF;

  IF position('SESSION_MOVED' in pg_get_functiondef(to_regprocedure('public.student_get_exam_progress_versioned_secure(character varying,text,text,character varying,integer)'))) = 0
     OR position('submission_result' in pg_get_functiondef(to_regprocedure('public.student_auto_complete_official_exam_secure(character varying,character varying,character varying,text,text,jsonb,jsonb,integer,character varying,integer,jsonb)'))) = 0 THEN
    RAISE EXCEPTION 'Session transfer and idempotent auto-submit guards must be present.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relname='tka_question_cognitive_classifications'
      AND c.relrowsecurity AND c.relforcerowsecurity
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relname='tka_question_cognitive_classification_events'
      AND c.relrowsecurity AND c.relforcerowsecurity
  ) THEN
    RAISE EXCEPTION 'Official cognitive classification and its audit table must enforce RLS.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relname='tka_mapping_content_edit_events'
      AND c.relrowsecurity AND c.relforcerowsecurity
  ) THEN
    RAISE EXCEPTION 'Mapping content edit audit must enforce RLS.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relname='tka_v1_1_question_review_audit'
      AND c.relrowsecurity AND c.relforcerowsecurity
  ) THEN
    RAISE EXCEPTION 'V1.1 content-review audit must enforce RLS, including for its owner.';
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_indexes
  WHERE schemaname='public'
    AND indexname IN ('idx_tka_v1_1_diagnostic_events_session_id','idx_tka_v1_1_diagnostic_events_student_id','idx_tka_v1_1_assessment_items_competency_node_id','idx_tka_v1_1_assessment_items_mapping_id','idx_tka_v1_1_assessment_items_question_id','idx_tka_v1_1_assessment_sessions_cycle_id','idx_tka_v1_1_assessment_sessions_exam_token_id','idx_tka_v1_1_assessment_sessions_framework_version_id','idx_tka_v1_1_assessment_sessions_schedule_id','idx_tka_v1_1_assessment_sessions_school_id','idx_tka_v1_1_student_responses_assessment_item_id');
  IF v_count <> 11 THEN
    RAISE EXCEPTION 'Expected 11 V1.1 assessment foreign-key indexes, found %',v_count;
  END IF;
  IF has_table_privilege('anon','public.tka_mapping_content_edit_events','SELECT')
     OR has_table_privilege('authenticated','public.tka_mapping_content_edit_events','SELECT') THEN
    RAISE EXCEPTION 'Browser roles must not read mapping content edit audit events.';
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind='r' AND NOT c.relrowsecurity;
  IF v_count <> 0 THEN RAISE EXCEPTION 'Public tables without RLS remain: %',v_count; END IF;

  SELECT count(*) INTO v_count
  FROM information_schema.table_privileges
  WHERE table_schema='public' AND grantee IN ('anon','authenticated');
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'Browser roles must have no direct public table grants; found %',v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind='S'
    AND (has_sequence_privilege('anon',c.oid,'USAGE')
      OR has_sequence_privilege('anon',c.oid,'SELECT')
      OR has_sequence_privilege('authenticated',c.oid,'USAGE')
      OR has_sequence_privilege('authenticated',c.oid,'SELECT'));
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'Browser roles must have no direct public sequence grants; found %',v_count;
  END IF;

  IF NOT has_column_privilege('anon','public.landing_editor_packages','published_packages','SELECT')
     OR NOT has_column_privilege('authenticated','public.landing_editor_packages','published_packages','SELECT') THEN
    RAISE EXCEPTION 'Intentional landing published_packages column read grant is missing.';
  END IF;

  SELECT count(*) INTO v_count FROM public.question_bank
   WHERE school_id IS NULL AND is_official_exam IS TRUE;
  IF v_count <> 388 THEN RAISE EXCEPTION 'Expected 388 official shared questions, found %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_framework_versions;
  IF v_count <> 6 THEN RAISE EXCEPTION 'Expected 6 framework versions, found %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_competency_nodes;
  IF v_count <> 82 THEN RAISE EXCEPTION 'Expected 82 competency nodes, found %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_question_competency_mappings;
  IF v_count <> 392 THEN RAISE EXCEPTION 'Expected 392 official question mappings, found %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_question_competency_mappings
   WHERE mapping_status <> 'proposed' OR reviewer_ref IS NOT NULL OR review_note IS NOT NULL;
  IF v_count <> 0 THEN RAISE EXCEPTION 'Imported mappings must all require fresh Admin review; invalid rows: %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_mapping_review_events;
  IF v_count <> 392 THEN RAISE EXCEPTION 'Expected 392 initial proposal events, found %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_v1_1_question_release_gate;
  IF v_count <> 349 THEN RAISE EXCEPTION 'Expected 349 question release gates including SMA/SMK English, found %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_v1_1_question_release_gate
   WHERE review_status <> 'pending_review' OR reviewed_by IS NOT NULL OR reviewed_at IS NOT NULL;
  IF v_count <> 0 THEN RAISE EXCEPTION 'All imported question gates must be pending_review; invalid rows: %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_v1_1_question_release_gate_events;
  IF v_count <> 349 THEN RAISE EXCEPTION 'Expected 349 initial gate events including SMA/SMK English, found %',v_count; END IF;

  SELECT count(*) INTO v_count
  FROM public.tka_v1_1_question_release_gate g
  JOIN public.question_bank q ON q.id = g.question_id
  WHERE q.jenjang = 'SMA/SMK' AND q.mapel = 'Bahasa Inggris'
    AND g.review_status = 'pending_review';
  IF v_count <> 45 THEN
    RAISE EXCEPTION 'All 45 SMA/SMK English questions must be registered pending_review; found %',v_count;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.tka_v1_1_question_release_gate g
    JOIN public.question_bank q ON q.id = g.question_id
    WHERE q.jenjang = 'SMA/SMK' AND q.mapel = 'Bahasa Inggris'
      AND g.review_status <> 'pending_review'
  ) THEN
    RAISE EXCEPTION 'SMA/SMK English questions must not be auto-passed by the scope extension.';
  END IF;

  SELECT count(*) INTO v_count FROM public.students;
  IF v_count <> 0 THEN RAISE EXCEPTION 'Student records must not be imported into clean V1.1.'; END IF;
  SELECT count(*) INTO v_count FROM public.staff_accounts;
  IF v_count <> 0 THEN RAISE EXCEPTION 'Staff accounts must not be imported into clean V1.1.'; END IF;
  SELECT count(*) INTO v_count FROM public.student_auth_sessions;
  IF v_count <> 0 THEN RAISE EXCEPTION 'Student sessions must not be imported into clean V1.1.'; END IF;

  IF has_function_privilege('anon','public.staff_require_role_session(text,text)','EXECUTE')
     OR has_function_privilege('authenticated','public.staff_require_role_session(text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Internal staff role-session helper must not be browser-callable.';
  END IF;
  IF has_function_privilege('anon','public.student_change_password(character varying,character varying,character varying)','EXECUTE')
     OR has_function_privilege('authenticated','public.student_change_password(character varying,character varying,character varying)','EXECUTE') THEN
    RAISE EXCEPTION 'Legacy NISN-only password change must not be browser-callable.';
  END IF;
  IF NOT has_function_privilege('anon','public.student_change_password(text,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Session-bound password change RPC is missing browser EXECUTE.';
  END IF;
  IF has_function_privilege('anon','public.curator_login_by_npsn(character varying,character varying)','EXECUTE') THEN
    RAISE EXCEPTION 'Legacy NPSN-only curator login must not be browser-callable.';
  END IF;

  -- Supervisor writes must validate school/cycle ownership after resolving identity from session.
  SELECT pg_get_functiondef(
    'public.supervisor_upsert_school_ks_secure(text,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying)'::regprocedure
  ) INTO v_function_def;
  IF position('staff_require_role_session(p_session_token' IN v_function_def) = 0
     OR position('sc.supervisor_id = v_supervisor_id' IN v_function_def) = 0 THEN
    RAISE EXCEPTION 'Supervisor school update must validate session and school ownership.';
  END IF;

  SELECT pg_get_functiondef(
    'public.supervisor_delete_school_ks_secure(text,uuid)'::regprocedure
  ) INTO v_function_def;
  IF position('staff_require_role_session(p_session_token' IN v_function_def) = 0
     OR position('sc.supervisor_id = v_supervisor_id' IN v_function_def) = 0 THEN
    RAISE EXCEPTION 'Supervisor school deletion must validate session and ownership before deleting staff accounts.';
  END IF;

  SELECT pg_get_functiondef(
    'public.supervisor_submit_report_secure(text,uuid,uuid,text,text,text,text)'::regprocedure
  ) INTO v_function_def;
  IF position('staff_require_role_session(p_session_token' IN v_function_def) = 0
     OR position('mc.supervisor_id = v_supervisor_id' IN v_function_def) = 0
     OR position('sc.supervisor_id = v_supervisor_id' IN v_function_def) = 0 THEN
    RAISE EXCEPTION 'Supervisor report must validate session, cycle ownership, and school ownership.';
  END IF;

  -- Session-bound monitoring RPCs must delegate to the canonical validator,
  -- including the active-school check added to that validator.
  FOREACH v_signature IN ARRAY ARRAY[
    'public.staff_get_hierarchy_data(text)',
    'public.staff_get_governance_data(text)',
    'public.staff_get_supervisor_reports(text)',
    'public.staff_get_monitoring_overview(text)',
    'public.staff_get_student_diagnostic_report(text,uuid)',
    'public.staff_get_question_preview(text,text[])',
    'public.staff_get_live_exam_monitoring(text)'
  ] LOOP
    v_proc := to_regprocedure(v_signature);
    IF v_proc IS NULL THEN
      RAISE EXCEPTION 'Expected session-bound monitoring RPC is missing: %', v_signature;
    END IF;
    SELECT pg_get_functiondef(v_proc) INTO v_function_def;
    IF position('public.staff_validate_monitoring_session(p_session_token)' IN v_function_def) = 0 THEN
      RAISE EXCEPTION 'Monitoring RPC must use the canonical staff session validator: %', v_signature;
    END IF;
  END LOOP;

  -- Hierarchy responses must never expose staff PIN hashes, including to Admin.
  SELECT pg_get_functiondef('public.staff_get_hierarchy_data(text)'::regprocedure)
  INTO v_function_def;
  IF position('public.staff_sanitize_hierarchy_payload' IN v_function_def) = 0 THEN
    RAISE EXCEPTION 'Session-bound hierarchy RPC must sanitize credential fields.';
  END IF;

  v_result := public.staff_sanitize_hierarchy_payload(
    jsonb_build_object(
      'supervisors', jsonb_build_array(jsonb_build_object(
        'id', '10000000-0000-4000-8000-000000000001',
        'login_id', 'synthetic-supervisor',
        'pin_code', '$2b$12$synthetic-hash-must-not-leak'
      )),
      'schools', jsonb_build_array(jsonb_build_object(
        'nip_kepsek', 'synthetic-nip',
        'pin_kepsek', 'synthetic-pin'
      ))
    ),
    true
  );
  IF (v_result->'supervisors'->0) ? 'pin_code'
     OR (v_result->'schools'->0) ? 'pin_kepsek' THEN
    RAISE EXCEPTION 'Hierarchy sanitizer must remove PIN hashes and PIN fields for every role.';
  END IF;
  -- Browser roles must not call legacy privileged RPCs with actor IDs supplied by the client.
  FOREACH v_signature IN ARRAY ARRAY[
    'public.admin_upsert_supervisor(uuid,uuid,character varying,character varying,character varying,character varying)',
    'public.admin_delete_supervisor(uuid,uuid)',
    'public.admin_upsert_announcement_v2(uuid,uuid,character varying,text,character varying,character varying,character varying,integer,text,text)',
    'public.admin_delete_announcement(uuid,uuid)',
    'public.supervisor_upsert_school_ks(uuid,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying)',
    'public.supervisor_delete_school_ks(uuid,uuid)',
    'public.ks_upsert_teacher(uuid,uuid,character varying,character varying,character varying,character varying)',
    'public.ks_delete_teacher(uuid,uuid)',
    'public.teacher_upsert_student(uuid,uuid,character varying,character varying,character varying,character varying,character varying,character varying)',
    'public.teacher_delete_student(uuid,uuid)',
    'public.teacher_bulk_import_students(uuid,jsonb)',
    'public.supervisor_manage_cycle(uuid,character varying,character varying,date,date,text,uuid)',
    'public.ks_create_exam_schedule_v2(uuid,uuid,character varying,date,time without time zone,time without time zone,jsonb)',
    'public.ks_manage_exam_schedule(uuid,uuid,character varying)',
    'public.teacher_generate_exam_token(uuid,uuid,character varying,character varying,integer)',
    'public.teacher_toggle_exam_token(uuid,uuid,boolean)',
    'public.teacher_reply_checkin(uuid,uuid,text)',
    'public.teacher_create_journal_entry(uuid,uuid,text,text)',
    'public.supervisor_submit_report(uuid,uuid,uuid,text,text,text,text)',
    'public.admin_review_supervisor_report(uuid,uuid,character varying,text)',
    'public.admin_manage_school_npsn(uuid,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean)',
    'public.staff_get_hierarchy_data(uuid)',
    'public.staff_get_governance_data(uuid)',
    'public.staff_get_supervisor_reports(uuid)',
    'public.staff_get_monitoring_overview(uuid)',
    'public.staff_get_student_diagnostic_report(uuid,uuid)',
    'public.staff_get_question_preview(uuid,text[])',
    'public.staff_get_questions_v2(uuid,character varying,character varying)',
    'public.staff_upsert_question_v3(uuid,uuid,character varying,character varying,character varying,text,character varying,jsonb,text,jsonb,jsonb,text,text,boolean,boolean,character varying,character varying,character varying)',
    'public.staff_delete_question(uuid,uuid)',
    'public.staff_get_scoped_report(uuid,uuid,uuid,uuid,uuid)'
  ] LOOP
    v_proc := to_regprocedure(v_signature);
    IF v_proc IS NULL THEN
      RAISE EXCEPTION 'Expected legacy staff RPC is missing: %', v_signature;
    END IF;
    IF has_function_privilege('anon', v_proc, 'EXECUTE')
       OR has_function_privilege('authenticated', v_proc, 'EXECUTE') THEN
      RAISE EXCEPTION 'Legacy actor-ID RPC must not be browser-callable: %', v_signature;
    END IF;
  END LOOP;

  -- The corresponding secure wrappers are the only browser entrypoints for these writes.
  FOREACH v_signature IN ARRAY ARRAY[
    'public.admin_upsert_supervisor_secure(text,uuid,character varying,character varying,character varying,character varying)',
    'public.admin_delete_supervisor_secure(text,uuid)',
    'public.admin_upsert_announcement_v2_secure(text,uuid,character varying,text,character varying,character varying,character varying,integer,text,text)',
    'public.admin_delete_announcement_secure(text,uuid)',
    'public.supervisor_upsert_school_ks_secure(text,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying)',
    'public.supervisor_delete_school_ks_secure(text,uuid)',
    'public.ks_upsert_teacher_secure(text,uuid,character varying,character varying,character varying,character varying)',
    'public.ks_delete_teacher_secure(text,uuid)',
    'public.teacher_upsert_student_secure(text,uuid,character varying,character varying,character varying,character varying,character varying,character varying)',
    'public.teacher_delete_student_secure(text,uuid)',
    'public.teacher_bulk_import_students_secure(text,jsonb)',
    'public.supervisor_manage_cycle_secure(text,character varying,character varying,date,date,text,uuid)',
    'public.ks_create_exam_schedule_v2_secure(text,uuid,character varying,date,time without time zone,time without time zone,jsonb)',
    'public.ks_manage_exam_schedule_secure(text,uuid,character varying)',
    'public.teacher_generate_exam_token_secure(text,uuid,character varying,character varying,integer)',
    'public.teacher_toggle_exam_token_secure(text,uuid,boolean)',
    'public.teacher_reply_checkin_secure(text,uuid,text)',
    'public.teacher_create_journal_entry_secure(text,uuid,text,text)',
    'public.supervisor_submit_report_secure(text,uuid,uuid,text,text,text,text)',
    'public.admin_review_supervisor_report_secure(text,uuid,character varying,text)',
    'public.admin_manage_school_npsn_secure(text,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean)',
    'public.staff_get_hierarchy_data(text)',
    'public.staff_get_governance_data(text)',
    'public.staff_get_supervisor_reports(text)',
    'public.staff_get_monitoring_overview(text)',
    'public.staff_get_student_diagnostic_report(text,uuid)',
    'public.staff_get_question_preview(text,text[])',
    'public.staff_get_live_exam_monitoring(text)',
    'public.staff_get_questions_v2_secure(text,character varying,character varying)',
    'public.staff_upsert_question_v3_secure(text,uuid,character varying,character varying,character varying,text,character varying,jsonb,text,jsonb,jsonb,text,text,boolean,boolean,character varying,character varying,character varying)',
    'public.staff_delete_question_secure(text,uuid)',
    'public.staff_get_scoped_report_secure(text,uuid,uuid,uuid,uuid)'
  ] LOOP
    v_proc := to_regprocedure(v_signature);
    IF v_proc IS NULL THEN
      RAISE EXCEPTION 'Expected session-bound staff RPC is missing: %', v_signature;
    END IF;
    IF NOT has_function_privilege('anon', v_proc, 'EXECUTE')
       OR NOT has_function_privilege('authenticated', v_proc, 'EXECUTE') THEN
      RAISE EXCEPTION 'Session-bound staff RPC must be callable by browser roles: %', v_signature;
    END IF;
  END LOOP;

  IF to_regclass('public.school_premium_questions') IS NULL THEN
    RAISE EXCEPTION 'Premium school question workflow migration is missing.';
  END IF;
  IF to_regclass('public.tka_v1_1_student_assessment_sessions') IS NULL THEN
    RAISE EXCEPTION 'Student diagnostic persistence migration is missing.';
  END IF;

  -- The legacy profile-only login must never be callable by browser roles.
  IF has_function_privilege('anon', 'public.staff_login(character varying,character varying)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.staff_login(character varying,character varying)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Legacy staff_login must remain unavailable to browser roles.';
  END IF;

  -- Server-side school management must use the session-bound wrapper, not actor IDs.
  IF has_function_privilege(
       'anon',
       'public.admin_manage_school_npsn(uuid,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean)',
       'EXECUTE'
     )
     OR has_function_privilege(
       'authenticated',
       'public.admin_manage_school_npsn(uuid,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean)',
       'EXECUTE'
     )
     OR has_function_privilege(
       'service_role',
       'public.admin_manage_school_npsn(uuid,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean)',
       'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'Legacy actor-ID school management RPC must not be callable by browser or service roles.';
  END IF;

  IF NOT has_function_privilege(
    'service_role',
    'public.admin_manage_school_npsn_secure(text,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Trusted Edge Function service role must be able to call the session-bound school management RPC.';
  END IF;

  -- Staff PINs must be bcrypt-hashed on insert/update and verified by both login RPCs.
  v_login := 'pin_hash_' || substr(replace(extensions.gen_random_uuid()::text, '-', ''), 1, 12);
  v_default_login := 'pin_default_' || substr(replace(extensions.gen_random_uuid()::text, '-', ''), 1, 10);

  INSERT INTO public.staff_accounts(role, login_id, pin_code, nama_lengkap)
  VALUES ('teacher', v_login, '246810', 'Temporary PIN Hash Test')
  RETURNING id INTO v_staff_id;

  SELECT pin_code INTO v_hash FROM public.staff_accounts WHERE id = v_staff_id;
  IF v_hash = '246810' OR v_hash !~ '^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$' THEN
    RAISE EXCEPTION 'Staff PIN insert did not produce a bcrypt hash.';
  END IF;
  IF extensions.crypt('246810', v_hash) <> v_hash
     OR extensions.crypt('000000', v_hash) = v_hash THEN
    RAISE EXCEPTION 'Staff PIN bcrypt verification failed.';
  END IF;

  v_result := public.staff_login(v_login, '246810');
  IF coalesce((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Legacy staff_login rejected a correct bcrypt PIN.';
  END IF;

  v_result := public.staff_login_with_pin(v_login, '246810');
  IF coalesce((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'staff_login_with_pin rejected a correct bcrypt PIN.';
  END IF;
  IF (v_result->'staff') ? 'pin_code' THEN
    RAISE EXCEPTION 'Staff login response must not expose the PIN hash.';
  END IF;
  -- Wrong PIN attempts must not authenticate and must trigger a per-login lockout.
  FOR v_attempt_count IN 1..5 LOOP
    v_result := public.staff_login_with_pin(v_login, '000000');
    IF coalesce((v_result->>'success')::boolean, false) IS TRUE
       OR nullif(v_result->>'session_token', '') IS NOT NULL THEN
      RAISE EXCEPTION 'Incorrect staff PIN must never authenticate or issue a session.';
    END IF;
  END LOOP;

  SELECT attempt_count, locked_until
  INTO v_attempt_count, v_locked_until
  FROM public.staff_login_attempts
  WHERE login_id_hash = extensions.digest(convert_to(lower(v_login), 'UTF8'), 'sha256');
  IF v_attempt_count <> 5 OR v_locked_until IS NULL OR v_locked_until <= now() THEN
    RAISE EXCEPTION 'Five failed staff PIN attempts must activate a temporary login lock.';
  END IF;

  v_result := public.staff_login_with_pin(v_login, '246810');
  IF coalesce((v_result->>'success')::boolean, false) IS TRUE
     OR nullif(v_result->>'session_token', '') IS NOT NULL THEN
    RAISE EXCEPTION 'Correct PIN must remain blocked while the login lock is active.';
  END IF;

  -- Simulate lock expiry without waiting 15 minutes; successful login must clear the counter.
  UPDATE public.staff_login_attempts
  SET locked_until = now() - interval '1 second',
      window_started_at = now() - interval '16 minutes'
  WHERE login_id_hash = extensions.digest(convert_to(lower(v_login), 'UTF8'), 'sha256');

  v_result := public.staff_login_with_pin(v_login, '246810');
  IF coalesce((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Correct PIN should authenticate after the temporary lock expires.';
  END IF;
  SELECT attempt_count, locked_until
  INTO v_attempt_count, v_locked_until
  FROM public.staff_login_attempts
  WHERE login_id_hash = extensions.digest(convert_to(lower(v_login), 'UTF8'), 'sha256');
  IF v_attempt_count <> 0 OR v_locked_until IS NOT NULL THEN
    RAISE EXCEPTION 'Successful staff login must reset failed-attempt state.';
  END IF;
  IF (v_result->'staff') ? 'pin_code' THEN
    RAISE EXCEPTION 'Staff login response must not expose the PIN hash.';
  END IF;

  -- Changing a staff PIN must revoke every pre-existing session for that account.
  v_token_one := v_result->>'session_token';
  IF coalesce(v_token_one, '') = '' THEN
    RAISE EXCEPTION 'Expected an active session before PIN rotation.';
  END IF;

  UPDATE public.staff_accounts SET pin_code = '135790' WHERE id = v_staff_id;

  v_session_result := public.staff_validate_monitoring_session(v_token_one);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'PIN rotation must invalidate the previous staff session.';
  END IF;
  SELECT revoked_at INTO v_revoked_at
  FROM public.staff_monitoring_sessions
  WHERE token_hash = extensions.digest(convert_to(v_token_one, 'UTF8'), 'sha256');
  IF v_revoked_at IS NULL THEN
    RAISE EXCEPTION 'PIN rotation must persist revocation for previous staff sessions.';
  END IF;
  SELECT pin_code INTO v_hash FROM public.staff_accounts WHERE id = v_staff_id;
  IF extensions.crypt('135790', v_hash) <> v_hash
     OR extensions.crypt('246810', v_hash) = v_hash THEN
    RAISE EXCEPTION 'Staff PIN update did not rotate the bcrypt hash.';
  END IF;
  v_result := public.staff_login_with_pin(v_login, '135790');
  IF coalesce((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Updated staff PIN could not authenticate.';
  END IF;

  -- Logout must revoke only the presented session, not every session for the account.
  v_token_one := v_result->>'session_token';
  v_result := public.staff_login_with_pin(v_login, '135790');
  IF coalesce((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Second staff session could not authenticate.';
  END IF;
  v_token_two := v_result->>'session_token';

  -- Expired and inactive-account sessions must fail validation even when their token hash exists.
  v_expired_token := 'expired-staff-session-' || extensions.gen_random_uuid()::text;
  INSERT INTO public.staff_monitoring_sessions(staff_id, token_hash, expires_at)
  VALUES (
    v_staff_id,
    extensions.digest(convert_to(v_expired_token, 'UTF8'), 'sha256'),
    now() - interval '1 minute'
  );
  v_session_result := public.staff_validate_monitoring_session(v_expired_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Expired staff session must be rejected.';
  END IF;

  -- A teacher session must not satisfy an Admin-only role guard.
  v_auth_error := false;
  BEGIN
    PERFORM public.staff_require_role_session(v_token_two, 'super_admin');
  EXCEPTION WHEN OTHERS THEN
    v_auth_error := true;
  END;
  IF NOT v_auth_error THEN
    RAISE EXCEPTION 'Teacher session must be rejected by the Admin-only role guard.';
  END IF;

  IF coalesce(v_token_one, '') = '' OR coalesce(v_token_two, '') = ''
     OR v_token_one = v_token_two THEN
    RAISE EXCEPTION 'Staff login must issue distinct bearer tokens per session.';
  END IF;

  PERFORM public.staff_revoke_monitoring_session(v_token_one);
  SELECT revoked_at INTO v_revoked_at
  FROM public.staff_monitoring_sessions
  WHERE token_hash = extensions.digest(convert_to(v_token_one, 'UTF8'), 'sha256');
  IF v_revoked_at IS NULL THEN
    RAISE EXCEPTION 'Staff logout did not revoke the presented session.';
  END IF;

  SELECT revoked_at INTO v_revoked_at
  FROM public.staff_monitoring_sessions
  WHERE token_hash = extensions.digest(convert_to(v_token_two, 'UTF8'), 'sha256');
  IF v_revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'Staff logout must not revoke a different active session.';
  END IF;

  -- Role and school reassignment must invalidate existing sessions.
  UPDATE public.staff_accounts SET role = 'headmaster' WHERE id = v_staff_id;
  v_session_result := public.staff_validate_monitoring_session(v_token_two);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Changing a staff role must revoke existing sessions.';
  END IF;
  UPDATE public.staff_accounts SET role = 'teacher' WHERE id = v_staff_id;

  v_result := public.staff_login_with_pin(v_login, '135790');
  IF coalesce((v_result->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Staff should be able to log in after role restoration.';
  END IF;
  v_token_two := v_result->>'session_token';

  INSERT INTO public.schools(npsn, nama_sekolah, jenjang)
  VALUES ('99887765', 'Temporary Staff Scope Change School', 'SD')
  RETURNING id INTO v_scope_school_id;
  UPDATE public.staff_accounts SET school_id = v_scope_school_id WHERE id = v_staff_id;
  v_session_result := public.staff_validate_monitoring_session(v_token_two);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Changing a staff school assignment must revoke existing sessions.';
  END IF;
  UPDATE public.staff_accounts SET school_id = NULL WHERE id = v_staff_id;
  DELETE FROM public.schools WHERE id = v_scope_school_id;

  -- Deactivation revokes all sessions permanently, even after re-activation.
  v_inactive_token := 'inactive-staff-session-' || extensions.gen_random_uuid()::text;
  INSERT INTO public.staff_monitoring_sessions(staff_id, token_hash, expires_at)
  VALUES (
    v_staff_id,
    extensions.digest(convert_to(v_inactive_token, 'UTF8'), 'sha256'),
    now() + interval '1 hour'
  );
  UPDATE public.staff_accounts SET is_active = false WHERE id = v_staff_id;
  v_session_result := public.staff_validate_monitoring_session(v_inactive_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Inactive staff account must invalidate its sessions.';
  END IF;
  SELECT revoked_at INTO v_revoked_at
  FROM public.staff_monitoring_sessions
  WHERE token_hash = extensions.digest(convert_to(v_inactive_token, 'UTF8'), 'sha256');
  IF v_revoked_at IS NULL THEN
    RAISE EXCEPTION 'Deactivating a staff account must persist session revocation.';
  END IF;

  UPDATE public.staff_accounts SET is_active = true WHERE id = v_staff_id;
  v_session_result := public.staff_validate_monitoring_session(v_inactive_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Re-activating a staff account must not revive old sessions.';
  END IF;

  INSERT INTO public.staff_accounts(role, login_id, nama_lengkap)
  VALUES ('teacher', v_default_login, 'Temporary Default PIN Hash Test')
  RETURNING id INTO v_staff_id;
  SELECT pin_code INTO v_hash FROM public.staff_accounts WHERE id = v_staff_id;
  IF extensions.crypt('123456', v_hash) <> v_hash THEN
    RAISE EXCEPTION 'Default staff PIN was not hashed by the trigger.';
  END IF;

  -- A school deactivation must revoke every staff session immediately and permanently.
  INSERT INTO public.schools(npsn, nama_sekolah, jenjang)
  VALUES ('99887766', 'Temporary Session Guard School', 'SD')
  RETURNING id INTO v_school_id;

  INSERT INTO public.staff_accounts(role, login_id, pin_code, nama_lengkap, school_id)
  VALUES (
    'teacher',
    'school_guard_' || substr(replace(extensions.gen_random_uuid()::text, '-', ''), 1, 12),
    '246810',
    'Temporary School Session Guard Test',
    v_school_id
  )
  RETURNING id INTO v_school_staff_id;

  v_school_session_token := 'school-session-guard-' || extensions.gen_random_uuid()::text;
  INSERT INTO public.staff_monitoring_sessions(staff_id, token_hash, expires_at)
  VALUES (
    v_school_staff_id,
    extensions.digest(convert_to(v_school_session_token, 'UTF8'), 'sha256'),
    now() + interval '1 hour'
  );

  v_session_result := public.staff_validate_monitoring_session(v_school_session_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Active school staff session should validate before school deactivation.';
  END IF;

  UPDATE public.schools SET is_active = false WHERE id = v_school_id;

  SELECT revoked_at INTO v_revoked_at
  FROM public.staff_monitoring_sessions
  WHERE token_hash = extensions.digest(convert_to(v_school_session_token, 'UTF8'), 'sha256');
  IF v_revoked_at IS NULL THEN
    RAISE EXCEPTION 'Deactivating a school must revoke its existing staff sessions.';
  END IF;

  v_session_result := public.staff_validate_monitoring_session(v_school_session_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Staff session must be rejected after its school is deactivated.';
  END IF;

  v_session_result := public.staff_get_monitoring_overview(v_school_session_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Monitoring overview must reject a session revoked by school deactivation.';
  END IF;

  v_session_result := public.staff_get_student_diagnostic_report(
    v_school_session_token, extensions.gen_random_uuid()
  );
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Student diagnostic RPC must reject a session revoked by school deactivation.';
  END IF;

  v_session_result := public.staff_get_question_preview(v_school_session_token, ARRAY[]::text[]);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Question preview RPC must reject a session revoked by school deactivation.';
  END IF;

  v_session_result := public.staff_get_live_exam_monitoring(v_school_session_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Live exam monitoring RPC must reject a session revoked by school deactivation.';
  END IF;

  UPDATE public.schools SET is_active = true WHERE id = v_school_id;
  v_session_result := public.staff_validate_monitoring_session(v_school_session_token);
  IF coalesce((v_session_result->>'success')::boolean, false) IS TRUE THEN
    RAISE EXCEPTION 'Reactivating a school must not revive previously revoked staff sessions.';
  END IF;

  DELETE FROM public.staff_monitoring_sessions WHERE staff_id = v_school_staff_id;
  DELETE FROM public.staff_accounts WHERE id = v_school_staff_id;
  DELETE FROM public.schools WHERE id = v_school_id;

  DELETE FROM public.staff_monitoring_sessions
  WHERE staff_id IN (SELECT id FROM public.staff_accounts WHERE login_id IN (v_login, v_default_login));
  DELETE FROM public.staff_login_attempts
  WHERE login_id_hash IN (
    extensions.digest(convert_to(lower(v_login), 'UTF8'), 'sha256'),
    extensions.digest(convert_to(lower(v_default_login), 'UTF8'), 'sha256')
  );
  DELETE FROM public.staff_accounts WHERE login_id IN (v_login, v_default_login);
END
$assertions$;
SELECT 'v1_1_full_chain_assertions: PASS' AS result;
