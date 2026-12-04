-- Sanitize staff session payloads and protect stored PINs in hierarchy reads.
CREATE OR REPLACE FUNCTION public.staff_sanitize_hierarchy_payload(p_value jsonb, p_keep_nip boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SECURITY INVOKER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  v_result jsonb;
  v_item record;
BEGIN
  IF p_value IS NULL THEN RETURN NULL; END IF;
  IF jsonb_typeof(p_value) = 'object' THEN
    v_result := '{}'::jsonb;
    FOR v_item IN SELECT key, value FROM jsonb_each(p_value)
    LOOP
      IF v_item.key IN ('pin_code', 'ks_password_hash', 'curator_password_changed_at') THEN CONTINUE; END IF;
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

REVOKE EXECUTE ON FUNCTION public.staff_sanitize_hierarchy_payload(jsonb, boolean)
FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.staff_get_hierarchy_data(p_session_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_auth jsonb; v_staff_id uuid; v_role text; v_data jsonb;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_auth->>'success')::boolean, false) = false THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;
  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  v_role := v_auth->'staff'->>'role';
  v_data := public.staff_get_hierarchy_data(v_staff_id);
  RETURN public.staff_sanitize_hierarchy_payload(v_data, v_role = 'super_admin');
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE v_staff RECORD; v_school_json jsonb := NULL; v_session_token text; v_expires_at timestamptz := now() + interval '12 hours';
BEGIN
  SELECT * INTO v_staff FROM public.staff_accounts
  WHERE TRIM(login_id) = TRIM(p_login_id) AND TRIM(pin_code) = TRIM(p_pin) AND is_active = TRUE LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'ID Login (NIP / NPSN / NUPTK) atau PIN salah.'); END IF;

  v_session_token := encode(extensions.gen_random_bytes(32), 'hex');
  DELETE FROM public.staff_monitoring_sessions WHERE staff_id = v_staff.id AND (expires_at <= now() OR revoked_at IS NOT NULL);
  INSERT INTO public.staff_monitoring_sessions (staff_id, token_hash, expires_at)
  VALUES (v_staff.id, extensions.digest(convert_to(v_session_token, 'UTF8'), 'sha256'), v_expires_at);

  IF v_staff.school_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.schools sc WHERE sc.id = v_staff.school_id AND COALESCE(sc.is_active, TRUE) = TRUE
  ) THEN RETURN jsonb_build_object('success', false, 'message', 'Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.'); END IF;

  IF v_staff.school_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', sc.id, 'npsn', sc.npsn, 'nama_sekolah', sc.nama_sekolah, 'jenjang', sc.jenjang,
      'kecamatan', sc.kecamatan, 'kabupaten', sc.kabupaten, 'nama_kepsek', sc.nama_kepsek,
      'supervisor_id', sc.supervisor_id, 'is_active', sc.is_active, 'curator_access_active', sc.curator_access_active
    ) INTO v_school_json FROM public.schools sc WHERE sc.id = v_staff.school_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'staff', jsonb_build_object('id', v_staff.id, 'login_id', v_staff.login_id, 'nama_lengkap', v_staff.nama_lengkap,
      'role', v_staff.role, 'jabatan', v_staff.jabatan, 'school_id', v_staff.school_id,
      'kelas_binaan', v_staff.kelas_binaan, 'is_active', v_staff.is_active),
    'school', v_school_json, 'session_token', v_session_token, 'session_expires_at', v_expires_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.staff_validate_monitoring_session(p_session_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE v_staff public.staff_accounts%ROWTYPE; v_school jsonb := NULL;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid.');
  END IF;
  SELECT s.* INTO v_staff FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts s ON s.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL AND s.is_active = true LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'Sesi staf berakhir. Silakan masuk kembali.'); END IF;

  IF v_staff.school_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', sc.id, 'npsn', sc.npsn, 'nama_sekolah', sc.nama_sekolah, 'jenjang', sc.jenjang,
      'kecamatan', sc.kecamatan, 'kabupaten', sc.kabupaten, 'nama_kepsek', sc.nama_kepsek,
      'supervisor_id', sc.supervisor_id, 'is_active', sc.is_active, 'curator_access_active', sc.curator_access_active
    ) INTO v_school FROM public.schools sc WHERE sc.id = v_staff.school_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'staff', jsonb_build_object('id', v_staff.id, 'login_id', v_staff.login_id, 'nama_lengkap', v_staff.nama_lengkap,
      'role', v_staff.role, 'jabatan', v_staff.jabatan, 'school_id', v_staff.school_id,
      'kelas_binaan', v_staff.kelas_binaan, 'is_active', v_staff.is_active),
    'school', v_school
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_upsert_supervisor(
  p_admin_id uuid, p_supervisor_id uuid DEFAULT NULL::uuid, p_nip character varying DEFAULT ''::character varying,
  p_nama_lengkap character varying DEFAULT ''::character varying, p_jabatan character varying DEFAULT 'Pengawas Sekolah'::character varying,
  p_pin character varying DEFAULT '123456'::character varying
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.staff_accounts WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Koordinator Dinas (Admin) yang dapat mengelola data Pengawas.');
  END IF;
  IF p_supervisor_id IS NOT NULL THEN
    UPDATE public.staff_accounts SET login_id = TRIM(p_nip), nama_lengkap = TRIM(p_nama_lengkap),
      jabatan = TRIM(p_jabatan), pin_code = COALESCE(NULLIF(TRIM(p_pin), ''), pin_code)
    WHERE id = p_supervisor_id AND role = 'supervisor';
    RETURN jsonb_build_object('success', true, 'message', 'Data Pengawas ' || p_nama_lengkap || ' berhasil diperbarui.');
  ELSE
    INSERT INTO public.staff_accounts (role, login_id, pin_code, nama_lengkap, jabatan)
    VALUES ('supervisor', TRIM(p_nip), COALESCE(NULLIF(TRIM(p_pin), ''), '123456'), TRIM(p_nama_lengkap), TRIM(p_jabatan))
    ON CONFLICT (login_id) DO UPDATE SET nama_lengkap = EXCLUDED.nama_lengkap, jabatan = EXCLUDED.jabatan,
      pin_code = EXCLUDED.pin_code, is_active = TRUE;
    RETURN jsonb_build_object('success', true, 'message', 'Akun Pengawas ' || p_nama_lengkap || ' (NIP: ' || p_nip || ') berhasil ditambahkan.');
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.supervisor_upsert_school_ks(
  p_supervisor_id uuid, p_school_id uuid DEFAULT NULL::uuid, p_npsn character varying DEFAULT NULL::character varying,
  p_nama_sekolah character varying DEFAULT NULL::character varying, p_jenjang character varying DEFAULT 'SD'::character varying,
  p_kecamatan character varying DEFAULT 'Pacitan'::character varying, p_nama_ks character varying DEFAULT NULL::character varying,
  p_nip_ks character varying DEFAULT NULL::character varying, p_pin_ks character varying DEFAULT '123456'::character varying
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_new_school_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.staff_accounts WHERE id = p_supervisor_id AND role = 'supervisor' AND is_active = TRUE) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Pengawas tidak valid.');
  END IF;
  IF p_school_id IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM public.schools WHERE npsn = TRIM(p_npsn) AND id <> p_school_id) THEN
      RETURN jsonb_build_object('success', false, 'message', 'NPSN tersebut sudah terdaftar pada sekolah lain.');
    END IF;
    UPDATE public.schools SET npsn = TRIM(p_npsn), nama_sekolah = TRIM(p_nama_sekolah),
      jenjang = COALESCE(NULLIF(TRIM(p_jenjang), ''), 'SD'), kecamatan = COALESCE(NULLIF(TRIM(p_kecamatan), ''), 'Pacitan'),
      nama_kepsek = COALESCE(NULLIF(TRIM(p_nama_ks), ''), nama_kepsek),
      nip_kepsek = COALESCE(NULLIF(TRIM(p_nip_ks), ''), nip_kepsek)
    WHERE id = p_school_id AND supervisor_id = p_supervisor_id;
    IF EXISTS (SELECT 1 FROM public.staff_accounts WHERE school_id = p_school_id AND role = 'headmaster') THEN
      UPDATE public.staff_accounts SET login_id = TRIM(p_npsn), nama_lengkap = TRIM(p_nama_ks),
        pin_code = COALESCE(NULLIF(TRIM(p_pin_ks), ''), pin_code)
      WHERE school_id = p_school_id AND role = 'headmaster';
    ELSE
      INSERT INTO public.staff_accounts (school_id, role, login_id, nama_lengkap, jabatan, pin_code, is_active)
      VALUES (p_school_id, 'headmaster', TRIM(p_npsn), TRIM(p_nama_ks), 'Kepala Sekolah', COALESCE(NULLIF(TRIM(p_pin_ks), ''), '123456'), TRUE);
    END IF;
    RETURN jsonb_build_object('success', true, 'message', 'Data Sekolah & Kepala Sekolah berhasil diperbarui.');
  ELSE
    IF EXISTS (SELECT 1 FROM public.schools WHERE npsn = TRIM(p_npsn)) OR EXISTS (SELECT 1 FROM public.staff_accounts WHERE login_id = TRIM(p_npsn)) THEN
      RETURN jsonb_build_object('success', false, 'message', 'NPSN sudah terdaftar pada sistem.');
    END IF;
    INSERT INTO public.schools (supervisor_id, npsn, nama_sekolah, jenjang, kecamatan, nama_kepsek, nip_kepsek)
    VALUES (p_supervisor_id, TRIM(p_npsn), TRIM(p_nama_sekolah), COALESCE(NULLIF(TRIM(p_jenjang), ''), 'SD'),
      COALESCE(NULLIF(TRIM(p_kecamatan), ''), 'Pacitan'), TRIM(p_nama_ks), NULLIF(TRIM(p_nip_ks), ''))
    RETURNING id INTO v_new_school_id;
    INSERT INTO public.staff_accounts (school_id, role, login_id, nama_lengkap, jabatan, pin_code, is_active)
    VALUES (v_new_school_id, 'headmaster', TRIM(p_npsn), TRIM(p_nama_ks), 'Kepala Sekolah', COALESCE(NULLIF(TRIM(p_pin_ks), ''), '123456'), TRUE);
    RETURN jsonb_build_object('success', true, 'message', 'Sekolah binaan & akun Kepala Sekolah berhasil ditambahkan.');
  END IF;
END;
$function$;
