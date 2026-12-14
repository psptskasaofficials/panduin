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

  SELECT * INTO v_target
  FROM public.staff_accounts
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
  SET nama_lengkap = trim(p_full_name), is_active = p_is_active, jabatan = 'Admin Manager'
  WHERE id = p_staff_id
  RETURNING * INTO v_target;

  IF NOT p_is_active THEN
    UPDATE public.staff_monitoring_sessions
    SET revoked_at = now()
    WHERE staff_id = p_staff_id AND revoked_at IS NULL;
  END IF;

  v_after := jsonb_build_object('id', v_target.id, 'login_id', v_target.login_id,
    'nama_lengkap', v_target.nama_lengkap, 'role', v_target.role,
    'is_active', v_target.is_active, 'created_at', v_target.created_at);
  v_action := CASE
    WHEN v_before->>'is_active' IS DISTINCT FROM (p_is_active::text)
    THEN CASE WHEN p_is_active THEN 'reactivated' ELSE 'deactivated' END
    ELSE 'updated'
  END;

  INSERT INTO public.manage_staff_audit_events(actor_staff_id, target_staff_id, action, before_state, after_state)
  VALUES (v_actor.id, v_target.id, v_action, v_before, v_after);

  RETURN jsonb_build_object('success', true, 'account', v_after);
END;
$$;

REVOKE ALL ON FUNCTION public.manage_update_admin_manager(text, uuid, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_update_admin_manager(text, uuid, text, boolean) TO anon, authenticated;