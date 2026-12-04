-- Curator authentication now uses NPSN + Headmaster NIP without forced password rotation.
CREATE OR REPLACE FUNCTION public.curator_login_by_npsn(
  p_npsn character varying,
  p_password text,
  p_author_name character varying DEFAULT 'Pendidik Sekolah'::character varying
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_school public.schools%ROWTYPE;
  v_npsn text := trim(coalesce(p_npsn, ''));
  v_password text := coalesce(p_password, '');
  v_token text;
  v_locked_until timestamptz;
  v_failed integer;
BEGIN
  IF v_npsn = '' OR v_password = '' THEN
    RETURN jsonb_build_object('success', false, 'message', 'NPSN dan NIP Kepala Sekolah wajib diisi.');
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

  IF NOT FOUND
     OR coalesce(v_school.curator_access_active, false) = false
     OR coalesce(v_school.nip_kepsek, '') = ''
     OR v_password <> v_school.nip_kepsek THEN

    INSERT INTO public.curator_auth_attempts(npsn, failed_attempts, locked_until, updated_at)
    VALUES (v_npsn, 1, NULL, now())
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
            ELSE NULL
          END,
          updated_at = now()
    RETURNING failed_attempts INTO v_failed;

    RETURN jsonb_build_object('success', false, 'message', 'NPSN atau NIP Kepala Sekolah tidak sesuai, atau akses kurator belum diaktifkan.');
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
      'curator_access_active', v_school.curator_access_active
    ),
    'author_name', coalesce(nullif(trim(p_author_name), ''), 'Pendidik ' || v_school.nama_sekolah)
  );
END;
$function$;

-- A valid opaque curator session is sufficient; password rotation is not required.
CREATE OR REPLACE FUNCTION public.curator_get_workspace(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_npsn varchar;
BEGIN
  SELECT s.npsn INTO v_npsn
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND cs.revoked_at IS NULL
    AND cs.expires_at > now()
    AND coalesce(s.curator_access_active, false) = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau akses kurator dinonaktifkan.');
  END IF;

  RETURN public.curator_get_workspace(v_npsn);
END;
$function$;

-- Remove insecure NPSN-only workspace/login overloads from browser roles.
-- Draft persistence is now performed only by the authenticated Edge Function.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS signature
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND (
        (p.proname = 'curator_login_by_npsn' AND p.pronargs = 2)
        OR (p.proname = 'curator_get_workspace' AND pg_get_function_identity_arguments(p.oid) = 'p_npsn character varying')
        OR p.proname = 'curator_submit_draft'
      )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.signature);
  END LOOP;

  FOR r IN
    SELECT p.oid::regprocedure AS signature
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'curator_submit_draft'
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.signature);
  END LOOP;
END;
$$;
