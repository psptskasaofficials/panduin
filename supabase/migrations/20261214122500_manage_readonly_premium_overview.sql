CREATE OR REPLACE FUNCTION public.manage_list_school_premium_subscriptions(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_session jsonb;
  v_schools jsonb;
BEGIN
  v_session := public.manage_validate_session(p_session_token);
  IF coalesce((v_session->>'success')::boolean, false) IS NOT TRUE
     OR lower(coalesce(v_session->'staff'->>'role', '')) NOT IN ('super_admin', 'admin_manager')
     OR coalesce((v_session->'staff'->>'is_active')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi Manage aktif diperlukan.');
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', sc.id,
    'npsn', sc.npsn,
    'nama_sekolah', sc.nama_sekolah,
    'jenjang', sc.jenjang,
    'is_active', sc.is_active,
    'premium_subscription', CASE WHEN ps.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id', ps.id, 'status', ps.status, 'starts_at', ps.starts_at,
      'ends_at', ps.ends_at, 'activation_source', ps.activation_source
    ) END
  ) ORDER BY sc.nama_sekolah), '[]'::jsonb)
  INTO v_schools
  FROM public.schools sc
  LEFT JOIN LATERAL (
    SELECT p.*
    FROM public.school_premium_subscriptions p
    WHERE p.school_id = sc.id
    ORDER BY p.updated_at DESC NULLS LAST, p.created_at DESC
    LIMIT 1
  ) ps ON true;

  RETURN jsonb_build_object('success', true, 'schools', v_schools);
END;
$$;
REVOKE ALL ON FUNCTION public.manage_list_school_premium_subscriptions(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_list_school_premium_subscriptions(text) TO anon, authenticated;