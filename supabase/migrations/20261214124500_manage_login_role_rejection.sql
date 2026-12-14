CREATE OR REPLACE FUNCTION public.manage_login_with_pin(p_login_id text, p_pin text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_staff public.staff_accounts%ROWTYPE;
  v_key bytea;
  v_attempts public.staff_login_attempts%ROWTYPE;
  v_count integer;
  v_token text;
  v_expires_at timestamptz := now() + interval '8 hours';
BEGIN
  IF coalesce(trim(p_login_id), '') = '' OR coalesce(trim(p_pin), '') = '' THEN
    RETURN jsonb_build_object('success', false, 'message', 'ID Login atau PIN tidak sesuai.');
  END IF;

  v_key := extensions.digest(convert_to(lower(trim(p_login_id)), 'UTF8'), 'sha256');
  INSERT INTO public.staff_login_attempts(login_id_hash, attempt_count, window_started_at)
  VALUES (v_key, 0, now()) ON CONFLICT (login_id_hash) DO NOTHING;
  SELECT * INTO v_attempts FROM public.staff_login_attempts
  WHERE login_id_hash = v_key FOR UPDATE;

  IF v_attempts.locked_until IS NOT NULL AND v_attempts.locked_until > now() THEN
    RETURN jsonb_build_object('success', false, 'message', 'Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  END IF;

  -- Verify credentials for any active staff first. Non-Manage roles are denied
  -- without counting a valid credential as a failed PIN attempt.
  SELECT * INTO v_staff
  FROM public.staff_accounts
  WHERE lower(trim(login_id)) = lower(trim(p_login_id))
    AND extensions.crypt(trim(p_pin), pin_code) = pin_code
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    v_count := CASE
      WHEN v_attempts.window_started_at < now() - interval '15 minutes' THEN 1
      ELSE v_attempts.attempt_count + 1
    END;
    UPDATE public.staff_login_attempts
    SET attempt_count = v_count,
        window_started_at = CASE
          WHEN v_attempts.window_started_at < now() - interval '15 minutes' THEN now()
          ELSE v_attempts.window_started_at
        END,
        locked_until = CASE WHEN v_count >= 5 THEN now() + interval '15 minutes' ELSE NULL END,
        updated_at = now()
    WHERE login_id_hash = v_key;
    RETURN jsonb_build_object('success', false, 'message', 'ID Login atau PIN tidak sesuai.');
  END IF;

  UPDATE public.staff_login_attempts
  SET attempt_count = 0, window_started_at = now(), locked_until = NULL, updated_at = now()
  WHERE login_id_hash = v_key;

  IF v_staff.role NOT IN ('super_admin', 'admin_manager') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akun ini tidak memiliki akses ke KITAPANDU Manage.');
  END IF;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  IF v_staff.role = 'super_admin' THEN
    DELETE FROM public.staff_monitoring_sessions
    WHERE staff_id = v_staff.id AND (expires_at <= now() OR revoked_at IS NOT NULL);
    INSERT INTO public.staff_monitoring_sessions(staff_id, token_hash, expires_at)
    VALUES (v_staff.id, extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), v_expires_at);
  ELSE
    DELETE FROM public.manage_admin_sessions
    WHERE staff_id = v_staff.id AND (expires_at <= now() OR revoked_at IS NOT NULL);
    INSERT INTO public.manage_admin_sessions(staff_id, token_hash, expires_at)
    VALUES (v_staff.id, extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), v_expires_at);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'staff', jsonb_build_object(
      'id', v_staff.id, 'login_id', v_staff.login_id,
      'nama_lengkap', v_staff.nama_lengkap, 'role', v_staff.role,
      'jabatan', v_staff.jabatan, 'school_id', v_staff.school_id,
      'is_active', v_staff.is_active
    ),
    'session_token', v_token,
    'session_expires_at', v_expires_at
  );
END;
$$;
REVOKE ALL ON FUNCTION public.manage_login_with_pin(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_login_with_pin(text, text) TO anon, authenticated;