-- Preview-only migration. Apply only after the full Premium release gate is approved.
-- Make every active Studio Kurator entry point depend on the strict Premium entitlement.
-- The old checkbox remains a display/legacy field and is no longer an authorization source.
-- This migration rewrites only the predicate fragments of already-audited functions.
-- It fails closed if any expected live definition differs from the audited version.

DO $migration$
DECLARE
  v_item record;
  v_oid oid;
  v_definition text;
  v_updated text;
BEGIN
  FOR v_item IN
    SELECT * FROM (VALUES
      (
        'public.curator_login_with_access(character varying,text,character varying,character varying)',
        'if found and coalesce(v_school.curator_access_active, false) then',
        'if found and public.school_has_active_premium(v_school.id) then'
      ),
      (
        'public.curator_login_by_npsn(character varying,character varying)',
        'IF COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN',
        'IF NOT public.school_has_active_premium(v_school.id) THEN'
      ),
      (
        'public.curator_login_by_npsn(character varying,text,character varying)',
        'OR coalesce(v_school.curator_access_active, false) = false',
        'OR NOT public.school_has_active_premium(v_school.id)'
      ),
      (
        'public.curator_get_workspace(character varying)',
        'IF NOT FOUND OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN',
        'IF NOT FOUND OR NOT public.school_has_active_premium(v_school.id) THEN'
      ),
      (
        'public.curator_get_workspace(text)',
        'AND coalesce(s.curator_access_active, false) = true',
        'AND public.school_has_active_premium(s.id)'
      ),
      (
        'public.curator_manage_practice_schedule(character varying,character varying,uuid,character varying,character varying,character varying,integer,integer,date,date,character varying,boolean)',
        'IF NOT FOUND OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN',
        'IF NOT FOUND OR NOT public.school_has_active_premium(v_school.id) THEN'
      ),
      (
        'public.curator_manage_practice_schedule(text,character varying,uuid,character varying,character varying,character varying,integer,integer,date,date,character varying,boolean)',
        'AND coalesce(s.curator_access_active, false) = true',
        'AND public.school_has_active_premium(s.id)'
      ),
      (
        'public.curator_submit_draft(character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,character varying,character varying,text,character varying,jsonb,text,jsonb,jsonb,text,text,uuid,integer,jsonb,integer,character varying,jsonb)',
        'IF NOT FOUND OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN',
        'IF NOT FOUND OR NOT public.school_has_active_premium(v_school.id) THEN'
      ),
      (
        'public.curator_submit_draft(text,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,character varying,character varying,text,character varying,jsonb,text,jsonb,jsonb,text,text,uuid,integer,jsonb,integer,character varying,jsonb)',
        'AND coalesce(s.curator_access_active, false) = true',
        'AND public.school_has_active_premium(s.id)'
      ),
      (
        'public.curator_change_password(text,text,text)',
        'AND coalesce(s.curator_access_active, false) = true',
        'AND public.school_has_active_premium(s.id)'
      ),
      (
        'public.admin_generate_curator_pin(text,uuid)',
        'if coalesce(v_school.curator_access_active, false) = false then',
        'if not public.school_has_active_premium(v_school.id) then'
      )
    ) AS changes(signature, old_fragment, new_fragment)
  LOOP
    v_oid := to_regprocedure(v_item.signature);
    IF v_oid IS NULL THEN
      RAISE EXCEPTION 'Required function signature not found: %', v_item.signature;
    END IF;

    v_definition := pg_get_functiondef(v_oid);
    IF position(v_item.old_fragment IN v_definition) = 0 THEN
      RAISE EXCEPTION 'Expected authorization predicate not found in %; aborting without partial migration.', v_item.signature;
    END IF;

    v_updated := replace(v_definition, v_item.old_fragment, v_item.new_fragment);
    IF v_updated = v_definition THEN
      RAISE EXCEPTION 'Authorization predicate replacement failed for %.', v_item.signature;
    END IF;

    EXECUTE v_updated;
  END LOOP;
END;
$migration$;

COMMENT ON FUNCTION public.school_has_active_premium(uuid) IS
'Strict school Premium entitlement predicate: active school, active status, starts_at <= now(), and non-null ends_at > now(). Used by Studio Kurator and Tes Mandiri authorization.';
