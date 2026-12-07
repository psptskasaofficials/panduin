-- Assertions after a complete canonical V1.1 migration replay.
DO $assertions$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity;
  IF v_count <> 53 THEN RAISE EXCEPTION 'All 53 public tables must have RLS enabled, found %',v_count; END IF;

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
  IF v_count <> 304 THEN RAISE EXCEPTION 'Expected 304 question release gates, found %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_v1_1_question_release_gate
   WHERE review_status <> 'pending_review' OR reviewed_by IS NOT NULL OR reviewed_at IS NOT NULL;
  IF v_count <> 0 THEN RAISE EXCEPTION 'All imported question gates must be pending_review; invalid rows: %',v_count; END IF;

  SELECT count(*) INTO v_count FROM public.tka_v1_1_question_release_gate_events;
  IF v_count <> 304 THEN RAISE EXCEPTION 'Expected 304 initial gate events, found %',v_count; END IF;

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

  IF to_regclass('public.school_premium_questions') IS NULL THEN
    RAISE EXCEPTION 'Premium school question workflow migration is missing.';
  END IF;
  IF to_regclass('public.tka_v1_1_student_assessment_sessions') IS NULL THEN
    RAISE EXCEPTION 'Student diagnostic persistence migration is missing.';
  END IF;
END
$assertions$;
SELECT 'v1_1_full_chain_assertions: PASS' AS result;
