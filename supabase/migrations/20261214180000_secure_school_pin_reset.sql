-- Secure school headmaster PIN reset for Admin and assigned Supervisor.
-- The staff_accounts trigger hashes the six-digit PIN and revokes active sessions.
BEGIN;

CREATE OR REPLACE FUNCTION public.staff_reset_school_pin_secure(
  p_session_token text,
  p_school_id uuid,
  p_new_pin text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_auth jsonb;
  v_staff public.staff_accounts%ROWTYPE;
  v_school public.schools%ROWTYPE;
  v_updated integer;
BEGIN
  IF p_new_pin IS NULL OR p_new_pin !~ '^[0-9]{6}$' THEN
    RETURN jsonb_build_object('success', false, 'message', 'PIN harus tepat 6 angka.');
  END IF;

  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF COALESCE((v_auth->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi Admin/Pengawas tidak valid atau telah berakhir.');
  END IF;

  SELECT * INTO v_staff
  FROM public.staff_accounts
  WHERE id = NULLIF(v_auth->'staff'->>'id', '')::uuid
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND OR v_staff.role NOT IN ('super_admin', 'supervisor') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Hanya Admin atau Pengawas yang dapat mereset PIN sekolah.');
  END IF;

  SELECT * INTO v_school
  FROM public.schools
  WHERE id = p_school_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Data sekolah tidak ditemukan.');
  END IF;

  IF v_staff.role = 'supervisor' AND v_school.supervisor_id IS DISTINCT FROM v_staff.id THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sekolah bukan bagian dari wilayah binaan Anda.');
  END IF;

  UPDATE public.staff_accounts
  SET pin_code = p_new_pin
  WHERE school_id = p_school_id
    AND role = 'headmaster'
    AND is_active = true;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akun Kepala Sekolah belum tersedia. Simpan data sekolah dan KS terlebih dahulu.');
  END IF;

  RETURN jsonb_build_object('success', true, 'message', 'PIN login sekolah berhasil diperbarui.');
END;
$function$;

REVOKE ALL ON FUNCTION public.staff_reset_school_pin_secure(text, uuid, text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.staff_reset_school_pin_secure(text, uuid, text)
TO authenticated, service_role;

COMMIT;
