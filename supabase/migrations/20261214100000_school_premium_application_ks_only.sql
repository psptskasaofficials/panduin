-- School-submitted Premium applications, stored in the existing subscription ledger.
-- This migration is prepared for Preview review only; it is not applied to any hosted database.

ALTER TABLE public.school_premium_subscriptions
  ADD COLUMN IF NOT EXISTS application_details jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Permit the new source while retaining existing activation sources.
ALTER TABLE public.school_premium_subscriptions
  DROP CONSTRAINT IF EXISTS school_premium_subscriptions_activation_source_check;
ALTER TABLE public.school_premium_subscriptions
  ADD CONSTRAINT school_premium_subscriptions_activation_source_check
  CHECK (activation_source = ANY (ARRAY['admin_manual'::text, 'payment_verified'::text, 'migration'::text, 'school_application'::text]));

-- Enforce one open application per school even if two KS requests race.
CREATE UNIQUE INDEX IF NOT EXISTS school_premium_one_pending_per_school_idx
  ON public.school_premium_subscriptions (school_id)
  WHERE status = 'pending' AND activation_source = 'school_application';

CREATE OR REPLACE FUNCTION public.school_submit_premium_application(
  p_session_token text,
  p_action text DEFAULT 'status',
  p_applicant_name text DEFAULT NULL,
  p_applicant_whatsapp text DEFAULT NULL,
  p_reason text DEFAULT NULL,
  p_notes text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_session jsonb;
  v_staff_id uuid;
  v_school_id uuid;
  v_school public.schools%rowtype;
  v_application public.school_premium_subscriptions%rowtype;
  v_action text := lower(trim(coalesce(p_action, 'status')));
  v_details jsonb;
BEGIN
  v_session := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_session->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'code', 'SESSION_INVALID', 'message', 'Sesi telah berakhir. Silakan masuk kembali.');
  END IF;

  v_staff_id := nullif(v_session->'staff'->>'id', '')::uuid;
  IF v_staff_id IS NULL OR lower(coalesce(v_session->'staff'->>'role', '')) <> 'headmaster' THEN
    RETURN jsonb_build_object('success', false, 'code', 'ROLE_FORBIDDEN', 'message', 'Pengajuan Premium hanya dapat dikirim oleh akun Kepala Sekolah.');
  END IF;

  SELECT sa.school_id INTO v_school_id
  FROM public.staff_accounts sa
  WHERE sa.id = v_staff_id AND sa.is_active = true AND lower(sa.role) = 'headmaster';

  IF v_school_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'code', 'SCHOOL_NOT_LINKED', 'message', 'Akun Kepala Sekolah belum terhubung dengan sekolah.');
  END IF;

  SELECT * INTO v_school FROM public.schools WHERE id = v_school_id;
  IF NOT FOUND OR coalesce(v_school.is_active, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'code', 'SCHOOL_INACTIVE', 'message', 'Sekolah tidak aktif. Hubungi Pengawas wilayah.');
  END IF;

  IF v_action = 'status' THEN
    SELECT * INTO v_application
    FROM public.school_premium_subscriptions
    WHERE school_id = v_school_id
      AND (activation_source = 'school_application' OR status = 'active')
    ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
    LIMIT 1;
    RETURN jsonb_build_object(
      'success', true,
      'school', jsonb_build_object('id', v_school.id, 'npsn', v_school.npsn, 'nama_sekolah', v_school.nama_sekolah, 'jenjang', v_school.jenjang),
      'application', CASE WHEN v_application.id IS NULL THEN NULL ELSE jsonb_build_object(
        'id', v_application.id, 'status', v_application.status,
        'starts_at', v_application.starts_at, 'ends_at', v_application.ends_at,
        'activation_source', v_application.activation_source,
        'application_details', v_application.application_details,
        'created_at', v_application.created_at
      ) END
    );
  END IF;

  IF v_action <> 'submit' THEN
    RETURN jsonb_build_object('success', false, 'message', 'Aksi pengajuan tidak dikenal.');
  END IF;

  IF length(trim(coalesce(p_applicant_name, ''))) < 3 OR length(trim(coalesce(p_applicant_name, ''))) > 120 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Nama pengaju wajib diisi (3–120 karakter).');
  END IF;
  IF length(regexp_replace(coalesce(p_applicant_whatsapp, ''), '[^0-9]', '', 'g')) NOT BETWEEN 8 AND 16 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Nomor WhatsApp harus berisi 8–16 digit.');
  END IF;
  IF length(trim(coalesce(p_reason, ''))) < 10 OR length(trim(coalesce(p_reason, ''))) > 1000 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Jelaskan kebutuhan Premium (10–1.000 karakter).');
  END IF;
  IF length(coalesce(p_notes, '')) > 1000 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Catatan maksimal 1.000 karakter.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_school_id::text, 0));

  IF EXISTS (
    SELECT 1 FROM public.school_premium_subscriptions
    WHERE school_id = v_school_id
      AND status = 'active'
      AND starts_at IS NOT NULL AND ends_at IS NOT NULL
      AND starts_at <= now() AND ends_at > now()
  ) THEN
    RETURN jsonb_build_object('success', false, 'code', 'PREMIUM_ALREADY_ACTIVE', 'message', 'Sekolah masih memiliki Premium aktif.');
  END IF;

  SELECT * INTO v_application
  FROM public.school_premium_subscriptions
  WHERE school_id = v_school_id AND status = 'pending'
    AND activation_source = 'school_application'
  ORDER BY created_at DESC
  LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('success', false, 'code', 'PENDING_EXISTS', 'message', 'Sekolah sudah memiliki pengajuan atau proses Premium yang menunggu verifikasi.');
  END IF;

  v_details := jsonb_build_object(
    'applicant_name', trim(p_applicant_name),
    'applicant_whatsapp', regexp_replace(trim(p_applicant_whatsapp), '[[:space:]]+', '', 'g'),
    'reason', trim(p_reason),
    'notes', nullif(trim(coalesce(p_notes, '')), '')
  );

  INSERT INTO public.school_premium_subscriptions (
    school_id, plan_code, status, starts_at, ends_at,
    activation_source, application_details, internal_note
  ) VALUES (
    v_school_id, 'premium', 'pending', NULL, NULL,
    'school_application', v_details, NULL
  ) RETURNING * INTO v_application;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Pengajuan Premium berhasil dikirim dan menunggu verifikasi Manage.',
    'application', jsonb_build_object('id', v_application.id, 'status', v_application.status, 'application_details', v_application.application_details, 'created_at', v_application.created_at)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_school_premium_applications(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_session jsonb;
  v_rows jsonb;
BEGIN
  v_session := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_session->>'success')::boolean, false) IS NOT TRUE
     OR lower(coalesce(v_session->'staff'->>'role', '')) <> 'super_admin' THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses super_admin diperlukan.');
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', ps.id, 'status', ps.status, 'created_at', ps.created_at,
    'application_details', ps.application_details,
    'school', jsonb_build_object('id', sc.id, 'npsn', sc.npsn, 'nama_sekolah', sc.nama_sekolah, 'jenjang', sc.jenjang, 'is_active', sc.is_active)
  ) ORDER BY ps.created_at DESC), '[]'::jsonb)
  INTO v_rows
  FROM public.school_premium_subscriptions ps
  JOIN public.schools sc ON sc.id = ps.school_id
  WHERE ps.status = 'pending' AND ps.activation_source = 'school_application';

  RETURN jsonb_build_object('success', true, 'applications', v_rows);
END;
$$;

REVOKE ALL ON FUNCTION public.school_submit_premium_application(text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.school_submit_premium_application(text,text,text,text,text,text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_school_premium_applications(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_school_premium_applications(text) TO anon, authenticated;
