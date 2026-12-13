-- Require a current Premium entitlement for school staff entering Studio Kurator.
-- Admin-managed curator_access_active remains an additional emergency switch.
-- The entitlement is checked on login and on every token-backed workspace/schedule request.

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
  v_npsn text := trim(coalesce(p_npsn, ''));
  v_credential text := coalesce(p_credential, '');
  v_method text := lower(trim(coalesce(p_login_method, '')));
  v_pin_hash text;
  v_token text;
  v_locked_until timestamptz;
  v_failed integer;
  v_valid boolean := false;
BEGIN
  IF v_npsn = '' OR v_credential = '' OR v_method NOT IN ('nip', 'pin') THEN
    RETURN jsonb_build_object('success', false, 'message', 'NPSN dan kredensial login wajib diisi.');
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

  IF NOT FOUND OR coalesce(v_school.is_active, false) = false
     OR coalesce(v_school.curator_access_active, false) = false THEN
    RETURN jsonb_build_object(
      'success', false, 'code', 'CURATOR_DISABLED',
      'message', 'Akses Studio sekolah belum diaktifkan oleh Admin.'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.school_premium_subscriptions ps
    WHERE ps.school_id = v_school.id
      AND ps.status = 'active'
      AND ps.starts_at <= now()
      AND (ps.ends_at IS NULL OR ps.ends_at > now())
  ) THEN
    RETURN jsonb_build_object(
      'success', false, 'code', 'PREMIUM_REQUIRED',
      'message', 'Sekolah belum memiliki paket Premium yang aktif. Silakan hubungi Admin PANDU TKA.'
    );
  END IF;

  IF v_method = 'nip' THEN
    v_valid := coalesce(v_school.nip_kepsek, '') <> '' AND v_credential = v_school.nip_kepsek;
  ELSIF v_method = 'pin' THEN
    SELECT pin_hash INTO v_pin_hash
    FROM public.curator_access_credentials
    WHERE school_id = v_school.id;
    v_valid := v_pin_hash IS NOT NULL
      AND extensions.crypt(v_credential, v_pin_hash) = v_pin_hash
      AND v_credential ~ '^[0-9]{6}$';
  END IF;

  IF NOT v_valid THEN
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

    RETURN jsonb_build_object('success', false, 'message', 'NPSN atau kredensial login tidak sesuai.');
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
      'curator_access_active', v_school.curator_access_active,
      'premium_active', true
    ),
    'author_name', coalesce(nullif(trim(p_author_name), ''), 'Pendidik ' || v_school.nama_sekolah)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.curator_get_workspace(p_session_token text) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_npsn varchar;
BEGIN
  SELECT s.npsn INTO v_npsn
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND cs.revoked_at IS NULL
    AND cs.expires_at > now()
    AND coalesce(s.is_active, false) = true
    AND coalesce(s.curator_access_active, false) = true
    AND EXISTS (
      SELECT 1
      FROM public.school_premium_subscriptions ps
      WHERE ps.school_id = s.id
        AND ps.status = 'active'
        AND ps.starts_at <= now()
        AND (ps.ends_at IS NULL OR ps.ends_at > now())
    )
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'PREMIUM_REQUIRED',
      'message', 'Sesi kurator tidak valid, akses sekolah dinonaktifkan, atau masa aktif Premium telah berakhir.'
    );
  END IF;

  RETURN public.curator_get_workspace(v_npsn);
END;
$$;

CREATE OR REPLACE FUNCTION public.curator_manage_practice_schedule(
  p_session_token text,
  p_action character varying DEFAULT 'create'::character varying,
  p_schedule_id uuid DEFAULT NULL::uuid,
  p_title character varying DEFAULT NULL::character varying,
  p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying,
  p_jenjang character varying DEFAULT 'SD'::character varying,
  p_question_count integer DEFAULT 15,
  p_duration_minutes integer DEFAULT 30,
  p_start_date date DEFAULT CURRENT_DATE,
  p_end_date date DEFAULT (CURRENT_DATE + 7),
  p_question_source character varying DEFAULT 'mixed'::character varying,
  p_is_active boolean DEFAULT true
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_npsn varchar;
BEGIN
  SELECT s.npsn INTO v_npsn
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND cs.revoked_at IS NULL
    AND cs.expires_at > now()
    AND coalesce(s.is_active, false) = true
    AND coalesce(s.curator_access_active, false) = true
    AND EXISTS (
      SELECT 1
      FROM public.school_premium_subscriptions ps
      WHERE ps.school_id = s.id
        AND ps.status = 'active'
        AND ps.starts_at <= now()
        AND (ps.ends_at IS NULL OR ps.ends_at > now())
    )
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'PREMIUM_REQUIRED',
      'message', 'Sesi kurator tidak valid atau masa aktif Premium sekolah telah berakhir.'
    );
  END IF;

  RETURN public.curator_manage_practice_schedule(
    v_npsn, p_action, p_schedule_id, p_title, p_mapel, p_jenjang,
    p_question_count, p_duration_minutes, p_start_date, p_end_date,
    p_question_source, p_is_active
  );
END;
$$;
