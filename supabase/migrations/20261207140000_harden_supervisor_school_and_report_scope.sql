-- Harden supervisor school and report writes against cross-supervisor object IDs.
-- Actor identity always comes from the validated staff session, never the browser payload.

CREATE OR REPLACE FUNCTION public.supervisor_upsert_school_ks_secure(
  p_session_token text,
  p_school_id uuid,
  p_npsn character varying,
  p_nama_sekolah character varying,
  p_jenjang character varying,
  p_kecamatan character varying,
  p_nama_ks character varying,
  p_nip_ks character varying,
  p_pin_ks character varying
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_supervisor_id uuid;
BEGIN
  v_supervisor_id := public.staff_require_role_session(p_session_token, 'supervisor');

  IF p_school_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.schools sc
    WHERE sc.id = p_school_id
      AND sc.supervisor_id = v_supervisor_id
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Sekolah tidak ditemukan atau bukan sekolah binaan Anda.'
    );
  END IF;

  RETURN public.supervisor_upsert_school_ks(
    v_supervisor_id,
    p_school_id,
    p_npsn,
    p_nama_sekolah,
    p_jenjang,
    p_kecamatan,
    p_nama_ks,
    p_nip_ks,
    p_pin_ks
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.supervisor_delete_school_ks_secure(
  p_session_token text,
  p_school_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_supervisor_id uuid;
BEGIN
  v_supervisor_id := public.staff_require_role_session(p_session_token, 'supervisor');

  IF NOT EXISTS (
    SELECT 1
    FROM public.schools sc
    WHERE sc.id = p_school_id
      AND sc.supervisor_id = v_supervisor_id
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Sekolah tidak ditemukan atau bukan sekolah binaan Anda.'
    );
  END IF;

  RETURN public.supervisor_delete_school_ks(v_supervisor_id, p_school_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.supervisor_submit_report_secure(
  p_session_token text,
  p_school_id uuid,
  p_cycle_id uuid,
  p_report_title text,
  p_report_period text,
  p_summary_findings text,
  p_follow_up_plan text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_supervisor_id uuid;
BEGIN
  v_supervisor_id := public.staff_require_role_session(p_session_token, 'supervisor');

  IF p_cycle_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.mapping_cycles mc
    WHERE mc.id = p_cycle_id
      AND mc.supervisor_id = v_supervisor_id
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Siklus laporan tidak ditemukan atau bukan milik Anda.'
    );
  END IF;

  IF p_school_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.schools sc
    WHERE sc.id = p_school_id
      AND sc.supervisor_id = v_supervisor_id
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Sekolah laporan tidak ditemukan atau bukan sekolah binaan Anda.'
    );
  END IF;

  RETURN public.supervisor_submit_report(
    v_supervisor_id,
    p_school_id,
    p_cycle_id,
    p_report_title,
    p_report_period,
    p_summary_findings,
    p_follow_up_plan
  );
END;
$$;

-- Prevent direct browser use of the legacy caller-supplied staff ID function.
REVOKE ALL ON FUNCTION public.staff_get_scoped_report(uuid, uuid, uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Scoped report reads must also derive the actor from the validated browser session.
CREATE OR REPLACE FUNCTION public.staff_get_scoped_report_secure(
  p_session_token text,
  p_cycle_id uuid DEFAULT NULL,
  p_supervisor_id uuid DEFAULT NULL,
  p_school_id uuid DEFAULT NULL,
  p_schedule_id uuid DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_staff_id uuid;
BEGIN
  v_staff_id := public.staff_require_any_role_session(
    p_session_token,
    ARRAY['super_admin', 'supervisor', 'headmaster', 'teacher']::text[]
  );

  RETURN public.staff_get_scoped_report(
    v_staff_id,
    p_cycle_id,
    p_supervisor_id,
    p_school_id,
    p_schedule_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.staff_get_scoped_report_secure(text, uuid, uuid, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_get_scoped_report_secure(text, uuid, uuid, uuid, uuid) TO anon, authenticated;
