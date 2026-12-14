-- V1.2 Preview: Studio Kurator uses the single school PIN managed in Manajemen Sekolah.
-- The curator credential table / legacy NIP login is no longer an authentication source.
-- Premium entitlement is the access gate; the legacy curator_access_active checkbox is ignored.

CREATE OR REPLACE FUNCTION public.curator_login_with_access(
  p_npsn character varying,
  p_credential text,
  p_login_method character varying,
  p_author_name character varying DEFAULT 'Pendidik Sekolah'::character varying
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_school public.schools%rowtype;
  v_staff public.staff_accounts%rowtype;
  v_npsn text := trim(coalesce(p_npsn, ''));
  v_credential text := coalesce(p_credential, '');
  v_method text := lower(trim(coalesce(p_login_method, '')));
  v_token text;
  v_locked_until timestamptz;
  v_failed integer;
BEGIN
  IF v_npsn = '' OR v_credential !~ '^[0-9]{6}$' OR v_method <> 'pin' THEN
    RETURN jsonb_build_object('success', false, 'message', 'Masukkan NPSN dan PIN sekolah 6 digit dari Manajemen Sekolah.');
  END IF;

  SELECT locked_until INTO v_locked_until
  FROM public.curator_auth_attempts WHERE npsn = v_npsn;

  IF v_locked_until IS NOT NULL AND v_locked_until > now() THEN
    RETURN jsonb_build_object('success', false, 'message', 'Terlalu banyak percobaan login. Coba kembali setelah 15 menit.');
  END IF;

  SELECT * INTO v_school
  FROM public.schools
  WHERE trim(npsn) = v_npsn
  LIMIT 1;

  IF NOT FOUND OR coalesce(v_school.is_active, false) = false THEN
    RETURN jsonb_build_object('success', false, 'code', 'SCHOOL_DISABLED',
      'message', 'Sekolah tidak ditemukan atau sedang dinonaktifkan.');
  END IF;

  IF NOT public.school_has_active_premium(v_school.id) THEN
    RETURN jsonb_build_object('success', false, 'code', 'PREMIUM_REQUIRED',
      'message', 'Masa Premium sekolah belum aktif atau telah berakhir. Silakan hubungi Admin/Pengawas.');
  END IF;

  -- The PIN is the same bcrypt-hashed headmaster PIN reset from Manajemen Sekolah.
  SELECT * INTO v_staff
  FROM public.staff_accounts
  WHERE school_id = v_school.id
    AND role = 'headmaster'
    AND is_active = true
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND OR extensions.crypt(v_credential, v_staff.pin_code) <> v_staff.pin_code THEN
    INSERT INTO public.curator_auth_attempts(npsn, failed_attempts, locked_until, updated_at)
    VALUES (v_npsn, 1, null, now())
    ON CONFLICT (npsn) DO UPDATE
      SET failed_attempts = CASE
            WHEN public.curator_auth_attempts.locked_until IS NOT NULL
                 AND public.curator_auth_attempts.locked_until <= now() THEN 1
            ELSE public.curator_auth_attempts.failed_attempts + 1
          END,
          locked_until = CASE
            WHEN (CASE
              WHEN public.curator_auth_attempts.locked_until IS NOT NULL
                   AND public.curator_auth_attempts.locked_until <= now() THEN 1
              ELSE public.curator_auth_attempts.failed_attempts + 1
            END) >= 5 THEN now() + interval '15 minutes'
            ELSE null
          END,
          updated_at = now()
    RETURNING failed_attempts INTO v_failed;

    RETURN jsonb_build_object('success', false, 'message', 'NPSN atau PIN sekolah tidak sesuai.');
  END IF;

  DELETE FROM public.curator_auth_attempts WHERE npsn = v_npsn;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  INSERT INTO public.curator_auth_sessions(school_id, token_hash, expires_at)
  VALUES (
    v_school.id,
    encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex'),
    now() + interval '8 hours'
  );

  RETURN jsonb_build_object(
    'success', true,
    'session_token', v_token,
    'session_expires_at', now() + interval '8 hours',
    'must_change_password', false,
    'school', jsonb_build_object(
      'id', v_school.id,
      'npsn', v_school.npsn,
      'nama_sekolah', v_school.nama_sekolah,
      'jenjang', coalesce(v_school.jenjang, 'SD'),
      'kecamatan', v_school.kecamatan,
      'kabupaten', v_school.kabupaten,
      'curator_access_active', true,
      'premium_active', true
    ),
    'author_name', coalesce(nullif(trim(p_author_name), ''), 'Pendidik ' || v_school.nama_sekolah)
  );
END;
$$;

COMMENT ON FUNCTION public.curator_login_with_access(character varying,text,character varying,character varying) IS
'V1.2: NPSN + single bcrypt school PIN from Manajemen Sekolah; Premium entitlement is the only Studio access gate. Legacy NIP and curator_access_credentials are not used.';
