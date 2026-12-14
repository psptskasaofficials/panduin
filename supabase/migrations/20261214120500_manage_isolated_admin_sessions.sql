-- Separate Admin Manager sessions from normal PANDU TKA staff sessions.
-- Super Admin Manage sessions remain compatible with Premium RPCs that require staff_monitoring_sessions.

CREATE TABLE IF NOT EXISTS public.manage_admin_sessions (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES public.staff_accounts(id) ON DELETE CASCADE,
  token_hash bytea NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS manage_admin_sessions_staff_active_idx
  ON public.manage_admin_sessions(staff_id, expires_at DESC)
  WHERE revoked_at IS NULL;
ALTER TABLE public.manage_admin_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.manage_admin_sessions FROM PUBLIC, anon, authenticated;

-- Keep the existing staff login implementation intact for all existing roles,
-- but reject Admin Manager after its just-created session is revoked atomically.
ALTER FUNCTION public.staff_login_with_pin(character varying, character varying)
  RENAME TO staff_login_with_pin_legacy;
REVOKE ALL ON FUNCTION public.staff_login_with_pin_legacy(character varying, character varying)
  FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_result jsonb;
  v_token text;
BEGIN
  v_result := public.staff_login_with_pin_legacy(p_login_id, p_pin);
  IF v_result->>'success' = 'true' AND v_result #>> '{staff,role}' = 'admin_manager' THEN
    v_token := v_result->>'session_token';
    PERFORM public.staff_revoke_monitoring_session(v_token);
    RETURN jsonb_build_object('success', false,
      'message', 'Akun Admin Manager hanya dapat digunakan melalui KITAPANDU Manage.');
  END IF;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.staff_login_with_pin(character varying, character varying) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_login_with_pin(character varying, character varying) TO anon, authenticated;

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

  SELECT * INTO v_staff
  FROM public.staff_accounts
  WHERE lower(trim(login_id)) = lower(trim(p_login_id))
    AND extensions.crypt(trim(p_pin), pin_code) = pin_code
    AND is_active = true
    AND role IN ('super_admin', 'admin_manager')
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

CREATE OR REPLACE FUNCTION public.manage_validate_session(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_staff public.staff_accounts%ROWTYPE;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi Manage tidak valid.');
  END IF;

  SELECT sa.* INTO v_staff
  FROM public.staff_accounts sa
  WHERE sa.is_active = true
    AND (
      (sa.role = 'super_admin' AND EXISTS (
        SELECT 1 FROM public.staff_monitoring_sessions ss
        WHERE ss.staff_id = sa.id
          AND ss.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
          AND ss.expires_at > now() AND ss.revoked_at IS NULL
      ))
      OR
      (sa.role = 'admin_manager' AND EXISTS (
        SELECT 1 FROM public.manage_admin_sessions ms
        WHERE ms.staff_id = sa.id
          AND ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
          AND ms.expires_at > now() AND ms.revoked_at IS NULL
      ))
    )
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi Manage berakhir atau telah dicabut.');
  END IF;

  RETURN jsonb_build_object('success', true, 'staff', jsonb_build_object(
    'id', v_staff.id, 'login_id', v_staff.login_id,
    'nama_lengkap', v_staff.nama_lengkap, 'role', v_staff.role,
    'jabatan', v_staff.jabatan, 'is_active', v_staff.is_active
  ));
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_revoke_session(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', true);
  END IF;
  UPDATE public.staff_monitoring_sessions SET revoked_at = now()
  WHERE token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND revoked_at IS NULL;
  UPDATE public.manage_admin_sessions SET revoked_at = now()
  WHERE token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND revoked_at IS NULL;
  RETURN jsonb_build_object('success', true);
END;
$$;

-- Admin Manager sessions live in the Manage-only session table.
CREATE OR REPLACE FUNCTION public.manage_update_admin_manager(
  p_session_token text, p_staff_id uuid, p_full_name text, p_is_active boolean
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_actor public.staff_accounts%ROWTYPE;
  v_target public.staff_accounts%ROWTYPE;
  v_before jsonb;
  v_after jsonb;
  v_action text;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 OR p_is_active IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi atau status akun tidak valid.');
  END IF;
  SELECT sa.* INTO v_actor
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts sa ON sa.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL
    AND sa.is_active = true AND sa.role = 'super_admin'
  LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'Akses hanya untuk super_admin aktif.'); END IF;
  SELECT * INTO v_target FROM public.staff_accounts
  WHERE id = p_staff_id AND role = 'admin_manager' FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'Admin Manager tidak ditemukan.'); END IF;
  IF coalesce(length(trim(p_full_name)), 0) < 3 OR length(trim(p_full_name)) > 100 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Nama lengkap harus 3–100 karakter.');
  END IF;
  v_before := jsonb_build_object('nama_lengkap', v_target.nama_lengkap, 'is_active', v_target.is_active);
  UPDATE public.staff_accounts SET nama_lengkap = trim(p_full_name), is_active = p_is_active,
    jabatan = 'Admin Manager' WHERE id = p_staff_id RETURNING * INTO v_target;
  IF NOT p_is_active THEN
    UPDATE public.manage_admin_sessions SET revoked_at = now()
    WHERE staff_id = p_staff_id AND revoked_at IS NULL;
  END IF;
  v_after := jsonb_build_object('id', v_target.id, 'login_id', v_target.login_id,
    'nama_lengkap', v_target.nama_lengkap, 'role', v_target.role,
    'is_active', v_target.is_active, 'created_at', v_target.created_at);
  v_action := CASE WHEN v_before->>'is_active' IS DISTINCT FROM (p_is_active::text)
    THEN CASE WHEN p_is_active THEN 'reactivated' ELSE 'deactivated' END ELSE 'updated' END;
  INSERT INTO public.manage_staff_audit_events(actor_staff_id, target_staff_id, action, before_state, after_state)
  VALUES (v_actor.id, v_target.id, v_action, v_before, v_after);
  RETURN jsonb_build_object('success', true, 'account', v_after);
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_reset_admin_manager_pin(p_session_token text, p_staff_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_actor public.staff_accounts%ROWTYPE;
  v_target public.staff_accounts%ROWTYPE;
  v_pin text;
  v_after jsonb;
BEGIN
  SELECT sa.* INTO v_actor
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts sa ON sa.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL
    AND sa.is_active = true AND sa.role = 'super_admin'
  LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'Akses hanya untuk super_admin aktif.'); END IF;
  SELECT * INTO v_target FROM public.staff_accounts
  WHERE id = p_staff_id AND role = 'admin_manager' FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'Admin Manager tidak ditemukan.'); END IF;
  v_pin := encode(extensions.gen_random_bytes(8), 'hex');
  UPDATE public.staff_accounts SET pin_code = extensions.crypt(v_pin, extensions.gen_salt('bf', 12))
  WHERE id = p_staff_id;
  UPDATE public.manage_admin_sessions SET revoked_at = now()
  WHERE staff_id = p_staff_id AND revoked_at IS NULL;
  v_after := jsonb_build_object('id', v_target.id, 'login_id', v_target.login_id,
    'nama_lengkap', v_target.nama_lengkap, 'role', v_target.role, 'is_active', v_target.is_active);
  INSERT INTO public.manage_staff_audit_events(actor_staff_id, target_staff_id, action, before_state, after_state)
  VALUES (v_actor.id, v_target.id, 'pin_reset', NULL, v_after);
  RETURN jsonb_build_object('success', true, 'account', v_after, 'generated_pin', v_pin);
END;
$$;

REVOKE ALL ON FUNCTION public.manage_login_with_pin(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_validate_session(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_revoke_session(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_login_with_pin(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_validate_session(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_revoke_session(text) TO anon, authenticated;