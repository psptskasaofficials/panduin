-- Replace staff-id-only read RPCs with token-validated overloads.
CREATE OR REPLACE FUNCTION public.staff_get_hierarchy_data(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_auth->>'success')::boolean, false) = false THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;
  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  RETURN public.staff_get_hierarchy_data(v_staff_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_governance_data(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_auth->>'success')::boolean, false) = false THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;
  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  RETURN public.staff_get_governance_data(v_staff_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_supervisor_reports(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_auth->>'success')::boolean, false) = false THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;
  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  RETURN public.staff_get_supervisor_reports(v_staff_id);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.staff_get_hierarchy_data(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.staff_get_governance_data(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.staff_get_supervisor_reports(uuid) FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.staff_get_hierarchy_data(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.staff_get_governance_data(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.staff_get_supervisor_reports(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_get_hierarchy_data(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_get_governance_data(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_get_supervisor_reports(text) TO anon, authenticated;
