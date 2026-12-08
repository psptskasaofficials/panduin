-- Revoke active staff sessions immediately when their school is deactivated.
-- Session validation also fails closed if the school is missing or inactive.

CREATE OR REPLACE FUNCTION public.revoke_staff_sessions_for_inactive_school()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF OLD.is_active IS TRUE AND NEW.is_active IS FALSE THEN
    UPDATE public.staff_monitoring_sessions ms
    SET revoked_at = COALESCE(ms.revoked_at, now())
    FROM public.staff_accounts sa
    WHERE sa.id = ms.staff_id
      AND sa.school_id = NEW.id
      AND ms.revoked_at IS NULL;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.revoke_staff_sessions_for_inactive_school() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS schools_revoke_staff_sessions_on_deactivation ON public.schools;
CREATE TRIGGER schools_revoke_staff_sessions_on_deactivation
AFTER UPDATE OF is_active ON public.schools
FOR EACH ROW
WHEN (OLD.is_active IS TRUE AND NEW.is_active IS FALSE)
EXECUTE FUNCTION public.revoke_staff_sessions_for_inactive_school();

CREATE OR REPLACE FUNCTION public.staff_validate_monitoring_session(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_staff public.staff_accounts%ROWTYPE;
  v_school jsonb := NULL;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid.');
  END IF;

  SELECT s.* INTO v_staff
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts s ON s.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now()
    AND ms.revoked_at IS NULL
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf berakhir. Silakan masuk kembali.');
  END IF;

  IF v_staff.school_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', sc.id,
      'npsn', sc.npsn,
      'nama_sekolah', sc.nama_sekolah,
      'jenjang', sc.jenjang,
      'kecamatan', sc.kecamatan,
      'kabupaten', sc.kabupaten,
      'nama_kepsek', sc.nama_kepsek,
      'supervisor_id', sc.supervisor_id,
      'is_active', sc.is_active,
      'curator_access_active', sc.curator_access_active
    ) INTO v_school
    FROM public.schools sc
    WHERE sc.id = v_staff.school_id
      AND COALESCE(sc.is_active, false) = true;

    IF v_school IS NULL THEN
      RETURN jsonb_build_object('success', false, 'message', 'Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'staff', jsonb_build_object(
      'id', v_staff.id,
      'login_id', v_staff.login_id,
      'nama_lengkap', v_staff.nama_lengkap,
      'role', v_staff.role,
      'jabatan', v_staff.jabatan,
      'school_id', v_staff.school_id,
      'kelas_binaan', v_staff.kelas_binaan,
      'is_active', v_staff.is_active
    ),
    'school', v_school
  );
END;
$function$;
