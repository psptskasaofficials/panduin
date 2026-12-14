-- KITAPANDU Manage: Admin Manager accounts and controlled Super Admin provisioning.
-- Preview project only. Account PINs are generated server-side, bcrypt-hashed, and returned once.

ALTER TABLE public.staff_accounts
  DROP CONSTRAINT IF EXISTS staff_accounts_role_check;

ALTER TABLE public.staff_accounts
  ADD CONSTRAINT staff_accounts_role_check
  CHECK (role IN ('super_admin', 'admin_manager', 'supervisor', 'headmaster', 'teacher'));

CREATE TABLE IF NOT EXISTS public.manage_staff_audit_events (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  actor_staff_id uuid REFERENCES public.staff_accounts(id) ON DELETE SET NULL,
  target_staff_id uuid REFERENCES public.staff_accounts(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('created', 'updated', 'deactivated', 'reactivated', 'pin_reset')),
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS manage_staff_audit_events_target_created_idx
  ON public.manage_staff_audit_events(target_staff_id, created_at DESC);

ALTER TABLE public.manage_staff_audit_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.manage_staff_audit_events FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.manage_staff_audit_immutable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'MANAGE_AUDIT_IMMUTABLE';
END;
$$;

DROP TRIGGER IF EXISTS manage_staff_audit_immutable_trigger
  ON public.manage_staff_audit_events;

CREATE TRIGGER manage_staff_audit_immutable_trigger
BEFORE UPDATE OR DELETE ON public.manage_staff_audit_events
FOR EACH ROW EXECUTE FUNCTION public.manage_staff_audit_immutable();

CREATE OR REPLACE FUNCTION public.manage_list_admin_managers(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor public.staff_accounts%ROWTYPE;
  v_accounts jsonb;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi Manage tidak valid.');
  END IF;

  SELECT sa.* INTO v_actor
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts sa ON sa.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL
    AND sa.is_active = true AND sa.role = 'super_admin'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses hanya untuk super_admin aktif.');
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', sa.id, 'login_id', sa.login_id, 'nama_lengkap', sa.nama_lengkap,
    'jabatan', sa.jabatan, 'is_active', sa.is_active, 'created_at', sa.created_at
  ) ORDER BY sa.created_at DESC), '[]'::jsonb)
  INTO v_accounts
  FROM public.staff_accounts sa
  WHERE sa.role = 'admin_manager';

  RETURN jsonb_build_object('success', true, 'accounts', v_accounts);
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_create_staff_account(
  p_session_token text,
  p_login_id text,
  p_full_name text,
  p_role text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor public.staff_accounts%ROWTYPE;
  v_id uuid;
  v_pin text;
  v_before jsonb := NULL;
  v_after jsonb;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi Manage tidak valid.');
  END IF;

  SELECT sa.* INTO v_actor
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts sa ON sa.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL
    AND sa.is_active = true AND sa.role = 'super_admin'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses hanya untuk super_admin aktif.');
  END IF;

  IF p_role IS NULL OR p_role NOT IN ('admin_manager', 'super_admin') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Role akun tidak diizinkan.');
  END IF;
  IF coalesce(length(trim(p_login_id)), 0) < 4 OR length(trim(p_login_id)) > 30
     OR trim(p_login_id) !~ '^[A-Za-z0-9._-]+$' THEN
    RETURN jsonb_build_object('success', false, 'message', 'ID Login harus 4–30 karakter dan hanya berisi huruf, angka, titik, garis bawah, atau tanda hubung.');
  END IF;
  IF coalesce(length(trim(p_full_name)), 0) < 3 OR length(trim(p_full_name)) > 100 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Nama lengkap harus 3–100 karakter.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(lower(trim(p_login_id)), 0));
  IF EXISTS (SELECT 1 FROM public.staff_accounts WHERE lower(trim(login_id)) = lower(trim(p_login_id))) THEN
    RETURN jsonb_build_object('success', false, 'message', 'ID Login sudah digunakan.');
  END IF;

  -- 16-character cryptographically random one-time initial PIN; never stored in plaintext.
  v_pin := encode(extensions.gen_random_bytes(8), 'hex');

  INSERT INTO public.staff_accounts(role, login_id, pin_code, nama_lengkap, jabatan, school_id, supervisor_id, is_active)
  VALUES (
    p_role, lower(trim(p_login_id)),
    extensions.crypt(v_pin, extensions.gen_salt('bf', 12)),
    trim(p_full_name),
    CASE WHEN p_role = 'super_admin' THEN 'Super Admin' ELSE 'Admin Manager' END,
    NULL, NULL, true
  )
  RETURNING id INTO v_id;

  SELECT jsonb_build_object(
    'id', id, 'login_id', login_id, 'nama_lengkap', nama_lengkap,
    'role', role, 'is_active', is_active, 'created_at', created_at
  ) INTO v_after
  FROM public.staff_accounts WHERE id = v_id;

  INSERT INTO public.manage_staff_audit_events(actor_staff_id, target_staff_id, action, before_state, after_state)
  VALUES (v_actor.id, v_id, 'created', v_before, v_after);

  RETURN jsonb_build_object('success', true, 'account', v_after, 'generated_pin', v_pin);
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_update_admin_manager(
  p_session_token text,
  p_staff_id uuid,
  p_full_name text,
  p_is_active boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor public.staff_accounts%ROWTYPE;
  v_target public.staff_accounts%ROWTYPE;
  v_before jsonb;
  v_after jsonb;
  v_action text;
BEGIN
  SELECT sa.* INTO v_actor
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts sa ON sa.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL
    AND sa.is_active = true AND sa.role = 'super_admin'
  LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses hanya untuk super_admin aktif.');
  END IF;

  SELECT * INTO v_target FROM public.staff_accounts
  WHERE id = p_staff_id AND role = 'admin_manager'
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Admin Manager tidak ditemukan.');
  END IF;
  IF coalesce(length(trim(p_full_name)), 0) < 3 OR length(trim(p_full_name)) > 100 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Nama lengkap harus 3–100 karakter.');
  END IF;

  v_before := jsonb_build_object('nama_lengkap', v_target.nama_lengkap, 'is_active', v_target.is_active);
  UPDATE public.staff_accounts
  SET nama_lengkap = trim(p_full_name), is_active = p_is_active,
      jabatan = 'Admin Manager'
  WHERE id = p_staff_id
  RETURNING * INTO v_target;

  v_after := jsonb_build_object('id', v_target.id, 'login_id', v_target.login_id,
    'nama_lengkap', v_target.nama_lengkap, 'role', v_target.role,
    'is_active', v_target.is_active, 'created_at', v_target.created_at);
  v_action := CASE WHEN v_before->>'is_active' IS DISTINCT FROM (p_is_active::text)
    THEN CASE WHEN p_is_active THEN 'reactivated' ELSE 'deactivated' END
    ELSE 'updated' END;

  INSERT INTO public.manage_staff_audit_events(actor_staff_id, target_staff_id, action, before_state, after_state)
  VALUES (v_actor.id, v_target.id, v_action, v_before, v_after);

  RETURN jsonb_build_object('success', true, 'account', v_after);
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_reset_admin_manager_pin(
  p_session_token text,
  p_staff_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses hanya untuk super_admin aktif.');
  END IF;

  SELECT * INTO v_target FROM public.staff_accounts
  WHERE id = p_staff_id AND role = 'admin_manager'
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Admin Manager tidak ditemukan.');
  END IF;

  v_pin := encode(extensions.gen_random_bytes(8), 'hex');
  UPDATE public.staff_accounts
  SET pin_code = extensions.crypt(v_pin, extensions.gen_salt('bf', 12))
  WHERE id = p_staff_id;

  UPDATE public.staff_monitoring_sessions
  SET revoked_at = now()
  WHERE staff_id = p_staff_id AND revoked_at IS NULL;

  v_after := jsonb_build_object('id', v_target.id, 'login_id', v_target.login_id,
    'nama_lengkap', v_target.nama_lengkap, 'role', v_target.role, 'is_active', v_target.is_active);

  INSERT INTO public.manage_staff_audit_events(actor_staff_id, target_staff_id, action, before_state, after_state)
  VALUES (v_actor.id, v_target.id, 'pin_reset', NULL, v_after);

  RETURN jsonb_build_object('success', true, 'account', v_after, 'generated_pin', v_pin);
END;
$$;

REVOKE ALL ON FUNCTION public.manage_list_admin_managers(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_create_staff_account(text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_update_admin_manager(text, uuid, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_reset_admin_manager_pin(text, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.manage_list_admin_managers(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_create_staff_account(text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_update_admin_manager(text, uuid, text, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_reset_admin_manager_pin(text, uuid) TO anon, authenticated;
