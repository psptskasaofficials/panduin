-- Atomic Premium lifecycle management for KITAPANDU Manage.
-- Preview migration only. All mutations validate an active super_admin session in SQL.
-- school_premium_subscriptions remains the single source of truth.

CREATE TABLE IF NOT EXISTS public.school_premium_subscription_events (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE RESTRICT,
  subscription_id uuid NOT NULL REFERENCES public.school_premium_subscriptions(id) ON DELETE RESTRICT,
  actor_staff_id uuid NOT NULL REFERENCES public.staff_accounts(id) ON DELETE RESTRICT,
  event_type text NOT NULL CHECK (event_type = ANY (ARRAY[
    'activation'::text,
    'extension'::text,
    'cancellation'::text,
    'application_rejected'::text
  ])),
  previous_status text,
  new_status text NOT NULL,
  previous_starts_at timestamptz,
  previous_ends_at timestamptz,
  new_starts_at timestamptz,
  new_ends_at timestamptz,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS school_premium_subscription_events_school_created_idx
  ON public.school_premium_subscription_events (school_id, created_at DESC);

ALTER TABLE public.school_premium_subscription_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.school_premium_subscription_events FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.school_premium_subscription_events_immutable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  RAISE EXCEPTION 'Riwayat perubahan Premium bersifat append-only.';
END;
$$;

REVOKE ALL ON FUNCTION public.school_premium_subscription_events_immutable() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS school_premium_subscription_events_no_update ON public.school_premium_subscription_events;
CREATE TRIGGER school_premium_subscription_events_no_update
  BEFORE UPDATE OR DELETE ON public.school_premium_subscription_events
  FOR EACH ROW EXECUTE FUNCTION public.school_premium_subscription_events_immutable();

-- Fail closed if legacy data already contains multiple active rows for a school.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.school_premium_subscriptions
    WHERE status = 'active'
    GROUP BY school_id
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Multiple active Premium rows exist for a school; reconcile them before enabling the unique constraint.';
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS school_premium_one_active_per_school_idx
  ON public.school_premium_subscriptions (school_id)
  WHERE status = 'active';

-- The old NPSN checkbox is now an indicator only. Block the legacy toggle
-- even if a client bypasses the Edge Function and attempts the RPC directly.
CREATE OR REPLACE FUNCTION public.admin_manage_school_npsn_secure(
  p_session_token text,
  p_action character varying,
  p_school_id uuid,
  p_npsn character varying,
  p_nama_sekolah character varying,
  p_jenjang character varying,
  p_kecamatan character varying,
  p_kabupaten character varying,
  p_nama_kepsek character varying,
  p_nip_kepsek character varying,
  p_supervisor_id uuid,
  p_is_active boolean,
  p_curator_access_active boolean
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_staff_id uuid;
  v_existing_curator_flag boolean := false;
BEGIN
  IF p_action = 'toggle_curator_access' THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'MANAGE_ONLY',
      'message', 'Status Premium hanya dapat diubah melalui KITAPANDU Manage.'
    );
  END IF;

  v_staff_id := public.staff_require_role_session(p_session_token, 'super_admin');

  IF p_school_id IS NOT NULL THEN
    SELECT coalesce(sc.curator_access_active, false)
    INTO v_existing_curator_flag
    FROM public.schools sc
    WHERE sc.id = p_school_id;
  END IF;

  RETURN public.admin_manage_school_npsn(
    v_staff_id, p_action, p_school_id, p_npsn, p_nama_sekolah,
    p_jenjang, p_kecamatan, p_kabupaten, p_nama_kepsek, p_nip_kepsek,
    p_supervisor_id, p_is_active, v_existing_curator_flag
  );
END;
$$;

-- Only the trusted Edge Function server uses this wrapper; browser clients cannot call it directly.
REVOKE ALL ON FUNCTION public.admin_manage_school_npsn_secure(text,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_manage_school_npsn_secure(text,character varying,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying,uuid,boolean,boolean) TO service_role;

-- Make the PANDU school checkbox reflect the live Premium entitlement rather than
-- a stale legacy boolean. This affects only the displayed indicator in hierarchy data.
DO $migration$
DECLARE
  v_oid oid;
  v_definition text;
  v_updated text;
  v_old text := '''curator_access_active'', COALESCE(sc.curator_access_active, FALSE),';
BEGIN
  v_oid := to_regprocedure('public.staff_get_hierarchy_data(uuid)');
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'staff_get_hierarchy_data(uuid) is missing; aborting Premium indicator update.';
  END IF;
  v_definition := pg_get_functiondef(v_oid);
  IF length(v_definition) - length(replace(v_definition, v_old, '')) <> 2 * length(v_old) THEN
    RAISE EXCEPTION 'Expected two legacy Premium indicator fields in staff_get_hierarchy_data(uuid); found a different definition.';
  END IF;
  v_updated := replace(v_definition, v_old, '''curator_access_active'', public.school_has_active_premium(sc.id),');
  EXECUTE v_updated;
END;
$migration$;

CREATE OR REPLACE FUNCTION public.admin_manage_school_premium_subscription(
  p_session_token text,
  p_school_id uuid,
  p_action text,
  p_starts_at timestamptz DEFAULT NULL,
  p_ends_at timestamptz DEFAULT NULL,
  p_internal_note text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_session jsonb;
  v_staff_id uuid;
  v_action text := lower(trim(coalesce(p_action, '')));
  v_school public.schools%rowtype;
  v_subscription public.school_premium_subscriptions%rowtype;
  v_previous_status text;
  v_previous_starts_at timestamptz;
  v_previous_ends_at timestamptz;
  v_event_type text;
  v_note text := left(trim(coalesce(p_internal_note, '')), 1000);
BEGIN
  IF v_action NOT IN ('activate', 'extend', 'cancel', 'reject_application') THEN
    RETURN jsonb_build_object('success', false, 'code', 'ACTION_INVALID', 'message', 'Aksi Premium tidak dikenali.');
  END IF;

  v_session := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_session->>'success')::boolean, false) IS NOT TRUE
     OR lower(coalesce(v_session->'staff'->>'role', '')) <> 'super_admin'
     OR coalesce((v_session->'staff'->>'is_active')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'code', 'ROLE_FORBIDDEN', 'message', 'Hanya super_admin aktif yang dapat mengelola Premium.');
  END IF;

  v_staff_id := nullif(v_session->'staff'->>'id', '')::uuid;
  IF v_staff_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'code', 'SESSION_INVALID', 'message', 'Identitas super_admin tidak valid.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_school_id::text, 0));

  SELECT * INTO v_school
  FROM public.schools
  WHERE id = p_school_id
  FOR UPDATE;

  IF NOT FOUND OR coalesce(v_school.is_active, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'code', 'SCHOOL_INACTIVE', 'message', 'Sekolah tidak ditemukan atau tidak aktif.');
  END IF;

  IF v_action = 'activate' THEN
    IF p_starts_at IS NULL OR p_ends_at IS NULL OR p_starts_at >= p_ends_at OR p_ends_at <= now() THEN
      RETURN jsonb_build_object('success', false, 'code', 'DATES_INVALID', 'message', 'Tanggal mulai dan berakhir Premium tidak valid.');
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.school_premium_subscriptions
      WHERE school_id = p_school_id AND status = 'active'
        AND (ends_at IS NULL OR ends_at > now())
    ) THEN
      RETURN jsonb_build_object('success', false, 'code', 'PREMIUM_ALREADY_ACTIVE', 'message', 'Sekolah sudah memiliki masa Premium aktif atau terjadwal. Gunakan Perpanjang jika sesuai.');
    END IF;

    UPDATE public.school_premium_subscriptions
    SET status = 'expired', updated_at = now()
    WHERE school_id = p_school_id AND status = 'active'
      AND ends_at IS NOT NULL AND ends_at <= now();

    SELECT * INTO v_subscription
    FROM public.school_premium_subscriptions
    WHERE school_id = p_school_id
      AND status = 'pending'
      AND activation_source = 'school_application'
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
      v_previous_status := v_subscription.status;
      v_previous_starts_at := v_subscription.starts_at;
      v_previous_ends_at := v_subscription.ends_at;
      UPDATE public.school_premium_subscriptions
      SET status = 'active',
          starts_at = p_starts_at,
          ends_at = p_ends_at,
          granted_by_staff_id = v_staff_id,
          internal_note = nullif(v_note, ''),
          updated_at = now()
      WHERE id = v_subscription.id
      RETURNING * INTO v_subscription;
    ELSE
      INSERT INTO public.school_premium_subscriptions (
        school_id, plan_code, status, starts_at, ends_at,
        granted_by_staff_id, activation_source, internal_note
      ) VALUES (
        p_school_id, 'premium', 'active', p_starts_at, p_ends_at,
        v_staff_id, 'admin_manual', nullif(v_note, '')
      )
      RETURNING * INTO v_subscription;
      v_previous_status := NULL;
      v_previous_starts_at := NULL;
      v_previous_ends_at := NULL;
    END IF;
    v_event_type := 'activation';

  ELSIF v_action = 'extend' THEN
    IF p_ends_at IS NULL THEN
      RETURN jsonb_build_object('success', false, 'code', 'DATES_INVALID', 'message', 'Tanggal akhir baru wajib diisi.');
    END IF;

    SELECT * INTO v_subscription
    FROM public.school_premium_subscriptions
    WHERE school_id = p_school_id AND status = 'active'
      AND starts_at IS NOT NULL AND starts_at <= now()
      AND ends_at IS NOT NULL AND ends_at > now()
    ORDER BY updated_at DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', false, 'code', 'PREMIUM_NOT_ACTIVE', 'message', 'Tidak ada Premium aktif yang dapat diperpanjang.');
    END IF;
    IF p_ends_at <= v_subscription.ends_at THEN
      RETURN jsonb_build_object('success', false, 'code', 'DATES_INVALID', 'message', 'Tanggal akhir baru harus lebih panjang dari masa aktif saat ini.');
    END IF;

    v_previous_status := v_subscription.status;
    v_previous_starts_at := v_subscription.starts_at;
    v_previous_ends_at := v_subscription.ends_at;
    UPDATE public.school_premium_subscriptions
    SET ends_at = p_ends_at,
        granted_by_staff_id = v_staff_id,
        internal_note = CASE WHEN v_note = '' THEN internal_note ELSE v_note END,
        updated_at = now()
    WHERE id = v_subscription.id
    RETURNING * INTO v_subscription;
    v_event_type := 'extension';

  ELSIF v_action = 'cancel' THEN
    SELECT * INTO v_subscription
    FROM public.school_premium_subscriptions
    WHERE school_id = p_school_id AND status = 'active'
    ORDER BY updated_at DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', false, 'code', 'PREMIUM_NOT_ACTIVE', 'message', 'Tidak ada catatan Premium aktif untuk dibatalkan.');
    END IF;

    v_previous_status := v_subscription.status;
    v_previous_starts_at := v_subscription.starts_at;
    v_previous_ends_at := v_subscription.ends_at;
    UPDATE public.school_premium_subscriptions
    SET status = 'cancelled',
        granted_by_staff_id = v_staff_id,
        internal_note = CASE WHEN v_note = '' THEN internal_note ELSE v_note END,
        updated_at = now()
    WHERE id = v_subscription.id
    RETURNING * INTO v_subscription;
    v_event_type := 'cancellation';

  ELSE
    SELECT * INTO v_subscription
    FROM public.school_premium_subscriptions
    WHERE school_id = p_school_id
      AND status = 'pending'
      AND activation_source = 'school_application'
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', false, 'code', 'APPLICATION_NOT_FOUND', 'message', 'Pengajuan KS yang menunggu verifikasi tidak ditemukan.');
    END IF;

    v_previous_status := v_subscription.status;
    v_previous_starts_at := v_subscription.starts_at;
    v_previous_ends_at := v_subscription.ends_at;
    UPDATE public.school_premium_subscriptions
    SET status = 'cancelled',
        granted_by_staff_id = v_staff_id,
        internal_note = nullif(v_note, ''),
        updated_at = now()
    WHERE id = v_subscription.id
    RETURNING * INTO v_subscription;
    v_event_type := 'application_rejected';
  END IF;

  UPDATE public.schools
  SET curator_access_active = public.school_has_active_premium(p_school_id)
  WHERE id = p_school_id;

  INSERT INTO public.school_premium_subscription_events (
    school_id, subscription_id, actor_staff_id, event_type,
    previous_status, new_status, previous_starts_at, previous_ends_at,
    new_starts_at, new_ends_at, note
  ) VALUES (
    p_school_id, v_subscription.id, v_staff_id, v_event_type,
    v_previous_status, v_subscription.status, v_previous_starts_at, v_previous_ends_at,
    v_subscription.starts_at, v_subscription.ends_at, nullif(v_note, '')
  );

  RETURN jsonb_build_object(
    'success', true,
    'action', v_action,
    'school', jsonb_build_object('id', v_school.id, 'npsn', v_school.npsn, 'nama_sekolah', v_school.nama_sekolah),
    'subscription', jsonb_build_object(
      'id', v_subscription.id, 'school_id', v_subscription.school_id,
      'status', v_subscription.status, 'starts_at', v_subscription.starts_at,
      'ends_at', v_subscription.ends_at, 'activation_source', v_subscription.activation_source
    ),
    'premium_active', public.school_has_active_premium(p_school_id),
    'message', CASE v_action
      WHEN 'activate' THEN 'Premium berhasil diaktifkan dan dicatat pada audit log.'
      WHEN 'extend' THEN 'Masa Premium berhasil diperpanjang dan dicatat pada audit log.'
      WHEN 'cancel' THEN 'Premium berhasil dibatalkan dan akses fitur Premium ditutup.'
      ELSE 'Pengajuan Premium ditolak dan alasannya dicatat pada audit log.'
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_manage_school_premium_subscription(text,uuid,text,timestamptz,timestamptz,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_manage_school_premium_subscription(text,uuid,text,timestamptz,timestamptz,text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_school_premium_subscription_events(
  p_session_token text,
  p_school_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_session jsonb;
  v_events jsonb;
BEGIN
  v_session := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_session->>'success')::boolean, false) IS NOT TRUE
     OR lower(coalesce(v_session->'staff'->>'role', '')) <> 'super_admin'
     OR coalesce((v_session->'staff'->>'is_active')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses super_admin aktif diperlukan.');
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.created_at DESC), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT id, event_type, previous_status, new_status,
      previous_starts_at, previous_ends_at, new_starts_at, new_ends_at,
      note, created_at, actor_staff_id
    FROM public.school_premium_subscription_events
    WHERE school_id = p_school_id
    ORDER BY created_at DESC
    LIMIT 50
  ) e;

  RETURN jsonb_build_object('success', true, 'events', v_events);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_school_premium_subscription_events(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_school_premium_subscription_events(text,uuid) TO anon, authenticated;

COMMENT ON TABLE public.school_premium_subscription_events IS
'Append-only audit log for Premium activation, extension, cancellation, and KS application rejection through KITAPANDU Manage.';
