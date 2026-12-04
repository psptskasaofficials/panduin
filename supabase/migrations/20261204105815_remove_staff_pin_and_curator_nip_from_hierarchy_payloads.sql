-- Ensure PINs, PIN aliases, password hashes, and curator NIP credentials are not exposed in staff JSON payloads.
CREATE OR REPLACE FUNCTION public.staff_sanitize_hierarchy_payload(p_value jsonb, p_keep_nip boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SECURITY INVOKER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE v_result jsonb; v_item record;
BEGIN
  IF p_value IS NULL THEN RETURN NULL; END IF;
  IF jsonb_typeof(p_value) = 'object' THEN
    v_result := '{}'::jsonb;
    FOR v_item IN SELECT key, value FROM jsonb_each(p_value)
    LOOP
      IF v_item.key IN ('pin_code', 'pin_kepsek', 'ks_password_hash', 'curator_password_changed_at') THEN CONTINUE; END IF;
      IF NOT p_keep_nip AND v_item.key IN ('nip_kepsek', 'nip_ks') THEN CONTINUE; END IF;
      v_result := v_result || jsonb_build_object(v_item.key, public.staff_sanitize_hierarchy_payload(v_item.value, p_keep_nip));
    END LOOP;
    RETURN v_result;
  ELSIF jsonb_typeof(p_value) = 'array' THEN
    SELECT COALESCE(jsonb_agg(public.staff_sanitize_hierarchy_payload(value, p_keep_nip)), '[]'::jsonb)
    INTO v_result FROM jsonb_array_elements(p_value);
    RETURN v_result;
  END IF;
  RETURN p_value;
END;
$function$;
