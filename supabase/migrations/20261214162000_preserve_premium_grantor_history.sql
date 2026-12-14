-- Keep granted_by_staff_id as the original activation grantor.
-- Extension, cancellation, and application rejection actors are recorded in the append-only event table.

DO $migration$
DECLARE
  v_oid oid;
  v_definition text;
  v_updated text;
  v_extend_old text := E'SET ends_at = p_ends_at,\n        granted_by_staff_id = v_staff_id,';
  v_extend_new text := E'SET ends_at = p_ends_at,';
  v_cancel_old text := E'SET status = ''cancelled'',\n        granted_by_staff_id = v_staff_id,';
  v_cancel_new text := E'SET status = ''cancelled'',';
BEGIN
  v_oid := to_regprocedure('public.admin_manage_school_premium_subscription(text,uuid,text,timestamptz,timestamptz,text)');
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'Atomic Premium function is missing; refusing to alter grantor history.';
  END IF;

  v_definition := pg_get_functiondef(v_oid);
  IF length(v_definition) - length(replace(v_definition, v_extend_old, '')) <> length(v_extend_old) THEN
    RAISE EXCEPTION 'Expected exactly one extension grantor assignment; migration aborted.';
  END IF;
  IF length(v_definition) - length(replace(v_definition, v_cancel_old, '')) <> 2 * length(v_cancel_old) THEN
    RAISE EXCEPTION 'Expected exactly two cancellation/rejection grantor assignments; migration aborted.';
  END IF;

  v_updated := replace(v_definition, v_extend_old, v_extend_new);
  v_updated := replace(v_updated, v_cancel_old, v_cancel_new);
  IF v_updated = v_definition THEN
    RAISE EXCEPTION 'Premium grantor history replacement made no changes.';
  END IF;
  EXECUTE v_updated;
END;
$migration$;
