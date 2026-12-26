-- PANDU TKA V1.1 canonical schema-only bootstrap
-- Derived from the user-supplied PostgreSQL 17.12 schema-only snapshot.
-- No production rows, staff identities, student records, sessions, or tokens are included.
-- Browser table access is restricted; function EXECUTE grants are explicitly reviewed.
--
-- PostgreSQL database dump
--


-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: cognitive_level_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.cognitive_level_enum AS ENUM (
    'intervensi',
    'level_0',
    'level_1_2',
    'cakap',
    'mahir'
);


--
-- Name: cycle_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.cycle_status_enum AS ENUM (
    'draft',
    'active',
    'closed'
);


--
-- Name: milestone_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.milestone_status_enum AS ENUM (
    'in_progress',
    'verified_level_up',
    'remedial_b'
);


--
-- Name: question_level_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.question_level_enum AS ENUM (
    'prasyarat',
    'level_0',
    'level_1_2',
    'cakap',
    'mahir'
);


--
-- Name: question_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.question_type_enum AS ENUM (
    'pg_tunggal',
    'pgk_mcma',
    'pgk_kategori'
);


--
-- Name: stimulus_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.stimulus_type_enum AS ENUM (
    'teks',
    'tabel_json',
    'chart_json',
    'gambar_url',
    'none',
    'text',
    'table',
    'chart'
);


--
-- Name: user_role_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role_enum AS ENUM (
    'super_admin',
    'headmaster',
    'teacher',
    'supervisor'
);


--
-- Name: admin_delete_announcement(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_delete_announcement(p_admin_id uuid, p_announcement_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Admin Dinas yang dapat menghapus pengumuman banner.');
    END IF;

    DELETE FROM public.hero_announcements WHERE id = p_announcement_id;
    RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner berhasil dihapus.');
END;
$$;


--
-- Name: admin_delete_announcement_secure(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_delete_announcement_secure(p_session_token text, p_announcement_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_delete_announcement(v_id,p_announcement_id);
end; $$;


--
-- Name: admin_delete_supervisor(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_delete_supervisor(p_admin_id uuid, p_supervisor_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    DELETE FROM public.staff_accounts
    WHERE id = p_supervisor_id AND role = 'supervisor';

    RETURN jsonb_build_object('success', true, 'message', 'Data Pengawas berhasil dihapus.');
END;
$$;


--
-- Name: admin_delete_supervisor_secure(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_delete_supervisor_secure(p_session_token text, p_supervisor_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_delete_supervisor(v_id,p_supervisor_id);
end; $$;


--
-- Name: admin_generate_curator_pin(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_generate_curator_pin(p_admin_session_token text, p_school_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_pin text;
  v_random bytea;
  v_school record;
  v_admin_role text;
begin
  if p_admin_session_token is null or length(p_admin_session_token) < 40 then
    return jsonb_build_object('success', false, 'message', 'Sesi Admin tidak valid. Silakan masuk kembali.');
  end if;

  select sa.role into v_admin_role
  from public.staff_monitoring_sessions ms
  join public.staff_accounts sa on sa.id = ms.staff_id
  where ms.token_hash = extensions.digest(convert_to(p_admin_session_token, 'UTF8'), 'sha256')
    and ms.expires_at > now()
    and ms.revoked_at is null
    and sa.is_active = true
  limit 1;

  if v_admin_role is distinct from 'super_admin' then
    return jsonb_build_object('success', false, 'message', 'Akses ditolak: hanya Admin Dinas dengan sesi aktif yang dapat membuat PIN kurator.');
  end if;

  select id, npsn, nama_sekolah, curator_access_active
  into v_school
  from public.schools
  where id = p_school_id
  limit 1;

  if not found then
    return jsonb_build_object('success', false, 'message', 'Sekolah tidak ditemukan.');
  end if;

  if coalesce(v_school.curator_access_active, false) = false then
    return jsonb_build_object('success', false, 'message', 'Aktifkan akses kurator sekolah terlebih dahulu.');
  end if;

  v_random := extensions.gen_random_bytes(4);
  v_pin := lpad((
    (
      get_byte(v_random, 0)::bigint * 16777216 +
      get_byte(v_random, 1)::bigint * 65536 +
      get_byte(v_random, 2)::bigint * 256 +
      get_byte(v_random, 3)::bigint
    ) % 900000 + 100000
  )::text, 6, '0');

  insert into public.curator_access_credentials(school_id, pin_hash, updated_at, updated_by)
  values (
    v_school.id,
    extensions.crypt(v_pin, extensions.gen_salt('bf', 12)),
    now(),
    (select ms.staff_id from public.staff_monitoring_sessions ms
     where ms.token_hash = extensions.digest(convert_to(p_admin_session_token, 'UTF8'), 'sha256')
       and ms.expires_at > now() and ms.revoked_at is null limit 1)
  )
  on conflict (school_id) do update
    set pin_hash = excluded.pin_hash,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by;

  update public.curator_auth_sessions
  set revoked_at = now()
  where school_id = v_school.id and revoked_at is null;

  return jsonb_build_object(
    'success', true,
    'pin', v_pin,
    'school_name', v_school.nama_sekolah,
    'npsn', v_school.npsn,
    'message', 'PIN baru berhasil dibuat. Catat dan sampaikan kepada Kepala Sekolah; PIN hanya ditampilkan satu kali.'
  );
end;
$$;


--
-- Name: admin_manage_school_npsn(uuid, character varying, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying, uuid, boolean, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_manage_school_npsn(p_admin_id uuid, p_action character varying, p_school_id uuid DEFAULT NULL::uuid, p_npsn character varying DEFAULT NULL::character varying, p_nama_sekolah character varying DEFAULT NULL::character varying, p_jenjang character varying DEFAULT 'SD'::character varying, p_kecamatan character varying DEFAULT 'Pacitan'::character varying, p_kabupaten character varying DEFAULT 'Pacitan'::character varying, p_nama_kepsek character varying DEFAULT NULL::character varying, p_nip_kepsek character varying DEFAULT NULL::character varying, p_supervisor_id uuid DEFAULT NULL::uuid, p_is_active boolean DEFAULT true, p_curator_access_active boolean DEFAULT false) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_admin RECORD;
    v_new_id uuid;
    v_clean_npsn varchar;
BEGIN
    SELECT * INTO v_admin FROM public.staff_accounts
    WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Admin Dinas yang dapat mengelola akses NPSN sekolah.');
    END IF;

    IF p_action = 'toggle_curator_access' AND p_school_id IS NOT NULL THEN
        UPDATE public.schools
        SET curator_access_active = COALESCE(p_curator_access_active, NOT COALESCE(curator_access_active, FALSE)),
            updated_at = NOW()
        WHERE id = p_school_id;

        RETURN jsonb_build_object(
            'success', true,
            'curator_access_active', p_curator_access_active,
            'message', CASE
                WHEN p_curator_access_active THEN 'Akses NPSN untuk Sub-sistem Bank Soal Latihan & Jadwal Mandiri DIAKTIFKAN.'
                ELSE 'Akses NPSN untuk Sub-sistem Bank Soal Latihan & Jadwal Mandiri DINONAKTIFKAN.'
            END
        );

    ELSIF p_action = 'toggle_active' AND p_school_id IS NOT NULL THEN
        UPDATE public.schools
        SET is_active = COALESCE(p_is_active, NOT COALESCE(is_active, TRUE)),
            updated_at = NOW()
        WHERE id = p_school_id;

        RETURN jsonb_build_object(
            'success', true,
            'message', CASE WHEN p_is_active THEN 'Status sekolah diaktifkan.' ELSE 'Status sekolah dinonaktifkan.' END
        );

    ELSIF p_action = 'upsert' THEN
        v_clean_npsn := TRIM(COALESCE(p_npsn, ''));
        IF v_clean_npsn = '' OR TRIM(COALESCE(p_nama_sekolah, '')) = '' THEN
            RETURN jsonb_build_object('success', false, 'message', 'NPSN dan Nama Sekolah wajib diisi.');
        END IF;

        IF p_school_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM public.schools WHERE TRIM(npsn) = v_clean_npsn AND id <> p_school_id) THEN
                RETURN jsonb_build_object('success', false, 'message', 'NPSN tersebut sudah terdaftar pada sekolah lain.');
            END IF;

            UPDATE public.schools
            SET npsn = v_clean_npsn,
                nama_sekolah = TRIM(p_nama_sekolah),
                jenjang = COALESCE(NULLIF(TRIM(p_jenjang), ''), jenjang, 'SD'),
                kecamatan = COALESCE(NULLIF(TRIM(p_kecamatan), ''), kecamatan, 'Pacitan'),
                kabupaten = COALESCE(NULLIF(TRIM(p_kabupaten), ''), kabupaten, 'Pacitan'),
                nama_kepsek = COALESCE(NULLIF(TRIM(p_nama_kepsek), ''), nama_kepsek),
                nip_kepsek = COALESCE(NULLIF(TRIM(p_nip_kepsek), ''), nip_kepsek),
                ks_password_hash = CASE
                  WHEN NULLIF(TRIM(COALESCE(p_nip_kepsek, '')), '') IS NOT NULL
                   AND NULLIF(TRIM(COALESCE(p_nip_kepsek, '')), '') IS DISTINCT FROM nip_kepsek
                  THEN NULL ELSE ks_password_hash END,
                curator_password_changed_at = CASE
                  WHEN NULLIF(TRIM(COALESCE(p_nip_kepsek, '')), '') IS NOT NULL
                   AND NULLIF(TRIM(COALESCE(p_nip_kepsek, '')), '') IS DISTINCT FROM nip_kepsek
                  THEN NULL ELSE curator_password_changed_at END,
                supervisor_id = COALESCE(p_supervisor_id, supervisor_id),
                is_active = COALESCE(p_is_active, is_active, TRUE),
                curator_access_active = COALESCE(p_curator_access_active, curator_access_active, FALSE),
                updated_at = NOW()
            WHERE id = p_school_id;

            RETURN jsonb_build_object('success', true, 'school_id', p_school_id, 'message', 'Data sekolah (NPSN) berhasil diperbarui.');
        ELSE
            IF EXISTS (SELECT 1 FROM public.schools WHERE TRIM(npsn) = v_clean_npsn) THEN
                RETURN jsonb_build_object('success', false, 'message', 'NPSN sudah terdaftar di database.');
            END IF;

            INSERT INTO public.schools (
                npsn, nama_sekolah, jenjang, kecamatan, kabupaten,
                nama_kepsek, nip_kepsek, supervisor_id, is_active, curator_access_active
            ) VALUES (
                v_clean_npsn,
                TRIM(p_nama_sekolah),
                COALESCE(NULLIF(TRIM(p_jenjang), ''), 'SD'),
                COALESCE(NULLIF(TRIM(p_kecamatan), ''), 'Pacitan'),
                COALESCE(NULLIF(TRIM(p_kabupaten), ''), 'Pacitan'),
                NULLIF(TRIM(COALESCE(p_nama_kepsek, '')), ''),
                NULLIF(TRIM(COALESCE(p_nip_kepsek, '')), ''),
                p_supervisor_id,
                COALESCE(p_is_active, TRUE),
                COALESCE(p_curator_access_active, FALSE)
            )
            RETURNING id INTO v_new_id;

            RETURN jsonb_build_object('success', true, 'school_id', v_new_id, 'message', 'Data sekolah berbasis NPSN berhasil ditambahkan.');
        END IF;
    END IF;

    RETURN jsonb_build_object('success', false, 'message', 'Aksi pengelolaan sekolah tidak dikenali.');
END;
$$;


--
-- Name: admin_manage_school_npsn_secure(text, character varying, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying, uuid, boolean, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_manage_school_npsn_secure(p_session_token text, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_manage_school_npsn(
    v_id,p_action,p_school_id,p_npsn,p_nama_sekolah,p_jenjang,p_kecamatan,p_kabupaten,
    p_nama_kepsek,p_nip_kepsek,p_supervisor_id,p_is_active,p_curator_access_active
  );
end; $$;


--
-- Name: admin_review_supervisor_report(uuid, uuid, character varying, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_review_supervisor_report(p_admin_id uuid, p_report_id uuid, p_status character varying DEFAULT 'ditinjau'::character varying, p_admin_feedback text DEFAULT ''::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Admin Dinas yang dapat menanggapi laporan.');
    END IF;

    UPDATE public.supervisor_reports
    SET status = COALESCE(NULLIF(TRIM(p_status), ''), 'ditinjau'),
        admin_feedback = NULLIF(TRIM(COALESCE(p_admin_feedback, '')), ''),
        reviewed_by = p_admin_id,
        reviewed_at = NOW()
    WHERE id = p_report_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Laporan pengawas tidak ditemukan.');
    END IF;

    RETURN jsonb_build_object('success', true, 'message', 'Tanggapan Admin Dinas berhasil disimpan.');
END;
$$;


--
-- Name: admin_review_supervisor_report_secure(text, uuid, character varying, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_review_supervisor_report_secure(p_session_token text, p_report_id uuid, p_status character varying, p_admin_feedback text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_review_supervisor_report(v_id,p_report_id,p_status,p_admin_feedback);
end; $$;


--
-- Name: admin_upsert_announcement(uuid, uuid, character varying, text, character varying, character varying, character varying, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_upsert_announcement(p_admin_id uuid, p_announcement_id uuid DEFAULT NULL::uuid, p_title character varying DEFAULT ''::character varying, p_subtitle text DEFAULT ''::text, p_cta_label character varying DEFAULT 'Mulai Sekarang'::character varying, p_target_role character varying DEFAULT 'student'::character varying, p_theme_style character varying DEFAULT 'light_blue'::character varying, p_sort_order integer DEFAULT 1) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Admin Dinas yang dapat mengelola pengumuman banner.');
    END IF;

    IF p_announcement_id IS NOT NULL THEN
        UPDATE public.hero_announcements
        SET title = TRIM(p_title),
            subtitle = NULLIF(TRIM(p_subtitle), ''),
            cta_label = COALESCE(NULLIF(TRIM(p_cta_label), ''), 'Mulai Sekarang'),
            target_role = COALESCE(NULLIF(TRIM(p_target_role), ''), 'student'),
            theme_style = COALESCE(NULLIF(TRIM(p_theme_style), ''), 'light_blue'),
            sort_order = COALESCE(p_sort_order, 1),
            updated_at = NOW()
        WHERE id = p_announcement_id;

        RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner berhasil diperbarui.');
    ELSE
        INSERT INTO public.hero_announcements (
            title, subtitle, cta_label, target_role, theme_style, sort_order, created_by
        ) VALUES (
            TRIM(p_title), NULLIF(TRIM(p_subtitle), ''),
            COALESCE(NULLIF(TRIM(p_cta_label), ''), 'Mulai Sekarang'),
            COALESCE(NULLIF(TRIM(p_target_role), ''), 'student'),
            COALESCE(NULLIF(TRIM(p_theme_style), ''), 'light_blue'),
            COALESCE(p_sort_order, 1), p_admin_id
        );

        RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner baru berhasil diterbitkan.');
    END IF;
END;
$$;


--
-- Name: admin_upsert_announcement_v2(uuid, uuid, character varying, text, character varying, character varying, character varying, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_upsert_announcement_v2(p_admin_id uuid, p_announcement_id uuid DEFAULT NULL::uuid, p_title character varying DEFAULT ''::character varying, p_subtitle text DEFAULT ''::text, p_cta_label character varying DEFAULT 'Mulai Sekarang'::character varying, p_target_role character varying DEFAULT 'student'::character varying, p_theme_style character varying DEFAULT 'light_blue'::character varying, p_sort_order integer DEFAULT 1, p_image_url text DEFAULT NULL::text, p_cta_url text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Admin Dinas yang dapat mengelola pengumuman banner.');
    END IF;

    IF p_announcement_id IS NOT NULL THEN
        UPDATE public.hero_announcements
        SET title = TRIM(p_title),
            subtitle = NULLIF(TRIM(p_subtitle), ''),
            cta_label = COALESCE(NULLIF(TRIM(p_cta_label), ''), 'Mulai Sekarang'),
            target_role = COALESCE(NULLIF(TRIM(p_target_role), ''), 'student'),
            theme_style = COALESCE(NULLIF(TRIM(p_theme_style), ''), 'light_blue'),
            sort_order = COALESCE(p_sort_order, 1),
            image_url = NULLIF(TRIM(COALESCE(p_image_url, '')), ''),
            cta_url = NULLIF(TRIM(COALESCE(p_cta_url, '')), ''),
            updated_at = NOW()
        WHERE id = p_announcement_id;

        RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner berhasil diperbarui.');
    ELSE
        INSERT INTO public.hero_announcements (
            title, subtitle, cta_label, target_role, theme_style, sort_order, image_url, cta_url, created_by
        ) VALUES (
            TRIM(p_title), NULLIF(TRIM(p_subtitle), ''),
            COALESCE(NULLIF(TRIM(p_cta_label), ''), 'Mulai Sekarang'),
            COALESCE(NULLIF(TRIM(p_target_role), ''), 'student'),
            COALESCE(NULLIF(TRIM(p_theme_style), ''), 'light_blue'),
            COALESCE(p_sort_order, 1),
            NULLIF(TRIM(COALESCE(p_image_url, '')), ''),
            NULLIF(TRIM(COALESCE(p_cta_url, '')), ''),
            p_admin_id
        );

        RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner baru berhasil diterbitkan.');
    END IF;
END;
$$;


--
-- Name: admin_upsert_announcement_v2_secure(text, uuid, character varying, text, character varying, character varying, character varying, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_upsert_announcement_v2_secure(p_session_token text, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_upsert_announcement_v2(
    v_id,p_announcement_id,p_title,p_subtitle,p_cta_label,p_target_role,p_theme_style,p_sort_order,p_image_url,p_cta_url
  );
end; $$;


--
-- Name: admin_upsert_supervisor(uuid, uuid, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_upsert_supervisor(p_admin_id uuid, p_supervisor_id uuid DEFAULT NULL::uuid, p_nip character varying DEFAULT ''::character varying, p_nama_lengkap character varying DEFAULT ''::character varying, p_jabatan character varying DEFAULT 'Pengawas Sekolah'::character varying, p_pin character varying DEFAULT '123456'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.staff_accounts
    WHERE id = p_admin_id AND role = 'super_admin' AND is_active = TRUE
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Koordinator Dinas (Admin) yang dapat mengelola data Pengawas.');
  END IF;

  IF p_supervisor_id IS NOT NULL THEN
    UPDATE public.staff_accounts
    SET login_id = TRIM(p_nip),
        nama_lengkap = TRIM(p_nama_lengkap),
        jabatan = TRIM(p_jabatan),
        pin_code = COALESCE(NULLIF(TRIM(p_pin), ''), pin_code)
    WHERE id = p_supervisor_id AND role = 'supervisor';
    RETURN jsonb_build_object('success', true, 'message', 'Data Pengawas ' || p_nama_lengkap || ' berhasil diperbarui.');
  ELSE
    INSERT INTO public.staff_accounts (role, login_id, pin_code, nama_lengkap, jabatan)
    VALUES ('supervisor', TRIM(p_nip), COALESCE(NULLIF(TRIM(p_pin), ''), '123456'), TRIM(p_nama_lengkap), TRIM(p_jabatan))
    ON CONFLICT (login_id) DO UPDATE SET
      nama_lengkap = EXCLUDED.nama_lengkap,
      jabatan = EXCLUDED.jabatan,
      pin_code = EXCLUDED.pin_code,
      is_active = TRUE;
    RETURN jsonb_build_object('success', true, 'message', 'Akun Pengawas ' || p_nama_lengkap || ' (NIP: ' || p_nip || ') berhasil ditambahkan.');
  END IF;
END;
$$;


--
-- Name: admin_upsert_supervisor_secure(text, uuid, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_upsert_supervisor_secure(p_session_token text, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_upsert_supervisor(v_id,p_supervisor_id,p_nip,p_nama_lengkap,p_jabatan,p_pin);
end; $$;


--
-- Name: calculate_tka_diagnosis(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.calculate_tka_diagnosis(skor jsonb) RETURNS public.cognitive_level_enum
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    s_prasyarat NUMERIC := COALESCE((skor->>'prasyarat')::NUMERIC, 0);
    s_level_0   NUMERIC := COALESCE((skor->>'level_0')::NUMERIC, 0);
    s_level_1_2 NUMERIC := COALESCE((skor->>'level_1_2')::NUMERIC, 0);
    s_cakap     NUMERIC := COALESCE((skor->>'cakap')::NUMERIC, 0);
    s_mahir     NUMERIC := COALESCE((skor->>'mahir')::NUMERIC, 0);
BEGIN
    IF s_prasyarat < 60 THEN
        RETURN 'intervensi';
    ELSIF ((s_level_0 + s_level_1_2) / 2.0) < 50 THEN
        RETURN 'level_0';
    ELSIF s_cakap < 60 THEN
        RETURN 'level_1_2';
    ELSIF s_cakap >= 70 AND s_mahir >= 70 THEN
        RETURN 'mahir';
    ELSE
        RETURN 'cakap';
    END IF;
END;
$$;


--
-- Name: cleanup_out_of_schedule_exam_tokens(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cleanup_out_of_schedule_exam_tokens(p_school_id uuid DEFAULT NULL::uuid) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
    v_cur_time TIME := (NOW() AT TIME ZONE 'Asia/Jakarta')::TIME;
    v_deleted_count INT := 0;
BEGIN
    DELETE FROM public.exam_tokens t
    WHERE (p_school_id IS NULL OR t.school_id = p_school_id)
      AND NOT EXISTS (
          SELECT 1
          FROM public.school_exam_schedules s
          JOIN public.mapping_cycles c ON c.id = s.cycle_id
          WHERE s.id = t.schedule_id
            AND s.school_id = t.school_id
            AND COALESCE(s.is_active, TRUE) = TRUE
            AND c.status = 'active'
            AND v_today >= c.start_date
            AND v_today <= c.end_date
            AND s.exam_date = v_today
            AND v_cur_time >= s.start_time
            AND v_cur_time <= s.end_time
            AND (t.valid_until IS NULL OR NOW() <= t.valid_until)
      );

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    RETURN v_deleted_count;
END;
$$;


--
-- Name: consume_landing_lead_rate_limit(text, timestamp with time zone, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.consume_landing_lead_rate_limit(p_key_hash text, p_window_start timestamp with time zone, p_limit integer) RETURNS integer
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
  v_count integer;
begin
  if p_key_hash is null or length(p_key_hash) < 32 or p_limit < 1 or p_limit > 20 then
    raise exception 'invalid rate limit arguments';
  end if;

  insert into public.landing_lead_rate_limits (key_hash, window_start, hit_count)
  values (p_key_hash, p_window_start, 1)
  on conflict (key_hash, window_start)
  do update set hit_count = public.landing_lead_rate_limits.hit_count + 1
  returning hit_count into v_count;

  return v_count;
end;
$$;


--
-- Name: curator_change_password(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_change_password(p_session_token text, p_current_password text, p_new_password text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
DECLARE
  v_school public.schools%ROWTYPE;
  v_hash text;
BEGIN
  IF length(coalesce(p_new_password, '')) < 10 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Password baru minimal 10 karakter.');
  END IF;

  SELECT s.* INTO v_school
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND cs.revoked_at IS NULL AND cs.expires_at > now()
    AND coalesce(s.curator_access_active, false) = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau telah berakhir.');
  END IF;

  IF v_school.ks_password_hash LIKE '$2%' THEN
    IF extensions.crypt(coalesce(p_current_password, ''), v_school.ks_password_hash) <> v_school.ks_password_hash THEN
      RETURN jsonb_build_object('success', false, 'message', 'Password saat ini tidak benar.');
    END IF;
  ELSIF NOT (
    (v_school.ks_password_hash IS NOT NULL AND p_current_password = v_school.ks_password_hash)
    OR (v_school.nip_kepsek IS NOT NULL AND p_current_password = v_school.nip_kepsek)
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Password awal (NIP kepala sekolah) tidak benar.');
  END IF;

  v_hash := extensions.crypt(p_new_password, extensions.gen_salt('bf', 12));
  UPDATE public.schools
  SET ks_password_hash = v_hash, curator_password_changed_at = now(), updated_at = now()
  WHERE id = v_school.id;

  RETURN jsonb_build_object('success', true, 'message', 'Password kurator berhasil diperbarui.');
END;
$_$;


--
-- Name: curator_get_workspace(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_get_workspace(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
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
    AND coalesce(s.curator_access_active, false) = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau akses kurator dinonaktifkan.');
  END IF;

  RETURN public.curator_get_workspace(v_npsn);
END;
$$;


--
-- Name: curator_get_workspace(character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_get_workspace(p_npsn character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school RECORD;
    v_drafts JSONB := '[]'::jsonb;
    v_schedules JSONB := '[]'::jsonb;
    v_attempts JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', false,
            'code', 'CURATOR_DISABLED',
            'message', 'Akses Di Tolak : Silahkan hubungi Admin untuk membuka akses'
        );
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(d) ORDER BY COALESCE(d.linked_group_id::text, d.id::text), d.linked_order ASC, d.created_at DESC), '[]'::jsonb)
    INTO v_drafts
    FROM public.curator_question_drafts d
    WHERE d.school_id = v_school.id AND COALESCE(d.is_active, TRUE) = TRUE;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', s.id,
            'school_id', s.school_id,
            'npsn', s.npsn,
            'title', s.title,
            'mapel', s.mapel,
            'jenjang', s.jenjang,
            'question_count', s.question_count,
            'duration_minutes', s.duration_minutes,
            'start_date', s.start_date,
            'end_date', s.end_date,
            'question_source', s.question_source,
            'is_active', s.is_active,
            'created_at', s.created_at,
            'attempt_count', (SELECT COUNT(*) FROM public.independent_practice_attempts a WHERE a.schedule_id = s.id)
        ) ORDER BY s.created_at DESC
    ), '[]'::jsonb)
    INTO v_schedules
    FROM public.independent_practice_schedules s
    WHERE s.school_id = v_school.id;

    SELECT COALESCE(jsonb_agg(row_to_json(a) ORDER BY a.completed_at DESC), '[]'::jsonb)
    INTO v_attempts
    FROM (
        SELECT id, schedule_id, student_nisn, student_name, mapel, total_questions, correct_count, score_percentage, completed_at
        FROM public.independent_practice_attempts
        WHERE school_id = v_school.id
        ORDER BY completed_at DESC
        LIMIT 100
    ) a;

    RETURN jsonb_build_object(
        'success', true,
        'school', jsonb_build_object(
            'id', v_school.id,
            'npsn', v_school.npsn,
            'nama_sekolah', v_school.nama_sekolah,
            'jenjang', COALESCE(v_school.jenjang, 'SD'),
            'curator_access_active', v_school.curator_access_active
        ),
        'drafts', v_drafts,
        'schedules', v_schedules,
        'attempts', v_attempts
    );
END;
$$;


--
-- Name: curator_login_by_npsn(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_login_by_npsn(p_npsn character varying, p_author_name character varying DEFAULT 'Pendidik Sekolah'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school RECORD;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'NPSN tidak ditemukan di Data Sekolah PANDU TKA.');
    END IF;

        IF COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', false,
            'code', 'CURATOR_DISABLED',
            'message', 'Akses Di Tolak : Silahkan hubungi Admin untuk membuka akses'
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'school', jsonb_build_object(
            'id', v_school.id,
            'npsn', v_school.npsn,
            'nama_sekolah', v_school.nama_sekolah,
            'jenjang', COALESCE(v_school.jenjang, 'SD'),
            'kecamatan', v_school.kecamatan,
            'kabupaten', v_school.kabupaten,
            'curator_access_active', v_school.curator_access_active
        ),
        'author_name', COALESCE(NULLIF(TRIM(p_author_name), ''), 'Pendidik ' || v_school.nama_sekolah)
    );
END;
$$;


--
-- Name: curator_login_by_npsn(character varying, text, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_login_by_npsn(p_npsn character varying, p_password text, p_author_name character varying DEFAULT 'Pendidik Sekolah'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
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
$$;


--
-- Name: curator_login_with_access(character varying, text, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_login_with_access(p_npsn character varying, p_credential text, p_login_method character varying, p_author_name character varying DEFAULT 'Pendidik Sekolah'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare
  v_school public.schools%rowtype;
  v_npsn text := trim(coalesce(p_npsn, ''));
  v_credential text := coalesce(p_credential, '');
  v_method text := lower(trim(coalesce(p_login_method, '')));
  v_pin_hash text;
  v_token text;
  v_locked_until timestamptz;
  v_failed integer;
  v_valid boolean := false;
begin
  if v_npsn = '' or v_credential = '' or v_method not in ('nip', 'pin') then
    return jsonb_build_object('success', false, 'message', 'NPSN dan kredensial login wajib diisi.');
  end if;

  select locked_until into v_locked_until
  from public.curator_auth_attempts where npsn = v_npsn;

  if v_locked_until is not null and v_locked_until > now() then
    return jsonb_build_object('success', false, 'message', 'Terlalu banyak percobaan login. Coba kembali setelah 15 menit.');
  end if;

  select * into v_school
  from public.schools
  where trim(npsn) = v_npsn
  limit 1;

  if found and coalesce(v_school.curator_access_active, false) then
    if v_method = 'nip' then
      v_valid := coalesce(v_school.nip_kepsek, '') <> '' and v_credential = v_school.nip_kepsek;
    elsif v_method = 'pin' then
      select pin_hash into v_pin_hash
      from public.curator_access_credentials
      where school_id = v_school.id;
      v_valid := v_pin_hash is not null
        and extensions.crypt(v_credential, v_pin_hash) = v_pin_hash
        and v_credential ~ '^[0-9]{6}$';
    end if;
  end if;

  if not v_valid then
    insert into public.curator_auth_attempts(npsn, failed_attempts, locked_until, updated_at)
    values (v_npsn, 1, null, now())
    on conflict (npsn) do update
      set failed_attempts = case
            when public.curator_auth_attempts.locked_until is not null
                 and public.curator_auth_attempts.locked_until <= now() then 1
            else public.curator_auth_attempts.failed_attempts + 1
          end,
          locked_until = case
            when (case
              when public.curator_auth_attempts.locked_until is not null
                   and public.curator_auth_attempts.locked_until <= now() then 1
              else public.curator_auth_attempts.failed_attempts + 1
            end) >= 5 then now() + interval '15 minutes'
            else null
          end,
          updated_at = now()
    returning failed_attempts into v_failed;

    return jsonb_build_object('success', false, 'message', 'NPSN atau kredensial login tidak sesuai, atau akses kurator belum diaktifkan.');
  end if;

  delete from public.curator_auth_attempts where npsn = v_npsn;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.curator_auth_sessions(school_id, token_hash, expires_at)
  values (
    v_school.id,
    encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex'),
    now() + interval '8 hours'
  );

  return jsonb_build_object(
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
end;
$_$;


--
-- Name: curator_logout(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_logout(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
  UPDATE public.curator_auth_sessions
  SET revoked_at = now()
  WHERE token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND revoked_at IS NULL;
  RETURN jsonb_build_object('success', true);
END;
$$;


--
-- Name: curator_manage_practice_schedule(text, character varying, uuid, character varying, character varying, character varying, integer, integer, date, date, character varying, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_manage_practice_schedule(p_session_token text, p_action character varying DEFAULT 'create'::character varying, p_schedule_id uuid DEFAULT NULL::uuid, p_title character varying DEFAULT NULL::character varying, p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying, p_jenjang character varying DEFAULT 'SD'::character varying, p_question_count integer DEFAULT 15, p_duration_minutes integer DEFAULT 30, p_start_date date DEFAULT CURRENT_DATE, p_end_date date DEFAULT (CURRENT_DATE + 7), p_question_source character varying DEFAULT 'mixed'::character varying, p_is_active boolean DEFAULT true) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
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
    AND coalesce(s.curator_access_active, false) = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau akses kurator dinonaktifkan.');
  END IF;

  RETURN public.curator_manage_practice_schedule(
    v_npsn, p_action, p_schedule_id, p_title, p_mapel, p_jenjang,
    p_question_count, p_duration_minutes, p_start_date, p_end_date,
    p_question_source, p_is_active
  );
END;
$$;


--
-- Name: curator_manage_practice_schedule(character varying, character varying, uuid, character varying, character varying, character varying, integer, integer, date, date, character varying, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_manage_practice_schedule(p_npsn character varying, p_action character varying DEFAULT 'create'::character varying, p_schedule_id uuid DEFAULT NULL::uuid, p_title character varying DEFAULT NULL::character varying, p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying, p_jenjang character varying DEFAULT 'SD'::character varying, p_question_count integer DEFAULT 15, p_duration_minutes integer DEFAULT 30, p_start_date date DEFAULT CURRENT_DATE, p_end_date date DEFAULT (CURRENT_DATE + 7), p_question_source character varying DEFAULT 'mixed'::character varying, p_is_active boolean DEFAULT true) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school RECORD;
    v_cnt INT;
    v_new_id UUID;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Akses ditolak: Sekolah dengan NPSN ini belum diaktifkan oleh Admin untuk membuat jadwal latihan mandiri tanpa token.'
        );
    END IF;

    IF p_action = 'create' THEN
        v_cnt := GREATEST(10, LEAST(30, COALESCE(p_question_count, 15)));
        INSERT INTO public.independent_practice_schedules (
            school_id, npsn, title, mapel, jenjang, question_count,
            duration_minutes, start_date, end_date, question_source, is_active
        ) VALUES (
            v_school.id, v_school.npsn,
            COALESCE(NULLIF(TRIM(p_title), ''), 'Latihan Mandiri TKA ' || p_mapel),
            p_mapel,
            UPPER(COALESCE(NULLIF(TRIM(p_jenjang), ''), v_school.jenjang, 'SD')),
            v_cnt,
            GREATEST(10, LEAST(120, COALESCE(p_duration_minutes, 30))),
            COALESCE(p_start_date, CURRENT_DATE),
            COALESCE(p_end_date, CURRENT_DATE + 7),
            COALESCE(NULLIF(TRIM(p_question_source), ''), 'mixed'),
            TRUE
        )
        RETURNING id INTO v_new_id;

        RETURN jsonb_build_object('success', true, 'schedule_id', v_new_id, 'message', format('Jadwal latihan mandiri (%s soal tanpa token) berhasil diterbitkan.', v_cnt));

    ELSIF p_action = 'toggle' AND p_schedule_id IS NOT NULL THEN
        UPDATE public.independent_practice_schedules
        SET is_active = COALESCE(p_is_active, NOT is_active)
        WHERE id = p_schedule_id AND school_id = v_school.id;

        RETURN jsonb_build_object('success', true, 'message', 'Status jadwal latihan mandiri berhasil diperbarui.');
    END IF;

    RETURN jsonb_build_object('success', false, 'message', 'Aksi jadwal latihan mandiri tidak dikenali.');
END;
$$;


--
-- Name: curator_submit_draft(text, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, uuid, integer, jsonb, integer, character varying, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_submit_draft(p_session_token text, p_draft_id uuid DEFAULT NULL::uuid, p_author_name character varying DEFAULT 'Pendidik'::character varying, p_author_role character varying DEFAULT 'teacher'::character varying, p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying, p_jenjang character varying DEFAULT 'SD'::character varying, p_elemen character varying DEFAULT NULL::character varying, p_sub_elemen character varying DEFAULT NULL::character varying, p_target_level character varying DEFAULT 'level_0'::character varying, p_suggested_level character varying DEFAULT 'level_0'::character varying, p_question_type character varying DEFAULT 'pg_tunggal'::character varying, p_competency_indicator text DEFAULT ''::text, p_stimulus_type character varying DEFAULT 'none'::character varying, p_stimulus_data jsonb DEFAULT NULL::jsonb, p_question_text text DEFAULT ''::text, p_options_json jsonb DEFAULT '[]'::jsonb, p_correct_answer jsonb DEFAULT '0'::jsonb, p_hint_text text DEFAULT NULL::text, p_explanation_text text DEFAULT NULL::text, p_linked_group_id uuid DEFAULT NULL::uuid, p_linked_order integer DEFAULT 1, p_rubric_scores_json jsonb DEFAULT '{}'::jsonb, p_rubric_total_score integer DEFAULT 0, p_curation_status character varying DEFAULT 'PERLU REVISI'::character varying, p_ai_feedback_json jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE v_npsn varchar;
BEGIN
  SELECT s.npsn INTO v_npsn
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND cs.revoked_at IS NULL AND cs.expires_at > now()
    AND coalesce(s.curator_access_active, false) = true
    AND s.curator_password_changed_at IS NOT NULL
  LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau akses kurator dinonaktifkan.');
  END IF;
  RETURN public.curator_submit_draft(
    v_npsn,p_draft_id,p_author_name,p_author_role,p_mapel,p_jenjang,p_elemen,p_sub_elemen,
    p_target_level,p_suggested_level,p_question_type,p_competency_indicator,p_stimulus_type,
    p_stimulus_data,p_question_text,p_options_json,p_correct_answer,p_hint_text,p_explanation_text,
    p_linked_group_id,p_linked_order,p_rubric_scores_json,p_rubric_total_score,p_curation_status,p_ai_feedback_json
  );
END;
$$;


--
-- Name: curator_submit_draft(character varying, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, uuid, integer, jsonb, integer, character varying, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.curator_submit_draft(p_npsn character varying, p_draft_id uuid DEFAULT NULL::uuid, p_author_name character varying DEFAULT 'Pendidik'::character varying, p_author_role character varying DEFAULT 'teacher'::character varying, p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying, p_jenjang character varying DEFAULT 'SD'::character varying, p_elemen character varying DEFAULT NULL::character varying, p_sub_elemen character varying DEFAULT NULL::character varying, p_target_level character varying DEFAULT 'level_0'::character varying, p_suggested_level character varying DEFAULT 'level_0'::character varying, p_question_type character varying DEFAULT 'pg_tunggal'::character varying, p_competency_indicator text DEFAULT ''::text, p_stimulus_type character varying DEFAULT 'none'::character varying, p_stimulus_data jsonb DEFAULT NULL::jsonb, p_question_text text DEFAULT ''::text, p_options_json jsonb DEFAULT '[]'::jsonb, p_correct_answer jsonb DEFAULT '0'::jsonb, p_hint_text text DEFAULT NULL::text, p_explanation_text text DEFAULT NULL::text, p_linked_group_id uuid DEFAULT NULL::uuid, p_linked_order integer DEFAULT 1, p_rubric_scores_json jsonb DEFAULT '{}'::jsonb, p_rubric_total_score integer DEFAULT 0, p_curation_status character varying DEFAULT 'PERLU REVISI'::character varying, p_ai_feedback_json jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
DECLARE
    v_school RECORD;
    v_min_dim INT := 0;
    v_opt_count INT := 0;
    v_clean_qtext TEXT;
    v_clean_options JSONB;
    v_clean_correct JSONB;
    v_clean_scores JSONB;
    v_clean_feedback JSONB;
    v_final_status VARCHAR;
    v_in_practice BOOLEAN := FALSE;
    v_saved_id UUID;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn::text, ''::text))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.curator_access_active, FALSE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses Di Tolak : Silahkan hubungi Admin untuk membuka akses');
    END IF;

    v_clean_qtext := TRIM(COALESCE(p_question_text::text, ''::text));
    IF v_clean_qtext = ''::text THEN
        RETURN jsonb_build_object('success', false, 'message', 'Teks pertanyaan wajib diisi sebelum menyimpan dan menganalisis draf soal.');
    END IF;

    v_clean_options := CASE
        WHEN p_options_json IS NOT NULL AND jsonb_typeof(p_options_json) = 'array' THEN p_options_json
        ELSE '[]'::jsonb
    END;
    v_opt_count := jsonb_array_length(v_clean_options);

    v_clean_correct := COALESCE(p_correct_answer, '0'::jsonb);
    v_clean_scores := CASE
        WHEN p_rubric_scores_json IS NOT NULL AND jsonb_typeof(p_rubric_scores_json) = 'object' THEN p_rubric_scores_json
        ELSE '{}'::jsonb
    END;
    v_clean_feedback := CASE
        WHEN p_ai_feedback_json IS NOT NULL AND jsonb_typeof(p_ai_feedback_json) = 'object' THEN p_ai_feedback_json
        ELSE '{}'::jsonb
    END;

    SELECT COALESCE(MIN((d.value)::int), 0)
    INTO v_min_dim
    FROM jsonb_each_text(v_clean_scores) AS d(key, value)
    WHERE TRIM(COALESCE(d.value, ''::text)) ~ '^-?\d+$';

    IF COALESCE(p_rubric_total_score, 0) >= 16
       AND v_min_dim >= 3
       AND v_clean_qtext <> ''::text
       AND v_opt_count >= 2 THEN
        v_final_status := 'LAYAK';
        v_in_practice := TRUE;
    ELSIF COALESCE(p_rubric_total_score, 0) <= 10 OR v_min_dim <= 1 OR v_clean_qtext = ''::text THEN
        v_final_status := 'TIDAK LAYAK';
        v_in_practice := FALSE;
    ELSE
        v_final_status := 'PERLU REVISI';
        v_in_practice := FALSE;
    END IF;

    IF p_draft_id IS NOT NULL THEN
        UPDATE public.curator_question_drafts
        SET author_name = COALESCE(NULLIF(TRIM(COALESCE(p_author_name::text, ''::text)), ''::text), author_name),
            mapel = COALESCE(NULLIF(TRIM(COALESCE(p_mapel::text, ''::text)), ''::text), mapel),
            jenjang = UPPER(COALESCE(NULLIF(TRIM(COALESCE(p_jenjang::text, ''::text)), ''::text), 'SD')),
            elemen = NULLIF(TRIM(COALESCE(p_elemen::text, ''::text)), ''::text),
            sub_elemen = NULLIF(TRIM(COALESCE(p_sub_elemen::text, ''::text)), ''::text),
            target_level = COALESCE(NULLIF(TRIM(COALESCE(p_target_level::text, ''::text)), ''::text), 'level_0'),
            suggested_level = COALESCE(
                NULLIF(TRIM(COALESCE(p_suggested_level::text, ''::text)), ''::text),
                NULLIF(TRIM(COALESCE(p_target_level::text, ''::text)), ''::text),
                'level_0'
            ),
            question_type = COALESCE(NULLIF(TRIM(COALESCE(p_question_type::text, ''::text)), ''::text), 'pg_tunggal'),
            competency_indicator = COALESCE(p_competency_indicator::text, ''::text),
            stimulus_type = COALESCE(NULLIF(TRIM(COALESCE(p_stimulus_type::text, ''::text)), ''::text), 'none'),
            stimulus_data = p_stimulus_data,
            question_text = v_clean_qtext,
            options_json = v_clean_options,
            correct_answer = v_clean_correct,
            hint_text = NULLIF(TRIM(COALESCE(p_hint_text::text, ''::text)), ''::text),
            explanation_text = NULLIF(TRIM(COALESCE(p_explanation_text::text, ''::text)), ''::text),
            linked_group_id = p_linked_group_id,
            linked_order = GREATEST(1, COALESCE(p_linked_order, 1)),
            rubric_scores_json = v_clean_scores,
            rubric_total_score = COALESCE(p_rubric_total_score, 0),
            curation_status = v_final_status,
            ai_feedback_json = v_clean_feedback,
            is_in_practice_bank = v_in_practice,
            updated_at = NOW()
        WHERE id = p_draft_id AND school_id = v_school.id
        RETURNING id INTO v_saved_id;
    END IF;

    IF v_saved_id IS NULL THEN
        INSERT INTO public.curator_question_drafts (
            school_id, npsn, author_name, author_role, mapel, jenjang, elemen, sub_elemen,
            target_level, suggested_level, question_type, competency_indicator,
            stimulus_type, stimulus_data, question_text, options_json, correct_answer,
            hint_text, explanation_text, linked_group_id, linked_order,
            rubric_scores_json, rubric_total_score, curation_status, ai_feedback_json, is_in_practice_bank
        ) VALUES (
            v_school.id,
            v_school.npsn,
            COALESCE(NULLIF(TRIM(COALESCE(p_author_name::text, ''::text)), ''::text), 'Pendidik'),
            COALESCE(NULLIF(TRIM(COALESCE(p_author_role::text, ''::text)), ''::text), 'teacher'),
            COALESCE(NULLIF(TRIM(COALESCE(p_mapel::text, ''::text)), ''::text), 'Bahasa Indonesia'),
            UPPER(COALESCE(NULLIF(TRIM(COALESCE(p_jenjang::text, ''::text)), ''::text), 'SD')),
            NULLIF(TRIM(COALESCE(p_elemen::text, ''::text)), ''::text),
            NULLIF(TRIM(COALESCE(p_sub_elemen::text, ''::text)), ''::text),
            COALESCE(NULLIF(TRIM(COALESCE(p_target_level::text, ''::text)), ''::text), 'level_0'),
            COALESCE(
                NULLIF(TRIM(COALESCE(p_suggested_level::text, ''::text)), ''::text),
                NULLIF(TRIM(COALESCE(p_target_level::text, ''::text)), ''::text),
                'level_0'
            ),
            COALESCE(NULLIF(TRIM(COALESCE(p_question_type::text, ''::text)), ''::text), 'pg_tunggal'),
            COALESCE(p_competency_indicator::text, ''::text),
            COALESCE(NULLIF(TRIM(COALESCE(p_stimulus_type::text, ''::text)), ''::text), 'none'),
            p_stimulus_data,
            v_clean_qtext,
            v_clean_options,
            v_clean_correct,
            NULLIF(TRIM(COALESCE(p_hint_text::text, ''::text)), ''::text),
            NULLIF(TRIM(COALESCE(p_explanation_text::text, ''::text)), ''::text),
            p_linked_group_id,
            GREATEST(1, COALESCE(p_linked_order, 1)),
            v_clean_scores,
            COALESCE(p_rubric_total_score, 0),
            v_final_status,
            v_clean_feedback,
            v_in_practice
        )
        RETURNING id INTO v_saved_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'draft_id', v_saved_id,
        'curation_status', v_final_status,
        'is_in_practice_bank', v_in_practice,
        'message', CASE
            WHEN v_final_status = 'LAYAK' THEN format('Draf lolos ambang kelayakan (%s/20 poin) dan otomatis masuk Bank Soal Latihan Mandiri!', COALESCE(p_rubric_total_score, 0))
            ELSE format('Analisis kurasi selesai (%s/20 poin • Status: %s). Silakan perbaiki sesuai umpan balik.', COALESCE(p_rubric_total_score, 0), v_final_status)
        END
    );
END;
$_$;


--
-- Name: get_my_school_id(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_my_school_id() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
    SELECT school_id FROM public.user_profiles
    WHERE user_id = auth.uid() AND is_active = TRUE;
$$;


--
-- Name: is_super_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_super_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE user_id = auth.uid() AND role = 'super_admin' AND is_active = TRUE
    );
$$;


--
-- Name: ks_add_teacher(uuid, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_add_teacher(p_ks_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying DEFAULT '123456'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_ks RECORD;
BEGIN
    SELECT * INTO v_ks FROM public.staff_accounts
    WHERE id = p_ks_id AND role = 'headmaster' AND is_active = TRUE;

    IF NOT FOUND OR v_ks.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Kepala Sekolah yang dapat mendaftarkan Guru.');
    END IF;

    INSERT INTO public.staff_accounts (role, login_id, pin_code, nama_lengkap, jabatan, school_id, supervisor_id, kelas_binaan)
    VALUES ('teacher', TRIM(p_nuptk), TRIM(p_pin_guru), TRIM(p_nama_guru), 'Guru', v_ks.school_id, v_ks.supervisor_id, TRIM(p_kelas_binaan))
    ON CONFLICT (login_id) DO UPDATE SET
        nama_lengkap = EXCLUDED.nama_lengkap,
        pin_code = EXCLUDED.pin_code,
        kelas_binaan = EXCLUDED.kelas_binaan,
        school_id = v_ks.school_id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Akun Guru ' || p_nama_guru || ' (Login NUPTK: ' || p_nuptk || ') berhasil dibuat.'
    );
END;
$$;


--
-- Name: ks_create_exam_schedule(uuid, uuid, character varying, date, time without time zone, time without time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_create_exam_schedule(p_ks_id uuid, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone DEFAULT '07:30:00'::time without time zone, p_end_time time without time zone DEFAULT '12:00:00'::time without time zone) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_ks RECORD;
    v_cycle RECORD;
BEGIN
    SELECT * INTO v_ks FROM public.staff_accounts
    WHERE id = p_ks_id AND role = 'headmaster' AND is_active = TRUE;

    IF NOT FOUND OR v_ks.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Kepala Sekolah tidak valid.');
    END IF;

    SELECT mc.* INTO v_cycle
    FROM public.mapping_cycles mc
    JOIN public.schools sc ON sc.supervisor_id = mc.supervisor_id
    WHERE mc.id = p_cycle_id AND sc.id = v_ks.school_id AND mc.status = 'active';

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Siklus aktif dari Pengawas tidak ditemukan.');
    END IF;

    IF p_exam_date IS NULL OR p_exam_date < v_cycle.start_date OR p_exam_date > v_cycle.end_date THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Tanggal uji sekolah hanya boleh di dalam rentang tanggal Pengawas (' || v_cycle.start_date || ' s.d. ' || v_cycle.end_date || ').'
        );
    END IF;

    IF p_end_time <= p_start_time THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Jam selesai ujian harus lebih akhir dari jam mulai.'
        );
    END IF;

    INSERT INTO public.school_exam_schedules (
        cycle_id, school_id, created_by, session_label, exam_date, start_time, end_time
    ) VALUES (
        p_cycle_id, v_ks.school_id, v_ks.id, COALESCE(NULLIF(TRIM(p_session_label), ''), 'Jadwal Uji TKA Sekolah'),
        p_exam_date, p_start_time, p_end_time
    );

    RETURN jsonb_build_object('success', true, 'message', 'Jadwal uji satuan pendidikan berhasil ditetapkan.');
END;
$$;


--
-- Name: ks_create_exam_schedule_v2(uuid, uuid, character varying, date, time without time zone, time without time zone, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_create_exam_schedule_v2(p_ks_id uuid, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone DEFAULT '07:30:00'::time without time zone, p_end_time time without time zone DEFAULT '12:00:00'::time without time zone, p_mapel_list jsonb DEFAULT '["Bahasa Indonesia", "Matematika"]'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_ks RECORD;
    v_cycle RECORD;
    v_clean_mapels JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_ks FROM public.staff_accounts
    WHERE id = p_ks_id AND role = 'headmaster' AND is_active = TRUE;

    IF NOT FOUND OR v_ks.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Kepala Sekolah tidak valid.');
    END IF;

    SELECT mc.* INTO v_cycle
    FROM public.mapping_cycles mc
    JOIN public.schools sc ON sc.supervisor_id = mc.supervisor_id
    WHERE mc.id = p_cycle_id AND sc.id = v_ks.school_id AND mc.status = 'active';

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Siklus aktif dari Pengawas tidak ditemukan.');
    END IF;

    IF p_exam_date IS NULL OR p_exam_date < v_cycle.start_date OR p_exam_date > v_cycle.end_date THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Tanggal uji sekolah hanya boleh di dalam rentang tanggal Pengawas (' || v_cycle.start_date || ' s.d. ' || v_cycle.end_date || ').'
        );
    END IF;

    IF p_end_time <= p_start_time THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Jam selesai ujian harus lebih akhir dari jam mulai.'
        );
    END IF;

    SELECT COALESCE(jsonb_agg(DISTINCT elem_txt), '[]'::jsonb)
    INTO v_clean_mapels
    FROM (
        SELECT TRIM(val) AS elem_txt
        FROM jsonb_array_elements_text(COALESCE(p_mapel_list, '[]'::jsonb)) val
        WHERE TRIM(val) IN ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris')
    ) x;

    IF jsonb_array_length(v_clean_mapels) = 0 THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Pilih minimal 1 mata pelajaran (Bahasa Indonesia, Matematika, atau Bahasa Inggris) pada jadwal sekolah.'
        );
    END IF;

    INSERT INTO public.school_exam_schedules (
        cycle_id, school_id, created_by, session_label, exam_date, start_time, end_time, mapel_list
    ) VALUES (
        p_cycle_id, v_ks.school_id, v_ks.id, COALESCE(NULLIF(TRIM(p_session_label), ''), 'Jadwal Uji TKA Sekolah'),
        p_exam_date, p_start_time, p_end_time, v_clean_mapels
    );

    RETURN jsonb_build_object('success', true, 'mapel_list', v_clean_mapels, 'message', 'Jadwal uji satuan pendidikan berhasil ditetapkan.');
END;
$$;


--
-- Name: ks_create_exam_schedule_v2_secure(text, uuid, character varying, date, time without time zone, time without time zone, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_create_exam_schedule_v2_secure(p_session_token text, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_create_exam_schedule_v2(v_id,p_cycle_id,p_session_label,p_exam_date,p_start_time,p_end_time,p_mapel_list);
end; $$;


--
-- Name: ks_delete_teacher(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_delete_teacher(p_ks_id uuid, p_teacher_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_ks RECORD;
BEGIN
    SELECT * INTO v_ks FROM public.staff_accounts
    WHERE id = p_ks_id AND role = 'headmaster' AND is_active = TRUE;

    IF NOT FOUND OR v_ks.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    DELETE FROM public.staff_accounts
    WHERE id = p_teacher_id AND school_id = v_ks.school_id AND role = 'teacher';

    RETURN jsonb_build_object('success', true, 'message', 'Akun Guru berhasil dihapus.');
END;
$$;


--
-- Name: ks_delete_teacher_secure(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_delete_teacher_secure(p_session_token text, p_teacher_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_delete_teacher(v_id,p_teacher_id);
end; $$;


--
-- Name: ks_manage_exam_schedule(uuid, uuid, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_manage_exam_schedule(p_ks_id uuid, p_schedule_id uuid, p_action character varying DEFAULT 'delete'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_ks RECORD;
BEGIN
    SELECT * INTO v_ks FROM public.staff_accounts
    WHERE id = p_ks_id AND role = 'headmaster' AND is_active = TRUE;

    IF NOT FOUND OR v_ks.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Kepala Sekolah tidak valid.');
    END IF;

    IF p_action = 'toggle_off' THEN
        UPDATE public.school_exam_schedules
        SET is_active = FALSE
        WHERE id = p_schedule_id AND school_id = v_ks.school_id;

        PERFORM public.cleanup_out_of_schedule_exam_tokens(v_ks.school_id);
        RETURN jsonb_build_object('success', true, 'message', 'Jadwal ujian dinonaktifkan dan token terkait dibersihkan.');
    ELSIF p_action = 'toggle_on' THEN
        UPDATE public.school_exam_schedules
        SET is_active = TRUE
        WHERE id = p_schedule_id AND school_id = v_ks.school_id;

        RETURN jsonb_build_object('success', true, 'message', 'Jadwal ujian diaktifkan kembali.');
    ELSE
        DELETE FROM public.school_exam_schedules
        WHERE id = p_schedule_id AND school_id = v_ks.school_id;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('success', false, 'message', 'Jadwal tidak ditemukan atau bukan milik sekolah Anda.');
        END IF;

        PERFORM public.cleanup_out_of_schedule_exam_tokens(v_ks.school_id);
        RETURN jsonb_build_object('success', true, 'message', 'Jadwal sekolah dan token di luar jadwal telah dihapus.');
    END IF;
END;
$$;


--
-- Name: ks_manage_exam_schedule_secure(text, uuid, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_manage_exam_schedule_secure(p_session_token text, p_schedule_id uuid, p_action character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_manage_exam_schedule(v_id,p_schedule_id,p_action);
end; $$;


--
-- Name: ks_upsert_teacher(uuid, uuid, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_upsert_teacher(p_ks_id uuid, p_teacher_id uuid DEFAULT NULL::uuid, p_nuptk character varying DEFAULT NULL::character varying, p_nama_guru character varying DEFAULT NULL::character varying, p_kelas_binaan character varying DEFAULT NULL::character varying, p_pin_guru character varying DEFAULT '123456'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_ks RECORD;
BEGIN
    SELECT * INTO v_ks FROM public.staff_accounts
    WHERE id = p_ks_id AND role = 'headmaster' AND is_active = TRUE;

    IF NOT FOUND OR v_ks.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Kepala Sekolah tidak valid.');
    END IF;

    IF p_teacher_id IS NOT NULL THEN
        UPDATE public.staff_accounts
        SET login_id = TRIM(p_nuptk),
            nama_lengkap = TRIM(p_nama_guru),
            kelas_binaan = TRIM(p_kelas_binaan),
            pin_code = COALESCE(NULLIF(TRIM(p_pin_guru), ''), pin_code)
        WHERE id = p_teacher_id AND school_id = v_ks.school_id AND role = 'teacher';

        RETURN jsonb_build_object('success', true, 'message', 'Data Guru berhasil diperbarui.');
    ELSE
        IF EXISTS (SELECT 1 FROM public.staff_accounts WHERE login_id = TRIM(p_nuptk)) THEN
            RETURN jsonb_build_object('success', false, 'message', 'NUPTK sudah terdaftar pada sistem.');
        END IF;

        INSERT INTO public.staff_accounts (
            school_id, role, login_id, nama_lengkap, jabatan, kelas_binaan, pin_code, is_active
        ) VALUES (
            v_ks.school_id, 'teacher', TRIM(p_nuptk), TRIM(p_nama_guru),
            'Guru Kelas / Mapel', TRIM(p_kelas_binaan), COALESCE(NULLIF(TRIM(p_pin_guru), ''), '123456'), TRUE
        );

        RETURN jsonb_build_object('success', true, 'message', 'Akun Guru baru berhasil ditambahkan.');
    END IF;
END;
$$;


--
-- Name: ks_upsert_teacher_secure(text, uuid, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ks_upsert_teacher_secure(p_session_token text, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_upsert_teacher(v_id,p_teacher_id,p_nuptk,p_nama_guru,p_kelas_binaan,p_pin_guru);
end; $$;


--
-- Name: parent_get_dashboard(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_get_dashboard(p_nisn character varying, p_access_code character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_milestones JSONB := '[]'::jsonb;
    v_checkins JSONB := '[]'::jsonb;
    v_sessions JSONB := '[]'::jsonb;
BEGIN
    SELECT s.id, s.nisn, s.nama_siswa, s.kelas,
           COALESCE(s.active_level_bindo, 'level_0'::public.cognitive_level_enum) AS active_level_bindo,
           COALESCE(s.active_level_mtk, 'level_0'::public.cognitive_level_enum) AS active_level_mtk,
           COALESCE(s.active_level_bing, 'level_0'::public.cognitive_level_enum) AS active_level_bing,
           s.streak_count, s.badges_json, s.parent_access_code,
           sc.nama_sekolah, sc.jenjang
    INTO v_student
    FROM public.students s
    LEFT JOIN public.schools sc ON sc.id = s.school_id
    WHERE TRIM(s.nisn) = TRIM(p_nisn)
      AND UPPER(TRIM(s.parent_access_code)) = UPPER(TRIM(p_access_code));

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'NISN atau Kode Akses Wali Murid tidak sesuai.');
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(m) ORDER BY m.updated_at DESC), '[]'::jsonb)
    INTO v_milestones
    FROM public.learning_milestones m
    WHERE m.student_id = v_student.id;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', c.id,
            'checkin_date', c.checkin_date,
            'completed_activity', c.completed_activity,
            'parent_note', c.parent_note,
            'teacher_reply', c.teacher_reply,
            'replied_at', c.replied_at,
            'created_at', c.created_at,
            'sender_role', COALESCE(c.sender_role, 'parent'),
            'teacher_nama', COALESCE(tc.nama_lengkap, '')
        ) ORDER BY COALESCE(c.created_at, c.checkin_date::timestamptz) DESC
    ), '[]'::jsonb)
    INTO v_checkins
    FROM public.parent_checkins c
    LEFT JOIN public.staff_accounts tc ON tc.id = c.teacher_id
    WHERE c.student_id = v_student.id;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', a.id,
            'mapel', a.mapel,
            'token_code', a.token_code,
            'cycle_id', COALESCE(a.cycle_id, t.cycle_id),
            'determined_level', COALESCE(a.determined_level::text, a.diagnosed_level::text, 'level_0'),
            'score_percentage', COALESCE(a.score_percentage, 0),
            'answers_detail', COALESCE(a.answers_audit, '[]'::jsonb),
            'cognitive_analysis', a.cognitive_analysis,
            'created_at', a.completed_at
        ) ORDER BY a.completed_at DESC
    ), '[]'::jsonb)
    INTO v_sessions
    FROM public.assessment_sessions a
    LEFT JOIN public.exam_tokens t ON UPPER(TRIM(t.token_code)) = UPPER(TRIM(COALESCE(a.token_code, '')))
    WHERE a.student_id = v_student.id;

    RETURN jsonb_build_object(
        'success', true,
        'student', row_to_json(v_student),
        'milestones', v_milestones,
        'checkins', v_checkins,
        'sessions', v_sessions
    );
END;
$$;


--
-- Name: parent_get_dashboard_secure(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_get_dashboard_secure(p_parent_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_student jsonb;
  v_milestones jsonb := '[]'::jsonb;
  v_checkins jsonb := '[]'::jsonb;
  v_sessions jsonb := '[]'::jsonb;
begin
  v_student_id := public.parent_session_student_id(p_parent_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi wali tidak valid atau telah berakhir.');
  end if;

  select jsonb_build_object(
    'id',s.id,'nisn',s.nisn,'nama_siswa',s.nama_siswa,'kelas',s.kelas,
    'active_level_bindo',coalesce(s.active_level_bindo,'level_0'::public.cognitive_level_enum),
    'active_level_mtk',coalesce(s.active_level_mtk,'level_0'::public.cognitive_level_enum),
    'active_level_bing',coalesce(s.active_level_bing,'level_0'::public.cognitive_level_enum),
    'streak_count',s.streak_count,'badges_json',s.badges_json,
    'nama_sekolah',sc.nama_sekolah,'jenjang',sc.jenjang
  ) into v_student
  from public.students s
  left join public.schools sc on sc.id=s.school_id
  where s.id=v_student_id;

  if v_student is null then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  select coalesce(jsonb_agg(row_to_json(m) order by m.updated_at desc),'[]'::jsonb)
    into v_milestones
  from public.learning_milestones m where m.student_id=v_student_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',c.id,'checkin_date',c.checkin_date,'completed_activity',c.completed_activity,
    'parent_note',c.parent_note,'teacher_reply',c.teacher_reply,'replied_at',c.replied_at,
    'created_at',c.created_at,'sender_role',coalesce(c.sender_role,'parent'),
    'teacher_nama',coalesce(tc.nama_lengkap,'')
  ) order by coalesce(c.created_at,c.checkin_date::timestamptz) desc),'[]'::jsonb)
    into v_checkins
  from public.parent_checkins c
  left join public.staff_accounts tc on tc.id=c.teacher_id
  where c.student_id=v_student_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',a.id,'mapel',a.mapel,'token_code',a.token_code,
    'cycle_id',coalesce(a.cycle_id,t.cycle_id),
    'determined_level',coalesce(a.determined_level::text,a.diagnosed_level::text,'level_0'),
    'score_percentage',coalesce(a.score_percentage,0),
    'answers_detail',coalesce(a.answers_audit,'[]'::jsonb),
    'cognitive_analysis',a.cognitive_analysis,'created_at',a.completed_at
  ) order by a.completed_at desc),'[]'::jsonb)
    into v_sessions
  from public.assessment_sessions a
  left join public.exam_tokens t on upper(trim(t.token_code))=upper(trim(coalesce(a.token_code,'')))
  where a.student_id=v_student_id;

  update public.parent_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_parent_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,'student',v_student,'milestones',v_milestones,'checkins',v_checkins,
    'sessions',v_sessions,'parent_session_token',p_parent_session_token
  );
end;
$$;


--
-- Name: parent_login_with_code(character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_login_with_code(p_access_code character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_school RECORD;
    v_milestones JSONB := '[]'::jsonb;
    v_checkins JSONB := '[]'::jsonb;
    v_sessions JSONB := '[]'::jsonb;
BEGIN
    SELECT st.*, sc.nama_sekolah
    INTO v_student
    FROM public.students st
    LEFT JOIN public.schools sc ON sc.id = st.school_id
    WHERE UPPER(TRIM(st.parent_access_code)) = UPPER(TRIM(p_access_code))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Kode Akses Wali tidak ditemukan. Periksa kembali kartu akses dari Guru.');
    END IF;

    IF v_student.school_id IS NOT NULL THEN
        SELECT id, nama_sekolah, npsn, jenjang INTO v_school
        FROM public.schools
        WHERE id = v_student.school_id;
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(m) ORDER BY m.updated_at DESC), '[]'::jsonb)
    INTO v_milestones
    FROM public.learning_milestones m
    WHERE m.student_id = v_student.id;

    SELECT COALESCE(jsonb_agg(row_to_json(c) ORDER BY c.created_at DESC), '[]'::jsonb)
    INTO v_checkins
    FROM public.parent_checkins c
    WHERE c.student_id = v_student.id;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', a.id,
            'mapel', a.mapel,
            'token_code', a.token_code,
            'determined_level', COALESCE(a.determined_level::text, a.diagnosed_level::text, 'level_0'),
            'score_percentage', COALESCE(a.score_percentage, 0),
            'answers_detail', COALESCE(a.answers_audit, '[]'::jsonb),
            'cognitive_analysis', a.cognitive_analysis,
            'created_at', a.completed_at
        ) ORDER BY a.completed_at DESC
    ), '[]'::jsonb)
    INTO v_sessions
    FROM public.assessment_sessions a
    WHERE a.student_id = v_student.id;

    RETURN jsonb_build_object(
        'success', true,
        'student', row_to_json(v_student),
        'schools', CASE WHEN v_school.id IS NOT NULL THEN row_to_json(v_school) ELSE NULL END,
        'milestones', v_milestones,
        'checkins', v_checkins,
        'sessions', v_sessions
    );
END;
$$;


--
-- Name: parent_login_with_code_secure(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_login_with_code_secure(p_nisn character varying, p_access_code character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_key bytea;
  v_attempts public.parent_login_attempts%rowtype;
  v_count integer;
  v_student_id uuid;
  v_token text;
  v_result jsonb;
begin
  if coalesce(trim(p_nisn),'')='' or coalesce(trim(p_access_code),'')='' then
    return jsonb_build_object('success',false,'message','NISN atau Kode Akses Wali tidak sesuai.');
  end if;

  v_key := extensions.digest(convert_to(lower(trim(p_nisn)),'UTF8'),'sha256');
  insert into public.parent_login_attempts(nisn_hash,attempt_count,window_started_at)
  values(v_key,0,now()) on conflict(nisn_hash) do nothing;

  select * into v_attempts
  from public.parent_login_attempts where nisn_hash=v_key for update;

  if v_attempts.locked_until is not null and v_attempts.locked_until>now() then
    return jsonb_build_object('success',false,'message','Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  end if;

  select s.id into v_student_id
  from public.students s
  join public.schools sc on sc.id=s.school_id
  where trim(s.nisn)=trim(p_nisn)
    and upper(trim(s.parent_access_code))=upper(trim(p_access_code))
    and coalesce(sc.is_active,true)=true
  limit 1;

  if v_student_id is null then
    v_count := case when v_attempts.window_started_at<now()-interval '15 minutes'
      then 1 else v_attempts.attempt_count+1 end;
    update public.parent_login_attempts
    set attempt_count=v_count,
        window_started_at=case when v_attempts.window_started_at<now()-interval '15 minutes' then now() else v_attempts.window_started_at end,
        locked_until=case when v_count>=5 then now()+interval '15 minutes' else null end,
        updated_at=now()
    where nisn_hash=v_key;
    return jsonb_build_object('success',false,'message','NISN atau Kode Akses Wali tidak sesuai.');
  end if;

  update public.parent_login_attempts
  set attempt_count=0,window_started_at=now(),locked_until=null,updated_at=now()
  where nisn_hash=v_key;

  v_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into public.parent_auth_sessions(student_id,token_hash,expires_at)
  values(v_student_id,extensions.digest(convert_to(v_token,'UTF8'),'sha256'),now()+interval '12 hours');

  v_result := public.parent_get_dashboard_secure(v_token);
  return v_result;
end;
$$;


--
-- Name: parent_revoke_session(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_revoke_session(p_parent_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  update public.parent_auth_sessions
  set revoked_at=now()
  where token_hash=extensions.digest(convert_to(coalesce(p_parent_session_token,''),'UTF8'),'sha256')
    and revoked_at is null;
  return jsonb_build_object('success',true);
end;
$$;


--
-- Name: parent_session_student_id(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_session_student_id(p_session_token text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_student_id uuid;
begin
  if coalesce(p_session_token,'')='' then return null; end if;
  select s.student_id into v_student_id
  from public.parent_auth_sessions s
  where s.token_hash=extensions.digest(convert_to(p_session_token,'UTF8'),'sha256')
    and s.revoked_at is null and s.expires_at>now()
  limit 1;
  return v_student_id;
end;
$$;


--
-- Name: parent_submit_checkin(character varying, character varying, uuid, character varying, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_submit_checkin(p_nisn character varying, p_access_code character varying, p_milestone_id uuid DEFAULT NULL::uuid, p_completed_activity character varying DEFAULT ''::character varying, p_parent_note text DEFAULT ''::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_milestone_id UUID;
    v_session_id UUID;
    v_checkin_id UUID;
    v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
BEGIN
    SELECT * INTO v_student
    FROM public.students
    WHERE TRIM(nisn) = TRIM(p_nisn)
      AND UPPER(TRIM(parent_access_code)) = UPPER(TRIM(p_access_code))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Verifikasi NISN atau Kode Akses Wali gagal.');
    END IF;

    IF NULLIF(TRIM(COALESCE(p_completed_activity, '')), '') IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Pilih atau tulis kegiatan pendampingan terlebih dahulu.');
    END IF;

    -- 1. Gunakan milestone yang dikirim jika valid milik murid
    IF p_milestone_id IS NOT NULL THEN
        SELECT id INTO v_milestone_id
        FROM public.learning_milestones
        WHERE id = p_milestone_id AND student_id = v_student.id
        LIMIT 1;
    END IF;

    -- 2. Jika belum ada, cari milestone terbaru milik murid
    IF v_milestone_id IS NULL THEN
        SELECT id INTO v_milestone_id
        FROM public.learning_milestones
        WHERE student_id = v_student.id
        ORDER BY updated_at DESC NULLS LAST
        LIMIT 1;
    END IF;

    -- 3. Jika murid belum pernah punya baris milestone (misal baru mengerjakan tes resmi / baru terdaftar),
    --    siapkan sesi & milestone awal otomatis agar check-in tetap tersimpan
    IF v_milestone_id IS NULL THEN
        SELECT id INTO v_session_id
        FROM public.assessment_sessions
        WHERE student_id = v_student.id
        ORDER BY completed_at DESC NULLS LAST
        LIMIT 1;

        IF v_session_id IS NULL THEN
            INSERT INTO public.assessment_sessions (
                student_id, mapel, diagnosed_level, determined_level, score_percentage
            ) VALUES (
                v_student.id, 'Bahasa Indonesia',
                COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
                COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
                0
            )
            RETURNING id INTO v_session_id;
        END IF;

        INSERT INTO public.learning_milestones (
            session_id, student_id, mapel, current_level, target_level,
            generated_module_json, home_action_guide_json
        ) VALUES (
            v_session_id, v_student.id, 'Bahasa Indonesia',
            COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
            COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
            '{}'::jsonb, '[]'::jsonb
        )
        RETURNING id INTO v_milestone_id;
    END IF;

    INSERT INTO public.parent_checkins (
        student_id, milestone_id, checkin_date, completed_activity, parent_note, sender_role
    ) VALUES (
        v_student.id, v_milestone_id, v_today, TRIM(p_completed_activity), NULLIF(TRIM(COALESCE(p_parent_note, '')), ''), 'parent'
    )
    RETURNING id INTO v_checkin_id;

    -- Tambah streak belajar harian murid
    UPDATE public.students
    SET streak_count = COALESCE(streak_count, 0) + 1,
        last_drill_date = v_today
    WHERE id = v_student.id;

    RETURN jsonb_build_object(
        'success', true,
        'checkin_id', v_checkin_id,
        'message', 'Catatan pendampingan 10 menit di rumah berhasil tersimpan dan terkirim ke Guru!'
    );
END;
$$;


--
-- Name: parent_submit_checkin_secure(text, uuid, character varying, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.parent_submit_checkin_secure(p_parent_session_token text, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_student record;
begin
  v_student_id := public.parent_session_student_id(p_parent_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi wali tidak valid atau telah berakhir.');
  end if;

  select nisn,parent_access_code into v_student
  from public.students where id=v_student_id;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  return public.parent_submit_checkin(
    v_student.nisn,v_student.parent_access_code,p_milestone_id,
    p_completed_activity,p_parent_note
  );
end;
$$;


--
-- Name: public_get_hero_announcements(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.public_get_hero_announcements() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_items JSONB := '[]'::jsonb;
BEGIN
    SELECT COALESCE(jsonb_agg(row_to_json(a) ORDER BY a.sort_order ASC, a.updated_at DESC), '[]'::jsonb)
    INTO v_items
    FROM public.hero_announcements a
    WHERE a.is_active = TRUE;

    RETURN jsonb_build_object('success', true, 'announcements', v_items);
END;
$$;


--
-- Name: public_get_school_practice_portal(character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.public_get_school_practice_portal(p_npsn character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school RECORD;
    v_schedules JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.is_active, TRUE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Portal Latihan Mandiri untuk NPSN ini belum diaktifkan oleh Admin.');
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(s) ORDER BY s.created_at DESC), '[]'::jsonb)
    INTO v_schedules
    FROM public.independent_practice_schedules s
    WHERE s.school_id = v_school.id
      AND s.is_active = TRUE
      AND CURRENT_DATE BETWEEN s.start_date AND s.end_date;

    RETURN jsonb_build_object(
        'success', true,
        'school', jsonb_build_object('id', v_school.id, 'npsn', v_school.npsn, 'nama_sekolah', v_school.nama_sekolah, 'jenjang', v_school.jenjang),
        'schedules', v_schedules
    );
END;
$$;


--
-- Name: set_default_student_password(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_default_student_password() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NEW.student_password IS NULL OR TRIM(NEW.student_password) = '' THEN
        NEW.student_password := TRIM(NEW.nisn);
    END IF;
    RETURN NEW;
END;
$$;


--
-- Name: staff_delete_question(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_delete_question(p_staff_id uuid, p_question_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    IF v_staff.role NOT IN ('super_admin', 'supervisor') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat menghapus butir soal.');
    END IF;

    UPDATE public.question_bank
    SET is_active = FALSE,
        is_official_exam = FALSE,
        is_drill_available = FALSE
    WHERE id = p_question_id;

    RETURN jsonb_build_object('success', true, 'message', 'Butir soal berhasil dinonaktifkan/dihapus dari Bank Soal.');
END;
$$;


--
-- Name: staff_delete_question_secure(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_delete_question_secure(p_session_token text, p_question_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_staff_id uuid;
begin
  v_staff_id:=public.staff_require_any_role_session(
    p_session_token,array['super_admin','supervisor']
  );
  return public.staff_delete_question(v_staff_id,p_question_id);
end;
$$;


--
-- Name: staff_get_governance_data(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_governance_data(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_auth->>'success')::boolean, false) = false THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;
  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  RETURN public.staff_get_governance_data(v_staff_id);
END;
$$;


--
-- Name: staff_get_governance_data(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_governance_data(p_staff_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_cycles JSONB := '[]'::jsonb;
    v_schedules JSONB := '[]'::jsonb;
    v_tokens JSONB := '[]'::jsonb;
    v_deleted_tokens INT := 0;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akun staf tidak ditemukan.');
    END IF;

    IF v_staff.role = 'super_admin' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', c.id,
                'supervisor_id', c.supervisor_id,
                'supervisor_nama', COALESCE(sp.nama_lengkap, 'Pengawas'),
                'cycle_name', c.cycle_name,
                'start_date', c.start_date,
                'end_date', c.end_date,
                'status', c.status,
                'notes', c.notes,
                'created_at', c.created_at
            ) ORDER BY CASE WHEN c.status = 'active' THEN 0 ELSE 1 END, c.created_at DESC
        ), '[]'::jsonb)
        INTO v_cycles
        FROM public.mapping_cycles c
        LEFT JOIN public.staff_accounts sp ON sp.id = c.supervisor_id
        WHERE COALESCE(c.status, 'active') <> 'archived';

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', s.id,
                'cycle_id', s.cycle_id,
                'cycle_name', COALESCE(mc.cycle_name, '-'),
                'school_id', s.school_id,
                'supervisor_id', sc.supervisor_id,
                'supervisor_nama', COALESCE(sp.nama_lengkap, '-'),
                'session_label', s.session_label,
                'exam_date', s.exam_date,
                'start_time', s.start_time,
                'end_time', s.end_time,
                'is_active', s.is_active,
                'mapel_list', COALESCE(s.mapel_list, '["Bahasa Indonesia","Matematika"]'::jsonb),
                'nama_sekolah', sc.nama_sekolah,
                'npsn', sc.npsn,
                'jenjang', sc.jenjang
            ) ORDER BY s.exam_date DESC, s.created_at DESC
        ), '[]'::jsonb)
        INTO v_schedules
        FROM public.school_exam_schedules s
        JOIN public.schools sc ON sc.id = s.school_id
        LEFT JOIN public.mapping_cycles mc ON mc.id = s.cycle_id
        LEFT JOIN public.staff_accounts sp ON sp.id = sc.supervisor_id;

    ELSIF v_staff.role = 'supervisor' THEN
        SELECT COALESCE(jsonb_agg(row_to_json(c) ORDER BY CASE WHEN c.status = 'active' THEN 0 ELSE 1 END, c.created_at DESC), '[]'::jsonb)
        INTO v_cycles
        FROM public.mapping_cycles c
        WHERE c.supervisor_id = v_staff.id
          AND COALESCE(c.status, 'active') <> 'archived';

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', s.id,
                'cycle_id', s.cycle_id,
                'school_id', s.school_id,
                'session_label', s.session_label,
                'exam_date', s.exam_date,
                'start_time', s.start_time,
                'end_time', s.end_time,
                'is_active', s.is_active,
                'mapel_list', COALESCE(s.mapel_list, '["Bahasa Indonesia","Matematika"]'::jsonb),
                'nama_sekolah', sc.nama_sekolah,
                'npsn', sc.npsn,
                'jenjang', sc.jenjang
            ) ORDER BY s.exam_date DESC, s.created_at DESC
        ), '[]'::jsonb)
        INTO v_schedules
        FROM public.school_exam_schedules s
        JOIN public.schools sc ON sc.id = s.school_id
        WHERE sc.supervisor_id = v_staff.id;

    ELSIF v_staff.role IN ('headmaster', 'teacher') AND v_staff.school_id IS NOT NULL THEN
        v_deleted_tokens := public.cleanup_out_of_schedule_exam_tokens(v_staff.school_id);

        SELECT COALESCE(jsonb_agg(row_to_json(c) ORDER BY CASE WHEN c.status = 'active' THEN 0 ELSE 1 END, c.created_at DESC), '[]'::jsonb)
        INTO v_cycles
        FROM public.mapping_cycles c
        JOIN public.schools sc ON sc.supervisor_id = c.supervisor_id
        WHERE sc.id = v_staff.school_id
          AND COALESCE(c.status, 'active') <> 'archived';

        SELECT COALESCE(jsonb_agg(row_to_json(s) ORDER BY s.exam_date DESC, s.created_at DESC), '[]'::jsonb)
        INTO v_schedules
        FROM public.school_exam_schedules s
        WHERE s.school_id = v_staff.school_id;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', t.id, 'token_code', t.token_code, 'token_label', t.token_label,
                'mapel_scope', t.mapel_scope, 'valid_from', t.valid_from, 'valid_until', t.valid_until,
                'is_open', t.is_open, 'cycle_id', t.cycle_id, 'schedule_id', t.schedule_id,
                'usage_count', (SELECT COUNT(*) FROM public.exam_token_usages u WHERE u.token_id = t.id)
            ) ORDER BY t.created_at DESC
        ), '[]'::jsonb)
        INTO v_tokens
        FROM public.exam_tokens t
        WHERE t.school_id = v_staff.school_id
          AND (v_staff.role = 'headmaster' OR t.teacher_id = v_staff.id);
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'cycles', v_cycles,
        'schedules', v_schedules,
        'tokens', v_tokens,
        'cleaned_tokens_count', v_deleted_tokens
    );
END;
$$;


--
-- Name: staff_get_hierarchy_data(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_hierarchy_data(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
  v_role text;
  v_data jsonb;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_auth->>'success')::boolean, false) = false THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;
  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  v_role := v_auth->'staff'->>'role';
  v_data := public.staff_get_hierarchy_data(v_staff_id);
  RETURN public.staff_sanitize_hierarchy_payload(v_data, v_role = 'super_admin');
END;
$$;


--
-- Name: staff_get_hierarchy_data(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_hierarchy_data(p_staff_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_supervisors JSONB := '[]'::jsonb;
    v_schools JSONB := '[]'::jsonb;
    v_teachers JSONB := '[]'::jsonb;
    v_students JSONB := '[]'::jsonb;
    v_checkins JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_staff
    FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akun staf tidak ditemukan.');
    END IF;

    IF v_staff.role = 'super_admin' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sp.id,
                'login_id', sp.login_id,
                'nama_lengkap', sp.nama_lengkap,
                'jabatan', sp.jabatan,
                'pin_code', sp.pin_code,
                'school_count', (SELECT COUNT(*) FROM public.schools sc WHERE sc.supervisor_id = sp.id),
                'report_count', (SELECT COUNT(*) FROM public.supervisor_reports sr WHERE sr.supervisor_id = sp.id)
            ) ORDER BY sp.nama_lengkap ASC
        ), '[]'::jsonb)
        INTO v_supervisors
        FROM public.staff_accounts sp
        WHERE sp.role = 'supervisor' AND sp.is_active = TRUE;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sc.id,
                'npsn', sc.npsn,
                'nama_sekolah', sc.nama_sekolah,
                'jenjang', sc.jenjang,
                'kecamatan', sc.kecamatan,
                'kabupaten', sc.kabupaten,
                'nama_kepsek', sc.nama_kepsek,
                'nip_kepsek', sc.nip_kepsek,
                'supervisor_id', sc.supervisor_id,
                'supervisor_nama', sp.nama_lengkap,
                'supervisor_nip', sp.login_id,
                'is_active', COALESCE(sc.is_active, TRUE),
                'curator_access_active', COALESCE(sc.curator_access_active, FALSE),
                'teacher_count', (SELECT COUNT(*) FROM public.staff_accounts tc WHERE tc.school_id = sc.id AND tc.role = 'teacher' AND tc.is_active = TRUE),
                'teachers', COALESCE((
                    SELECT jsonb_agg(jsonb_build_object(
                        'id', tc.id,
                        'login_id', tc.login_id,
                        'nama_lengkap', tc.nama_lengkap,
                        'kelas_binaan', tc.kelas_binaan,
                        'is_active', tc.is_active
                    ) ORDER BY tc.nama_lengkap)
                    FROM public.staff_accounts tc
                    WHERE tc.school_id = sc.id AND tc.role = 'teacher'
                ), '[]'::jsonb),
                'student_count', (SELECT COUNT(*) FROM public.students st WHERE st.school_id = sc.id),
                'assessed_count', (
                    SELECT COUNT(DISTINCT a.student_id)
                    FROM public.assessment_sessions a
                    JOIN public.students st ON st.id = a.student_id
                    WHERE st.school_id = sc.id
                ),
                'schedule_count', (SELECT COUNT(*) FROM public.school_exam_schedules ses WHERE ses.school_id = sc.id AND COALESCE(ses.is_active, TRUE) = TRUE),
                'draft_count', (SELECT COUNT(*) FROM public.curator_question_drafts d WHERE d.school_id = sc.id AND COALESCE(d.is_active, TRUE) = TRUE),
                'created_at', sc.created_at
            ) ORDER BY sp.nama_lengkap ASC NULLS LAST, sc.nama_sekolah ASC
        ), '[]'::jsonb)
        INTO v_schools
        FROM public.schools sc
        LEFT JOIN public.staff_accounts sp ON sp.id = sc.supervisor_id;
    END IF;

    IF v_staff.role = 'supervisor' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sc.id,
                'npsn', sc.npsn,
                'nama_sekolah', sc.nama_sekolah,
                'jenjang', sc.jenjang,
                'kecamatan', sc.kecamatan,
                'kabupaten', sc.kabupaten,
                'nama_kepsek', sc.nama_kepsek,
                'nip_kepsek', sc.nip_kepsek,
                'supervisor_id', sc.supervisor_id,
                'is_active', COALESCE(sc.is_active, TRUE),
                'curator_access_active', COALESCE(sc.curator_access_active, FALSE),
                'teacher_count', (SELECT COUNT(*) FROM public.staff_accounts tc WHERE tc.school_id = sc.id AND tc.role = 'teacher' AND tc.is_active = TRUE),
                'teachers', COALESCE((
                    SELECT jsonb_agg(jsonb_build_object(
                        'id', tc.id,
                        'login_id', tc.login_id,
                        'nama_lengkap', tc.nama_lengkap,
                        'kelas_binaan', tc.kelas_binaan,
                        'is_active', tc.is_active
                    ) ORDER BY tc.nama_lengkap)
                    FROM public.staff_accounts tc
                    WHERE tc.school_id = sc.id AND tc.role = 'teacher'
                ), '[]'::jsonb),
                'student_count', (SELECT COUNT(*) FROM public.students st WHERE st.school_id = sc.id),
                'created_at', sc.created_at
            ) ORDER BY sc.created_at DESC
        ), '[]'::jsonb)
        INTO v_schools
        FROM public.schools sc
        WHERE sc.supervisor_id = v_staff.id;
    END IF;

    IF v_staff.role = 'headmaster' AND v_staff.school_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(tc) ORDER BY tc.created_at DESC), '[]'::jsonb)
        INTO v_teachers FROM public.staff_accounts tc
        WHERE tc.school_id = v_staff.school_id AND tc.role = 'teacher';
    END IF;

    IF v_staff.role = 'teacher' AND v_staff.school_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(st) ORDER BY st.nama_siswa ASC), '[]'::jsonb)
        INTO v_students FROM public.students st
        WHERE st.school_id = v_staff.school_id
          AND (st.teacher_id = v_staff.id OR st.teacher_id IS NULL);

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', pc.id,
                'student_id', st.id,
                'checkin_date', pc.checkin_date,
                'completed_activity', pc.completed_activity,
                'parent_note', pc.parent_note,
                'teacher_reply', pc.teacher_reply,
                'replied_at', pc.replied_at,
                'created_at', pc.created_at,
                'sender_role', COALESCE(pc.sender_role, 'parent'),
                'nama_siswa', st.nama_siswa,
                'nisn', st.nisn,
                'kelas', st.kelas,
                'nama_orang_tua', st.nama_orang_tua,
                'teacher_nama', COALESCE(tc.nama_lengkap, '')
            ) ORDER BY COALESCE(pc.created_at, pc.checkin_date::timestamptz) DESC
        ), '[]'::jsonb)
        INTO v_checkins
        FROM public.parent_checkins pc
        JOIN public.students st ON st.id = pc.student_id
        LEFT JOIN public.staff_accounts tc ON tc.id = pc.teacher_id
        WHERE st.school_id = v_staff.school_id
          AND (st.teacher_id = v_staff.id OR st.teacher_id IS NULL);

    ELSIF v_staff.role = 'headmaster' AND v_staff.school_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(st) ORDER BY st.nama_siswa ASC), '[]'::jsonb)
        INTO v_students FROM public.students st
        WHERE st.school_id = v_staff.school_id;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', pc.id,
                'student_id', st.id,
                'checkin_date', pc.checkin_date,
                'completed_activity', pc.completed_activity,
                'parent_note', pc.parent_note,
                'teacher_reply', pc.teacher_reply,
                'replied_at', pc.replied_at,
                'created_at', pc.created_at,
                'sender_role', COALESCE(pc.sender_role, 'parent'),
                'nama_siswa', st.nama_siswa,
                'nisn', st.nisn,
                'kelas', st.kelas,
                'nama_orang_tua', st.nama_orang_tua,
                'teacher_nama', COALESCE(tc.nama_lengkap, '')
            ) ORDER BY COALESCE(pc.created_at, pc.checkin_date::timestamptz) DESC
        ), '[]'::jsonb)
        INTO v_checkins
        FROM public.parent_checkins pc
        JOIN public.students st ON st.id = pc.student_id
        LEFT JOIN public.staff_accounts tc ON tc.id = pc.teacher_id
        WHERE st.school_id = v_staff.school_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'supervisors', v_supervisors,
        'schools', v_schools,
        'teachers', v_teachers,
        'students', v_students,
        'checkins', v_checkins
    );
END;
$$;


--
-- Name: staff_get_live_exam_monitoring(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_live_exam_monitoring(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_staff public.staff_accounts%ROWTYPE;
  v_students jsonb := '[]'::jsonb;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid.');
  END IF;

  SELECT s.* INTO v_staff
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts s ON s.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now()
    AND ms.revoked_at IS NULL
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf berakhir. Silakan masuk kembali.');
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'student_id', st.id,
      'nisn', st.nisn,
      'nama_siswa', st.nama_siswa,
      'kelas', st.kelas,
      'school_id', st.school_id,
      'nama_sekolah', sc.nama_sekolah,
      'mapel', live.mapel,
      'last_seen_at', live.last_seen_at,
      'is_visible', live.is_visible,
      'status', CASE
        WHEN live.student_id IS NULL THEN 'belum_mulai'
        WHEN EXISTS (
          SELECT 1 FROM public.assessment_sessions a
          WHERE a.student_id = st.id
            AND LOWER(TRIM(a.mapel)) = LOWER(TRIM(live.mapel))
            AND UPPER(TRIM(COALESCE(a.token_code, ''))) = UPPER(TRIM(et.token_code))
        ) THEN 'selesai'
        WHEN live.last_seen_at >= now() - interval '90 seconds' THEN 'aktif'
        ELSE 'terputus'
      END
    ) ORDER BY sc.nama_sekolah, st.kelas, st.nama_siswa
  ), '[]'::jsonb)
  INTO v_students
  FROM public.students st
  JOIN public.schools sc ON sc.id = st.school_id
  LEFT JOIN LATERAL (
    SELECT p.student_id, p.token_id, p.mapel, p.last_seen_at, p.is_visible
    FROM public.student_exam_presence p
    WHERE p.student_id = st.id
    ORDER BY p.last_seen_at DESC
    LIMIT 1
  ) live ON true
  LEFT JOIN public.exam_tokens et ON et.id = live.token_id
  WHERE
    v_staff.role = 'super_admin'
    OR (v_staff.role = 'supervisor' AND sc.supervisor_id = v_staff.id)
    OR (v_staff.role = 'headmaster' AND st.school_id = v_staff.school_id)
    OR (
      v_staff.role = 'teacher'
      AND st.school_id = v_staff.school_id
      AND (st.teacher_id = v_staff.id OR st.teacher_id IS NULL OR st.kelas = v_staff.kelas_binaan)
    );

  RETURN jsonb_build_object('success', true, 'students', v_students, 'refreshed_at', now());
END;
$$;


--
-- Name: staff_get_monitoring_overview(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_monitoring_overview(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_staff_id uuid;
  v_result jsonb;
BEGIN
  SELECT ms.staff_id INTO v_staff_id
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts s ON s.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL AND s.is_active = true
  LIMIT 1;

  IF v_staff_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;

  v_result := public.staff_get_monitoring_overview(v_staff_id);
  IF COALESCE((v_result->>'success')::boolean, false) THEN
    SELECT jsonb_set(
      v_result,
      '{students}',
      COALESCE(jsonb_agg(item - 'parent_access_code'), '[]'::jsonb)
    ) INTO v_result
    FROM jsonb_array_elements(COALESCE(v_result->'students', '[]'::jsonb)) item;
  END IF;
  RETURN v_result;
END;
$$;


--
-- Name: staff_get_monitoring_overview(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_monitoring_overview(p_staff_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_schools JSONB := '[]'::jsonb;
    v_students JSONB := '[]'::jsonb;
    v_scope_info JSONB := '{}'::jsonb;
    v_active_cycle RECORD;
    v_active_schedule RECORD;
    v_legacy_fallback_count INT := 0;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akun staf tidak valid.');
    END IF;

    IF v_staff.role = 'super_admin' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sc.id,
                'npsn', sc.npsn,
                'nama_sekolah', sc.nama_sekolah,
                'jenjang', sc.jenjang,
                'kecamatan', sc.kecamatan,
                'supervisor_id', sc.supervisor_id,
                'supervisor_nama', COALESCE(sp.nama_lengkap, '-')
            ) ORDER BY sp.nama_lengkap ASC NULLS LAST, sc.nama_sekolah ASC
        ), '[]'::jsonb)
        INTO v_schools
        FROM public.schools sc
        LEFT JOIN public.staff_accounts sp ON sp.id = sc.supervisor_id;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', st.id,
                'nisn', st.nisn,
                'nama_siswa', st.nama_siswa,
                'kelas', st.kelas,
                'school_id', st.school_id,
                'nama_sekolah', sc.nama_sekolah,
                'npsn', sc.npsn,
                'jenjang', sc.jenjang,
                'supervisor_id', sc.supervisor_id,
                'supervisor_nama', COALESCE(sp.nama_lengkap, '-'),
                'active_level_bindo', COALESCE(st.active_level_bindo, 'level_0'),
                'active_level_mtk', COALESCE(st.active_level_mtk, 'level_0'),
                'active_level_bing', COALESCE(st.active_level_bing, 'level_0'),
                'nama_orang_tua', st.nama_orang_tua,
                'parent_access_code', st.parent_access_code,
                'drill_count', (SELECT COUNT(*) FROM public.student_drill_logs dl WHERE dl.student_id = st.id),
                'scoped_sessions_count', (
                    SELECT COUNT(*)
                    FROM public.assessment_sessions a
                    JOIN public.mapping_cycles mc ON mc.id = a.cycle_id
                    WHERE a.student_id = st.id
                      AND mc.status = 'active'
                      AND COALESCE(mc.status, 'active') <> 'archived'
                ),
                'scoped_avg_score', (
                    SELECT ROUND(AVG(a.score_percentage))::integer
                    FROM public.assessment_sessions a
                    JOIN public.mapping_cycles mc ON mc.id = a.cycle_id
                    WHERE a.student_id = st.id
                      AND mc.status = 'active'
                )
            ) ORDER BY sc.nama_sekolah ASC, st.kelas ASC, st.nama_siswa ASC
        ), '[]'::jsonb)
        INTO v_students
        FROM public.students st
        JOIN public.schools sc ON sc.id = st.school_id
        LEFT JOIN public.staff_accounts sp ON sp.id = sc.supervisor_id;

        v_scope_info := jsonb_build_object(
            'scope_mode', 'active_cycle',
            'scope_label', 'Siklus Aktif Lintas Pengawas',
            'active_cycles_count', (SELECT COUNT(*) FROM public.mapping_cycles WHERE status = 'active'),
            'active_cycle_names', COALESCE((
                SELECT STRING_AGG(mc.cycle_name || ' (' || COALESCE(sp.nama_lengkap, 'Pengawas') || ')', ', ')
                FROM public.mapping_cycles mc
                LEFT JOIN public.staff_accounts sp ON sp.id = mc.supervisor_id
                WHERE mc.status = 'active'
            ), 'Belum ada siklus aktif'),
            'scoped_sessions_total', (
                SELECT COUNT(*)
                FROM public.assessment_sessions a
                JOIN public.mapping_cycles mc ON mc.id = a.cycle_id
                WHERE mc.status = 'active'
            ),
            'has_legacy_fallback', false
        );

    ELSIF v_staff.role = 'supervisor' THEN
        SELECT * INTO v_active_cycle
        FROM public.mapping_cycles
        WHERE supervisor_id = v_staff.id AND status = 'active'
        ORDER BY created_at DESC
        LIMIT 1;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sc.id,
                'npsn', sc.npsn,
                'nama_sekolah', sc.nama_sekolah,
                'jenjang', sc.jenjang,
                'kecamatan', sc.kecamatan,
                'supervisor_id', sc.supervisor_id
            ) ORDER BY sc.nama_sekolah ASC
        ), '[]'::jsonb)
        INTO v_schools
        FROM public.schools sc
        WHERE sc.supervisor_id = v_staff.id;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', st.id,
                'nisn', st.nisn,
                'nama_siswa', st.nama_siswa,
                'kelas', st.kelas,
                'school_id', st.school_id,
                'nama_sekolah', sc.nama_sekolah,
                'npsn', sc.npsn,
                'jenjang', sc.jenjang,
                'active_level_bindo', COALESCE(st.active_level_bindo, 'level_0'),
                'active_level_mtk', COALESCE(st.active_level_mtk, 'level_0'),
                'active_level_bing', COALESCE(st.active_level_bing, 'level_0'),
                'nama_orang_tua', st.nama_orang_tua,
                'parent_access_code', st.parent_access_code,
                'drill_count', (SELECT COUNT(*) FROM public.student_drill_logs dl WHERE dl.student_id = st.id),
                'scoped_sessions_count', (
                    SELECT COUNT(*)
                    FROM public.assessment_sessions a
                    WHERE a.student_id = st.id
                      AND (v_active_cycle.id IS NOT NULL AND a.cycle_id = v_active_cycle.id)
                ),
                'scoped_avg_score', (
                    SELECT ROUND(AVG(a.score_percentage))::integer
                    FROM public.assessment_sessions a
                    WHERE a.student_id = st.id
                      AND (v_active_cycle.id IS NOT NULL AND a.cycle_id = v_active_cycle.id)
                )
            ) ORDER BY sc.nama_sekolah ASC, st.kelas ASC, st.nama_siswa ASC
        ), '[]'::jsonb)
        INTO v_students
        FROM public.students st
        JOIN public.schools sc ON sc.id = st.school_id
        WHERE sc.supervisor_id = v_staff.id;

        v_scope_info := jsonb_build_object(
            'scope_mode', 'active_cycle',
            'scope_label', CASE WHEN v_active_cycle.id IS NOT NULL THEN 'Siklus Aktif: ' || v_active_cycle.cycle_name ELSE 'Belum Ada Siklus Aktif' END,
            'active_cycle_id', v_active_cycle.id,
            'active_cycle_name', v_active_cycle.cycle_name,
            'start_date', v_active_cycle.start_date,
            'end_date', v_active_cycle.end_date,
            'scoped_sessions_total', CASE
                WHEN v_active_cycle.id IS NULL THEN 0
                ELSE (
                    SELECT COUNT(*)
                    FROM public.assessment_sessions a
                    JOIN public.students st ON st.id = a.student_id
                    JOIN public.schools sc ON sc.id = st.school_id
                    WHERE sc.supervisor_id = v_staff.id AND a.cycle_id = v_active_cycle.id
                )
            END,
            'has_legacy_fallback', false
        );

    ELSIF v_staff.role IN ('headmaster', 'teacher') AND v_staff.school_id IS NOT NULL THEN
        SELECT * INTO v_active_schedule
        FROM public.school_exam_schedules s
        WHERE s.school_id = v_staff.school_id
          AND COALESCE(s.is_active, TRUE) = TRUE
        ORDER BY s.exam_date DESC, s.created_at DESC
        LIMIT 1;

        IF NOT FOUND THEN
            SELECT * INTO v_active_schedule
            FROM public.school_exam_schedules s
            WHERE s.school_id = v_staff.school_id
            ORDER BY s.exam_date DESC, s.created_at DESC
            LIMIT 1;
        END IF;

        IF v_active_schedule.id IS NOT NULL THEN
            SELECT COUNT(*) INTO v_legacy_fallback_count
            FROM public.assessment_sessions a
            JOIN public.students st ON st.id = a.student_id
            WHERE st.school_id = v_staff.school_id
              AND a.schedule_id IS NULL
              AND (v_active_schedule.cycle_id IS NULL OR a.cycle_id = v_active_schedule.cycle_id);
        ELSE
            SELECT COUNT(*) INTO v_legacy_fallback_count
            FROM public.assessment_sessions a
            JOIN public.students st ON st.id = a.student_id
            WHERE st.school_id = v_staff.school_id;
        END IF;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sc.id,
                'npsn', sc.npsn,
                'nama_sekolah', sc.nama_sekolah,
                'jenjang', sc.jenjang,
                'kecamatan', sc.kecamatan
            )
        ), '[]'::jsonb)
        INTO v_schools
        FROM public.schools sc
        WHERE sc.id = v_staff.school_id;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', st.id,
                'nisn', st.nisn,
                'nama_siswa', st.nama_siswa,
                'kelas', st.kelas,
                'school_id', st.school_id,
                'nama_sekolah', sc.nama_sekolah,
                'npsn', sc.npsn,
                'jenjang', sc.jenjang,
                'active_level_bindo', COALESCE(st.active_level_bindo, 'level_0'),
                'active_level_mtk', COALESCE(st.active_level_mtk, 'level_0'),
                'active_level_bing', COALESCE(st.active_level_bing, 'level_0'),
                'nama_orang_tua', st.nama_orang_tua,
                'parent_access_code', st.parent_access_code,
                'drill_count', (SELECT COUNT(*) FROM public.student_drill_logs dl WHERE dl.student_id = st.id),
                'scoped_sessions_count', (
                    SELECT COUNT(*)
                    FROM public.assessment_sessions a
                    WHERE a.student_id = st.id
                      AND (
                          (v_active_schedule.id IS NOT NULL AND a.schedule_id = v_active_schedule.id)
                          OR (a.schedule_id IS NULL AND (v_active_schedule.id IS NULL OR v_active_schedule.cycle_id IS NULL OR a.cycle_id = v_active_schedule.cycle_id))
                      )
                ),
                'scoped_avg_score', (
                    SELECT ROUND(AVG(a.score_percentage))::integer
                    FROM public.assessment_sessions a
                    WHERE a.student_id = st.id
                      AND (
                          (v_active_schedule.id IS NOT NULL AND a.schedule_id = v_active_schedule.id)
                          OR (a.schedule_id IS NULL AND (v_active_schedule.id IS NULL OR v_active_schedule.cycle_id IS NULL OR a.cycle_id = v_active_schedule.cycle_id))
                      )
                )
            ) ORDER BY st.kelas ASC, st.nama_siswa ASC
        ), '[]'::jsonb)
        INTO v_students
        FROM public.students st
        JOIN public.schools sc ON sc.id = st.school_id
        WHERE st.school_id = v_staff.school_id
          AND (v_staff.role = 'headmaster' OR st.teacher_id = v_staff.id OR st.teacher_id IS NULL OR st.kelas = v_staff.kelas_binaan);

        v_scope_info := jsonb_build_object(
            'scope_mode', 'active_schedule',
            'scope_label', CASE
                WHEN v_active_schedule.id IS NOT NULL AND COALESCE(v_active_schedule.is_active, TRUE) = TRUE
                    THEN 'Jadwal Uji Aktif: ' || v_active_schedule.session_label
                WHEN v_active_schedule.id IS NOT NULL
                    THEN 'Jadwal Terakhir: ' || v_active_schedule.session_label
                ELSE 'Rekap Sesi Ujian Sekolah'
            END,
            'active_schedule_id', v_active_schedule.id,
            'active_schedule_label', v_active_schedule.session_label,
            'active_schedule_date', v_active_schedule.exam_date,
            'active_schedule_is_active', COALESCE(v_active_schedule.is_active, FALSE),
            'has_legacy_fallback', v_legacy_fallback_count > 0,
            'legacy_fallback_count', v_legacy_fallback_count
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'schools', v_schools,
        'students', v_students,
        'scope_info', v_scope_info
    );
END;
$$;


--
-- Name: staff_get_question_preview(text, text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_question_preview(p_session_token text, p_question_ids text[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_staff_id uuid;
BEGIN
  SELECT ms.staff_id INTO v_staff_id
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts s ON s.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL AND s.is_active = true
  LIMIT 1;

  IF v_staff_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;

  RETURN public.staff_get_question_preview(v_staff_id, p_question_ids);
END;
$$;


--
-- Name: staff_get_question_preview(uuid, text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_question_preview(p_staff_id uuid, p_question_ids text[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
DECLARE
    v_staff RECORD;
    v_uuid_ids uuid[];
    v_items JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    SELECT COALESCE(array_agg(DISTINCT id_str::uuid), ARRAY[]::uuid[])
    INTO v_uuid_ids
    FROM unnest(COALESCE(p_question_ids, ARRAY[]::text[])) AS id_str
    WHERE TRIM(id_str) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

    IF COALESCE(array_length(v_uuid_ids, 1), 0) = 0 THEN
        RETURN jsonb_build_object('success', true, 'questions', '[]'::jsonb);
    END IF;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', q.id,
            'mapel', q.mapel,
            'jenjang', COALESCE(q.jenjang, 'SEMUA'),
            'elemen', q.elemen,
            'sub_elemen', q.sub_elemen,
            'level_code', COALESCE(q.level_code, q.level, 'level_0'),
            'question_type', q.question_type::text,
            'competency_indicator', q.competency_indicator,
            'stimulus_type', COALESCE(q.stimulus_type::text, 'none'),
            'stimulus_data', COALESCE(q.stimulus_data, q.stimulus_content, q.stimulus_payload),
            'stimulus_content', COALESCE(q.stimulus_content, q.stimulus_data, q.stimulus_payload),
            'question_text', COALESCE(q.question_text, q.pertanyaan, ''),
            'options_json', COALESCE(q.options_json, q.opsi_kunci_json->'opsi', '[]'::jsonb),
            'correct_answer', COALESCE(q.correct_answer, q.opsi_kunci_json->'kunci', '0'::jsonb),
            'hint_text', COALESCE(q.hint_text, q.petunjuk_visual),
            'explanation_text', q.explanation_text
        )
    ), '[]'::jsonb)
    INTO v_items
    FROM public.question_bank q
    WHERE q.id = ANY(v_uuid_ids)
      AND (q.school_id IS NULL OR q.school_id = v_staff.school_id OR v_staff.role IN ('super_admin', 'supervisor'));

    RETURN jsonb_build_object('success', true, 'questions', v_items);
END;
$_$;


--
-- Name: staff_get_questions(uuid, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_questions(p_staff_id uuid, p_mapel character varying DEFAULT NULL::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_items JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(q) ORDER BY q.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM public.question_bank q
    WHERE (q.school_id IS NULL OR q.school_id = v_staff.school_id OR v_staff.role IN ('super_admin', 'supervisor'))
      AND (p_mapel IS NULL OR p_mapel = 'Semua' OR q.mapel = p_mapel);

    RETURN jsonb_build_object('success', true, 'questions', v_items);
END;
$$;


--
-- Name: staff_get_questions_v2(uuid, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_questions_v2(p_staff_id uuid, p_mapel character varying DEFAULT NULL::character varying, p_jenjang character varying DEFAULT NULL::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_items JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(q) ORDER BY q.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND (q.school_id IS NULL OR q.school_id = v_staff.school_id OR v_staff.role IN ('super_admin', 'supervisor'))
      AND (p_mapel IS NULL OR p_mapel = 'Semua' OR LOWER(TRIM(q.mapel)) = LOWER(TRIM(p_mapel)))
      AND (p_jenjang IS NULL OR UPPER(TRIM(p_jenjang)) = 'SEMUA' OR UPPER(TRIM(COALESCE(q.jenjang, 'SEMUA'))) IN ('SEMUA', UPPER(TRIM(p_jenjang))));

    RETURN jsonb_build_object('success', true, 'questions', v_items);
END;
$$;


--
-- Name: staff_get_questions_v2_secure(text, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_questions_v2_secure(p_session_token text, p_mapel character varying, p_jenjang character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_staff_id uuid;
begin
  v_staff_id:=public.staff_require_any_role_session(
    p_session_token,array['teacher','headmaster','supervisor','super_admin']
  );
  return public.staff_get_questions_v2(v_staff_id,p_mapel,p_jenjang);
end;
$$;


--
-- Name: staff_get_scoped_report(uuid, uuid, uuid, uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_scoped_report(p_staff_id uuid, p_cycle_id uuid DEFAULT NULL::uuid, p_supervisor_id uuid DEFAULT NULL::uuid, p_school_id uuid DEFAULT NULL::uuid, p_schedule_id uuid DEFAULT NULL::uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff public.staff_accounts%ROWTYPE;
    v_target_cycle public.mapping_cycles%ROWTYPE;
    v_target_schedule public.school_exam_schedules%ROWTYPE;
    v_school_rows JSONB := '[]'::jsonb;
    v_supervisor_rows JSONB := '[]'::jsonb;
    v_class_rows JSONB := '[]'::jsonb;
    v_meta JSONB := '{}'::jsonb;
    v_legacy_count INT := 0;
BEGIN
    SELECT * INTO v_staff
    FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akun staf tidak ditemukan.');
    END IF;

    IF v_staff.role = 'super_admin' THEN
        IF p_cycle_id IS NOT NULL THEN
            SELECT * INTO v_target_cycle
            FROM public.mapping_cycles
            WHERE id = p_cycle_id AND COALESCE(status, 'active') <> 'archived';
        END IF;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'supervisor_id', sp.id,
                'supervisor_nama', sp.nama_lengkap,
                'login_id', sp.login_id,
                'active_cycle_id', COALESCE(v_target_cycle.id, ac.id),
                'active_cycle_name', COALESCE(v_target_cycle.cycle_name, ac.cycle_name, 'Belum Ada Siklus Aktif'),
                'school_count', COALESCE(agg.school_count, 0),
                'student_count', COALESCE(agg.student_count, 0),
                'assessed_students', COALESCE(agg.assessed_students, 0),
                'sessions_count', COALESCE(agg.sessions_count, 0),
                'avg_score', agg.avg_score,
                'report_count', (
                    SELECT COUNT(*) FROM public.supervisor_reports sr
                    WHERE sr.supervisor_id = sp.id
                      AND (COALESCE(v_target_cycle.id, ac.id) IS NULL OR sr.cycle_id = COALESCE(v_target_cycle.id, ac.id))
                ),
                'levels', jsonb_build_object(
                    'intervensi', COALESCE(agg.lvl_intervensi, 0),
                    'level_0', COALESCE(agg.lvl_0, 0),
                    'level_1_2', COALESCE(agg.lvl_1_2, 0),
                    'cakap', COALESCE(agg.lvl_cakap, 0),
                    'mahir', COALESCE(agg.lvl_mahir, 0)
                )
            ) ORDER BY sp.nama_lengkap ASC
        ), '[]'::jsonb)
        INTO v_supervisor_rows
        FROM public.staff_accounts sp
        LEFT JOIN LATERAL (
            SELECT mc.id, mc.cycle_name
            FROM public.mapping_cycles mc
            WHERE mc.supervisor_id = sp.id AND COALESCE(mc.status, 'active') <> 'archived'
            ORDER BY CASE WHEN mc.status = 'active' THEN 0 ELSE 1 END, mc.created_at DESC
            LIMIT 1
        ) ac ON TRUE
        LEFT JOIN LATERAL (
            SELECT
                COUNT(DISTINCT sc.id) AS school_count,
                COUNT(DISTINCT st.id) AS student_count,
                COUNT(DISTINCT a.student_id) FILTER (
                    WHERE (v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id)
                       OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id))
                ) AS assessed_students,
                COUNT(a.id) FILTER (
                    WHERE (v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id)
                       OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id))
                ) AS sessions_count,
                ROUND(AVG(a.score_percentage) FILTER (
                    WHERE (v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id)
                       OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id))
                ))::int AS avg_score,
                COUNT(a.id) FILTER (
                    WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'intervensi'
                      AND ((v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id) OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id)))
                ) AS lvl_intervensi,
                COUNT(a.id) FILTER (
                    WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_0'
                      AND ((v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id) OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id)))
                ) AS lvl_0,
                COUNT(a.id) FILTER (
                    WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_1_2'
                      AND ((v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id) OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id)))
                ) AS lvl_1_2,
                COUNT(a.id) FILTER (
                    WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'cakap'
                      AND ((v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id) OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id)))
                ) AS lvl_cakap,
                COUNT(a.id) FILTER (
                    WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'mahir'
                      AND ((v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id) OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id)))
                ) AS lvl_mahir
            FROM public.schools sc
            LEFT JOIN public.students st ON st.school_id = sc.id
            LEFT JOIN public.assessment_sessions a ON a.student_id = st.id
            WHERE sc.supervisor_id = sp.id
        ) agg ON TRUE
        WHERE sp.role = 'supervisor' AND sp.is_active = TRUE
          AND (p_supervisor_id IS NULL OR sp.id = p_supervisor_id);

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'school_id', sc.id,
                'npsn', sc.npsn,
                'nama_sekolah', sc.nama_sekolah,
                'jenjang', sc.jenjang,
                'kecamatan', sc.kecamatan,
                'supervisor_id', sc.supervisor_id,
                'supervisor_nama', COALESCE(sp.nama_lengkap, '-'),
                'cycle_id', COALESCE(v_target_cycle.id, ac.id),
                'cycle_name', COALESCE(v_target_cycle.cycle_name, ac.cycle_name, 'Semua Sesi / Belum Ada Siklus'),
                'student_count', COALESCE(st_cnt.cnt, 0),
                'schedule_count', COALESCE(sch_cnt.cnt, 0),
                'assessed_students', COALESCE(ses.assessed_students, 0),
                'sessions_count', COALESCE(ses.sessions_count, 0),
                'avg_score', ses.avg_score,
                'bindo_count', COALESCE(ses.bindo_count, 0),
                'mtk_count', COALESCE(ses.mtk_count, 0),
                'bing_count', COALESCE(ses.bing_count, 0),
                'levels', jsonb_build_object(
                    'intervensi', COALESCE(ses.lvl_intervensi, 0),
                    'level_0', COALESCE(ses.lvl_0, 0),
                    'level_1_2', COALESCE(ses.lvl_1_2, 0),
                    'cakap', COALESCE(ses.lvl_cakap, 0),
                    'mahir', COALESCE(ses.lvl_mahir, 0)
                )
            ) ORDER BY sp.nama_lengkap ASC NULLS LAST, sc.nama_sekolah ASC
        ), '[]'::jsonb)
        INTO v_school_rows
        FROM public.schools sc
        LEFT JOIN public.staff_accounts sp ON sp.id = sc.supervisor_id
        LEFT JOIN LATERAL (
            SELECT mc.id, mc.cycle_name
            FROM public.mapping_cycles mc
            WHERE mc.supervisor_id = sc.supervisor_id AND COALESCE(mc.status, 'active') <> 'archived'
            ORDER BY CASE WHEN mc.status = 'active' THEN 0 ELSE 1 END, mc.created_at DESC
            LIMIT 1
        ) ac ON TRUE
        LEFT JOIN LATERAL (
            SELECT COUNT(*) AS cnt FROM public.students st WHERE st.school_id = sc.id
        ) st_cnt ON TRUE
        LEFT JOIN LATERAL (
            SELECT COUNT(*) AS cnt
            FROM public.school_exam_schedules s
            WHERE s.school_id = sc.id
              AND (COALESCE(v_target_cycle.id, ac.id) IS NULL OR s.cycle_id = COALESCE(v_target_cycle.id, ac.id))
        ) sch_cnt ON TRUE
        LEFT JOIN LATERAL (
            SELECT
                COUNT(DISTINCT a.student_id) AS assessed_students,
                COUNT(a.id) AS sessions_count,
                ROUND(AVG(a.score_percentage))::int AS avg_score,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%indonesia%' OR LOWER(a.mapel) = 'bindo') AS bindo_count,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%matematika%' OR LOWER(a.mapel) = 'mtk') AS mtk_count,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%inggris%' OR LOWER(a.mapel) = 'bing') AS bing_count,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'intervensi') AS lvl_intervensi,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_0') AS lvl_0,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_1_2') AS lvl_1_2,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'cakap') AS lvl_cakap,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'mahir') AS lvl_mahir
            FROM public.assessment_sessions a
            JOIN public.students st ON st.id = a.student_id
            WHERE st.school_id = sc.id
              AND (
                  (v_target_cycle.id IS NOT NULL AND a.cycle_id = v_target_cycle.id)
                  OR (v_target_cycle.id IS NULL AND (ac.id IS NULL OR a.cycle_id = ac.id))
              )
        ) ses ON TRUE
        WHERE (p_supervisor_id IS NULL OR sc.supervisor_id = p_supervisor_id)
          AND (p_school_id IS NULL OR sc.id = p_school_id);

        v_meta := jsonb_build_object(
            'role', 'super_admin',
            'cycle_id', v_target_cycle.id,
            'cycle_name', COALESCE(v_target_cycle.cycle_name, 'Siklus Aktif Masing-Masing Pengawas')
        );

        RETURN jsonb_build_object(
            'success', true,
            'meta', v_meta,
            'supervisor_summaries', v_supervisor_rows,
            'school_summaries', v_school_rows
        );

    ELSIF v_staff.role = 'supervisor' THEN
        IF p_cycle_id IS NOT NULL THEN
            SELECT * INTO v_target_cycle
            FROM public.mapping_cycles
            WHERE id = p_cycle_id AND supervisor_id = v_staff.id AND COALESCE(status, 'active') <> 'archived';
        END IF;
        IF v_target_cycle.id IS NULL THEN
            SELECT * INTO v_target_cycle
            FROM public.mapping_cycles
            WHERE supervisor_id = v_staff.id AND COALESCE(status, 'active') <> 'archived'
            ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, created_at DESC
            LIMIT 1;
        END IF;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'school_id', sc.id,
                'npsn', sc.npsn,
                'nama_sekolah', sc.nama_sekolah,
                'jenjang', sc.jenjang,
                'kecamatan', sc.kecamatan,
                'student_count', COALESCE(st_cnt.cnt, 0),
                'schedule_count', COALESCE(sch_cnt.cnt, 0),
                'assessed_students', COALESCE(ses.assessed_students, 0),
                'sessions_count', COALESCE(ses.sessions_count, 0),
                'avg_score', ses.avg_score,
                'bindo_count', COALESCE(ses.bindo_count, 0),
                'mtk_count', COALESCE(ses.mtk_count, 0),
                'bing_count', COALESCE(ses.bing_count, 0),
                'levels', jsonb_build_object(
                    'intervensi', COALESCE(ses.lvl_intervensi, 0),
                    'level_0', COALESCE(ses.lvl_0, 0),
                    'level_1_2', COALESCE(ses.lvl_1_2, 0),
                    'cakap', COALESCE(ses.lvl_cakap, 0),
                    'mahir', COALESCE(ses.lvl_mahir, 0)
                )
            ) ORDER BY sc.nama_sekolah ASC
        ), '[]'::jsonb)
        INTO v_school_rows
        FROM public.schools sc
        LEFT JOIN LATERAL (SELECT COUNT(*) AS cnt FROM public.students st WHERE st.school_id = sc.id) st_cnt ON TRUE
        LEFT JOIN LATERAL (
            SELECT COUNT(*) AS cnt FROM public.school_exam_schedules s
            WHERE s.school_id = sc.id AND (v_target_cycle.id IS NULL OR s.cycle_id = v_target_cycle.id)
        ) sch_cnt ON TRUE
        LEFT JOIN LATERAL (
            SELECT
                COUNT(DISTINCT a.student_id) AS assessed_students,
                COUNT(a.id) AS sessions_count,
                ROUND(AVG(a.score_percentage))::int AS avg_score,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%indonesia%' OR LOWER(a.mapel) = 'bindo') AS bindo_count,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%matematika%' OR LOWER(a.mapel) = 'mtk') AS mtk_count,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%inggris%' OR LOWER(a.mapel) = 'bing') AS bing_count,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'intervensi') AS lvl_intervensi,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_0') AS lvl_0,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_1_2') AS lvl_1_2,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'cakap') AS lvl_cakap,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'mahir') AS lvl_mahir
            FROM public.assessment_sessions a
            JOIN public.students st ON st.id = a.student_id
            WHERE st.school_id = sc.id
              AND (v_target_cycle.id IS NULL OR a.cycle_id = v_target_cycle.id)
        ) ses ON TRUE
        WHERE sc.supervisor_id = v_staff.id
          AND (p_school_id IS NULL OR sc.id = p_school_id);

        v_meta := jsonb_build_object(
            'role', 'supervisor',
            'cycle_id', v_target_cycle.id,
            'cycle_name', COALESCE(v_target_cycle.cycle_name, 'Belum Ada Siklus'),
            'start_date', v_target_cycle.start_date,
            'end_date', v_target_cycle.end_date,
            'status', v_target_cycle.status
        );

        RETURN jsonb_build_object(
            'success', true,
            'meta', v_meta,
            'school_summaries', v_school_rows
        );

    ELSIF v_staff.role IN ('headmaster', 'teacher') AND v_staff.school_id IS NOT NULL THEN
        IF p_schedule_id IS NOT NULL THEN
            SELECT * INTO v_target_schedule
            FROM public.school_exam_schedules
            WHERE id = p_schedule_id AND school_id = v_staff.school_id;
        END IF;
        IF v_target_schedule.id IS NULL THEN
            SELECT * INTO v_target_schedule
            FROM public.school_exam_schedules
            WHERE school_id = v_staff.school_id
            ORDER BY CASE WHEN COALESCE(is_active, TRUE) = TRUE THEN 0 ELSE 1 END, exam_date DESC, created_at DESC
            LIMIT 1;
        END IF;

        SELECT COUNT(*) INTO v_legacy_count
        FROM public.assessment_sessions a
        JOIN public.students st ON st.id = a.student_id
        WHERE st.school_id = v_staff.school_id
          AND a.schedule_id IS NULL
          AND (v_target_schedule.id IS NULL OR v_target_schedule.cycle_id IS NULL OR a.cycle_id = v_target_schedule.cycle_id);

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'kelas', c.kelas,
                'student_count', c.student_count,
                'assessed_students', COALESCE(ses.assessed_students, 0),
                'sessions_count', COALESCE(ses.sessions_count, 0),
                'exact_sessions_count', COALESCE(ses.exact_sessions_count, 0),
                'legacy_sessions_count', COALESCE(ses.legacy_sessions_count, 0),
                'avg_score', ses.avg_score,
                'bindo_count', COALESCE(ses.bindo_count, 0),
                'mtk_count', COALESCE(ses.mtk_count, 0),
                'bing_count', COALESCE(ses.bing_count, 0),
                'levels', jsonb_build_object(
                    'intervensi', COALESCE(ses.lvl_intervensi, 0),
                    'level_0', COALESCE(ses.lvl_0, 0),
                    'level_1_2', COALESCE(ses.lvl_1_2, 0),
                    'cakap', COALESCE(ses.lvl_cakap, 0),
                    'mahir', COALESCE(ses.lvl_mahir, 0)
                )
            ) ORDER BY c.kelas ASC
        ), '[]'::jsonb)
        INTO v_class_rows
        FROM (
            SELECT COALESCE(NULLIF(TRIM(st.kelas), ''), 'Tanpa Kelas') AS kelas, COUNT(*) AS student_count
            FROM public.students st
            WHERE st.school_id = v_staff.school_id
              AND (v_staff.role = 'headmaster' OR st.teacher_id = v_staff.id OR st.teacher_id IS NULL OR st.kelas = v_staff.kelas_binaan)
            GROUP BY 1
        ) c
        LEFT JOIN LATERAL (
            SELECT
                COUNT(DISTINCT a.student_id) AS assessed_students,
                COUNT(a.id) AS sessions_count,
                COUNT(a.id) FILTER (WHERE v_target_schedule.id IS NOT NULL AND a.schedule_id = v_target_schedule.id) AS exact_sessions_count,
                COUNT(a.id) FILTER (WHERE a.schedule_id IS NULL) AS legacy_sessions_count,
                ROUND(AVG(a.score_percentage))::int AS avg_score,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%indonesia%' OR LOWER(a.mapel) = 'bindo') AS bindo_count,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%matematika%' OR LOWER(a.mapel) = 'mtk') AS mtk_count,
                COUNT(a.id) FILTER (WHERE LOWER(a.mapel) LIKE '%inggris%' OR LOWER(a.mapel) = 'bing') AS bing_count,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'intervensi') AS lvl_intervensi,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_0') AS lvl_0,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'level_1_2') AS lvl_1_2,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'cakap') AS lvl_cakap,
                COUNT(a.id) FILTER (WHERE COALESCE(a.determined_level, a.diagnosed_level)::text = 'mahir') AS lvl_mahir
            FROM public.assessment_sessions a
            JOIN public.students st ON st.id = a.student_id
            WHERE st.school_id = v_staff.school_id
              AND COALESCE(NULLIF(TRIM(st.kelas), ''), 'Tanpa Kelas') = c.kelas
              AND (v_staff.role = 'headmaster' OR st.teacher_id = v_staff.id OR st.teacher_id IS NULL OR st.kelas = v_staff.kelas_binaan)
              AND (
                  (v_target_schedule.id IS NOT NULL AND a.schedule_id = v_target_schedule.id)
                  OR (a.schedule_id IS NULL AND (v_target_schedule.id IS NULL OR v_target_schedule.cycle_id IS NULL OR a.cycle_id = v_target_schedule.cycle_id))
              )
        ) ses ON TRUE;

        v_meta := jsonb_build_object(
            'role', v_staff.role,
            'schedule_id', v_target_schedule.id,
            'session_label', COALESCE(v_target_schedule.session_label, 'Rekap Sesi Ujian Sekolah'),
            'exam_date', v_target_schedule.exam_date,
            'cycle_id', v_target_schedule.cycle_id,
            'mapel_list', COALESCE(v_target_schedule.mapel_list, '[]'::jsonb),
            'is_active', COALESCE(v_target_schedule.is_active, FALSE),
            'legacy_fallback_count', v_legacy_count
        );

        RETURN jsonb_build_object(
            'success', true,
            'meta', v_meta,
            'class_summaries', v_class_rows
        );
    END IF;

    RETURN jsonb_build_object('success', true, 'meta', v_meta);
END;
$$;


--
-- Name: staff_get_student_diagnostic_report(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_student_diagnostic_report(p_session_token text, p_student_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_staff public.staff_accounts%ROWTYPE;
  v_student_school uuid;
  v_student_supervisor uuid;
  v_result jsonb;
  v_student jsonb;
BEGIN
  SELECT s.* INTO v_staff
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts s ON s.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now() AND ms.revoked_at IS NULL AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;

  SELECT st.school_id, sc.supervisor_id
  INTO v_student_school, v_student_supervisor
  FROM public.students st
  LEFT JOIN public.schools sc ON sc.id = st.school_id
  WHERE st.id = p_student_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
  END IF;

  IF NOT (
    v_staff.role = 'super_admin'
    OR (v_staff.role = 'supervisor' AND v_student_supervisor IS NOT DISTINCT FROM v_staff.id)
    OR (v_staff.role IN ('headmaster', 'teacher') AND v_student_school = v_staff.school_id)
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses laporan murid ditolak.');
  END IF;

  v_result := public.staff_get_student_diagnostic_report(v_staff.id, p_student_id);
  IF COALESCE((v_result->>'success')::boolean, false) THEN
    v_student := v_result->'student';
    v_result := jsonb_set(v_result, '{student}', jsonb_build_object(
      'id', v_student->'id',
      'nisn', v_student->'nisn',
      'nama_siswa', v_student->'nama_siswa',
      'kelas', v_student->'kelas',
      'school_id', v_student->'school_id',
      'nama_sekolah', v_student->'nama_sekolah',
      'npsn', v_student->'npsn',
      'active_level_bindo', v_student->'active_level_bindo',
      'active_level_mtk', v_student->'active_level_mtk',
      'active_level_bing', v_student->'active_level_bing',
      'nama_orang_tua', v_student->'nama_orang_tua'
    ));
  END IF;
  RETURN v_result;
END;
$$;


--
-- Name: staff_get_student_diagnostic_report(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_student_diagnostic_report(p_staff_id uuid, p_student_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_student RECORD;
    v_sessions JSONB := '[]'::jsonb;
    v_drill_stats JSONB := '{}'::jsonb;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    SELECT st.*, sc.nama_sekolah, sc.npsn, sc.supervisor_id
    INTO v_student
    FROM public.students st
    LEFT JOIN public.schools sc ON sc.id = st.school_id
    WHERE st.id = p_student_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
    END IF;

    IF v_staff.role = 'supervisor' AND v_student.supervisor_id <> v_staff.id THEN
        RETURN jsonb_build_object('success', false, 'message', 'Murid bukan dari sekolah binaan Anda.');
    ELSIF v_staff.role IN ('headmaster', 'teacher') AND v_student.school_id <> v_staff.school_id THEN
        RETURN jsonb_build_object('success', false, 'message', 'Murid bukan dari satuan pendidikan Anda.');
    END IF;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', a.id,
            'mapel', a.mapel,
            'token_code', a.token_code,
            'determined_level', COALESCE(a.determined_level::text, a.diagnosed_level::text, 'level_0'),
            'score_percentage', COALESCE(a.score_percentage, 0),
            'answers_detail', COALESCE(a.answers_audit, '[]'::jsonb),
            'cognitive_analysis', a.cognitive_analysis,
            'created_at', a.completed_at
        ) ORDER BY a.completed_at DESC
    ), '[]'::jsonb)
    INTO v_sessions
    FROM public.assessment_sessions a
    WHERE a.student_id = p_student_id;

    SELECT jsonb_build_object(
        'total_attempts', COUNT(*),
        'correct_attempts', COUNT(*) FILTER (WHERE is_correct = TRUE),
        'total_stars', COALESCE(SUM(stars_earned), 0)
    )
    INTO v_drill_stats
    FROM public.student_drill_logs
    WHERE student_id = p_student_id;

    RETURN jsonb_build_object(
        'success', true,
        'student', row_to_json(v_student),
        'sessions', v_sessions,
        'drill_stats', v_drill_stats
    );
END;
$$;


--
-- Name: staff_get_supervisor_reports(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_supervisor_reports(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_auth jsonb;
  v_staff_id uuid;
BEGIN
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  IF coalesce((v_auth->>'success')::boolean, false) = false THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid atau telah berakhir.');
  END IF;
  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  RETURN public.staff_get_supervisor_reports(v_staff_id);
END;
$$;


--
-- Name: staff_get_supervisor_reports(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_get_supervisor_reports(p_staff_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_reports JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts WHERE id = p_staff_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akun staf tidak valid.');
    END IF;

    IF v_staff.role = 'super_admin' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sr.id,
                'supervisor_id', sr.supervisor_id,
                'supervisor_nama', sp.nama_lengkap,
                'supervisor_nip', sp.login_id,
                'school_id', sr.school_id,
                'nama_sekolah', COALESCE(sc.nama_sekolah, 'Semua Sekolah Binaan'),
                'npsn', sc.npsn,
                'cycle_id', sr.cycle_id,
                'cycle_name', mc.cycle_name,
                'report_title', sr.report_title,
                'report_period', sr.report_period,
                'summary_findings', sr.summary_findings,
                'follow_up_plan', sr.follow_up_plan,
                'status', sr.status,
                'admin_feedback', sr.admin_feedback,
                'reviewed_at', sr.reviewed_at,
                'created_at', sr.created_at
            ) ORDER BY sr.created_at DESC
        ), '[]'::jsonb)
        INTO v_reports
        FROM public.supervisor_reports sr
        JOIN public.staff_accounts sp ON sp.id = sr.supervisor_id
        LEFT JOIN public.schools sc ON sc.id = sr.school_id
        LEFT JOIN public.mapping_cycles mc ON mc.id = sr.cycle_id;

    ELSIF v_staff.role = 'supervisor' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', sr.id,
                'supervisor_id', sr.supervisor_id,
                'school_id', sr.school_id,
                'nama_sekolah', COALESCE(sc.nama_sekolah, 'Semua Sekolah Binaan'),
                'npsn', sc.npsn,
                'cycle_id', sr.cycle_id,
                'cycle_name', mc.cycle_name,
                'report_title', sr.report_title,
                'report_period', sr.report_period,
                'summary_findings', sr.summary_findings,
                'follow_up_plan', sr.follow_up_plan,
                'status', sr.status,
                'admin_feedback', sr.admin_feedback,
                'reviewed_at', sr.reviewed_at,
                'created_at', sr.created_at
            ) ORDER BY sr.created_at DESC
        ), '[]'::jsonb)
        INTO v_reports
        FROM public.supervisor_reports sr
        LEFT JOIN public.schools sc ON sc.id = sr.school_id
        LEFT JOIN public.mapping_cycles mc ON mc.id = sr.cycle_id
        WHERE sr.supervisor_id = v_staff.id;
    END IF;

    RETURN jsonb_build_object('success', true, 'reports', v_reports);
END;
$$;


--
-- Name: staff_login(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_login(p_login_id character varying, p_pin character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_school_json JSONB := NULL;
BEGIN
    SELECT * INTO v_staff
    FROM public.staff_accounts
    WHERE TRIM(login_id) = TRIM(p_login_id)
      AND pin_code = TRIM(p_pin)
      AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'NIP / NPSN / NUPTK atau PIN salah.');
    END IF;

    IF v_staff.school_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.schools sc
        WHERE sc.id = v_staff.school_id AND COALESCE(sc.is_active, TRUE) = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
    END IF;

    IF v_staff.school_id IS NOT NULL THEN
        SELECT row_to_json(sc)::jsonb INTO v_school_json
        FROM public.schools sc
        WHERE sc.id = v_staff.school_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'staff', jsonb_build_object(
            'id', v_staff.id,
            'role', v_staff.role,
            'login_id', v_staff.login_id,
            'nama_lengkap', v_staff.nama_lengkap,
            'jabatan', v_staff.jabatan,
            'school_id', v_staff.school_id,
            'kelas_binaan', v_staff.kelas_binaan
        ),
        'school', v_school_json
    );
END;
$$;


--
-- Name: staff_login_with_pin(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_staff public.staff_accounts%rowtype;
  v_school jsonb := null;
  v_key bytea;
  v_attempts public.staff_login_attempts%rowtype;
  v_count integer;
  v_session_token text;
  v_expires_at timestamptz := now()+interval '12 hours';
begin
  if coalesce(trim(p_login_id),'')='' or coalesce(trim(p_pin),'')='' then
    return jsonb_build_object('success',false,'message','ID Login atau PIN tidak sesuai.');
  end if;

  v_key := extensions.digest(convert_to(lower(trim(p_login_id)),'UTF8'),'sha256');
  insert into public.staff_login_attempts(login_id_hash,attempt_count,window_started_at)
  values(v_key,0,now()) on conflict(login_id_hash) do nothing;

  select * into v_attempts
  from public.staff_login_attempts where login_id_hash=v_key for update;

  if v_attempts.locked_until is not null and v_attempts.locked_until>now() then
    return jsonb_build_object('success',false,'message','Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  end if;

  select * into v_staff
  from public.staff_accounts
  where trim(login_id)=trim(p_login_id)
    and trim(pin_code)=trim(p_pin)
    and is_active=true
  limit 1;

  if not found then
    v_count := case when v_attempts.window_started_at<now()-interval '15 minutes'
      then 1 else v_attempts.attempt_count+1 end;
    update public.staff_login_attempts
    set attempt_count=v_count,
        window_started_at=case when v_attempts.window_started_at<now()-interval '15 minutes' then now() else v_attempts.window_started_at end,
        locked_until=case when v_count>=5 then now()+interval '15 minutes' else null end,
        updated_at=now()
    where login_id_hash=v_key;
    return jsonb_build_object('success',false,'message','ID Login atau PIN tidak sesuai.');
  end if;

  if v_staff.school_id is not null then
    select jsonb_build_object(
      'id',sc.id,'npsn',sc.npsn,'nama_sekolah',sc.nama_sekolah,
      'jenjang',sc.jenjang,'kecamatan',sc.kecamatan,'kabupaten',sc.kabupaten,
      'nama_kepsek',sc.nama_kepsek,'supervisor_id',sc.supervisor_id,
      'is_active',sc.is_active,'curator_access_active',sc.curator_access_active
    ) into v_school
    from public.schools sc
    where sc.id=v_staff.school_id and coalesce(sc.is_active,true)=true;

    if v_school is null then
      return jsonb_build_object('success',false,'message','Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
    end if;
  end if;

  update public.staff_login_attempts
  set attempt_count=0,window_started_at=now(),locked_until=null,updated_at=now()
  where login_id_hash=v_key;

  delete from public.staff_monitoring_sessions
  where staff_id=v_staff.id and (expires_at<=now() or revoked_at is not null);

  v_session_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into public.staff_monitoring_sessions(staff_id,token_hash,expires_at)
  values(v_staff.id,extensions.digest(convert_to(v_session_token,'UTF8'),'sha256'),v_expires_at);

  return jsonb_build_object(
    'success',true,
    'staff',jsonb_build_object(
      'id',v_staff.id,'login_id',v_staff.login_id,'nama_lengkap',v_staff.nama_lengkap,
      'role',v_staff.role,'jabatan',v_staff.jabatan,'school_id',v_staff.school_id,
      'kelas_binaan',v_staff.kelas_binaan,'is_active',v_staff.is_active
    ),
    'school',v_school,'session_token',v_session_token,'session_expires_at',v_expires_at
  );
end;
$$;


--
-- Name: staff_require_any_role_session(text, text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_require_any_role_session(p_session_token text, p_allowed_roles text[]) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_session jsonb;
  v_staff_id uuid;
  v_role text;
begin
  v_session := public.staff_validate_monitoring_session(p_session_token);
  if coalesce((v_session->>'success')::boolean,false) is not true then
    raise exception 'Sesi staf tidak valid atau telah berakhir.';
  end if;
  v_staff_id := nullif(v_session->'staff'->>'id','')::uuid;
  v_role := lower(coalesce(v_session->'staff'->>'role',''));
  if v_staff_id is null or not (v_role = any(p_allowed_roles)) then
    raise exception 'Akses ditolak: peran staf tidak diizinkan.';
  end if;
  return v_staff_id;
end;
$$;


--
-- Name: staff_require_role_session(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_require_role_session(p_session_token text, p_expected_role text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_session jsonb;
  v_staff_id uuid;
  v_role text;
begin
  v_session := public.staff_validate_monitoring_session(p_session_token);
  if coalesce((v_session->>'success')::boolean,false) is not true then
    raise exception 'Sesi staf tidak valid atau telah berakhir.';
  end if;
  v_staff_id := nullif(v_session->'staff'->>'id','')::uuid;
  v_role := lower(coalesce(v_session->'staff'->>'role',''));
  if v_staff_id is null or v_role<>lower(trim(p_expected_role)) then
    raise exception 'Akses ditolak: peran staf tidak sesuai.';
  end if;
  return v_staff_id;
end;
$$;


--
-- Name: staff_revoke_monitoring_session(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_revoke_monitoring_session(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', true);
  END IF;
  UPDATE public.staff_monitoring_sessions
  SET revoked_at = now()
  WHERE token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND revoked_at IS NULL;
  RETURN jsonb_build_object('success', true);
END;
$$;


--
-- Name: staff_sanitize_hierarchy_payload(jsonb, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_sanitize_hierarchy_payload(p_value jsonb, p_keep_nip boolean DEFAULT false) RETURNS jsonb
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
DECLARE
  v_result jsonb;
  v_item record;
BEGIN
  IF p_value IS NULL THEN RETURN NULL; END IF;
  IF jsonb_typeof(p_value) = 'object' THEN
    v_result := '{}'::jsonb;
    FOR v_item IN SELECT key, value FROM jsonb_each(p_value)
    LOOP
      IF v_item.key IN ('pin_code', 'pin_kepsek', 'ks_password_hash', 'curator_password_changed_at') THEN CONTINUE; END IF;
      IF NOT p_keep_nip AND v_item.key IN ('nip_kepsek', 'nip_ks') THEN CONTINUE; END IF;
      v_result := v_result || jsonb_build_object(
        v_item.key,
        public.staff_sanitize_hierarchy_payload(v_item.value, p_keep_nip)
      );
    END LOOP;
    RETURN v_result;
  ELSIF jsonb_typeof(p_value) = 'array' THEN
    SELECT COALESCE(jsonb_agg(public.staff_sanitize_hierarchy_payload(value, p_keep_nip)), '[]'::jsonb)
    INTO v_result FROM jsonb_array_elements(p_value);
    RETURN v_result;
  END IF;
  RETURN p_value;
END;
$$;


--
-- Name: staff_upsert_question(uuid, uuid, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, boolean, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_upsert_question(p_staff_id uuid, p_question_id uuid DEFAULT NULL::uuid, p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying, p_level_code character varying DEFAULT 'level_0'::character varying, p_question_type character varying DEFAULT 'pg_tunggal'::character varying, p_competency_indicator text DEFAULT ''::text, p_stimulus_type character varying DEFAULT 'none'::character varying, p_stimulus_data jsonb DEFAULT NULL::jsonb, p_question_text text DEFAULT ''::text, p_options_json jsonb DEFAULT '[]'::jsonb, p_correct_answer jsonb DEFAULT '0'::jsonb, p_hint_text text DEFAULT ''::text, p_explanation_text text DEFAULT ''::text, p_is_official_exam boolean DEFAULT true, p_is_drill_available boolean DEFAULT true) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_mapped_stim VARCHAR;
    v_q_level public.question_level_enum;
    v_creator_user_id UUID;
    v_saved_id UUID;
    v_opsi_kunci JSONB;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    IF p_question_id IS NOT NULL AND v_staff.role NOT IN ('super_admin', 'supervisor') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat mengubah butir soal yang sudah ada.');
    END IF;

    SELECT user_id INTO v_creator_user_id
    FROM public.user_profiles
    WHERE user_id = v_staff.id
    LIMIT 1;

    v_mapped_stim := CASE
        WHEN p_stimulus_type = 'text' THEN 'teks'
        WHEN p_stimulus_type = 'table' THEN 'tabel_json'
        WHEN p_stimulus_type = 'chart' THEN 'chart_json'
        ELSE COALESCE(p_stimulus_type, 'none')
    END;

    v_q_level := CASE
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) IN ('intervensi', 'prasyarat') THEN 'prasyarat'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'level_0' THEN 'level_0'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'level_1_2' THEN 'level_1_2'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'cakap' THEN 'cakap'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'mahir' THEN 'mahir'::public.question_level_enum
        ELSE 'level_0'::public.question_level_enum
    END;

    v_opsi_kunci := jsonb_build_object(
        'opsi', COALESCE(p_options_json, '[]'::jsonb),
        'kunci', COALESCE(p_correct_answer, '0'::jsonb)
    );

    IF p_question_id IS NOT NULL THEN
        UPDATE public.question_bank
        SET mapel = p_mapel,
            level_code = p_level_code,
            level = p_level_code,
            cognitive_level = v_q_level,
            question_type = p_question_type::public.question_type_enum,
            competency_indicator = TRIM(p_competency_indicator),
            stimulus_type = v_mapped_stim::public.stimulus_type_enum,
            stimulus_data = p_stimulus_data,
            stimulus_content = p_stimulus_data,
            stimulus_payload = p_stimulus_data,
            question_text = TRIM(p_question_text),
            pertanyaan = TRIM(p_question_text),
            options_json = COALESCE(p_options_json, '[]'::jsonb),
            correct_answer = COALESCE(p_correct_answer, '0'::jsonb),
            opsi_kunci_json = v_opsi_kunci,
            hint_text = NULLIF(TRIM(p_hint_text), ''),
            petunjuk_visual = NULLIF(TRIM(p_hint_text), ''),
            explanation_text = NULLIF(TRIM(p_explanation_text), ''),
            is_official_exam = p_is_official_exam,
            is_drill_available = p_is_drill_available,
            is_active = TRUE
        WHERE id = p_question_id;

        RETURN jsonb_build_object('success', true, 'question_id', p_question_id, 'message', 'Butir soal berhasil diperbarui.');
    ELSE
        INSERT INTO public.question_bank (
            school_id, created_by, created_by_staff_id, mapel, level_code, level, cognitive_level,
            question_type, competency_indicator, stimulus_type, stimulus_data, stimulus_content, stimulus_payload,
            question_text, pertanyaan, options_json, correct_answer, opsi_kunci_json,
            hint_text, petunjuk_visual, explanation_text,
            is_official_exam, is_drill_available, is_active
        ) VALUES (
            v_staff.school_id, v_creator_user_id, v_staff.id, p_mapel, p_level_code, p_level_code, v_q_level,
            p_question_type::public.question_type_enum, TRIM(p_competency_indicator),
            v_mapped_stim::public.stimulus_type_enum, p_stimulus_data, p_stimulus_data, p_stimulus_data,
            TRIM(p_question_text), TRIM(p_question_text),
            COALESCE(p_options_json, '[]'::jsonb), COALESCE(p_correct_answer, '0'::jsonb), v_opsi_kunci,
            NULLIF(TRIM(p_hint_text), ''), NULLIF(TRIM(p_hint_text), ''), NULLIF(TRIM(p_explanation_text), ''),
            p_is_official_exam, p_is_drill_available, TRUE
        )
        RETURNING id INTO v_saved_id;

        RETURN jsonb_build_object('success', true, 'question_id', v_saved_id, 'message', 'Butir soal baru berhasil disimpan ke Bank Soal.');
    END IF;
END;
$$;


--
-- Name: staff_upsert_question_v2(uuid, uuid, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, boolean, boolean, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_upsert_question_v2(p_staff_id uuid, p_question_id uuid DEFAULT NULL::uuid, p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying, p_level_code character varying DEFAULT 'level_0'::character varying, p_question_type character varying DEFAULT 'pg_tunggal'::character varying, p_competency_indicator text DEFAULT ''::text, p_stimulus_type character varying DEFAULT 'none'::character varying, p_stimulus_data jsonb DEFAULT NULL::jsonb, p_question_text text DEFAULT ''::text, p_options_json jsonb DEFAULT '[]'::jsonb, p_correct_answer jsonb DEFAULT '0'::jsonb, p_hint_text text DEFAULT ''::text, p_explanation_text text DEFAULT ''::text, p_is_official_exam boolean DEFAULT true, p_is_drill_available boolean DEFAULT true, p_elemen character varying DEFAULT NULL::character varying, p_sub_elemen character varying DEFAULT NULL::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_mapped_stim VARCHAR;
    v_elemen VARCHAR;
    v_sub_elemen VARCHAR;
    v_q_level public.question_level_enum;
    v_creator_user_id UUID;
    v_saved_id UUID;
    v_opsi_kunci JSONB;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    IF p_question_id IS NOT NULL AND v_staff.role NOT IN ('super_admin', 'supervisor') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat mengubah butir soal yang sudah ada.');
    END IF;

    SELECT user_id INTO v_creator_user_id
    FROM public.user_profiles
    WHERE user_id = v_staff.id
    LIMIT 1;

    v_mapped_stim := CASE
        WHEN p_stimulus_type = 'text' THEN 'teks'
        WHEN p_stimulus_type = 'table' THEN 'tabel_json'
        WHEN p_stimulus_type = 'chart' THEN 'chart_json'
        ELSE COALESCE(p_stimulus_type, 'none')
    END;

    v_q_level := CASE
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) IN ('intervensi', 'prasyarat') THEN 'prasyarat'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'level_0' THEN 'level_0'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'level_1_2' THEN 'level_1_2'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'cakap' THEN 'cakap'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code, 'level_0'))) = 'mahir' THEN 'mahir'::public.question_level_enum
        ELSE 'level_0'::public.question_level_enum
    END;

    v_elemen := COALESCE(
        NULLIF(TRIM(COALESCE(p_elemen, '')), ''),
        CASE WHEN LOWER(TRIM(p_mapel)) LIKE '%matematika%' THEN 'Bilangan' ELSE 'Teks Informasi' END
    );
    v_sub_elemen := COALESCE(
        NULLIF(TRIM(COALESCE(p_sub_elemen, '')), ''),
        LEFT(COALESCE(NULLIF(TRIM(p_competency_indicator), ''), 'Kompetensi TKA'), 120)
    );
    v_opsi_kunci := jsonb_build_object(
        'opsi', COALESCE(p_options_json, '[]'::jsonb),
        'kunci', COALESCE(p_correct_answer, '0'::jsonb)
    );

    IF p_question_id IS NOT NULL THEN
        UPDATE public.question_bank
        SET mapel = p_mapel,
            elemen = v_elemen,
            sub_elemen = v_sub_elemen,
            level_code = p_level_code,
            level = p_level_code,
            cognitive_level = v_q_level,
            question_type = p_question_type::public.question_type_enum,
            competency_indicator = TRIM(p_competency_indicator),
            stimulus_type = v_mapped_stim::public.stimulus_type_enum,
            stimulus_data = p_stimulus_data,
            stimulus_content = p_stimulus_data,
            stimulus_payload = p_stimulus_data,
            question_text = TRIM(p_question_text),
            pertanyaan = TRIM(p_question_text),
            options_json = COALESCE(p_options_json, '[]'::jsonb),
            correct_answer = COALESCE(p_correct_answer, '0'::jsonb),
            opsi_kunci_json = v_opsi_kunci,
            hint_text = NULLIF(TRIM(p_hint_text), ''),
            petunjuk_visual = NULLIF(TRIM(p_hint_text), ''),
            explanation_text = NULLIF(TRIM(p_explanation_text), ''),
            is_official_exam = p_is_official_exam,
            is_drill_available = p_is_drill_available,
            is_active = TRUE
        WHERE id = p_question_id;

        RETURN jsonb_build_object('success', true, 'question_id', p_question_id, 'message', 'Butir soal berhasil diperbarui.');
    ELSE
        INSERT INTO public.question_bank (
            school_id, created_by, created_by_staff_id, mapel, elemen, sub_elemen,
            level_code, level, cognitive_level, question_type,
            competency_indicator, stimulus_type, stimulus_data, stimulus_content, stimulus_payload,
            question_text, pertanyaan, options_json, correct_answer, opsi_kunci_json,
            hint_text, petunjuk_visual, explanation_text,
            is_official_exam, is_drill_available, is_active
        ) VALUES (
            v_staff.school_id, v_creator_user_id, v_staff.id, p_mapel, v_elemen, v_sub_elemen,
            p_level_code, p_level_code, v_q_level, p_question_type::public.question_type_enum,
            TRIM(p_competency_indicator), v_mapped_stim::public.stimulus_type_enum, p_stimulus_data, p_stimulus_data, p_stimulus_data,
            TRIM(p_question_text), TRIM(p_question_text),
            COALESCE(p_options_json, '[]'::jsonb), COALESCE(p_correct_answer, '0'::jsonb), v_opsi_kunci,
            NULLIF(TRIM(p_hint_text), ''), NULLIF(TRIM(p_hint_text), ''), NULLIF(TRIM(p_explanation_text), ''),
            p_is_official_exam, p_is_drill_available, TRUE
        )
        RETURNING id INTO v_saved_id;

        RETURN jsonb_build_object('success', true, 'question_id', v_saved_id, 'message', 'Butir soal baru berhasil disimpan ke Bank Soal.');
    END IF;
END;
$$;


--
-- Name: staff_upsert_question_v3(uuid, uuid, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, boolean, boolean, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_upsert_question_v3(p_staff_id uuid, p_question_id uuid DEFAULT NULL::uuid, p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying, p_level_code character varying DEFAULT 'level_0'::character varying, p_question_type character varying DEFAULT 'pg_tunggal'::character varying, p_competency_indicator text DEFAULT ''::text, p_stimulus_type character varying DEFAULT 'none'::character varying, p_stimulus_data jsonb DEFAULT NULL::jsonb, p_question_text text DEFAULT ''::text, p_options_json jsonb DEFAULT '[]'::jsonb, p_correct_answer jsonb DEFAULT '0'::jsonb, p_hint_text text DEFAULT ''::text, p_explanation_text text DEFAULT ''::text, p_is_official_exam boolean DEFAULT true, p_is_drill_available boolean DEFAULT true, p_elemen character varying DEFAULT NULL::character varying, p_sub_elemen character varying DEFAULT NULL::character varying, p_jenjang character varying DEFAULT 'SEMUA'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_mapped_stim VARCHAR;
    v_elemen VARCHAR;
    v_sub_elemen VARCHAR;
    v_jenjang VARCHAR;
    v_q_level public.question_level_enum;
    v_creator_user_id UUID;
    v_saved_id UUID;
    v_opsi_kunci JSONB;
    v_clean_qtext TEXT;
    v_clean_comp TEXT;
    v_clean_hint TEXT;
    v_clean_exp TEXT;
    v_clean_options JSONB;
    v_clean_correct JSONB;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_staff_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun staf tidak valid.');
    END IF;

    IF p_question_id IS NOT NULL AND v_staff.role NOT IN ('super_admin', 'supervisor') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat mengubah butir soal yang sudah ada.');
    END IF;

    v_clean_qtext := TRIM(COALESCE(p_question_text::text, ''::text));
    IF v_clean_qtext = ''::text THEN
        RETURN jsonb_build_object('success', false, 'message', 'Teks pertanyaan wajib diisi.');
    END IF;

    v_clean_comp := TRIM(COALESCE(p_competency_indicator::text, ''::text));
    v_clean_hint := NULLIF(TRIM(COALESCE(p_hint_text::text, ''::text)), ''::text);
    v_clean_exp := NULLIF(TRIM(COALESCE(p_explanation_text::text, ''::text)), ''::text);
    v_clean_options := CASE
        WHEN p_options_json IS NOT NULL AND jsonb_typeof(p_options_json) = 'array' THEN p_options_json
        ELSE '[]'::jsonb
    END;
    v_clean_correct := COALESCE(p_correct_answer, '0'::jsonb);

    SELECT user_id INTO v_creator_user_id
    FROM public.user_profiles
    WHERE user_id = v_staff.id
    LIMIT 1;

    v_mapped_stim := CASE
        WHEN p_stimulus_type = 'text' THEN 'teks'
        WHEN p_stimulus_type = 'table' THEN 'tabel_json'
        WHEN p_stimulus_type = 'chart' THEN 'chart_json'
        ELSE COALESCE(NULLIF(TRIM(COALESCE(p_stimulus_type::text, ''::text)), ''::text), 'none')
    END;

    v_q_level := CASE
        WHEN LOWER(TRIM(COALESCE(p_level_code::text, 'level_0'))) IN ('intervensi', 'prasyarat') THEN 'prasyarat'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code::text, 'level_0'))) = 'level_0' THEN 'level_0'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code::text, 'level_0'))) = 'level_1_2' THEN 'level_1_2'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code::text, 'level_0'))) = 'cakap' THEN 'cakap'::public.question_level_enum
        WHEN LOWER(TRIM(COALESCE(p_level_code::text, 'level_0'))) = 'mahir' THEN 'mahir'::public.question_level_enum
        ELSE 'level_0'::public.question_level_enum
    END;

    v_elemen := COALESCE(
        NULLIF(TRIM(COALESCE(p_elemen::text, ''::text)), ''::text),
        CASE
            WHEN LOWER(TRIM(COALESCE(p_mapel::text, ''::text))) LIKE '%matematika%' THEN 'Bilangan'
            WHEN LOWER(TRIM(COALESCE(p_mapel::text, ''::text))) LIKE '%inggris%' THEN 'Reading Comprehension'
            ELSE 'Teks Informasi'
        END
    );
    v_sub_elemen := COALESCE(
        NULLIF(TRIM(COALESCE(p_sub_elemen::text, ''::text)), ''::text),
        LEFT(COALESCE(NULLIF(v_clean_comp, ''::text), 'Kompetensi TKA'), 120)
    );
    v_jenjang := UPPER(COALESCE(NULLIF(TRIM(COALESCE(p_jenjang::text, ''::text)), ''::text), 'SEMUA'));
    v_opsi_kunci := jsonb_build_object(
        'opsi', v_clean_options,
        'kunci', v_clean_correct
    );

    IF p_question_id IS NOT NULL THEN
        UPDATE public.question_bank
        SET mapel = COALESCE(NULLIF(TRIM(COALESCE(p_mapel::text, ''::text)), ''::text), mapel),
            jenjang = v_jenjang,
            elemen = v_elemen,
            sub_elemen = v_sub_elemen,
            level_code = COALESCE(NULLIF(TRIM(COALESCE(p_level_code::text, ''::text)), ''::text), 'level_0'),
            level = COALESCE(NULLIF(TRIM(COALESCE(p_level_code::text, ''::text)), ''::text), 'level_0'),
            cognitive_level = v_q_level,
            question_type = COALESCE(NULLIF(TRIM(COALESCE(p_question_type::text, ''::text)), ''::text), 'pg_tunggal')::public.question_type_enum,
            competency_indicator = v_clean_comp,
            stimulus_type = v_mapped_stim::public.stimulus_type_enum,
            stimulus_data = p_stimulus_data,
            stimulus_content = p_stimulus_data,
            stimulus_payload = p_stimulus_data,
            question_text = v_clean_qtext,
            pertanyaan = v_clean_qtext,
            options_json = v_clean_options,
            correct_answer = v_clean_correct,
            opsi_kunci_json = v_opsi_kunci,
            hint_text = v_clean_hint,
            petunjuk_visual = v_clean_hint,
            explanation_text = v_clean_exp,
            is_official_exam = COALESCE(p_is_official_exam, TRUE),
            is_drill_available = COALESCE(p_is_drill_available, TRUE),
            is_active = TRUE
        WHERE id = p_question_id;

        RETURN jsonb_build_object('success', true, 'question_id', p_question_id, 'message', 'Butir soal berhasil diperbarui.');
    ELSE
        INSERT INTO public.question_bank (
            school_id, created_by, created_by_staff_id, mapel, jenjang, elemen, sub_elemen,
            level_code, level, cognitive_level, question_type,
            competency_indicator, stimulus_type, stimulus_data, stimulus_content, stimulus_payload,
            question_text, pertanyaan, options_json, correct_answer, opsi_kunci_json,
            hint_text, petunjuk_visual, explanation_text,
            is_official_exam, is_drill_available, is_active
        ) VALUES (
            v_staff.school_id, v_creator_user_id, v_staff.id,
            COALESCE(NULLIF(TRIM(COALESCE(p_mapel::text, ''::text)), ''::text), 'Bahasa Indonesia'),
            v_jenjang, v_elemen, v_sub_elemen,
            COALESCE(NULLIF(TRIM(COALESCE(p_level_code::text, ''::text)), ''::text), 'level_0'),
            COALESCE(NULLIF(TRIM(COALESCE(p_level_code::text, ''::text)), ''::text), 'level_0'),
            v_q_level,
            COALESCE(NULLIF(TRIM(COALESCE(p_question_type::text, ''::text)), ''::text), 'pg_tunggal')::public.question_type_enum,
            v_clean_comp, v_mapped_stim::public.stimulus_type_enum, p_stimulus_data, p_stimulus_data, p_stimulus_data,
            v_clean_qtext, v_clean_qtext,
            v_clean_options, v_clean_correct, v_opsi_kunci,
            v_clean_hint, v_clean_hint, v_clean_exp,
            COALESCE(p_is_official_exam, TRUE), COALESCE(p_is_drill_available, TRUE), TRUE
        )
        RETURNING id INTO v_saved_id;

        RETURN jsonb_build_object('success', true, 'question_id', v_saved_id, 'message', 'Butir soal baru berhasil disimpan ke Bank Soal.');
    END IF;
END;
$$;


--
-- Name: staff_upsert_question_v3_secure(text, uuid, character varying, character varying, character varying, text, character varying, jsonb, text, jsonb, jsonb, text, text, boolean, boolean, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_upsert_question_v3_secure(p_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_staff_id uuid;
begin
  v_staff_id:=public.staff_require_any_role_session(
    p_session_token,array['teacher','headmaster','supervisor','super_admin']
  );
  return public.staff_upsert_question_v3(
    v_staff_id,p_question_id,p_mapel,p_level_code,p_question_type,p_competency_indicator,
    p_stimulus_type,p_stimulus_data,p_question_text,p_options_json,p_correct_answer,
    p_hint_text,p_explanation_text,p_is_official_exam,p_is_drill_available,
    p_elemen,p_sub_elemen,p_jenjang
  );
end;
$$;


--
-- Name: staff_validate_monitoring_session(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_validate_monitoring_session(p_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_staff public.staff_accounts%ROWTYPE;
  v_school jsonb := NULL;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf tidak valid.');
  END IF;

  SELECT s.* INTO v_staff
  FROM public.staff_monitoring_sessions ms
  JOIN public.staff_accounts s ON s.id = ms.staff_id
  WHERE ms.token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND ms.expires_at > now()
    AND ms.revoked_at IS NULL
    AND s.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi staf berakhir. Silakan masuk kembali.');
  END IF;

  IF v_staff.school_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', sc.id,
      'npsn', sc.npsn,
      'nama_sekolah', sc.nama_sekolah,
      'jenjang', sc.jenjang,
      'kecamatan', sc.kecamatan,
      'kabupaten', sc.kabupaten,
      'nama_kepsek', sc.nama_kepsek,
      'supervisor_id', sc.supervisor_id,
      'is_active', sc.is_active,
      'curator_access_active', sc.curator_access_active
    ) INTO v_school
    FROM public.schools sc WHERE sc.id = v_staff.school_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'staff', jsonb_build_object(
      'id', v_staff.id,
      'login_id', v_staff.login_id,
      'nama_lengkap', v_staff.nama_lengkap,
      'role', v_staff.role,
      'jabatan', v_staff.jabatan,
      'school_id', v_staff.school_id,
      'kelas_binaan', v_staff.kelas_binaan,
      'is_active', v_staff.is_active
    ),
    'school', v_school
  );
END;
$$;


--
-- Name: student_change_password(character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_change_password(p_nisn character varying, p_old_password character varying, p_new_password character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_result jsonb;
  v_student_id uuid;
begin
  v_result := public.student_change_password_legacy(p_nisn, p_old_password, p_new_password);
  if coalesce((v_result->>'success')::boolean, false) is true then
    select id into v_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
    update public.student_auth_sessions set revoked_at=now()
    where student_id=v_student_id and revoked_at is null;
    update public.student_exam_monitoring_sessions set revoked_at=now()
    where student_id=v_student_id and revoked_at is null;
  end if;
  return v_result;
end;
$$;


--
-- Name: student_change_password_legacy(character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_change_password_legacy(p_nisn character varying, p_old_password character varying, p_new_password character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare
  v_student public.students%rowtype;
  v_saved text;
  v_old text := trim(coalesce(p_old_password,''));
  v_new text := trim(coalesce(p_new_password,''));
begin
  select * into v_student
  from public.students where trim(nisn)=trim(p_nisn) limit 1 for update;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  v_saved := coalesce(nullif(trim(v_student.student_password),''),trim(v_student.nisn));
  if v_saved ~ '^\$2[aby]\$' then
    if extensions.crypt(v_old,v_saved) is distinct from v_saved then
      return jsonb_build_object('success',false,'message','Password lama tidak sesuai.');
    end if;
  elsif v_saved is distinct from v_old then
    return jsonb_build_object('success',false,'message','Password lama tidak sesuai.');
  end if;

  if length(v_new)<8 then
    return jsonb_build_object('success',false,'message','Password baru minimal 8 karakter.');
  end if;

  update public.students
  set student_password=extensions.crypt(v_new,extensions.gen_salt('bf',12)),
      must_change_password=false
  where id=v_student.id;

  return jsonb_build_object('success',true,'message','Password murid berhasil diperbarui.');
end;
$_$;


--
-- Name: student_complete_official_exam_legacy(character varying, character varying, character varying, character varying, integer, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_complete_official_exam_legacy(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_token RECORD;
    v_level_enum public.cognitive_level_enum;
    v_level_str TEXT;
    v_student_msg TEXT;
    v_teacher_detail TEXT;
    v_parent_detail TEXT;
    v_home_activity TEXT;
    v_group_name TEXT;
    v_domain_stats JSONB := '[]'::jsonb;
    v_level_stats JSONB := '[]'::jsonb;
    v_weak_domains TEXT := '';
    v_strong_domains TEXT := '';
    v_analysis JSONB;
BEGIN
    SELECT * INTO v_student
    FROM public.students
    WHERE TRIM(nisn) = TRIM(p_nisn)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
    END IF;

    SELECT * INTO v_token
    FROM public.exam_tokens
    WHERE UPPER(TRIM(token_code)) = UPPER(TRIM(p_token_code))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Kode token ujian tidak ditemukan.');
    END IF;

    -- Cegah submit ulang dalam 1 siklus yang sama (maksimal 1 kali per mapel per siklus)
    IF EXISTS (
        SELECT 1
        FROM public.assessment_sessions a
        LEFT JOIN public.exam_tokens t ON UPPER(TRIM(t.token_code)) = UPPER(TRIM(COALESCE(a.token_code, '')))
        WHERE a.student_id = v_student.id
          AND LOWER(TRIM(a.mapel)) = LOWER(TRIM(p_mapel))
          AND COALESCE(a.token_code, '') <> ''
          AND (
              (v_token.cycle_id IS NOT NULL AND COALESCE(a.cycle_id, t.cycle_id) = v_token.cycle_id)
              OR UPPER(TRIM(a.token_code)) = UPPER(TRIM(p_token_code))
          )
    ) OR EXISTS (
        SELECT 1
        FROM public.exam_token_usages u
        LEFT JOIN public.exam_tokens t ON t.id = u.token_id
        WHERE u.student_id = v_student.id
          AND LOWER(TRIM(u.mapel)) = LOWER(TRIM(p_mapel))
          AND (
              u.token_id = v_token.id
              OR (v_token.cycle_id IS NOT NULL AND t.cycle_id = v_token.cycle_id)
          )
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Hasil tes untuk mata uji ini pada siklus berjalan sudah tercatat (maksimal 1 kali per siklus).');
    END IF;

    BEGIN
        v_level_enum := LOWER(TRIM(p_final_level))::public.cognitive_level_enum;
    EXCEPTION WHEN OTHERS THEN
        v_level_enum := 'level_0'::public.cognitive_level_enum;
    END;

    v_level_str := v_level_enum::text;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'elemen', d.elemen,
        'benar', d.benar,
        'total', d.total,
        'persen', ROUND((d.benar::numeric / GREATEST(d.total, 1)) * 100)
    )), '[]'::jsonb)
    INTO v_domain_stats
    FROM (
        SELECT
            COALESCE(NULLIF(elem->>'elemen', ''), 'Umum') AS elemen,
            COUNT(*) FILTER (WHERE (elem->>'is_correct')::boolean = TRUE) AS benar,
            COUNT(*) AS total
        FROM jsonb_array_elements(COALESCE(p_answers_audit, '[]'::jsonb)) elem
        GROUP BY 1
    ) d;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'level_code', l.level_code,
        'benar', l.benar,
        'total', l.total
    )), '[]'::jsonb)
    INTO v_level_stats
    FROM (
        SELECT
            COALESCE(NULLIF(elem->>'level_code', ''), 'level_0') AS level_code,
            COUNT(*) FILTER (WHERE (elem->>'is_correct')::boolean = TRUE) AS benar,
            COUNT(*) AS total
        FROM jsonb_array_elements(COALESCE(p_answers_audit, '[]'::jsonb)) elem
        GROUP BY 1
    ) l;

    SELECT STRING_AGG(x->>'elemen', ', ')
    INTO v_strong_domains
    FROM jsonb_array_elements(v_domain_stats) x
    WHERE (x->>'persen')::int >= 70;

    SELECT STRING_AGG(x->>'elemen', ', ')
    INTO v_weak_domains
    FROM jsonb_array_elements(v_domain_stats) x
    WHERE (x->>'persen')::int < 60;

    IF v_level_str = 'intervensi' THEN
        v_group_name := 'Kelompok Fokus (Intervensi Intensif)';
        v_student_msg := 'Kamu sudah berusaha menyelesaikan tes dengan baik! Yuk, kita perkuat dulu konsep dasar pelan-pelan lewat latihan bintang di Menu Drill.';
        v_teacher_detail := format(
            'Kesiapan pada tahap Intervensi (Prasyarat Dasar, skor %s%%). Murid memerlukan penguatan fondasi konkret dan scaffolding bertahap sebelum masuk soal penalaran majemuk. Elemen yang perlu prioritas pendampingan: %s.',
            p_score_pct, COALESCE(NULLIF(v_weak_domains, ''), 'seluruh elemen dasar')
        );
        v_parent_detail := format(
            'Ananda %s saat ini berada pada tahap Pondasi Awal (Intervensi). Ananda masih membutuhkan bantuan contoh nyata/benda sehari-hari untuk memahami konsep dasar sebelum mengerjakan soal cerita panjang.',
            v_student.nama_siswa
        );
        v_home_activity := 'Dampingi ananda berlatih 10 menit setiap sore menggunakan benda nyata di rumah (membaca kosakata harian, menghitung uang kembalian, atau membaca jadwal jam dinding) lalu kerjakan 1 sesi Menu Drill bersama.';
    ELSIF v_level_str = 'level_0' THEN
        v_group_name := 'Kelompok Fokus (Penguatan Konsep Inti)';
        v_student_msg := 'Bagus! Kamu sudah memulai langkah yang baik. Mari berlatih memahami kata kunci bacaan dan berhitung bertahap di Menu Drill agar makin lancar!';
        v_teacher_detail := format(
            'Kesiapan pada Level 0 (Konsep Inti Dasar, skor %s%%). Murid dapat mengenali informasi tersurat namun belum konsisten mengaitkan informasi atau operasi bertahap. Fokus bimbingan: %s.',
            p_score_pct, COALESCE(NULLIF(v_weak_domains, ''), 'pemahaman inti')
        );
        v_parent_detail := format(
            'Ananda %s berada pada tahap Pemahaman Awal (Level 0). Ananda sudah mengenali dasar materi, namun masih perlu dibiasakan menjelaskan isi bacaan/gambar dengan bahasanya sendiri.',
            v_student.nama_siswa
        );
        v_home_activity := 'Ajak ananda membaca 1 paragraf berita anak atau cerita pendek selama 10 menit, lalu minta ananda menceritakan kembali 2 fakta penting dari bacaan tersebut.';
    ELSIF v_level_str = 'level_1_2' THEN
        v_group_name := 'Kelompok Terbimbing (Penguatan Inferensi & Data)';
        v_student_msg := 'Hebat! Kemampuan dasarmu sudah kuat. Terus latih cara menyimpulkan bacaan dan membaca tabel/grafik di Menu Drill supaya naik ke level Cakap!';
        v_teacher_detail := format(
            'Kesiapan pada Level 1-2 (Aplikasi & Inferensi Awal, skor %s%%). Murid mampu menghubungkan fakta eksplisit serta membaca tabel sederhana; perlu penguatan ketelitian soal PGK dan penalaran sebab-akibat pada elemen: %s.',
            p_score_pct, COALESCE(NULLIF(v_weak_domains, ''), 'inferensi & interpretasi data')
        );
        v_parent_detail := format(
            'Ananda %s berada pada tahap Berkembang (Level 1-2). Dasar literasi/numerasi sudah terbentuk dengan baik dan kini siap dilatih menarik kesimpulan sederhana dari tabel, jadwal, atau grafik.',
            v_student.nama_siswa
        );
        v_home_activity := 'Biasakan ananda membaca jadwal kegiatan, label kemasan, atau daftar harga saat di rumah selama 10 menit lalu tanyakan perbandingan atau kesimpulannya.';
    ELSIF v_level_str = 'cakap' THEN
        v_group_name := 'Kelompok Mandiri (Pengayaan Standar TKA)';
        v_student_msg := 'Keren! Kamu sudah masuk tahap Cakap dan siap menghadapi soal TKA! Pertahankan ketelitianmu agar segera menembus level Mahir.';
        v_teacher_detail := format(
            'Kesiapan pada Level Cakap (Standar TKA, skor %s%%). Murid konsisten menyelesaikan soal aplikasi multi-informasi dengan ketelitian tinggi. Penguatan lanjutan diarahkan ke soal evaluasi & pengecekan PGK kategori pada elemen: %s.',
            p_score_pct, COALESCE(NULLIF(v_weak_domains, ''), 'penalaran kompleks (HOTS)')
        );
        v_parent_detail := format(
            'Ananda %s berada pada tahap Cakap (Siap TKA). Kemampuan memahami bacaan, grafik, serta penyelesaian masalah multi-langkah sudah baik; fokus rumah cukup menjaga rutinitas belajar dan ketelitian.',
            v_student.nama_siswa
        );
        v_home_activity := 'Berikan 1 bacaan non-fiksi pendek atau soal tantangan harian selama 10 menit, lalu ajak ananda memeriksa kembali jawaban yang dipilihnya agar tidak terburu-buru.';
    ELSE
        v_group_name := 'Kelompok Mandiri (Akselerasi & Tutor Sebaya)';
        v_student_msg := 'Luar biasa! Kemampuan berpikir tinggimu sudah sangat matang (Mahir). Pertahankan ketelitianmu dan bantu temanmu saat berdiskusi!';
        v_teacher_detail := format(
            'Kesiapan pada Level Mahir (HOTS & Evaluasi Matang, skor %s%%). Murid unggul dalam sintesis, evaluasi logis, dan pemecahan masalah multi-variabel (elemen kuat: %s). Dapat dilibatkan dalam proyek pengayaan & tutor sebaya.',
            p_score_pct, COALESCE(NULLIF(v_strong_domains, ''), 'seluruh elemen')
        );
        v_parent_detail := format(
            'Ananda %s berada pada tahap Mahir (Sangat Matang). Ananda mampu mengevaluasi argumen, membandingkan beberapa sumber informasi, serta memecahkan masalah kompleks dengan sangat baik.',
            v_student.nama_siswa
        );
        v_home_activity := 'Dukung kemandirian ananda lewat buku bacaan pengayaan atau proyek tanya-jawab kritis bersama keluarga untuk mempertahankan ketelitian.';
    END IF;

    v_analysis := jsonb_build_object(
        'level_code', v_level_str,
        'score_percentage', COALESCE(p_score_pct, 0),
        'group_recommendation', v_group_name,
        'student_simple', v_student_msg,
        'teacher_detail', v_teacher_detail,
        'parent_detail', v_parent_detail,
        'home_activity', v_home_activity,
        'strong_domains', COALESCE(v_strong_domains, '-'),
        'weak_domains', COALESCE(v_weak_domains, '-'),
        'domain_breakdown', v_domain_stats,
        'level_breakdown', v_level_stats
    );

    INSERT INTO public.assessment_sessions (
        student_id,
        cycle_id,
        schedule_id,
        mapel,
        token_code,
        diagnosed_level,
        determined_level,
        score_percentage,
        answers_audit,
        cognitive_analysis,
        completed_at
    ) VALUES (
        v_student.id,
        v_token.cycle_id,
        v_token.schedule_id,
        p_mapel,
        UPPER(TRIM(p_token_code)),
        v_level_enum,
        v_level_enum,
        COALESCE(p_score_pct, 0),
        COALESCE(p_answers_audit, '[]'::jsonb),
        v_analysis,
        NOW()
    );

    IF LOWER(TRIM(p_mapel)) LIKE '%inggris%' OR LOWER(TRIM(p_mapel)) = 'bing' THEN
        UPDATE public.students
        SET active_level_bing = v_level_enum
        WHERE id = v_student.id;
    ELSIF LOWER(TRIM(p_mapel)) LIKE '%indonesia%' OR LOWER(TRIM(p_mapel)) = 'bindo' THEN
        UPDATE public.students
        SET active_level_bindo = v_level_enum
        WHERE id = v_student.id;
    ELSE
        UPDATE public.students
        SET active_level_mtk = v_level_enum
        WHERE id = v_student.id;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.exam_token_usages
        WHERE token_id = v_token.id
          AND student_id = v_student.id
          AND LOWER(TRIM(mapel)) = LOWER(TRIM(p_mapel))
    ) THEN
        INSERT INTO public.exam_token_usages (token_id, student_id, mapel)
        VALUES (v_token.id, v_student.id, p_mapel);

        UPDATE public.exam_tokens
        SET usage_count = COALESCE(usage_count, 0) + 1
        WHERE id = v_token.id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Hasil tes resmi dan analisis kognitif berhasil disimpan.',
        'determined_level', v_level_str,
        'cognitive_analysis', v_analysis
    );
END;
$$;


--
-- Name: student_complete_official_exam_secure(character varying, character varying, character varying, character varying, integer, jsonb, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
  v_token_check jsonb;
  v_item jsonb;
  v_user_answer jsonb;
  v_question record;
  v_verified_answers jsonb := '[]'::jsonb;
  v_is_correct boolean;
  v_expected jsonb;
  v_actual jsonb;
  v_total integer := 0;
  v_correct integer := 0;
  v_score integer := 0;
  v_counts bigint[];
  v_final_level varchar;
  v_result jsonb;
begin
  select id into v_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  select * into v_session
  from public.student_exam_monitoring_sessions s
  where s.student_id=v_student_id
    and lower(trim(s.mapel))=lower(trim(p_mapel))
    and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and s.revoked_at is null
    and s.expires_at>now()
  for update;
  if not found then
    return jsonb_build_object('success',false,'message','Sesi ujian tidak valid, kedaluwarsa, atau sudah digunakan.');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)), 0));

  v_token_check := public.student_verify_exam_token(p_nisn,p_token_code,p_mapel);
  if coalesce((v_token_check->>'success')::boolean,false) is not true
     or nullif(v_token_check->>'token_id','')::uuid is distinct from v_session.token_id then
    return jsonb_build_object('success',false,'message',coalesce(v_token_check->>'message','Token ujian tidak lagi valid.'));
  end if;

  if jsonb_typeof(p_answers_audit)<>'array' or jsonb_array_length(p_answers_audit)<>30 then
    return jsonb_build_object('success',false,'message','Audit jawaban tidak lengkap. Paket harus berisi tepat 30 butir.');
  end if;
  if (select count(distinct x.value->>'question_id') from jsonb_array_elements(p_answers_audit) x)<>30 then
    return jsonb_build_object('success',false,'message','Daftar soal ujian mengandung ID kosong atau duplikat.');
  end if;

  for v_item in select value from jsonb_array_elements(p_answers_audit)
  loop
    begin
      select q.id,q.mapel,q.jenjang,q.elemen,q.sub_elemen,q.level_code,q.question_type,
             q.competency_indicator,q.correct_answer,q.is_active,q.is_official_exam
      into v_question
      from public.question_bank q
      join public.students st on st.id=v_student_id
      left join public.schools sc on sc.id=st.school_id
      where q.id=(v_item->>'question_id')::uuid
        and q.is_active=true
        and coalesce(q.is_official_exam,true)=true
        and lower(trim(q.mapel))=lower(trim(p_mapel))
        and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(coalesce(sc.jenjang,'SD'))))
      limit 1;
    exception when invalid_text_representation then
      return jsonb_build_object('success',false,'message','ID soal pada audit tidak valid.');
    end;
    if not found then
      return jsonb_build_object('success',false,'message','Ada soal yang tidak termasuk bank soal resmi aktif untuk jenjang dan mata uji ini.');
    end if;

    v_user_answer := v_item->'user_answer';
    v_is_correct := false;
    if v_question.question_type::text='pg_tunggal' then
      v_is_correct := jsonb_typeof(v_user_answer)='number' and v_user_answer=v_question.correct_answer;
    elsif v_question.question_type::text='pgk_mcma' then
      if jsonb_typeof(v_user_answer)='array' and jsonb_typeof(v_question.correct_answer)='array' then
        select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
        into v_expected from jsonb_array_elements_text(v_question.correct_answer) e(x);
        select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
        into v_actual from jsonb_array_elements_text(v_user_answer) e(x);
        v_is_correct := v_expected=v_actual and jsonb_array_length(v_expected)>0;
      end if;
    elsif v_question.question_type::text='pgk_kategori' then
      if jsonb_typeof(v_user_answer) in ('array','object') and jsonb_typeof(v_question.correct_answer)='array' then
        select coalesce(bool_and(
          case
            when jsonb_typeof(v_user_answer)='array' then (v_user_answer -> ((e.ordinality-1)::integer))=e.value
            else (v_user_answer ->> (e.ordinality-1)::text)::boolean=(e.value #>> '{}')::boolean
          end
        ),false)
        into v_is_correct
        from jsonb_array_elements(v_question.correct_answer) with ordinality e(value,ordinality);
        if jsonb_typeof(v_user_answer)='array' then
          v_is_correct := v_is_correct and jsonb_array_length(v_user_answer)=jsonb_array_length(v_question.correct_answer);
        else
          v_is_correct := v_is_correct and (select count(*) from jsonb_object_keys(v_user_answer))=jsonb_array_length(v_question.correct_answer);
        end if;
      end if;
    end if;

    v_total := v_total+1;
    if v_is_correct then v_correct:=v_correct+1; end if;
    v_verified_answers := v_verified_answers || jsonb_build_array(jsonb_build_object(
      'no',v_total,
      'question_id',v_question.id,
      'elemen',coalesce(v_question.elemen,'Umum'),
      'sub_elemen',coalesce(v_question.sub_elemen,''),
      'level_code',coalesce(v_question.level_code,'level_0'),
      'question_type',v_question.question_type::text,
      'competency',coalesce(v_question.competency_indicator,''),
      'user_answer',v_user_answer,
      'is_correct',v_is_correct
    ));
  end loop;

  v_score := round((v_correct::numeric/greatest(v_total,1))*100);

  select array[
    count(*) filter(where x.value->>'level_code'='intervensi'),
    count(*) filter(where x.value->>'level_code'='level_0'),
    count(*) filter(where x.value->>'level_code'='level_1_2'),
    count(*) filter(where x.value->>'level_code'='cakap'),
    count(*) filter(where x.value->>'level_code'='mahir'),
    count(*) filter(where x.value->>'level_code'='intervensi' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='level_0' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='level_1_2' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='cakap' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='mahir' and (x.value->>'is_correct')::boolean)
  ] into v_counts from jsonb_array_elements(v_verified_answers) x;

  v_final_level := case
    when v_counts[1]>0 and v_counts[6]<ceil(v_counts[1]::numeric*0.5) then 'intervensi'
    when v_counts[2]>0 and v_counts[7]<ceil(v_counts[2]::numeric*0.5) then 'level_0'
    when v_counts[3]>0 and v_counts[8]<ceil(v_counts[3]::numeric*0.5) then 'level_1_2'
    when v_counts[4]>0 and v_counts[9]<ceil(v_counts[4]::numeric*0.5) then 'cakap'
    when v_counts[5]>0 and v_counts[10]>=ceil(v_counts[5]::numeric*0.5) and v_counts[10]>0 then 'mahir'
    else 'cakap'
  end;

  v_result := public.student_complete_official_exam_legacy(
    p_nisn,p_mapel,p_token_code,v_final_level,v_score,v_verified_answers
  );
  if coalesce((v_result->>'success')::boolean,false) is true then
    update public.student_exam_monitoring_sessions set revoked_at=now()
    where id=v_session.id;
    return v_result || jsonb_build_object(
      'verified_answers',v_verified_answers,
      'score_percentage',v_score,
      'determined_level',v_final_level
    );
  end if;
  return v_result;
end;
$$;


--
-- Name: student_exam_heartbeat(text, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_exam_heartbeat(p_session_token text, p_is_visible boolean DEFAULT true) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_session public.student_exam_monitoring_sessions%ROWTYPE;
BEGIN
  IF p_session_token IS NULL OR length(p_session_token) < 40 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi ujian tidak valid.');
  END IF;

  SELECT * INTO v_session
  FROM public.student_exam_monitoring_sessions
  WHERE token_hash = extensions.digest(convert_to(p_session_token, 'UTF8'), 'sha256')
    AND expires_at > now()
    AND revoked_at IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi ujian berakhir. Silakan verifikasi token kembali.');
  END IF;

  INSERT INTO public.student_exam_presence (student_id, token_id, mapel, last_seen_at, is_visible)
  VALUES (v_session.student_id, v_session.token_id, v_session.mapel, now(), COALESCE(p_is_visible, true))
  ON CONFLICT (student_id, token_id, mapel)
  DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at, is_visible = EXCLUDED.is_visible;

  RETURN jsonb_build_object('success', true, 'last_seen_at', now());
END;
$$;


--
-- Name: student_exam_heartbeat(character varying, character varying, character varying, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_exam_heartbeat(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_is_visible boolean DEFAULT true) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_student_id uuid;
  v_verification jsonb;
  v_token_id uuid;
BEGIN
  SELECT id INTO v_student_id
  FROM public.students
  WHERE TRIM(nisn) = TRIM(p_nisn)
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
  END IF;

  v_verification := public.student_verify_exam_token(p_nisn, p_token_code, p_mapel);
  IF COALESCE((v_verification->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('success', false, 'message', COALESCE(v_verification->>'message', 'Token ujian tidak valid.'));
  END IF;

  v_token_id := NULLIF(v_verification->>'token_id', '')::uuid;

  INSERT INTO public.student_exam_presence (student_id, token_id, mapel, last_seen_at, is_visible)
  VALUES (v_student_id, v_token_id, p_mapel, now(), COALESCE(p_is_visible, true))
  ON CONFLICT (student_id, token_id, mapel)
  DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at, is_visible = EXCLUDED.is_visible;

  RETURN jsonb_build_object('success', true, 'last_seen_at', now());
END;
$$;


--
-- Name: student_get_drill_questions_legacy(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_get_drill_questions_legacy(p_nisn character varying, p_mapel character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_school RECORD;
    v_jenjang VARCHAR := 'SD';
    v_target_level public.cognitive_level_enum;
    v_seed TEXT;
    v_questions JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_student
    FROM public.students
    WHERE TRIM(nisn) = TRIM(p_nisn)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
    END IF;

    SELECT * INTO v_school
    FROM public.schools
    WHERE id = v_student.school_id;

    IF FOUND AND v_school.jenjang IS NOT NULL THEN
        v_jenjang := v_school.jenjang;
    END IF;

    IF LOWER(TRIM(p_mapel)) LIKE '%inggris%' THEN
        v_target_level := COALESCE(v_student.active_level_bing, 'level_0'::public.cognitive_level_enum);
    ELSIF LOWER(TRIM(p_mapel)) LIKE '%indonesia%' THEN
        v_target_level := COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum);
    ELSE
        v_target_level := COALESCE(v_student.active_level_mtk, 'level_0'::public.cognitive_level_enum);
    END IF;

    v_seed := TRIM(p_nisn) || ':' || TO_CHAR(CLOCK_TIMESTAMP(), 'YYYYMMDDHH24MISSMS');

    WITH base_q AS (
        SELECT
            q.*,
            CASE
                WHEN q.stimulus_type::text = 'none' THEN 'solo:' || q.id::text
                ELSE 'ctx:' || md5(
                    COALESCE(q.stimulus_content->>'title', q.stimulus_data->>'title', '') || '|' ||
                    LEFT(COALESCE(q.stimulus_content->>'body', q.stimulus_data->>'body', q.stimulus_content->>'url', q.stimulus_data->>'url', q.id::text), 160)
                )
            END AS context_key
        FROM public.question_bank q
        WHERE q.is_active = TRUE
          AND COALESCE(q.is_drill_available, TRUE) = TRUE
          AND LOWER(TRIM(q.mapel)) = LOWER(TRIM(p_mapel))
          AND UPPER(TRIM(COALESCE(q.jenjang, 'SEMUA'))) IN ('SEMUA', UPPER(TRIM(v_jenjang)))
    ),
    primary_drill AS (
        SELECT * FROM base_q
        WHERE level_code::text = v_target_level::text
        ORDER BY md5(context_key || v_seed), created_at ASC, id ASC
        LIMIT 6
    ),
    adjacent_drill AS (
        SELECT * FROM base_q
        WHERE id NOT IN (SELECT id FROM primary_drill)
        ORDER BY md5(context_key || v_seed), created_at ASC, id ASC
        LIMIT GREATEST(0, 10 - (SELECT COUNT(*) FROM primary_drill))
    ),
    combined_10 AS (
        SELECT * FROM primary_drill
        UNION ALL
        SELECT * FROM adjacent_drill
    )
    SELECT COALESCE(
        jsonb_agg(
            row_to_json(c)
            ORDER BY md5(c.context_key || v_seed || ':grp'), c.created_at ASC, c.id ASC
        ),
        '[]'::jsonb
    )
    INTO v_questions
    FROM combined_10 c;

    RETURN jsonb_build_object(
        'success', true,
        'target_level', v_target_level::text,
        'jenjang', v_jenjang,
        'total_questions', jsonb_array_length(v_questions),
        'questions', v_questions
    );
END;
$$;


--
-- Name: student_get_drill_questions_secure(text, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_get_drill_questions_secure(p_student_session_token text, p_mapel character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_nisn varchar;
  v_result jsonb;
  v_clean_questions jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success', false, 'message', 'Sesi murid tidak valid atau telah berakhir.');
  end if;
  select nisn into v_nisn from public.students where id=v_student_id;
  v_result := public.student_get_drill_questions_legacy(v_nisn, p_mapel);
  if coalesce((v_result->>'success')::boolean, false) is not true then
    return v_result;
  end if;
  select coalesce(jsonb_agg(q.value - 'correct_answer' - 'opsi_kunci_json'), '[]'::jsonb)
  into v_clean_questions
  from jsonb_array_elements(coalesce(v_result->'questions','[]'::jsonb)) q(value);
  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;
  return v_result || jsonb_build_object('questions',v_clean_questions);
end;
$$;


--
-- Name: student_get_official_exam_questions_legacy(character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_get_official_exam_questions_legacy(p_nisn character varying, p_mapel character varying, p_token_code character varying DEFAULT ''::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_school RECORD;
    v_jenjang VARCHAR := 'SD';
    v_seed TEXT;
    v_questions JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_student
    FROM public.students
    WHERE TRIM(nisn) = TRIM(p_nisn)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
    END IF;

    SELECT * INTO v_school
    FROM public.schools
    WHERE id = v_student.school_id;

    IF FOUND AND v_school.jenjang IS NOT NULL THEN
        v_jenjang := v_school.jenjang;
    END IF;

    v_seed := TRIM(p_nisn) || ':' || UPPER(TRIM(COALESCE(p_token_code, 'TKA')));

    WITH base_q AS (
        SELECT
            q.*,
            CASE
                WHEN q.stimulus_type::text = 'none' THEN 'solo:' || q.id::text
                ELSE 'ctx:' || md5(
                    COALESCE(q.stimulus_content->>'title', q.stimulus_data->>'title', '') || '|' ||
                    LEFT(COALESCE(q.stimulus_content->>'body', q.stimulus_data->>'body', q.stimulus_content->>'url', q.stimulus_data->>'url', q.id::text), 160)
                )
            END AS context_key
        FROM public.question_bank q
        WHERE q.is_active = TRUE
          AND COALESCE(q.is_official_exam, TRUE) = TRUE
          AND LOWER(TRIM(q.mapel)) = LOWER(TRIM(p_mapel))
          AND UPPER(TRIM(COALESCE(q.jenjang, 'SEMUA'))) IN ('SEMUA', UPPER(TRIM(v_jenjang)))
    ),
    stratified_pool AS (
        (SELECT *, 1 AS tier_order FROM base_q WHERE level_code::text = 'intervensi' ORDER BY md5(context_key || v_seed), created_at ASC, id ASC LIMIT 6)
        UNION ALL
        (SELECT *, 2 AS tier_order FROM base_q WHERE level_code::text = 'level_0' ORDER BY md5(context_key || v_seed), created_at ASC, id ASC LIMIT 6)
        UNION ALL
        (SELECT *, 3 AS tier_order FROM base_q WHERE level_code::text = 'level_1_2' ORDER BY md5(context_key || v_seed), created_at ASC, id ASC LIMIT 6)
        UNION ALL
        (SELECT *, 4 AS tier_order FROM base_q WHERE level_code::text = 'cakap' ORDER BY md5(context_key || v_seed), created_at ASC, id ASC LIMIT 6)
        UNION ALL
        (SELECT *, 5 AS tier_order FROM base_q WHERE level_code::text = 'mahir' ORDER BY md5(context_key || v_seed), created_at ASC, id ASC LIMIT 6)
    ),
    topup_pool AS (
        SELECT b.*, 6 AS tier_order
        FROM base_q b
        WHERE b.id NOT IN (SELECT id FROM stratified_pool)
        ORDER BY md5(b.context_key || v_seed), b.created_at ASC, b.id ASC
        LIMIT GREATEST(0, 30 - (SELECT COUNT(*) FROM stratified_pool))
    ),
    final_30 AS (
        SELECT * FROM stratified_pool
        UNION ALL
        SELECT * FROM topup_pool
    )
    SELECT COALESCE(
        jsonb_agg(
            row_to_json(f)
            ORDER BY md5(f.context_key || v_seed || ':grp'), f.created_at ASC, f.id ASC
        ),
        '[]'::jsonb
    )
    INTO v_questions
    FROM final_30 f;

    RETURN jsonb_build_object(
        'success', true,
        'total_questions', jsonb_array_length(v_questions),
        'questions', v_questions
    );
END;
$$;


--
-- Name: student_get_official_exam_questions_secure(character varying, character varying, character varying, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_get_official_exam_questions_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_student_session_token text, p_exam_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_expected_student_id uuid;
  v_result jsonb;
  v_clean_questions jsonb;
  v_session_valid boolean;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  select id into v_expected_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_student_id is null or v_expected_student_id is null or v_student_id<>v_expected_student_id then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau tidak cocok.');
  end if;

  select exists(
    select 1
    from public.student_exam_monitoring_sessions s
    join public.exam_tokens t on t.id=s.token_id
    where s.student_id=v_student_id
      and lower(trim(s.mapel))=lower(trim(p_mapel))
      and upper(trim(t.token_code))=upper(trim(p_token_code))
      and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
      and s.revoked_at is null
      and s.expires_at>now()
  ) into v_session_valid;
  if not v_session_valid then
    return jsonb_build_object('success',false,'message','Sesi ujian tidak valid atau telah berakhir.');
  end if;

  v_result := public.student_get_official_exam_questions_legacy(p_nisn,p_mapel,p_token_code);
  if coalesce((v_result->>'success')::boolean,false) is not true then return v_result; end if;
  select coalesce(jsonb_agg(q.value - 'correct_answer' - 'opsi_kunci_json'),'[]'::jsonb)
  into v_clean_questions
  from jsonb_array_elements(coalesce(v_result->'questions','[]'::jsonb)) q(value);

  if jsonb_array_length(v_clean_questions)<>30 then
    return jsonb_build_object('success',false,'message','Paket ujian resmi belum memiliki 30 soal aktif yang valid. Hubungi Guru.');
  end if;
  return v_result || jsonb_build_object('questions',v_clean_questions);
end;
$$;


--
-- Name: student_get_practice_schedules(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_get_practice_schedules(p_npsn character varying, p_student_nisn character varying DEFAULT NULL::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school RECORD;
    v_schedules JSONB := '[]'::jsonb;
    v_attempts JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.is_active, TRUE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', false,
            'code', 'CURATOR_DISABLED',
            'message', 'Layanan Latihan Mandiri NPSN sekolah Anda belum diaktifkan oleh Admin Dinas.'
        );
    END IF;

    SELECT COALESCE(jsonb_agg(row_to_json(s) ORDER BY s.created_at DESC), '[]'::jsonb)
    INTO v_schedules
    FROM public.independent_practice_schedules s
    WHERE s.school_id = v_school.id
      AND s.is_active = TRUE
      AND CURRENT_DATE BETWEEN s.start_date AND s.end_date;

    IF NULLIF(TRIM(COALESCE(p_student_nisn, '')), '') IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(a) ORDER BY a.completed_at DESC), '[]'::jsonb)
        INTO v_attempts
        FROM (
            SELECT DISTINCT ON (schedule_id)
                id, schedule_id, student_nisn, student_name, mapel,
                total_questions, correct_count, score_percentage, completed_at
            FROM public.independent_practice_attempts
            WHERE school_id = v_school.id
              AND TRIM(student_nisn) = TRIM(p_student_nisn)
            ORDER BY schedule_id, completed_at DESC
        ) a;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'school', jsonb_build_object(
            'id', v_school.id,
            'npsn', v_school.npsn,
            'nama_sekolah', v_school.nama_sekolah,
            'jenjang', COALESCE(v_school.jenjang, 'SD')
        ),
        'schedules', v_schedules,
        'my_attempts', v_attempts
    );
END;
$$;


--
-- Name: student_get_practice_schedules_secure(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_get_practice_schedules_secure(p_student_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_school_id uuid;
  v_school record;
  v_schedules jsonb := '[]'::jsonb;
  v_attempts jsonb := '[]'::jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select sc.* into v_school
  from public.students st
  join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id;
  if not found then
    return jsonb_build_object('success',false,'message','Sekolah atau akun murid tidak aktif.');
  end if;
  if coalesce(v_school.is_active,true)=false then
    return jsonb_build_object('success',false,'message','Sekolah atau akun murid tidak aktif.');
  end if;

  v_school_id := v_school.id;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc),'[]'::jsonb)
    into v_schedules
  from public.independent_practice_schedules s
  where s.school_id=v_school_id and s.is_active=true
    and current_date between s.start_date and s.end_date;

  select coalesce(jsonb_agg(to_jsonb(a) order by a.completed_at desc),'[]'::jsonb)
    into v_attempts
  from (
    select distinct on (schedule_id)
      id,schedule_id,student_nisn,student_name,mapel,total_questions,
      correct_count,score_percentage,completed_at
    from public.independent_practice_attempts
    where school_id=v_school_id and student_id=v_student_id
    order by schedule_id,completed_at desc
  ) a;

  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,
    'school',jsonb_build_object('id',v_school.id,'npsn',v_school.npsn,
      'nama_sekolah',v_school.nama_sekolah,'jenjang',coalesce(v_school.jenjang,'SD')),
    'schedules',v_schedules,'my_attempts',v_attempts
  );
end;
$$;


--
-- Name: student_get_profile_secure(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_get_profile_secure(p_student_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_student public.students%rowtype;
  v_school public.schools%rowtype;
  v_sessions jsonb := '[]'::jsonb;
  v_drill_summary jsonb := '{}'::jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select * into v_student from public.students where id=v_student_id;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  select * into v_school from public.schools where id=v_student.school_id;
  if not found or coalesce(v_school.is_active,true)=false then
    return jsonb_build_object('success',false,'message','Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',a.id,'mapel',a.mapel,'token_code',a.token_code,'schedule_id',t.schedule_id,
    'determined_level',coalesce(a.determined_level::text,a.diagnosed_level::text,'level_0'),
    'score_percentage',coalesce(a.score_percentage,0),
    'answers_detail',coalesce(a.answers_audit,'[]'::jsonb),
    'cognitive_analysis',a.cognitive_analysis,'created_at',a.completed_at
  ) order by a.completed_at desc),'[]'::jsonb)
  into v_sessions
  from public.assessment_sessions a
  left join public.exam_tokens t on upper(trim(t.token_code))=upper(trim(coalesce(a.token_code,'')))
  where a.student_id=v_student.id;

  select jsonb_build_object(
    'total_attempts',count(*),
    'correct_attempts',count(*) filter(where is_correct=true),
    'total_stars',coalesce(sum(stars_earned),0)
  ) into v_drill_summary
  from public.student_drill_logs where student_id=v_student.id;

  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,
    'student',to_jsonb(v_student)-'student_password',
    'school',to_jsonb(v_school),
    'sessions',v_sessions,
    'drill_summary',v_drill_summary,
    'must_change_password',coalesce(v_student.must_change_password,false)
  );
end;
$$;


--
-- Name: student_login_and_profile(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_login_and_profile(p_nisn character varying, p_password character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_result jsonb;
  v_student_id uuid;
  v_token text;
  v_expires timestamptz := now()+interval '12 hours';
  v_key bytea;
  v_attempts public.student_login_attempts%rowtype;
  v_count integer;
  v_must_change boolean;
begin
  if coalesce(trim(p_nisn),'')='' or coalesce(trim(p_password),'')='' then
    return jsonb_build_object('success',false,'message','NISN atau password murid tidak sesuai.');
  end if;

  v_key := extensions.digest(convert_to(lower(trim(p_nisn)),'UTF8'),'sha256');
  insert into public.student_login_attempts(nisn_hash,attempt_count,window_started_at)
  values(v_key,0,now()) on conflict(nisn_hash) do nothing;

  select * into v_attempts
  from public.student_login_attempts where nisn_hash=v_key for update;

  if v_attempts.locked_until is not null and v_attempts.locked_until>now() then
    return jsonb_build_object('success',false,'message','Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  end if;

  v_result := public.student_login_and_profile_legacy(p_nisn,p_password);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    v_count := case when v_attempts.window_started_at<now()-interval '15 minutes'
      then 1 else v_attempts.attempt_count+1 end;
    update public.student_login_attempts
    set attempt_count=v_count,
        window_started_at=case when v_attempts.window_started_at<now()-interval '15 minutes' then now() else v_attempts.window_started_at end,
        locked_until=case when v_count>=5 then now()+interval '15 minutes' else null end,
        updated_at=now()
    where nisn_hash=v_key;
    return v_result;
  end if;

  update public.student_login_attempts
  set attempt_count=0,window_started_at=now(),locked_until=null,updated_at=now()
  where nisn_hash=v_key;

  select id,must_change_password into v_student_id,v_must_change
  from public.students where trim(nisn)=trim(p_nisn) limit 1;

  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak dapat dibuat.');
  end if;

  v_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into public.student_auth_sessions(student_id,token_hash,expires_at)
  values(v_student_id,extensions.digest(convert_to(v_token,'UTF8'),'sha256'),v_expires);

  return v_result || jsonb_build_object(
    'student',(v_result->'student')-'student_password',
    'student_session_token',v_token,
    'student_session_expires_at',v_expires,
    'must_change_password',coalesce(v_must_change,false)
  );
end;
$$;


--
-- Name: student_login_and_profile_legacy(character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_login_and_profile_legacy(p_nisn character varying, p_password character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare
  v_student public.students%rowtype;
  v_school record;
  v_sessions jsonb := '[]'::jsonb;
  v_drill_summary jsonb := '{}'::jsonb;
  v_candidate text := trim(coalesce(p_password,''));
  v_saved text;
begin
  select * into v_student
  from public.students
  where trim(nisn)=trim(p_nisn)
  limit 1
  for update;

  if not found then
    return jsonb_build_object('success',false,'message','NISN tidak terdaftar. Hubungi Guru kelas Anda.');
  end if;

  v_saved := coalesce(nullif(trim(v_student.student_password),''),trim(v_student.nisn));
  if v_saved ~ '^\$2[aby]\$' then
    if extensions.crypt(v_candidate,v_saved) is distinct from v_saved then
      return jsonb_build_object('success',false,'message','Password murid salah. Gunakan password yang telah Anda tetapkan.');
    end if;
  else
    if v_saved is distinct from v_candidate then
      return jsonb_build_object('success',false,'message','Password murid salah. Gunakan password yang telah Anda tetapkan.');
    end if;
    update public.students
    set student_password=extensions.crypt(v_candidate,extensions.gen_salt('bf',12))
    where id=v_student.id;
    v_student.student_password := (select student_password from public.students where id=v_student.id);
  end if;

  select id,nama_sekolah,npsn,jenjang,is_active into v_school
  from public.schools where id=v_student.school_id;

  if not found or coalesce(v_school.is_active,true)=false then
    return jsonb_build_object('success',false,'message','Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id',a.id,'mapel',a.mapel,'token_code',a.token_code,
      'schedule_id',t.schedule_id,
      'determined_level',coalesce(a.determined_level::text,a.diagnosed_level::text,'level_0'),
      'score_percentage',coalesce(a.score_percentage,0),
      'answers_detail',coalesce(a.answers_audit,'[]'::jsonb),
      'cognitive_analysis',a.cognitive_analysis,'created_at',a.completed_at
    ) order by a.completed_at desc
  ),'[]'::jsonb)
  into v_sessions
  from public.assessment_sessions a
  left join public.exam_tokens t on upper(trim(t.token_code))=upper(trim(coalesce(a.token_code,'')))
  where a.student_id=v_student.id;

  select jsonb_build_object(
    'total_attempts',count(*),
    'correct_attempts',count(*) filter(where is_correct=true),
    'total_stars',coalesce(sum(stars_earned),0)
  ) into v_drill_summary
  from public.student_drill_logs where student_id=v_student.id;

  return jsonb_build_object(
    'success',true,
    'student',row_to_json(v_student),
    'school',case when v_school.id is not null then row_to_json(v_school) else null end,
    'sessions',v_sessions,
    'drill_summary',v_drill_summary
  );
end;
$_$;


--
-- Name: student_revoke_session(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_revoke_session(p_student_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_revoked integer;
  v_student_id uuid;
begin
  select student_id into v_student_id
  from public.student_auth_sessions
  where token_hash=extensions.digest(convert_to(coalesce(p_student_session_token,''),'UTF8'),'sha256')
    and revoked_at is null;
  update public.student_auth_sessions
  set revoked_at=now()
  where token_hash=extensions.digest(convert_to(coalesce(p_student_session_token,''),'UTF8'),'sha256')
    and revoked_at is null;
  get diagnostics v_revoked = row_count;
  if v_student_id is not null then
    update public.student_exam_monitoring_sessions
    set revoked_at=now()
    where student_id=v_student_id and revoked_at is null;
  end if;
  return jsonb_build_object('success',v_revoked>0);
end;
$$;


--
-- Name: student_session_student_id(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_session_student_id(p_session_token text) RETURNS uuid
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select s.student_id
  from public.student_auth_sessions s
  where s.token_hash = extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256')
    and s.revoked_at is null
    and s.expires_at > now()
  limit 1
$$;


--
-- Name: student_start_exam(character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_start_exam(p_nisn character varying, p_token character varying, p_mapel character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_cycle RECORD;
    v_existing_session UUID;
    v_questions JSONB;
BEGIN
    SELECT s.id, s.nama_siswa, s.kelas, s.nisn, sc.nama_sekolah, sc.npsn
    INTO v_student
    FROM public.students s
    JOIN public.schools sc ON sc.id = s.school_id
    WHERE s.nisn = TRIM(p_nisn);

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'NISN tidak terdaftar di sistem.');
    END IF;

    SELECT id, nama_siklus, token_sesi
    INTO v_cycle
    FROM public.assessment_cycles
    WHERE UPPER(token_sesi) = UPPER(TRIM(p_token))
      AND status = 'active'
      AND NOW() BETWEEN tanggal_mulai AND tanggal_selesai;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Token sesi tidak valid atau jadwal tes belum dibuka.');
    END IF;

    SELECT id INTO v_existing_session
    FROM public.assessment_sessions
    WHERE student_id = v_student.id AND cycle_id = v_cycle.id AND mapel = p_mapel;

    IF FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Kamu sudah menyelesaikan tes ' || p_mapel || ' pada siklus ini.');
    END IF;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', q.id,
            'elemen', q.elemen,
            'sub_elemen', q.sub_elemen,
            'cognitive_level', q.cognitive_level,
            'question_type', q.question_type,
            'stimulus_type', q.stimulus_type,
            'stimulus_payload', q.stimulus_payload,
            'pertanyaan', q.pertanyaan,
            'opsi', q.opsi_kunci_json->'opsi'
        ) ORDER BY q.cognitive_level ASC, q.created_at ASC
    ), '[]'::jsonb)
    INTO v_questions
    FROM public.question_bank q
    WHERE q.mapel = p_mapel AND q.is_curated = TRUE;

    RETURN jsonb_build_object(
        'success', true,
        'student', row_to_json(v_student),
        'cycle', row_to_json(v_cycle),
        'questions', v_questions
    );
END;
$$;


--
-- Name: student_start_exam_monitoring_session_legacy(character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_start_exam_monitoring_session_legacy(p_nisn character varying, p_token_code character varying, p_mapel character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions', 'pg_temp'
    AS $$
DECLARE
  v_verification jsonb;
  v_student_id uuid;
  v_token_id uuid;
  v_expires_at timestamptz;
  v_session_token text;
BEGIN
  v_verification := public.student_verify_exam_token(p_nisn, p_token_code, p_mapel);
  IF COALESCE((v_verification->>'success')::boolean, false) IS NOT TRUE THEN
    RETURN v_verification;
  END IF;

  v_student_id := (SELECT id FROM public.students WHERE trim(nisn)=trim(p_nisn) LIMIT 1);
  v_token_id := NULLIF(v_verification->>'token_id','')::uuid;
  SELECT LEAST(COALESCE(valid_until, now() + interval '3 hours'), now() + interval '3 hours')
    INTO v_expires_at
  FROM public.exam_tokens WHERE id = v_token_id;

  v_session_token := encode(extensions.gen_random_bytes(32), 'hex');
  INSERT INTO public.student_exam_monitoring_sessions
    (student_id, token_id, mapel, token_hash, expires_at)
  VALUES (
    v_student_id, v_token_id, p_mapel,
    extensions.digest(convert_to(v_session_token, 'UTF8'), 'sha256'),
    COALESCE(v_expires_at, now() + interval '3 hours')
  );

  RETURN v_verification || jsonb_build_object(
    'exam_session_token', v_session_token,
    'session_expires_at', COALESCE(v_expires_at, now() + interval '3 hours')
  );
END;
$$;


--
-- Name: student_start_exam_monitoring_session_secure(character varying, character varying, character varying, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_start_exam_monitoring_session_secure(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_student_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_expected_student_id uuid;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;
  select id into v_expected_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_expected_student_id is null or v_expected_student_id<>v_student_id then
    return jsonb_build_object('success',false,'message','Identitas murid tidak sesuai dengan sesi masuk.');
  end if;
  return public.student_start_exam_monitoring_session_legacy(p_nisn,p_token_code,p_mapel);
end;
$$;


--
-- Name: student_start_practice_questions(character varying, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_start_practice_questions(p_npsn character varying, p_schedule_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school RECORD;
    v_sched RECORD;
    v_items JSONB := '[]'::jsonb;
BEGIN
    SELECT * INTO v_school FROM public.schools WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, '')) LIMIT 1;
    IF NOT FOUND OR COALESCE(v_school.is_active, TRUE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses latihan mandiri NPSN ini tidak aktif.');
    END IF;

    SELECT * INTO v_sched FROM public.independent_practice_schedules
    WHERE id = p_schedule_id AND school_id = v_school.id AND is_active = TRUE
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Jadwal latihan mandiri tidak ditemukan atau sedang nonaktif.');
    END IF;

    WITH curator_pool AS (
        SELECT
            d.id,
            d.mapel,
            d.jenjang,
            d.elemen,
            d.sub_elemen,
            d.target_level AS level_code,
            d.question_type,
            d.competency_indicator,
            d.stimulus_type,
            d.stimulus_data AS stimulus_content,
            d.question_text,
            d.options_json,
            d.correct_answer,
            d.hint_text,
            d.explanation_text,
            d.linked_group_id,
            d.linked_order,
            0 AS source_priority
        FROM public.curator_question_drafts d
        WHERE d.school_id = v_school.id
          AND d.is_active = TRUE
          AND d.is_in_practice_bank = TRUE
          AND LOWER(TRIM(d.mapel)) = LOWER(TRIM(v_sched.mapel))
          AND UPPER(TRIM(COALESCE(d.jenjang, 'SEMUA'))) IN ('SEMUA', UPPER(TRIM(v_sched.jenjang)))
    ),
    official_pool AS (
        SELECT
            q.id,
            q.mapel,
            COALESCE(q.jenjang, 'SEMUA') AS jenjang,
            q.elemen,
            q.sub_elemen,
            COALESCE(q.level_code, 'level_0') AS level_code,
            q.question_type::text AS question_type,
            q.competency_indicator,
            COALESCE(q.stimulus_type::text, 'none') AS stimulus_type,
            COALESCE(q.stimulus_content, q.stimulus_data, q.stimulus_payload) AS stimulus_content,
            COALESCE(q.question_text, q.pertanyaan, '') AS question_text,
            COALESCE(q.options_json, q.opsi_kunci_json->'opsi', '[]'::jsonb) AS options_json,
            COALESCE(q.correct_answer, q.opsi_kunci_json->'kunci', '0'::jsonb) AS correct_answer,
            COALESCE(q.hint_text, q.petunjuk_visual) AS hint_text,
            q.explanation_text,
            q.linked_group_id,
            COALESCE(q.linked_order, 1) AS linked_order,
            1 AS source_priority
        FROM public.question_bank q
        WHERE COALESCE(q.is_active, TRUE) = TRUE
          AND v_sched.question_source IN ('mixed', 'bank_kurasi')
          AND LOWER(TRIM(q.mapel)) = LOWER(TRIM(v_sched.mapel))
          AND UPPER(TRIM(COALESCE(q.jenjang, 'SEMUA'))) IN ('SEMUA', UPPER(TRIM(v_sched.jenjang)))
    ),
    combined AS (
        SELECT * FROM curator_pool
        UNION ALL
        SELECT * FROM official_pool WHERE v_sched.question_source <> 'curator_school'
    ),
    grouped AS (
        SELECT
            c.*,
            COALESCE(c.linked_group_id::text, 'solo:' || c.id::text) AS grp_key,
            FIRST_VALUE(c.source_priority) OVER (PARTITION BY COALESCE(c.linked_group_id::text, 'solo:' || c.id::text) ORDER BY c.linked_order ASC) AS grp_priority
        FROM combined c
    )
    SELECT COALESCE(jsonb_agg(row_to_json(g) ORDER BY g.grp_priority ASC, md5(g.grp_key || to_char(clock_timestamp(), 'YYYYMMDDHH24MISS')), g.linked_order ASC), '[]'::jsonb)
    INTO v_items
    FROM (
        SELECT * FROM grouped
        ORDER BY grp_priority ASC, md5(grp_key || v_sched.id::text), linked_order ASC
        LIMIT v_sched.question_count
    ) g;

    RETURN jsonb_build_object(
        'success', true,
        'schedule', row_to_json(v_sched),
        'questions', v_items
    );
END;
$$;


--
-- Name: student_start_practice_questions_secure(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_start_practice_questions_secure(p_student_session_token text, p_schedule_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_school_id uuid;
  v_school_jenjang text;
  v_sched record;
  v_items jsonb := '[]'::jsonb;
  v_question_ids uuid[] := array[]::uuid[];
  v_session_token text := encode(extensions.gen_random_bytes(32),'hex');
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;
  select st.school_id,coalesce(sc.jenjang,'SD')
    into v_school_id,v_school_jenjang
  from public.students st join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id and coalesce(sc.is_active,true)=true;
  if v_school_id is null then
    return jsonb_build_object('success',false,'message','Sekolah atau akun murid tidak aktif.');
  end if;

  select * into v_sched
  from public.independent_practice_schedules s
  where s.id=p_schedule_id and s.school_id=v_school_id
    and s.is_active=true and current_date between s.start_date and s.end_date
  limit 1;
  if not found then
    return jsonb_build_object('success',false,'message','Jadwal latihan tidak aktif atau bukan milik sekolah Anda.');
  end if;

  with curator_pool as (
    select d.id,d.mapel,d.jenjang,d.elemen,d.sub_elemen,d.target_level as level_code,
      d.question_type::text as question_type,d.competency_indicator,d.stimulus_type,
      d.stimulus_data as stimulus_content,d.question_text,d.options_json,d.correct_answer,
      d.hint_text,d.explanation_text,d.linked_group_id,d.linked_order,0 as source_priority
    from public.curator_question_drafts d
    where d.school_id=v_school_id and d.is_active=true and d.is_in_practice_bank=true
      and lower(trim(d.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(d.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
  ),
  official_pool as (
    select q.id,q.mapel,coalesce(q.jenjang,'SEMUA') as jenjang,q.elemen,q.sub_elemen,
      coalesce(q.level_code,'level_0') as level_code,q.question_type::text as question_type,
      q.competency_indicator,coalesce(q.stimulus_type::text,'none') as stimulus_type,
      coalesce(q.stimulus_content,q.stimulus_data,q.stimulus_payload) as stimulus_content,
      coalesce(q.question_text,q.pertanyaan,'') as question_text,
      coalesce(q.options_json,q.opsi_kunci_json->'opsi','[]'::jsonb) as options_json,
      coalesce(q.correct_answer,q.opsi_kunci_json->'kunci','0'::jsonb) as correct_answer,
      coalesce(q.hint_text,q.petunjuk_visual) as hint_text,q.explanation_text,
      q.linked_group_id,coalesce(q.linked_order,1) as linked_order,1 as source_priority
    from public.question_bank q
    where coalesce(q.is_active,true)=true
      and v_sched.question_source in ('mixed','bank_kurasi')
      and lower(trim(q.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
  ),
  combined as (
    select * from curator_pool
    union all
    select * from official_pool where v_sched.question_source<>'curator_school'
  ),
  grouped as (
    select c.*,coalesce(c.linked_group_id::text,'solo:'||c.id::text) as grp_key,
      first_value(c.source_priority) over (
        partition by coalesce(c.linked_group_id::text,'solo:'||c.id::text)
        order by c.linked_order asc
      ) as grp_priority
    from combined c
  ),
  picked as (
    select * from grouped
    order by grp_priority,md5(grp_key||v_sched.id::text),linked_order
    limit greatest(1,least(coalesce(v_sched.question_count,10),50))
  )
  select
    coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'mapel',p.mapel,'jenjang',p.jenjang,'elemen',p.elemen,
      'sub_elemen',p.sub_elemen,'level_code',p.level_code,'question_type',p.question_type,
      'competency_indicator',p.competency_indicator,'stimulus_type',p.stimulus_type,
      'stimulus_content',p.stimulus_content,'question_text',p.question_text,
      'options_json',p.options_json,'hint_text',p.hint_text,
      'explanation_text',p.explanation_text,'linked_group_id',p.linked_group_id,
      'linked_order',p.linked_order
    ) order by p.grp_priority,md5(p.grp_key||v_sched.id::text),p.linked_order),'[]'::jsonb),
    coalesce(array_agg(p.id order by p.grp_priority,md5(p.grp_key||v_sched.id::text),p.linked_order),array[]::uuid[])
  into v_items,v_question_ids
  from picked p;

  if cardinality(v_question_ids)=0 then
    return jsonb_build_object('success',false,'message','Belum ada soal latihan aktif untuk jadwal ini.');
  end if;

  insert into public.independent_practice_sessions(
    student_id,schedule_id,token_hash,question_ids,expires_at
  ) values (
    v_student_id,v_sched.id,
    extensions.digest(convert_to(v_session_token,'UTF8'),'sha256'),
    v_question_ids,now()+interval '3 hours'
  );

  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,'schedule',to_jsonb(v_sched),'questions',v_items,
    'practice_session_token',v_session_token
  );
end;
$$;


--
-- Name: student_submit_drill_attempt_legacy(character varying, uuid, character varying, character varying, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_submit_drill_attempt_legacy(p_nisn character varying, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_is_correct boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_stars INT;
BEGIN
    SELECT * INTO v_student FROM public.students WHERE nisn = TRIM(p_nisn);
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'NISN tidak ditemukan.');
    END IF;

    v_stars := CASE WHEN p_is_correct THEN 2 ELSE 0 END;

    INSERT INTO public.student_drill_logs (student_id, question_id, mapel, level_code, is_correct, stars_earned)
    VALUES (v_student.id, p_question_id, p_mapel, p_level_code, p_is_correct, v_stars);

    RETURN jsonb_build_object('success', true, 'stars_earned', v_stars);
END;
$$;


--
-- Name: student_submit_drill_attempt_secure(text, uuid, character varying, character varying, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

-- PostgreSQL does not provide jsonb_object_length(jsonb).
-- Count object keys with jsonb_object_keys while preserving strict category validation.
-- Keep Drill history level canonical to the question bank.
-- The client-supplied p_level_code is intentionally not trusted for persistence.
CREATE FUNCTION public.student_submit_drill_attempt_secure(
  p_student_session_token text,
  p_question_id uuid,
  p_mapel character varying,
  p_level_code character varying,
  p_user_answer jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_student_id uuid;
  v_school_jenjang varchar;
  v_question record;
  v_correct boolean := false;
  v_stars integer := 0;
  v_expected jsonb;
  v_actual jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select coalesce(sc.jenjang,'SD') into v_school_jenjang
  from public.students st
  left join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id;

  select
    q.id,
    q.mapel,
    q.jenjang,
    q.level_code,
    q.question_type,
    q.correct_answer,
    q.is_active,
    q.is_drill_available
  into v_question
  from public.question_bank q
  where q.id=p_question_id
    and lower(trim(q.mapel))=lower(trim(p_mapel))
    and q.is_active=true
    and coalesce(q.is_drill_available,true)=true
    and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_school_jenjang)))
  limit 1;

  if not found then
    return jsonb_build_object('success',false,'message','Soal tidak valid untuk sesi latihan ini.');
  end if;

  if v_question.question_type::text='pg_tunggal' then
    v_correct := coalesce(jsonb_typeof(p_user_answer)='number' and p_user_answer=v_question.correct_answer,false);
  elsif v_question.question_type::text='pgk_mcma' then
    if jsonb_typeof(p_user_answer)='array' and jsonb_typeof(v_question.correct_answer)='array' then
      select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
      into v_expected from jsonb_array_elements_text(v_question.correct_answer) e(x);
      select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
      into v_actual from jsonb_array_elements_text(p_user_answer) e(x);
      v_correct := v_expected=v_actual and jsonb_array_length(v_expected)>0;
    end if;
  elsif v_question.question_type::text='pgk_kategori' then
    if jsonb_typeof(v_question.correct_answer)='array'
       and jsonb_typeof(p_user_answer) in ('array','object') then
      select coalesce(bool_and(
        case
          when jsonb_typeof(p_user_answer)='array'
            then coalesce((p_user_answer -> ((e.ordinality-1)::integer)) = e.value,false)
          else coalesce(
            jsonb_typeof(p_user_answer -> (e.ordinality-1)::text)='boolean'
            and (p_user_answer -> (e.ordinality-1)::text)=e.value,
            false
          )
        end
      ),false)
      into v_correct
      from jsonb_array_elements(v_question.correct_answer) with ordinality e(value,ordinality);
      if jsonb_typeof(p_user_answer)='array' then
        v_correct := v_correct and jsonb_array_length(p_user_answer)=jsonb_array_length(v_question.correct_answer);
      else
        v_correct := v_correct and (select count(*) from jsonb_object_keys(p_user_answer))=jsonb_array_length(v_question.correct_answer);
      end if;
    end if;
  end if;

  -- A missing/unsupported answer is always an incorrect attempt, never SQL NULL.
  v_correct := coalesce(v_correct,false);
  v_stars := case when v_correct then 2 else 0 end;

  insert into public.student_drill_logs(
    student_id,question_id,mapel,level_code,is_correct,stars_earned
  )
  values(
    v_student_id,p_question_id,v_question.mapel,v_question.level_code,v_correct,v_stars
  );

  return jsonb_build_object(
    'success',true,
    'is_correct',v_correct,
    'stars_earned',v_stars,
    'level_code',v_question.level_code
  );
end;
$function$;



--
-- Name: student_submit_exam(uuid, uuid, character varying, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_submit_exam(p_student_id uuid, p_cycle_id uuid, p_mapel character varying, p_answers jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    q_rec RECORD;
    v_ans JSONB;
    v_key JSONB;
    v_score NUMERIC;
    v_total_per_level JSONB := '{"prasyarat":0,"level_0":0,"level_1_2":0,"cakap":0,"mahir":0}'::jsonb;
    v_earned_per_level JSONB := '{"prasyarat":0,"level_0":0,"level_1_2":0,"cakap":0,"mahir":0}'::jsonb;
    v_pct_per_level JSONB := '{}'::jsonb;
    v_weak_sub_elements JSONB := '[]'::jsonb;
    v_diagnosed cognitive_level_enum;
    v_target cognitive_level_enum;
    v_session_id UUID;
    v_lvl TEXT;
    v_home_guide JSONB;
    v_module_json JSONB;
BEGIN
    FOR q_rec IN
        SELECT id, sub_elemen, cognitive_level::TEXT AS lvl, question_type, opsi_kunci_json
        FROM public.question_bank
        WHERE mapel = p_mapel AND is_curated = TRUE
    LOOP
        v_lvl := q_rec.lvl;
        v_ans := p_answers->(q_rec.id::TEXT);
        v_key := q_rec.opsi_kunci_json->'kunci';
        v_score := 0;

        v_total_per_level := jsonb_set(
            v_total_per_level,
            ARRAY[v_lvl],
            to_jsonb(COALESCE((v_total_per_level->>v_lvl)::NUMERIC, 0) + 1)
        );

        IF v_ans IS NOT NULL AND v_ans = v_key THEN
            v_score := 1;
        END IF;

        v_earned_per_level := jsonb_set(
            v_earned_per_level,
            ARRAY[v_lvl],
            to_jsonb(COALESCE((v_earned_per_level->>v_lvl)::NUMERIC, 0) + v_score)
        );

        IF v_score < 1 AND NOT (v_weak_sub_elements @> to_jsonb(q_rec.sub_elemen)) THEN
            v_weak_sub_elements := v_weak_sub_elements || to_jsonb(q_rec.sub_elemen);
        END IF;
    END LOOP;

    FOREACH v_lvl IN ARRAY ARRAY['prasyarat','level_0','level_1_2','cakap','mahir']
    LOOP
        IF COALESCE((v_total_per_level->>v_lvl)::NUMERIC, 0) > 0 THEN
            v_pct_per_level := jsonb_set(
                v_pct_per_level,
                ARRAY[v_lvl],
                to_jsonb(ROUND(((v_earned_per_level->>v_lvl)::NUMERIC / (v_total_per_level->>v_lvl)::NUMERIC) * 100, 1))
            );
        ELSE
            v_pct_per_level := jsonb_set(v_pct_per_level, ARRAY[v_lvl], '100'::jsonb);
        END IF;
    END LOOP;

    v_diagnosed := public.calculate_tka_diagnosis(v_pct_per_level);

    v_target := CASE v_diagnosed
        WHEN 'intervensi' THEN 'level_0'::cognitive_level_enum
        WHEN 'level_0' THEN 'level_1_2'::cognitive_level_enum
        WHEN 'level_1_2' THEN 'cakap'::cognitive_level_enum
        WHEN 'cakap' THEN 'mahir'::cognitive_level_enum
        ELSE 'mahir'::cognitive_level_enum
    END;

    INSERT INTO public.assessment_sessions (
        student_id, cycle_id, mapel, raw_answers_json,
        skor_per_level_json, diagnosed_level, weak_sub_elements_json
    ) VALUES (
        p_student_id, p_cycle_id, p_mapel, p_answers,
        v_pct_per_level, v_diagnosed, v_weak_sub_elements
    )
    RETURNING id INTO v_session_id;

    IF p_mapel = 'Bahasa Indonesia' THEN
        UPDATE public.students SET active_level_bindo = v_diagnosed WHERE id = p_student_id;
    ELSE
        UPDATE public.students SET active_level_mtk = v_diagnosed WHERE id = p_student_id;
    END IF;

    v_home_guide := CASE v_diagnosed
        WHEN 'intervensi' THEN '["Dampingi membaca 1 cerita pendek (3-4 kalimat) selama 10 menit dan tanya 2 fakta tersurat.", "Latih congak perkalian & pembagian dasar dengan benda di rumah.", "Beri pujian tiap kali anak menyelesaikan 1 misi latihan tanpa terburu-buru."]'::jsonb
        WHEN 'level_0' THEN '["Gunakan benda nyata (potongan buah/kertas) untuk menjelaskan konsep pecahan atau bangun datar.", "Minta anak menceritakan kembali isi bacaan singkat dengan bahasanya sendiri.", "Dampingi anak menyelesaikan 5 soal misi drill harian di aplikasi."]'::jsonb
        WHEN 'level_1_2' THEN '["Ajak anak membaca label kemasan makanan atau jadwal kegiatan, lalu ajukan 1 pertanyaan mengapa.", "Biasakan anak menggarisbawahi angka/kata penting sebelum menghitung soal cerita.", "Pantau perolehan bintang drill anak minggu ini."]'::jsonb
        ELSE '["Berikan tantangan teka-teki logika atau berita anak untuk didiskusikan bersama saat makan malam.", "Dorong anak memeriksa ulang setiap pernyataan Benar/Salah dengan teliti.", "Apresiasi kemandirian belajar anak menuju target Mahir."]'::jsonb
    END;

    v_module_json := jsonb_build_object(
        'judul', 'Modul Penguatan ' || p_mapel || ' - Target ' || UPPER(v_target::TEXT),
        'fokus_materi', v_weak_sub_elements,
        'strategi_guru', CASE v_diagnosed
            WHEN 'intervensi' THEN 'Klinik Fondasi (Kelompok Kecil 4-5 murid): Penguatan prasyarat dengan kalimat pendek & alat peraga konkret.'
            WHEN 'level_0' THEN 'Scaffolding Konsep (CPA): Jembatan pemahaman visual sebelum masuk ke simbol/rumus.'
            WHEN 'level_1_2' THEN 'Teknik Stabilo Kata Kunci & Bedah Stimulus: Melatih koneksi antar-konsep dan pengecekan pernyataan PGK.'
            WHEN 'cakap' THEN 'Pengayaan Variasi & Manajemen Waktu: Latihan soal multi-konsep standar TKA.'
            ELSE 'Akselerasi & Tutor Sebaya: Pemecahan masalah non-rutin dan pendampingan teman sejawat.'
        END
    );

    INSERT INTO public.learning_milestones (
        session_id, student_id, mapel, current_level, target_level,
        generated_module_json, home_action_guide_json
    ) VALUES (
        v_session_id, p_student_id, p_mapel, v_diagnosed, v_target,
        v_module_json, v_home_guide
    );

    RETURN jsonb_build_object(
        'success', true,
        'session_id', v_session_id,
        'diagnosed_level', v_diagnosed,
        'target_level', v_target,
        'skor_per_level', v_pct_per_level,
        'weak_sub_elements', v_weak_sub_elements
    );
END;
$$;


--
-- Name: student_submit_practice_attempt(character varying, uuid, character varying, character varying, character varying, integer, integer, integer, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_submit_practice_attempt(p_npsn character varying, p_schedule_id uuid, p_student_nisn character varying, p_student_name character varying, p_mapel character varying, p_total_questions integer, p_correct_count integer, p_score_percentage integer, p_answers_summary jsonb DEFAULT '[]'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school RECORD;
    v_student_id UUID;
    v_clean_nisn VARCHAR;
    v_clean_name VARCHAR;
    v_attempt_id UUID;
BEGIN
    SELECT * INTO v_school
    FROM public.schools
    WHERE TRIM(npsn) = TRIM(COALESCE(p_npsn, ''))
    LIMIT 1;

    IF NOT FOUND OR COALESCE(v_school.is_active, TRUE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses latihan mandiri NPSN ini tidak aktif.');
    END IF;

    v_clean_nisn := COALESCE(NULLIF(TRIM(p_student_nisn), ''), 'LATIHAN');
    v_clean_name := COALESCE(NULLIF(TRIM(p_student_name), ''), 'Peserta Latihan');

    SELECT id INTO v_student_id
    FROM public.students
    WHERE school_id = v_school.id AND TRIM(nisn) = v_clean_nisn
    LIMIT 1;

    SELECT id INTO v_attempt_id
    FROM public.independent_practice_attempts
    WHERE schedule_id = p_schedule_id
      AND school_id = v_school.id
      AND TRIM(student_nisn) = v_clean_nisn
    ORDER BY completed_at DESC
    LIMIT 1;

    IF v_attempt_id IS NOT NULL THEN
        UPDATE public.independent_practice_attempts
        SET student_id = COALESCE(v_student_id, student_id),
            student_name = v_clean_name,
            mapel = p_mapel,
            total_questions = GREATEST(1, COALESCE(p_total_questions, 10)),
            correct_count = GREATEST(0, COALESCE(p_correct_count, 0)),
            score_percentage = GREATEST(0, LEAST(100, COALESCE(p_score_percentage, 0))),
            answers_summary_json = COALESCE(p_answers_summary, '[]'::jsonb),
            completed_at = NOW()
        WHERE id = v_attempt_id;
    ELSE
        INSERT INTO public.independent_practice_attempts (
            schedule_id, school_id, student_id, student_nisn, student_name, mapel,
            total_questions, correct_count, score_percentage, answers_summary_json
        ) VALUES (
            p_schedule_id, v_school.id, v_student_id,
            v_clean_nisn, v_clean_name, p_mapel,
            GREATEST(1, COALESCE(p_total_questions, 10)),
            GREATEST(0, COALESCE(p_correct_count, 0)),
            GREATEST(0, LEAST(100, COALESCE(p_score_percentage, 0))),
            COALESCE(p_answers_summary, '[]'::jsonb)
        )
        RETURNING id INTO v_attempt_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'attempt_id', v_attempt_id,
        'message', 'Hasil latihan mandiri berhasil dicatat tanpa memengaruhi pemetaan siklus resmi.'
    );
END;
$$;


--
-- Name: student_submit_practice_attempt_secure(text, text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_student_id uuid;
  v_student record;
  v_sched record;
  v_session public.independent_practice_sessions%rowtype;
  v_item jsonb;
  v_question record;
  v_expected jsonb;
  v_actual jsonb;
  v_expected_int integer[];
  v_actual_int integer[];
  v_is_correct boolean;
  v_correct integer := 0;
  v_total integer;
  v_score integer;
  v_answers_summary jsonb := '[]'::jsonb;
  v_attempt_id uuid;
  v_answer jsonb;
  v_i integer;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select st.id,st.school_id,st.nisn,st.nama_siswa,coalesce(sc.jenjang,'SD') as jenjang
    into v_student
  from public.students st join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id and coalesce(sc.is_active,true)=true;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid atau sekolah tidak aktif.');
  end if;

  select * into v_session
  from public.independent_practice_sessions s
  where s.student_id=v_student_id
    and s.token_hash=extensions.digest(convert_to(coalesce(p_practice_session_token,''),'UTF8'),'sha256')
    and s.completed_at is null and s.expires_at>now()
  for update;
  if not found then
    return jsonb_build_object('success',false,'message','Sesi latihan tidak valid, kedaluwarsa, atau sudah dikirim.');
  end if;

  select * into v_sched
  from public.independent_practice_schedules s
  where s.id=v_session.schedule_id and s.school_id=v_student.school_id
    and s.is_active=true and current_date between s.start_date and s.end_date;
  if not found then
    return jsonb_build_object('success',false,'message','Jadwal latihan sudah tidak aktif.');
  end if;

  v_total := cardinality(v_session.question_ids);
  if jsonb_typeof(p_answers) is distinct from 'array' then
    return jsonb_build_object('success',false,'message','Format jawaban tidak valid.');
  end if;
  if jsonb_array_length(p_answers)<>v_total then
    return jsonb_build_object('success',false,'message','Jawaban belum lengkap atau tidak sesuai paket soal.');
  end if;
  if (select count(distinct x.value->>'question_id') from jsonb_array_elements(p_answers) x)<>v_total then
    return jsonb_build_object('success',false,'message','Daftar jawaban mengandung ID kosong atau duplikat.');
  end if;

  for v_item in select value from jsonb_array_elements(p_answers)
  loop
    begin
      if not ((v_item->>'question_id')::uuid = any(v_session.question_ids)) then
        return jsonb_build_object('success',false,'message','Ada soal yang tidak termasuk paket latihan sesi ini.');
      end if;
    exception when invalid_text_representation then
      return jsonb_build_object('success',false,'message','ID soal pada jawaban tidak valid.');
    end;

    select d.id,d.question_type::text as question_type,d.correct_answer,d.target_level as level_code
      into v_question
    from public.curator_question_drafts d
    where d.id=(v_item->>'question_id')::uuid and d.school_id=v_student.school_id
      and d.is_active=true and d.is_in_practice_bank=true
      and lower(trim(d.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(d.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
    limit 1;

    if not found and v_sched.question_source in ('mixed','bank_kurasi') then
      select q.id,q.question_type::text as question_type,
        coalesce(q.correct_answer,q.opsi_kunci_json->'kunci','0'::jsonb) as correct_answer,
        coalesce(q.level_code,'level_0') as level_code
      into v_question
      from public.question_bank q
      where q.id=(v_item->>'question_id')::uuid and q.is_active=true
        and lower(trim(q.mapel))=lower(trim(v_sched.mapel))
        and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
      limit 1;
    end if;
    if not found then
      return jsonb_build_object('success',false,'message','Butir soal tidak lagi valid untuk paket latihan ini.');
    end if;

    v_answer := v_item->'user_answer';
    v_expected := v_question.correct_answer;
    v_is_correct := false;

    if v_question.question_type='pg_tunggal' then
      v_is_correct := jsonb_typeof(v_answer)='number' and v_answer=v_expected;
    elsif v_question.question_type='pgk_mcma' then
      if jsonb_typeof(v_answer)='array' and jsonb_typeof(v_expected)='array'
        and not exists(select 1 from jsonb_array_elements(v_answer) e where jsonb_typeof(e.value)<>'number')
        and not exists(select 1 from jsonb_array_elements(v_expected) e where jsonb_typeof(e.value)<>'number') then
        select coalesce(array_agg(x::integer order by x::integer),array[]::integer[])
          into v_actual_int from jsonb_array_elements_text(v_answer) e(x);
        select coalesce(array_agg(x::integer order by x::integer),array[]::integer[])
          into v_expected_int from jsonb_array_elements_text(v_question.correct_answer) e(x);
        v_is_correct := v_actual_int=v_expected_int and cardinality(v_actual_int)>0;
      end if;
    elsif v_question.question_type='pgk_kategori' then
      if jsonb_typeof(v_expected)='array' and jsonb_typeof(v_answer) in ('array','object')
        and jsonb_array_length(v_expected)>0 then
        v_is_correct := true;
        for v_i in 0..jsonb_array_length(v_expected)-1 loop
          if jsonb_typeof(v_answer)='array' then
            v_actual := v_answer->v_i;
          else
            v_actual := v_answer->v_i::text;
          end if;
          if v_actual is distinct from v_expected->v_i then
            v_is_correct := false;
            exit;
          end if;
        end loop;
        if jsonb_typeof(v_answer)='array' then
          v_is_correct := v_is_correct and jsonb_array_length(v_answer)=jsonb_array_length(v_expected);
        else
          v_is_correct := v_is_correct and (select count(*) from jsonb_object_keys(v_answer))=jsonb_array_length(v_expected);
        end if;
      end if;
    end if;

    if v_is_correct then v_correct:=v_correct+1; end if;
    v_answers_summary := v_answers_summary || jsonb_build_array(jsonb_build_object(
      'no',jsonb_array_length(v_answers_summary)+1,
      'question_id',v_question.id,'level_code',coalesce(v_question.level_code,'level_0'),
      'user_answer',v_answer,'is_correct',v_is_correct
    ));
  end loop;

  v_score := round((v_correct::numeric/greatest(v_total,1))*100);
  select id into v_attempt_id
  from public.independent_practice_attempts
  where schedule_id=v_sched.id and school_id=v_student.school_id
    and student_id=v_student_id
  order by completed_at desc limit 1;

  if v_attempt_id is null then
    insert into public.independent_practice_attempts(
      schedule_id,school_id,student_id,student_nisn,student_name,mapel,
      total_questions,correct_count,score_percentage,answers_summary_json
    ) values (
      v_sched.id,v_student.school_id,v_student_id,v_student.nisn,v_student.nama_siswa,
      v_sched.mapel,v_total,v_correct,v_score,v_answers_summary
    ) returning id into v_attempt_id;
  else
    update public.independent_practice_attempts
    set student_nisn=v_student.nisn,student_name=v_student.nama_siswa,
      mapel=v_sched.mapel,total_questions=v_total,correct_count=v_correct,
      score_percentage=v_score,answers_summary_json=v_answers_summary,completed_at=now()
    where id=v_attempt_id;
  end if;

  update public.independent_practice_sessions set completed_at=now()
  where id=v_session.id;

  return jsonb_build_object(
    'success',true,'attempt_id',v_attempt_id,'correct_count',v_correct,
    'total_questions',v_total,'score_percentage',v_score,
    'message','Hasil latihan mandiri berhasil dihitung dan dicatat oleh server.'
  );
end;
$$;


--
-- Name: student_verify_exam_token(character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.student_verify_exam_token(p_nisn character varying, p_token_code character varying, p_mapel character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_student RECORD;
    v_token RECORD;
    v_schedule RECORD;
    v_cycle RECORD;
    v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
    v_cur_time TIME := (NOW() AT TIME ZONE 'Asia/Jakarta')::TIME;
BEGIN
    SELECT * INTO v_student
    FROM public.students
    WHERE TRIM(nisn) = TRIM(p_nisn)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'NISN murid tidak terdaftar.');
    END IF;

    IF v_student.school_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.schools sc
        WHERE sc.id = v_student.school_id AND COALESCE(sc.is_active, TRUE) = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Sekolah sedang dinonaktifkan untuk akses Panduin TKA oleh Admin.');
    END IF;

    IF TRIM(COALESCE(p_mapel, '')) NOT IN ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Pilih mata pelajaran spesifik (Bahasa Indonesia, Matematika, atau Bahasa Inggris).');
    END IF;

    IF v_student.school_id IS NOT NULL THEN
        PERFORM public.cleanup_out_of_schedule_exam_tokens(v_student.school_id);
    END IF;

    SELECT * INTO v_token
    FROM public.exam_tokens
    WHERE UPPER(TRIM(token_code)) = UPPER(TRIM(p_token_code))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Token tidak ditemukan atau sudah terhapus karena di luar jadwal Kepala Sekolah.');
    END IF;

    IF v_token.school_id IS NOT NULL AND v_token.school_id <> v_student.school_id THEN
        RETURN jsonb_build_object('success', false, 'message', 'Token ini bukan untuk satuan pendidikan Anda.');
    END IF;

    IF COALESCE(v_token.is_open, FALSE) = FALSE THEN
        RETURN jsonb_build_object('success', false, 'message', 'Token sesi ujian telah ditutup oleh Guru.');
    END IF;

    IF v_token.valid_until IS NOT NULL AND NOW() > v_token.valid_until THEN
        RETURN jsonb_build_object('success', false, 'message', 'Masa aktif token telah berakhir. Hubungi Guru untuk token sesi berikutnya.');
    END IF;

    IF v_token.cycle_id IS NOT NULL THEN
        SELECT * INTO v_cycle
        FROM public.mapping_cycles
        WHERE id = v_token.cycle_id;

        IF FOUND THEN
            IF v_cycle.status <> 'active' THEN
                RETURN jsonb_build_object('success', false, 'message', 'Periode siklus pemetaan untuk token ini sudah ditutup.');
            END IF;
            IF v_today < v_cycle.start_date OR v_today > v_cycle.end_date THEN
                RETURN jsonb_build_object(
                    'success', false,
                    'message', format('Di luar periode siklus aktif (%s s.d. %s).', v_cycle.start_date, v_cycle.end_date)
                );
            END IF;
        END IF;
    END IF;

    IF v_token.schedule_id IS NOT NULL THEN
        SELECT * INTO v_schedule
        FROM public.school_exam_schedules
        WHERE id = v_token.schedule_id;

        IF NOT FOUND OR COALESCE(v_schedule.is_active, TRUE) = FALSE THEN
            RETURN jsonb_build_object('success', false, 'message', 'Jadwal ujian dari Kepala Sekolah tidak aktif atau tidak ditemukan.');
        END IF;

        IF v_schedule.exam_date IS NOT NULL AND v_today <> v_schedule.exam_date THEN
            RETURN jsonb_build_object(
                'success', false,
                'message', format('Token ini hanya berlaku sesuai jadwal Kepala Sekolah pada tanggal %s.', v_schedule.exam_date)
            );
        END IF;

        IF v_schedule.start_time IS NOT NULL AND v_schedule.end_time IS NOT NULL THEN
            IF v_cur_time < v_schedule.start_time OR v_cur_time > v_schedule.end_time THEN
                RETURN jsonb_build_object(
                    'success', false,
                    'message', format('Di luar jam sesi ujian sekolah (%s – %s WIB).', left(v_schedule.start_time::text, 5), left(v_schedule.end_time::text, 5))
                );
            END IF;
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(COALESCE(v_schedule.mapel_list, '["Bahasa Indonesia","Matematika"]'::jsonb)) m
            WHERE LOWER(TRIM(m)) = LOWER(TRIM(p_mapel))
        ) THEN
            RETURN jsonb_build_object(
                'success', false,
                'message', format('Mata uji %s tidak dijadwalkan Kepala Sekolah pada sesi jadwal ini.', p_mapel)
            );
        END IF;
    END IF;

    -- Validasi mata uji token spesifik (tanpa opsi Semua)
    IF LOWER(TRIM(COALESCE(v_token.mapel_scope, ''))) <> LOWER(TRIM(p_mapel)) THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', format('Token ini khusus untuk mata uji %s (bukan %s).', COALESCE(v_token.mapel_scope, '-'), p_mapel)
        );
    END IF;

    -- BATAS 1 KALI MENYELESAIKAN TES RESMI PER MATA UJI DALAM 1 SIKLUS (meski banyak jadwal/token)
    IF EXISTS (
        SELECT 1
        FROM public.assessment_sessions a
        LEFT JOIN public.exam_tokens t ON UPPER(TRIM(t.token_code)) = UPPER(TRIM(COALESCE(a.token_code, '')))
        WHERE a.student_id = v_student.id
          AND LOWER(TRIM(a.mapel)) = LOWER(TRIM(p_mapel))
          AND COALESCE(a.token_code, '') <> ''
          AND (
              (v_token.cycle_id IS NOT NULL AND COALESCE(a.cycle_id, t.cycle_id) = v_token.cycle_id)
              OR UPPER(TRIM(a.token_code)) = UPPER(TRIM(p_token_code))
          )
    ) OR EXISTS (
        SELECT 1
        FROM public.exam_token_usages u
        LEFT JOIN public.exam_tokens t ON t.id = u.token_id
        WHERE u.student_id = v_student.id
          AND LOWER(TRIM(u.mapel)) = LOWER(TRIM(p_mapel))
          AND (
              u.token_id = v_token.id
              OR (v_token.cycle_id IS NOT NULL AND t.cycle_id = v_token.cycle_id)
          )
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'already_used', true,
            'message', format('Anda sudah menyelesaikan Tes Resmi mata uji %s pada siklus pemetaan aktif ini (maksimal 1 kali per mata uji per siklus).', p_mapel)
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'message', format('Token %s terverifikasi. Selamat mengerjakan 30 soal %s!', UPPER(TRIM(p_token_code)), p_mapel),
        'token_id', v_token.id,
        'schedule_id', v_token.schedule_id,
        'cycle_id', v_token.cycle_id
    );
END;
$$;


--
-- Name: supervisor_add_school_ks(uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_add_school_ks(p_supervisor_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying DEFAULT '123456'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_school_id UUID;
BEGIN
    -- Pastikan pemanggil adalah supervisor atau super_admin
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_supervisor_id AND role IN ('supervisor', 'super_admin') AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Pengawas yang dapat menambah sekolah binaan.');
    END IF;

    -- Simpan / perbarui data sekolah
    INSERT INTO public.schools (npsn, nama_sekolah, jenjang, kecamatan, nama_kepsek, nip_kepsek, supervisor_id)
    VALUES (TRIM(p_npsn), TRIM(p_nama_sekolah), p_jenjang, TRIM(p_kecamatan), TRIM(p_nama_ks), TRIM(p_nip_ks), p_supervisor_id)
    ON CONFLICT (npsn) DO UPDATE SET
        nama_sekolah = EXCLUDED.nama_sekolah,
        jenjang = EXCLUDED.jenjang,
        kecamatan = EXCLUDED.kecamatan,
        nama_kepsek = EXCLUDED.nama_kepsek,
        nip_kepsek = EXCLUDED.nip_kepsek,
        supervisor_id = EXCLUDED.supervisor_id
    RETURNING id INTO v_school_id;

    -- Buat / perbarui akun Kepala Sekolah (Login menggunakan NPSN)
    INSERT INTO public.staff_accounts (role, login_id, pin_code, nama_lengkap, jabatan, school_id, supervisor_id)
    VALUES ('headmaster', TRIM(p_npsn), TRIM(p_pin_ks), TRIM(p_nama_ks), 'Kepala Sekolah', v_school_id, p_supervisor_id)
    ON CONFLICT (login_id) DO UPDATE SET
        nama_lengkap = EXCLUDED.nama_lengkap,
        pin_code = EXCLUDED.pin_code,
        school_id = EXCLUDED.school_id,
        supervisor_id = EXCLUDED.supervisor_id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Sekolah ' || p_nama_sekolah || ' & Akun KS (Login NPSN: ' || p_npsn || ') berhasil disimpan.',
        'school_id', v_school_id
    );
END;
$$;


--
-- Name: supervisor_delete_announcement(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_delete_announcement(p_supervisor_id uuid, p_announcement_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_supervisor_id AND role IN ('supervisor', 'super_admin') AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    DELETE FROM public.hero_announcements WHERE id = p_announcement_id;
    RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner berhasil dihapus.');
END;
$$;


--
-- Name: supervisor_delete_school_ks(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_delete_school_ks(p_supervisor_id uuid, p_school_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_supervisor_id AND role = 'supervisor' AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    DELETE FROM public.staff_accounts
    WHERE school_id = p_school_id AND role = 'headmaster';

    DELETE FROM public.schools
    WHERE id = p_school_id AND supervisor_id = p_supervisor_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Sekolah tidak ditemukan atau bukan binaan Anda.');
    END IF;

    RETURN jsonb_build_object('success', true, 'message', 'Data Sekolah & Kepala Sekolah berhasil dihapus.');
END;
$$;


--
-- Name: supervisor_delete_school_ks_secure(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_delete_school_ks_secure(p_session_token text, p_school_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_delete_school_ks(v_id,p_school_id);
end; $$;


--
-- Name: supervisor_manage_cycle(uuid, character varying, character varying, date, date, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_manage_cycle(p_supervisor_id uuid, p_action character varying, p_cycle_name character varying DEFAULT NULL::character varying, p_start_date date DEFAULT NULL::date, p_end_date date DEFAULT NULL::date, p_notes text DEFAULT NULL::text, p_cycle_id uuid DEFAULT NULL::uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_existing RECORD;
    v_usage_count INT := 0;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_supervisor_id AND role = 'supervisor' AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Hanya Pengawas yang dapat mengatur periode siklus.');
    END IF;

    IF p_action = 'create' THEN
        IF COALESCE(TRIM(p_cycle_name), '') = '' OR p_start_date IS NULL OR p_end_date IS NULL THEN
            RETURN jsonb_build_object('success', false, 'message', 'Nama siklus, tanggal mulai, dan tanggal selesai wajib diisi.');
        END IF;
        IF p_end_date < p_start_date THEN
            RETURN jsonb_build_object('success', false, 'message', 'Tanggal selesai siklus tidak boleh lebih awal dari tanggal mulai.');
        END IF;

        UPDATE public.mapping_cycles
        SET status = 'closed'
        WHERE supervisor_id = p_supervisor_id AND status = 'active';

        INSERT INTO public.mapping_cycles (supervisor_id, cycle_name, start_date, end_date, status, notes)
        VALUES (p_supervisor_id, TRIM(p_cycle_name), p_start_date, p_end_date, 'active', NULLIF(TRIM(p_notes), ''));

        RETURN jsonb_build_object('success', true, 'message', 'Periode siklus pemetaan berhasil dibuka.');

    ELSIF p_action = 'update' AND p_cycle_id IS NOT NULL THEN
        SELECT * INTO v_existing
        FROM public.mapping_cycles
        WHERE id = p_cycle_id AND supervisor_id = p_supervisor_id AND COALESCE(status, 'active') <> 'archived';

        IF NOT FOUND THEN
            RETURN jsonb_build_object('success', false, 'message', 'Data siklus tidak ditemukan atau sudah diarsipkan.');
        END IF;

        IF COALESCE(p_end_date, v_existing.end_date) < COALESCE(p_start_date, v_existing.start_date) THEN
            RETURN jsonb_build_object('success', false, 'message', 'Tanggal selesai siklus tidak boleh lebih awal dari tanggal mulai.');
        END IF;

        UPDATE public.mapping_cycles
        SET cycle_name = COALESCE(NULLIF(TRIM(p_cycle_name), ''), cycle_name),
            start_date = COALESCE(p_start_date, start_date),
            end_date = COALESCE(p_end_date, end_date),
            notes = CASE WHEN p_notes IS NULL THEN notes ELSE NULLIF(TRIM(p_notes), '') END
        WHERE id = p_cycle_id AND supervisor_id = p_supervisor_id;

        RETURN jsonb_build_object('success', true, 'message', 'Data siklus berhasil diperbarui.');

    ELSIF p_action = 'reopen' AND p_cycle_id IS NOT NULL THEN
        SELECT * INTO v_existing
        FROM public.mapping_cycles
        WHERE id = p_cycle_id AND supervisor_id = p_supervisor_id AND COALESCE(status, 'closed') <> 'archived';

        IF NOT FOUND THEN
            RETURN jsonb_build_object('success', false, 'message', 'Siklus tidak ditemukan.');
        END IF;

        UPDATE public.mapping_cycles
        SET status = 'closed'
        WHERE supervisor_id = p_supervisor_id AND status = 'active' AND id <> p_cycle_id;

        UPDATE public.mapping_cycles
        SET status = 'active'
        WHERE id = p_cycle_id AND supervisor_id = p_supervisor_id;

        RETURN jsonb_build_object('success', true, 'message', 'Siklus berhasil diaktifkan kembali.');

    ELSIF p_action = 'close' AND p_cycle_id IS NOT NULL THEN
        UPDATE public.mapping_cycles
        SET status = 'closed'
        WHERE id = p_cycle_id AND supervisor_id = p_supervisor_id;

        RETURN jsonb_build_object('success', true, 'message', 'Periode siklus berhasil ditutup.');

    ELSIF p_action IN ('delete', 'archive') AND p_cycle_id IS NOT NULL THEN
        SELECT * INTO v_existing
        FROM public.mapping_cycles
        WHERE id = p_cycle_id AND supervisor_id = p_supervisor_id;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('success', false, 'message', 'Siklus tidak ditemukan.');
        END IF;

        SELECT (
            (SELECT COUNT(*) FROM public.school_exam_schedules WHERE cycle_id = p_cycle_id) +
            (SELECT COUNT(*) FROM public.assessment_sessions WHERE cycle_id = p_cycle_id) +
            (SELECT COUNT(*) FROM public.exam_tokens WHERE cycle_id = p_cycle_id) +
            (SELECT COUNT(*) FROM public.supervisor_reports WHERE cycle_id = p_cycle_id)
        ) INTO v_usage_count;

        IF v_usage_count > 0 THEN
            RETURN jsonb_build_object(
                'success', false,
                'message', format('Siklus tidak dapat dihapus karena sudah memiliki %s jadwal/sesi/token/laporan terkait. Gunakan Tutup Siklus agar riwayat tetap aman.', v_usage_count)
            );
        END IF;

        UPDATE public.mapping_cycles
        SET status = 'archived'
        WHERE id = p_cycle_id AND supervisor_id = p_supervisor_id;

        RETURN jsonb_build_object('success', true, 'message', 'Siklus kosong berhasil dihapus dari daftar aktif.');
    END IF;

    RETURN jsonb_build_object('success', false, 'message', 'Aksi siklus tidak dikenali.');
END;
$$;


--
-- Name: supervisor_manage_cycle_secure(text, character varying, character varying, date, date, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_manage_cycle_secure(p_session_token text, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_manage_cycle(v_id,p_action,p_cycle_name,p_start_date,p_end_date,p_notes,p_cycle_id);
end; $$;


--
-- Name: supervisor_submit_report(uuid, uuid, uuid, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_submit_report(p_supervisor_id uuid, p_school_id uuid DEFAULT NULL::uuid, p_cycle_id uuid DEFAULT NULL::uuid, p_report_title text DEFAULT ''::text, p_report_period text DEFAULT ''::text, p_summary_findings text DEFAULT ''::text, p_follow_up_plan text DEFAULT ''::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_sup RECORD;
    v_saved_id UUID;
BEGIN
    SELECT * INTO v_sup FROM public.staff_accounts
    WHERE id = p_supervisor_id AND role = 'supervisor' AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Pengawas tidak valid.');
    END IF;

    IF NULLIF(TRIM(COALESCE(p_report_title, '')), '') IS NULL OR NULLIF(TRIM(COALESCE(p_summary_findings, '')), '') IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Judul laporan dan ringkasan temuan wajib diisi.');
    END IF;

    IF p_school_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.schools sc WHERE sc.id = p_school_id AND sc.supervisor_id = v_sup.id
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Sekolah yang dipilih bukan binaan Anda.');
    END IF;

    INSERT INTO public.supervisor_reports (
        supervisor_id, school_id, cycle_id, report_title, report_period,
        summary_findings, follow_up_plan, status
    ) VALUES (
        v_sup.id, p_school_id, p_cycle_id, TRIM(p_report_title), TRIM(COALESCE(p_report_period, '')),
        TRIM(p_summary_findings), TRIM(COALESCE(p_follow_up_plan, '')), 'terkirim'
    )
    RETURNING id INTO v_saved_id;

    RETURN jsonb_build_object(
        'success', true,
        'report_id', v_saved_id,
        'message', 'Laporan Pengawas berhasil dikirim ke Admin Dinas.'
    );
END;
$$;


--
-- Name: supervisor_submit_report_secure(text, uuid, uuid, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_submit_report_secure(p_session_token text, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_submit_report(v_id,p_school_id,p_cycle_id,p_report_title,p_report_period,p_summary_findings,p_follow_up_plan);
end; $$;


--
-- Name: supervisor_upsert_announcement(uuid, uuid, character varying, text, character varying, character varying, character varying, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_upsert_announcement(p_supervisor_id uuid, p_announcement_id uuid DEFAULT NULL::uuid, p_title character varying DEFAULT ''::character varying, p_subtitle text DEFAULT ''::text, p_cta_label character varying DEFAULT 'Mulai Sekarang'::character varying, p_target_role character varying DEFAULT 'student'::character varying, p_theme_style character varying DEFAULT 'light_blue'::character varying, p_sort_order integer DEFAULT 1) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_supervisor_id AND role IN ('supervisor', 'super_admin') AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Hanya Pengawas atau Admin yang dapat mengubah pengumuman banner.');
    END IF;

    IF p_announcement_id IS NOT NULL THEN
        UPDATE public.hero_announcements
        SET title = TRIM(p_title),
            subtitle = NULLIF(TRIM(p_subtitle), ''),
            cta_label = COALESCE(NULLIF(TRIM(p_cta_label), ''), 'Mulai Sekarang'),
            target_role = COALESCE(NULLIF(TRIM(p_target_role), ''), 'student'),
            theme_style = COALESCE(NULLIF(TRIM(p_theme_style), ''), 'light_blue'),
            sort_order = COALESCE(p_sort_order, 1),
            updated_at = NOW()
        WHERE id = p_announcement_id;

        RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner berhasil diperbarui.');
    ELSE
        INSERT INTO public.hero_announcements (
            title, subtitle, cta_label, target_role, theme_style, sort_order, created_by
        ) VALUES (
            TRIM(p_title), NULLIF(TRIM(p_subtitle), ''),
            COALESCE(NULLIF(TRIM(p_cta_label), ''), 'Mulai Sekarang'),
            COALESCE(NULLIF(TRIM(p_target_role), ''), 'student'),
            COALESCE(NULLIF(TRIM(p_theme_style), ''), 'light_blue'),
            COALESCE(p_sort_order, 1), p_supervisor_id
        );

        RETURN jsonb_build_object('success', true, 'message', 'Pengumuman banner baru berhasil diterbitkan.');
    END IF;
END;
$$;


--
-- Name: supervisor_upsert_school_ks(uuid, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_upsert_school_ks(p_supervisor_id uuid, p_school_id uuid DEFAULT NULL::uuid, p_npsn character varying DEFAULT NULL::character varying, p_nama_sekolah character varying DEFAULT NULL::character varying, p_jenjang character varying DEFAULT 'SD'::character varying, p_kecamatan character varying DEFAULT 'Pacitan'::character varying, p_nama_ks character varying DEFAULT NULL::character varying, p_nip_ks character varying DEFAULT NULL::character varying, p_pin_ks character varying DEFAULT '123456'::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_new_school_id uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.staff_accounts
    WHERE id = p_supervisor_id AND role = 'supervisor' AND is_active = TRUE
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Pengawas tidak valid.');
  END IF;

  IF p_school_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.schools
      WHERE npsn = TRIM(p_npsn) AND id <> p_school_id
    ) THEN
      RETURN jsonb_build_object('success', false, 'message', 'NPSN tersebut sudah terdaftar pada sekolah lain.');
    END IF;

    UPDATE public.schools
    SET npsn = TRIM(p_npsn),
        nama_sekolah = TRIM(p_nama_sekolah),
        jenjang = COALESCE(NULLIF(TRIM(p_jenjang), ''), 'SD'),
        kecamatan = COALESCE(NULLIF(TRIM(p_kecamatan), ''), 'Pacitan'),
        nama_kepsek = COALESCE(NULLIF(TRIM(p_nama_ks), ''), nama_kepsek),
        nip_kepsek = COALESCE(NULLIF(TRIM(p_nip_ks), ''), nip_kepsek)
    WHERE id = p_school_id AND supervisor_id = p_supervisor_id;

    IF EXISTS (SELECT 1 FROM public.staff_accounts WHERE school_id = p_school_id AND role = 'headmaster') THEN
      UPDATE public.staff_accounts
      SET login_id = TRIM(p_npsn),
          nama_lengkap = TRIM(p_nama_ks),
          pin_code = COALESCE(NULLIF(TRIM(p_pin_ks), ''), pin_code)
      WHERE school_id = p_school_id AND role = 'headmaster';
    ELSE
      INSERT INTO public.staff_accounts (school_id, role, login_id, nama_lengkap, jabatan, pin_code, is_active)
      VALUES (p_school_id, 'headmaster', TRIM(p_npsn), TRIM(p_nama_ks), 'Kepala Sekolah', COALESCE(NULLIF(TRIM(p_pin_ks), ''), '123456'), TRUE);
    END IF;

    RETURN jsonb_build_object('success', true, 'message', 'Data Sekolah & Kepala Sekolah berhasil diperbarui.');
  ELSE
    IF EXISTS (SELECT 1 FROM public.schools WHERE npsn = TRIM(p_npsn))
       OR EXISTS (SELECT 1 FROM public.staff_accounts WHERE login_id = TRIM(p_npsn)) THEN
      RETURN jsonb_build_object('success', false, 'message', 'NPSN sudah terdaftar pada sistem.');
    END IF;

    INSERT INTO public.schools (supervisor_id, npsn, nama_sekolah, jenjang, kecamatan, nama_kepsek, nip_kepsek)
    VALUES (p_supervisor_id, TRIM(p_npsn), TRIM(p_nama_sekolah),
      COALESCE(NULLIF(TRIM(p_jenjang), ''), 'SD'),
      COALESCE(NULLIF(TRIM(p_kecamatan), ''), 'Pacitan'),
      TRIM(p_nama_ks), NULLIF(TRIM(p_nip_ks), ''))
    RETURNING id INTO v_new_school_id;

    INSERT INTO public.staff_accounts (school_id, role, login_id, nama_lengkap, jabatan, pin_code, is_active)
    VALUES (v_new_school_id, 'headmaster', TRIM(p_npsn), TRIM(p_nama_ks),
      'Kepala Sekolah', COALESCE(NULLIF(TRIM(p_pin_ks), ''), '123456'), TRUE);

    RETURN jsonb_build_object('success', true, 'message', 'Sekolah binaan & akun Kepala Sekolah berhasil ditambahkan.');
  END IF;
END;
$$;


--
-- Name: supervisor_upsert_school_ks_secure(text, uuid, character varying, character varying, character varying, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.supervisor_upsert_school_ks_secure(p_session_token text, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_upsert_school_ks(v_id,p_school_id,p_npsn,p_nama_sekolah,p_jenjang,p_kecamatan,p_nama_ks,p_nip_ks,p_pin_ks);
end; $$;


--
-- Name: teacher_add_student_parent(uuid, character varying, character varying, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_add_student_parent(p_teacher_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying DEFAULT ''::character varying, p_kode_wali character varying DEFAULT NULL::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_teacher RECORD;
    v_final_code VARCHAR(12);
BEGIN
    SELECT * INTO v_teacher FROM public.staff_accounts
    WHERE id = p_teacher_id AND role IN ('teacher', 'headmaster') AND is_active = TRUE;

    IF NOT FOUND OR v_teacher.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Guru tidak valid.');
    END IF;

    -- Buat kode akses wali otomatis jika kosong (misal: WALI-4DIGIT_AKHIR_NISN)
    v_final_code := COALESCE(NULLIF(TRIM(p_kode_wali), ''), 'WALI' || RIGHT(TRIM(p_nisn), 4));

    INSERT INTO public.students (
        school_id, teacher_id, nisn, nama_siswa, kelas,
        nama_orang_tua, no_hp_ortu, parent_access_code
    )
    VALUES (
        v_teacher.school_id, v_teacher.id, TRIM(p_nisn), TRIM(p_nama_siswa), COALESCE(NULLIF(TRIM(p_kelas), ''), v_teacher.kelas_binaan),
        TRIM(p_nama_ortu), TRIM(p_no_hp_ortu), UPPER(v_final_code)
    )
    ON CONFLICT (nisn) DO UPDATE SET
        nama_siswa = EXCLUDED.nama_siswa,
        kelas = EXCLUDED.kelas,
        nama_orang_tua = EXCLUDED.nama_orang_tua,
        no_hp_ortu = EXCLUDED.no_hp_ortu,
        parent_access_code = EXCLUDED.parent_access_code,
        teacher_id = v_teacher.id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Peserta TKA ' || p_nama_siswa || ' tersimpan. Kode Akses Orang Tua: ' || UPPER(v_final_code),
        'parent_access_code', UPPER(v_final_code)
    );
END;
$$;


--
-- Name: teacher_bulk_import_students(uuid, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_bulk_import_students(p_teacher_id uuid, p_students_json jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_teacher RECORD;
    v_item JSONB;
    v_nisn VARCHAR;
    v_nama VARCHAR;
    v_kelas VARCHAR;
    v_ortu VARCHAR;
    v_hp VARCHAR;
    v_kode VARCHAR;
    v_count INT := 0;
BEGIN
    SELECT * INTO v_teacher FROM public.staff_accounts
    WHERE id = p_teacher_id AND role IN ('teacher', 'headmaster') AND is_active = TRUE;

    IF NOT FOUND OR v_teacher.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Guru tidak valid.');
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_students_json)
    LOOP
        v_nisn := TRIM(COALESCE(v_item->>'nisn', ''));
        v_nama := TRIM(COALESCE(v_item->>'nama_siswa', ''));
        v_kelas := COALESCE(NULLIF(TRIM(v_item->>'kelas'), ''), v_teacher.kelas_binaan, '6A');
        v_ortu := TRIM(COALESCE(v_item->>'nama_orang_tua', ''));
        v_hp := TRIM(COALESCE(v_item->>'no_hp_ortu', ''));

        IF v_nisn <> '' AND v_nama <> '' THEN
            v_kode := UPPER(COALESCE(NULLIF(TRIM(v_item->>'parent_access_code'), ''), 'WALI' || RIGHT(v_nisn, 4)));

            INSERT INTO public.students (
                school_id, teacher_id, nisn, nama_siswa, kelas,
                nama_orang_tua, no_hp_ortu, parent_access_code
            )
            VALUES (
                v_teacher.school_id, v_teacher.id, v_nisn, v_nama, v_kelas,
                v_ortu, v_hp, v_kode
            )
            ON CONFLICT (nisn) DO UPDATE SET
                nama_siswa = EXCLUDED.nama_siswa,
                kelas = EXCLUDED.kelas,
                nama_orang_tua = EXCLUDED.nama_orang_tua,
                no_hp_ortu = EXCLUDED.no_hp_ortu,
                teacher_id = v_teacher.id;

            v_count := v_count + 1;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'success', true,
        'message', v_count || ' data peserta TKA & kode akses orang tua berhasil diimpor.'
    );
END;
$$;


--
-- Name: teacher_bulk_import_students_secure(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_bulk_import_students_secure(p_session_token text, p_students_json jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_bulk_import_students(v_teacher_id,p_students_json);
end;
$$;


--
-- Name: teacher_create_journal_entry(uuid, uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_create_journal_entry(p_teacher_id uuid, p_student_id uuid, p_activity text, p_teacher_note text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
    v_student RECORD;
    v_milestone_id UUID;
    v_session_id UUID;
    v_checkin_id UUID;
    v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_teacher_id AND role IN ('teacher', 'headmaster') AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun pendidik tidak valid.');
    END IF;

    SELECT * INTO v_student FROM public.students
    WHERE id = p_student_id
      AND (v_staff.school_id IS NULL OR school_id = v_staff.school_id)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan di sekolah Anda.');
    END IF;

    IF NULLIF(TRIM(COALESCE(p_teacher_note, '')), '') IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Catatan/saran pendampingan guru wajib diisi.');
    END IF;

    SELECT id INTO v_milestone_id
    FROM public.learning_milestones
    WHERE student_id = v_student.id
    ORDER BY updated_at DESC NULLS LAST
    LIMIT 1;

    IF v_milestone_id IS NULL THEN
        SELECT id INTO v_session_id
        FROM public.assessment_sessions
        WHERE student_id = v_student.id
        ORDER BY completed_at DESC NULLS LAST
        LIMIT 1;

        IF v_session_id IS NULL THEN
            INSERT INTO public.assessment_sessions (
                student_id, mapel, diagnosed_level, determined_level, score_percentage
            ) VALUES (
                v_student.id, 'Bahasa Indonesia',
                COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
                COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
                0
            )
            RETURNING id INTO v_session_id;
        END IF;

        INSERT INTO public.learning_milestones (
            session_id, student_id, mapel, current_level, target_level,
            generated_module_json, home_action_guide_json
        ) VALUES (
            v_session_id, v_student.id, 'Bahasa Indonesia',
            COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
            COALESCE(v_student.active_level_bindo, 'level_0'::public.cognitive_level_enum),
            '{}'::jsonb, '[]'::jsonb
        )
        RETURNING id INTO v_milestone_id;
    END IF;

    INSERT INTO public.parent_checkins (
        student_id, milestone_id, checkin_date, completed_activity,
        teacher_reply, teacher_id, replied_at, sender_role
    ) VALUES (
        v_student.id, v_milestone_id, v_today,
        COALESCE(NULLIF(TRIM(COALESCE(p_activity, '')), ''), 'Catatan Pendampingan Belajar dari Guru'),
        TRIM(p_teacher_note), v_staff.id, NOW(), 'teacher'
    )
    RETURNING id INTO v_checkin_id;

    RETURN jsonb_build_object(
        'success', true,
        'checkin_id', v_checkin_id,
        'message', 'Catatan Jurnal Pendampingan berhasil dikirim ke Orang Tua!'
    );
END;
$$;


--
-- Name: teacher_create_journal_entry_secure(text, uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_create_journal_entry_secure(p_session_token text, p_student_id uuid, p_activity text, p_teacher_note text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_create_journal_entry(v_teacher_id,p_student_id,p_activity,p_teacher_note);
end;
$$;


--
-- Name: teacher_delete_student(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_delete_student(p_teacher_id uuid, p_student_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_teacher RECORD;
BEGIN
    SELECT * INTO v_teacher FROM public.staff_accounts
    WHERE id = p_teacher_id AND role IN ('teacher', 'headmaster') AND is_active = TRUE;

    IF NOT FOUND OR v_teacher.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak.');
    END IF;

    DELETE FROM public.students
    WHERE id = p_student_id AND school_id = v_teacher.school_id;

    RETURN jsonb_build_object('success', true, 'message', 'Data Peserta TKA berhasil dihapus.');
END;
$$;


--
-- Name: teacher_delete_student_secure(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_delete_student_secure(p_session_token text, p_student_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_delete_student(v_teacher_id,p_student_id);
end;
$$;


--
-- Name: teacher_generate_exam_token(uuid, uuid, character varying, character varying, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_generate_exam_token(p_teacher_id uuid, p_schedule_id uuid, p_token_label character varying DEFAULT 'Token Sesi Utama'::character varying, p_mapel_scope character varying DEFAULT 'Bahasa Indonesia'::character varying, p_duration_minutes integer DEFAULT 90) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_teacher RECORD;
    v_sched RECORD;
    v_token_count INT;
    v_code VARCHAR(12);
    v_clean_mapel VARCHAR;
    v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
    v_cur_time TIME := (NOW() AT TIME ZONE 'Asia/Jakarta')::TIME;
    v_valid_from TIMESTAMPTZ;
    v_valid_until TIMESTAMPTZ;
BEGIN
    SELECT * INTO v_teacher FROM public.staff_accounts
    WHERE id = p_teacher_id AND role = 'teacher' AND is_active = TRUE;

    IF NOT FOUND OR v_teacher.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun Guru tidak valid.');
    END IF;

    v_clean_mapel := TRIM(COALESCE(p_mapel_scope, ''));
    IF v_clean_mapel NOT IN ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris') THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Pilih mata pelajaran spesifik (Bahasa Indonesia, Matematika, atau Bahasa Inggris). Opsi Semua tidak diperbolehkan.'
        );
    END IF;

    PERFORM public.cleanup_out_of_schedule_exam_tokens(v_teacher.school_id);

    SELECT s.*, c.start_date AS cycle_start, c.end_date AS cycle_end
    INTO v_sched
    FROM public.school_exam_schedules s
    JOIN public.mapping_cycles c ON c.id = s.cycle_id
    WHERE s.id = p_schedule_id
      AND s.school_id = v_teacher.school_id
      AND COALESCE(s.is_active, TRUE) = TRUE
      AND c.status = 'active';

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Jadwal uji aktif dari Kepala Sekolah tidak ditemukan.');
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(COALESCE(v_sched.mapel_list, '["Bahasa Indonesia","Matematika"]'::jsonb)) m
        WHERE TRIM(m) = v_clean_mapel
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', format('Mata pelajaran %s tidak termasuk dalam daftar mata uji yang ditetapkan Kepala Sekolah pada jadwal ini.', v_clean_mapel)
        );
    END IF;

    IF v_today < v_sched.cycle_start OR v_today > v_sched.cycle_end THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', format('Tanggal hari ini (%s) berada di luar periode siklus Pengawas (%s s.d. %s).', v_today, v_sched.cycle_start, v_sched.cycle_end)
        );
    END IF;

    IF v_sched.exam_date <> v_today THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', format('Token hanya bisa dirilis sesuai tanggal jadwal Kepala Sekolah (%s). Tanggal hari ini: %s WIB.', v_sched.exam_date, v_today)
        );
    END IF;

    IF v_cur_time < v_sched.start_time OR v_cur_time > v_sched.end_time THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', format('Token hanya bisa dirilis pada jam jadwal sekolah (%s - %s WIB). Sekarang pukul %s WIB.', left(v_sched.start_time::text, 5), left(v_sched.end_time::text, 5), left(v_cur_time::text, 5))
        );
    END IF;

    SELECT COUNT(*) INTO v_token_count
    FROM public.exam_tokens
    WHERE teacher_id = v_teacher.id AND cycle_id = v_sched.cycle_id;

    v_valid_from := GREATEST(NOW(), (v_sched.exam_date + v_sched.start_time) AT TIME ZONE 'Asia/Jakarta');
    v_valid_until := LEAST(
        (v_sched.exam_date + v_sched.end_time) AT TIME ZONE 'Asia/Jakarta',
        v_valid_from + (GREATEST(30, LEAST(240, COALESCE(p_duration_minutes, 90))) || ' minutes')::INTERVAL
    );

    IF v_valid_until <= v_valid_from THEN
        RETURN jsonb_build_object('success', false, 'message', 'Waktu jadwal ujian sekolah sudah berakhir.');
    END IF;

    v_code := 'TKA-' || UPPER(SUBSTRING(MD5(RANDOM()::TEXT || CLOCK_TIMESTAMP()::TEXT) FROM 1 FOR 5));

    INSERT INTO public.exam_tokens (
        cycle_id, schedule_id, school_id, teacher_id, token_code,
        token_label, mapel_scope, valid_from, valid_until, is_open
    ) VALUES (
        v_sched.cycle_id, v_sched.id, v_teacher.school_id, v_teacher.id, v_code,
        COALESCE(NULLIF(TRIM(p_token_label), ''), 'Token Sesi ' || (v_token_count + 1)),
        v_clean_mapel, v_valid_from, v_valid_until, TRUE
    );

    RETURN jsonb_build_object(
        'success', true,
        'token_code', v_code,
        'mapel_scope', v_clean_mapel,
        'valid_until', v_valid_until,
        'total_cycle_tokens', v_token_count + 1,
        'message', 'Token ujian resmi ' || v_code || ' (' || v_clean_mapel || ') berhasil diterbitkan.'
    );
END;
$$;


--
-- Name: teacher_generate_exam_token_secure(text, uuid, character varying, character varying, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_generate_exam_token_secure(p_session_token text, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_generate_exam_token(v_teacher_id,p_schedule_id,p_token_label,p_mapel_scope,p_duration_minutes);
end;
$$;


--
-- Name: teacher_reply_checkin(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_reply_checkin(p_teacher_id uuid, p_checkin_id uuid, p_reply_text text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_staff RECORD;
BEGIN
    SELECT * INTO v_staff FROM public.staff_accounts
    WHERE id = p_teacher_id AND role IN ('teacher', 'headmaster') AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun pendidik tidak valid.');
    END IF;

    IF NULLIF(TRIM(COALESCE(p_reply_text, '')), '') IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Isi balasan guru tidak boleh kosong.');
    END IF;

    UPDATE public.parent_checkins pc
    SET teacher_reply = TRIM(p_reply_text),
        teacher_id = v_staff.id,
        replied_at = NOW()
    FROM public.students st
    WHERE pc.id = p_checkin_id
      AND st.id = pc.student_id
      AND (v_staff.school_id IS NULL OR st.school_id = v_staff.school_id);

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Catatan jurnal tidak ditemukan atau bukan dari sekolah Anda.');
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Respon guru berhasil disimpan ke Jurnal Pendampingan Orang Tua.'
    );
END;
$$;


--
-- Name: teacher_reply_checkin_secure(text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_reply_checkin_secure(p_session_token text, p_checkin_id uuid, p_reply_text text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_reply_checkin(v_teacher_id,p_checkin_id,p_reply_text);
end;
$$;


--
-- Name: teacher_toggle_exam_token(uuid, uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_toggle_exam_token(p_teacher_id uuid, p_token_id uuid, p_is_open boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    UPDATE public.exam_tokens
    SET is_open = p_is_open
    WHERE id = p_token_id AND teacher_id = p_teacher_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Token tidak ditemukan atau bukan milik Anda.');
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'message', CASE WHEN p_is_open THEN 'Token ujian dibuka kembali.' ELSE 'Token ujian ditutup.' END
    );
END;
$$;


--
-- Name: teacher_toggle_exam_token_secure(text, uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_toggle_exam_token_secure(p_session_token text, p_token_id uuid, p_is_open boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_toggle_exam_token(v_teacher_id,p_token_id,p_is_open);
end;
$$;


--
-- Name: teacher_upsert_student(uuid, uuid, character varying, character varying, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_upsert_student(p_teacher_id uuid, p_student_id uuid DEFAULT NULL::uuid, p_nisn character varying DEFAULT NULL::character varying, p_nama_siswa character varying DEFAULT NULL::character varying, p_kelas character varying DEFAULT NULL::character varying, p_nama_ortu character varying DEFAULT NULL::character varying, p_no_hp_ortu character varying DEFAULT NULL::character varying, p_kode_wali character varying DEFAULT NULL::character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_teacher RECORD;
    v_kode VARCHAR;
BEGIN
    SELECT * INTO v_teacher FROM public.staff_accounts
    WHERE id = p_teacher_id AND role IN ('teacher', 'headmaster') AND is_active = TRUE;

    IF NOT FOUND OR v_teacher.school_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun pendidik tidak valid.');
    END IF;

    v_kode := UPPER(COALESCE(NULLIF(TRIM(p_kode_wali), ''), 'WALI' || RIGHT(TRIM(p_nisn), 4)));

    IF p_student_id IS NOT NULL THEN
        UPDATE public.students
        SET nisn = TRIM(p_nisn),
            nama_siswa = TRIM(p_nama_siswa),
            kelas = TRIM(p_kelas),
            nama_orang_tua = TRIM(p_nama_ortu),
            no_hp_ortu = TRIM(p_no_hp_ortu),
            parent_access_code = v_kode
        WHERE id = p_student_id AND school_id = v_teacher.school_id;

        RETURN jsonb_build_object('success', true, 'message', 'Data Peserta TKA berhasil diperbarui.');
    ELSE
        IF EXISTS (SELECT 1 FROM public.students WHERE nisn = TRIM(p_nisn)) THEN
            RETURN jsonb_build_object('success', false, 'message', 'NISN sudah terdaftar di sistem.');
        END IF;

        INSERT INTO public.students (
            school_id, teacher_id, nisn, nama_siswa, kelas,
            nama_orang_tua, no_hp_ortu, parent_access_code
        ) VALUES (
            v_teacher.school_id, v_teacher.id, TRIM(p_nisn), TRIM(p_nama_siswa),
            COALESCE(NULLIF(TRIM(p_kelas), ''), v_teacher.kelas_binaan, '6A'),
            TRIM(p_nama_ortu), TRIM(p_no_hp_ortu), v_kode
        );

        RETURN jsonb_build_object('success', true, 'message', 'Peserta TKA & Kode Wali berhasil ditambahkan.');
    END IF;
END;
$$;


--
-- Name: teacher_upsert_student_secure(text, uuid, character varying, character varying, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.teacher_upsert_student_secure(p_session_token text, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_upsert_student(
    v_teacher_id,p_student_id,p_nisn,p_nama_siswa,p_kelas,p_nama_ortu,p_no_hp_ortu,p_kode_wali
  );
end;
$$;


--
-- Name: tka_ai_draft_created_event(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_ai_draft_created_event() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  insert into public.tka_ai_question_draft_events
    (draft_id, school_id, actor_session_id, event_type, previous_status, new_status, note)
  values (new.id, new.school_id, new.created_by_session_id, 'generated', null,
    'generated_unreviewed', 'Draf AI disimpan; belum ditinjau manusia.');
  return new;
end;
$$;


--
-- Name: tka_ai_draft_events_immutable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_ai_draft_events_immutable() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  raise exception 'Event audit draf AI bersifat append-only';
end;
$$;


--
-- Name: tka_ai_draft_guard_and_audit(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_ai_draft_guard_and_audit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_session public.curator_auth_sessions%rowtype;
  v_framework public.tka_framework_versions%rowtype;
  v_node public.tka_competency_nodes%rowtype;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'generated_unreviewed' or new.reviewer_session_id is not null
       or new.review_note is not null or new.reviewed_at is not null then
      raise exception 'Draf AI wajib dimulai sebagai generated_unreviewed tanpa reviewer';
    end if;

    select * into v_session from public.curator_auth_sessions
      where id = new.created_by_session_id and school_id = new.school_id
        and revoked_at is null and expires_at > now();
    if not found then raise exception 'Sesi pembuat tidak aktif atau sekolah tidak cocok'; end if;

    select * into v_framework from public.tka_framework_versions
      where id = new.framework_version_id and status = 'verified'
        and jenjang = new.jenjang and mapel = new.mapel;
    if not found then raise exception 'Kerangka belum verified atau tidak cocok'; end if;

    select * into v_node from public.tka_competency_nodes
      where id = new.competency_node_id and framework_version_id = new.framework_version_id
        and node_type in ('subkompetensi','subelemen');
    if not found then raise exception 'Node kompetensi tidak valid'; end if;

    if new.cognitive_level_node_id is not null and not exists (
      select 1 from public.tka_competency_nodes
      where id = new.cognitive_level_node_id and framework_version_id = new.framework_version_id
        and node_type = 'level_kognitif'
    ) then raise exception 'Node level kognitif tidak valid'; end if;

    return new;
  elsif tg_op = 'UPDATE' then
    if new.id <> old.id or new.school_id <> old.school_id
       or new.created_by_session_id <> old.created_by_session_id
       or new.framework_version_id <> old.framework_version_id
       or new.competency_node_id <> old.competency_node_id
       or new.cognitive_level_node_id is distinct from old.cognitive_level_node_id
       or new.jenjang <> old.jenjang or new.mapel <> old.mapel
       or new.target_mastery_level <> old.target_mastery_level
       or new.question_type <> old.question_type
       or new.question_payload <> old.question_payload
       or new.evaluation_payload is distinct from old.evaluation_payload
       or new.generator_metadata <> old.generator_metadata
       or new.created_at <> old.created_at then
      raise exception 'Konten dan provenance draf bersifat immutable';
    end if;

    if new.status = old.status then
      raise exception 'Perubahan hanya diperbolehkan untuk transisi status review';
    end if;

    if not (
      (old.status = 'generated_unreviewed' and new.status in ('in_review','revision_requested','rejected')) or
      (old.status = 'in_review' and new.status in ('approved','revision_requested','rejected')) or
      (old.status = 'revision_requested' and new.status in ('in_review','rejected'))
    ) then raise exception 'Transisi status review tidak diizinkan'; end if;

    if new.reviewer_session_id is null or length(trim(coalesce(new.review_note,''))) < 8 then
      raise exception 'Review manusia wajib memiliki sesi reviewer dan catatan minimal 8 karakter';
    end if;

    select * into v_session from public.curator_auth_sessions
      where id = new.reviewer_session_id and school_id = new.school_id
        and revoked_at is null and expires_at > now();
    if not found then raise exception 'Sesi reviewer tidak aktif atau sekolah tidak cocok'; end if;

    new.reviewed_at := now();
    new.updated_at := now();
    insert into public.tka_ai_question_draft_events
      (draft_id, school_id, actor_session_id, event_type, previous_status, new_status, note)
    values (new.id, new.school_id, new.reviewer_session_id, 'review_status_changed',
      old.status, new.status, new.review_note);
    return new;
  end if;
  return null;
end;
$$;


--
-- Name: tka_log_mapping_review_event(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_log_mapping_review_event() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if tg_op = 'INSERT' then
    if new.mapping_status <> 'proposed'
       and (nullif(trim(new.reviewer_ref), '') is null or nullif(trim(new.review_note), '') is null) then
      raise exception 'A reviewer reference and review note are required before a mapping can enter a reviewed state.';
    end if;

    insert into public.tka_mapping_review_events
      (mapping_id, previous_status, new_status, reviewer_ref, review_note)
    values
      (new.id, null, new.mapping_status, new.reviewer_ref,
       coalesce(new.review_note, 'Initial proposal recorded; not approved.'));
    return new;
  end if;

  if old.mapping_status is distinct from new.mapping_status then
    if new.mapping_status <> 'proposed'
       and (nullif(trim(new.reviewer_ref), '') is null or nullif(trim(new.review_note), '') is null) then
      raise exception 'A reviewer reference and review note are required before a mapping can enter a reviewed state.';
    end if;

    insert into public.tka_mapping_review_events
      (mapping_id, previous_status, new_status, reviewer_ref, review_note)
    values
      (new.id, old.mapping_status, new.mapping_status, new.reviewer_ref,
       coalesce(new.review_note, 'Status transition recorded.'));
  end if;

  return new;
end;
$$;


--
-- Name: tka_prevent_mapping_delete(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_prevent_mapping_delete() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  raise exception 'Question competency mappings cannot be deleted; change mapping_status instead.';
end;
$$;


--
-- Name: tka_prevent_review_event_mutation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_prevent_review_event_mutation() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  raise exception 'Review events are immutable; record a new event instead.';
end;
$$;


--
-- Name: tka_v1_1_log_question_release_gate_event(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_v1_1_log_question_release_gate_event() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog'
    AS $$
begin
  insert into public.tka_v1_1_question_release_gate_events
    (question_id, previous_status, new_status, audit_batch, review_note, actor_ref)
  values
    (new.question_id, case when tg_op = 'INSERT' then null else old.review_status end,
     new.review_status, new.audit_batch, new.review_note, new.reviewed_by);
  return new;
end;
$$;


--
-- Name: tka_v1_1_question_is_releasable(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tka_v1_1_question_is_releasable(p_question_id uuid) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'pg_catalog'
    AS $$
  select exists (
    select 1
    from public.question_bank q
    join public.tka_v1_1_question_release_gate g
      on g.question_id = q.id
    join public.tka_question_competency_mappings m
      on m.question_id = q.id
     and m.mapping_role = 'primary'
     and m.mapping_status = 'approved'
    join public.tka_competency_nodes n
      on n.id = m.competency_node_id
    join public.tka_framework_versions f
      on f.id = n.framework_version_id
     and f.status = 'verified'
    where q.id = p_question_id
      and q.is_active is true
      and q.jenjang in ('SD','SMP')
      and q.mapel in ('Bahasa Indonesia','Matematika')
      and g.review_status = 'content_pass'
  );
$$;


--
-- Name: FUNCTION tka_v1_1_question_is_releasable(p_question_id uuid); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.tka_v1_1_question_is_releasable(p_question_id uuid) IS 'True only for active SD/SMP BI/Mathematics questions with content_pass, verified framework, and approved primary mapping.';


--
-- Name: trg_cleanup_tokens_on_schedule_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.trg_cleanup_tokens_on_schedule_change() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF TG_TABLE_NAME = 'school_exam_schedules' THEN
        PERFORM public.cleanup_out_of_schedule_exam_tokens(COALESCE(NEW.school_id, OLD.school_id));
    ELSE
        PERFORM public.cleanup_out_of_schedule_exam_tokens(NULL);
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: assessment_cycles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assessment_cycles (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    nama_siklus character varying(120) NOT NULL,
    deskripsi text,
    tanggal_mulai timestamp with time zone NOT NULL,
    tanggal_selesai timestamp with time zone NOT NULL,
    token_sesi character varying(10) NOT NULL,
    status public.cycle_status_enum DEFAULT 'draft'::public.cycle_status_enum,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: assessment_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assessment_sessions (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    student_id uuid NOT NULL,
    cycle_id uuid,
    mapel character varying(50) NOT NULL,
    raw_answers_json jsonb,
    skor_per_level_json jsonb,
    diagnosed_level public.cognitive_level_enum,
    weak_sub_elements_json jsonb,
    completed_at timestamp with time zone DEFAULT now(),
    token_code character varying(30),
    score_percentage integer DEFAULT 0,
    answers_audit jsonb DEFAULT '[]'::jsonb,
    determined_level public.cognitive_level_enum DEFAULT 'level_0'::public.cognitive_level_enum,
    cognitive_analysis jsonb DEFAULT '{}'::jsonb,
    schedule_id uuid
);


--
-- Name: curator_access_credentials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.curator_access_credentials (
    school_id uuid NOT NULL,
    pin_hash text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid
);


--
-- Name: curator_auth_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.curator_auth_attempts (
    npsn text NOT NULL,
    failed_attempts integer DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: curator_auth_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.curator_auth_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    school_id uuid NOT NULL,
    token_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone
);


--
-- Name: curator_question_drafts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.curator_question_drafts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    school_id uuid,
    npsn character varying NOT NULL,
    author_name character varying DEFAULT 'Pendidik Sekolah'::character varying NOT NULL,
    author_role character varying DEFAULT 'teacher'::character varying NOT NULL,
    mapel character varying NOT NULL,
    jenjang character varying DEFAULT 'SD'::character varying NOT NULL,
    elemen character varying,
    sub_elemen character varying,
    target_level character varying DEFAULT 'level_0'::character varying NOT NULL,
    suggested_level character varying,
    question_type character varying DEFAULT 'pg_tunggal'::character varying NOT NULL,
    competency_indicator text,
    stimulus_type character varying DEFAULT 'none'::character varying NOT NULL,
    stimulus_data jsonb,
    question_text text NOT NULL,
    options_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    correct_answer jsonb DEFAULT '0'::jsonb NOT NULL,
    hint_text text,
    explanation_text text,
    linked_group_id uuid,
    linked_order integer DEFAULT 1 NOT NULL,
    rubric_scores_json jsonb DEFAULT '{}'::jsonb,
    rubric_total_score integer DEFAULT 0 NOT NULL,
    curation_status character varying DEFAULT 'PERLU REVISI'::character varying NOT NULL,
    ai_feedback_json jsonb DEFAULT '{}'::jsonb,
    is_in_practice_bank boolean DEFAULT false NOT NULL,
    promoted_question_id uuid,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: diagnostic_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.diagnostic_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    mapel character varying(40) NOT NULL,
    determined_level character varying(20) NOT NULL,
    score_percentage integer DEFAULT 0 NOT NULL,
    answers_detail jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: exam_token_usages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.exam_token_usages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    token_id uuid NOT NULL,
    student_id uuid NOT NULL,
    mapel character varying(40) NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    status character varying(20) DEFAULT 'in_progress'::character varying NOT NULL,
    used_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT exam_token_usages_status_check CHECK (((status)::text = ANY ((ARRAY['in_progress'::character varying, 'completed'::character varying])::text[])))
);


--
-- Name: exam_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.exam_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    cycle_id uuid NOT NULL,
    schedule_id uuid NOT NULL,
    school_id uuid NOT NULL,
    teacher_id uuid NOT NULL,
    token_code character varying(12) NOT NULL,
    token_label character varying(80) DEFAULT 'Token Sesi Utama'::character varying NOT NULL,
    mapel_scope character varying(40) DEFAULT 'Bahasa Indonesia'::character varying NOT NULL,
    valid_from timestamp with time zone NOT NULL,
    valid_until timestamp with time zone NOT NULL,
    is_open boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    usage_count integer DEFAULT 0 NOT NULL,
    CONSTRAINT chk_token_window CHECK ((valid_until > valid_from)),
    CONSTRAINT exam_tokens_mapel_scope_check CHECK (((mapel_scope)::text = ANY (ARRAY['Bahasa Indonesia'::text, 'Matematika'::text, 'Bahasa Inggris'::text])))
);


--
-- Name: hero_announcements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hero_announcements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(180) NOT NULL,
    subtitle text,
    cta_label character varying(60) DEFAULT 'Mulai Sekarang'::character varying NOT NULL,
    target_role character varying(30) DEFAULT 'student'::character varying NOT NULL,
    theme_style character varying(20) DEFAULT 'light_blue'::character varying NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 1 NOT NULL,
    created_by uuid,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    image_url text,
    cta_url text
);


--
-- Name: independent_practice_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.independent_practice_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    schedule_id uuid NOT NULL,
    school_id uuid NOT NULL,
    student_id uuid,
    student_nisn character varying NOT NULL,
    student_name character varying NOT NULL,
    mapel character varying NOT NULL,
    total_questions integer NOT NULL,
    correct_count integer NOT NULL,
    score_percentage integer NOT NULL,
    answers_summary_json jsonb DEFAULT '[]'::jsonb,
    completed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: independent_practice_schedules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.independent_practice_schedules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    school_id uuid NOT NULL,
    npsn character varying NOT NULL,
    title character varying NOT NULL,
    mapel character varying NOT NULL,
    jenjang character varying DEFAULT 'SD'::character varying NOT NULL,
    question_count integer DEFAULT 15 NOT NULL,
    duration_minutes integer DEFAULT 30 NOT NULL,
    start_date date DEFAULT CURRENT_DATE NOT NULL,
    end_date date DEFAULT (CURRENT_DATE + 7) NOT NULL,
    question_source character varying DEFAULT 'mixed'::character varying NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT independent_practice_schedules_question_count_check CHECK (((question_count >= 10) AND (question_count <= 30)))
);


--
-- Name: independent_practice_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.independent_practice_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    schedule_id uuid NOT NULL,
    token_hash bytea NOT NULL,
    question_ids uuid[] NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '03:00:00'::interval) NOT NULL,
    completed_at timestamp with time zone
);

ALTER TABLE ONLY public.independent_practice_sessions FORCE ROW LEVEL SECURITY;


--
-- Name: landing_editor_packages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.landing_editor_packages (
    id text NOT NULL,
    draft_packages jsonb NOT NULL,
    published_packages jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    published_at timestamp with time zone,
    CONSTRAINT landing_editor_packages_id_check CHECK ((id = 'pandu-tka'::text))
);


--
-- Name: landing_editor_products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.landing_editor_products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    category text DEFAULT 'Program'::text NOT NULL,
    short_description text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    content jsonb DEFAULT '{}'::jsonb NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT landing_editor_products_description_length CHECK ((char_length(description) <= 5000)),
    CONSTRAINT landing_editor_products_name_length CHECK (((char_length(name) >= 2) AND (char_length(name) <= 120))),
    CONSTRAINT landing_editor_products_short_description_length CHECK ((char_length(short_description) <= 240)),
    CONSTRAINT landing_editor_products_slug_format CHECK ((slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
    CONSTRAINT landing_editor_products_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text])))
);


--
-- Name: landing_lead_preview_tests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.landing_lead_preview_tests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    school_name text NOT NULL,
    npsn character varying(8),
    contact_name text NOT NULL,
    whatsapp text NOT NULL,
    interest_package text,
    notes text,
    source text DEFAULT 'preview_test'::text NOT NULL,
    landing_path text,
    consent_at timestamp with time zone
);


--
-- Name: landing_lead_rate_limits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.landing_lead_rate_limits (
    key_hash text NOT NULL,
    window_start timestamp with time zone NOT NULL,
    hit_count integer DEFAULT 0 NOT NULL,
    CONSTRAINT landing_lead_rate_limits_hit_count_check CHECK ((hit_count >= 0))
);


--
-- Name: landing_leads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.landing_leads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    school_name text NOT NULL,
    npsn character varying(8),
    education_level text,
    contact_name text NOT NULL,
    contact_role text,
    whatsapp text NOT NULL,
    interest_package text,
    region text,
    notes text,
    source text DEFAULT 'website'::text NOT NULL,
    utm_source text,
    utm_medium text,
    utm_campaign text,
    landing_path text,
    consent_at timestamp with time zone,
    sheet_sync_status text DEFAULT 'pending'::text NOT NULL,
    sheet_synced_at timestamp with time zone,
    sheet_sync_error text,
    CONSTRAINT landing_leads_npsn_format CHECK (((npsn IS NULL) OR ((npsn)::text ~ '^[0-9]{8}$'::text))),
    CONSTRAINT landing_leads_sheet_sync_status_check CHECK ((sheet_sync_status = ANY (ARRAY['pending'::text, 'synced'::text, 'failed'::text, 'not_configured'::text])))
);


--
-- Name: learning_milestones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.learning_milestones (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    session_id uuid NOT NULL,
    student_id uuid NOT NULL,
    mapel character varying(50) NOT NULL,
    current_level public.cognitive_level_enum NOT NULL,
    target_level public.cognitive_level_enum NOT NULL,
    generated_module_json jsonb NOT NULL,
    home_action_guide_json jsonb NOT NULL,
    pos_1_done boolean DEFAULT false,
    pos_1_notes text,
    pos_2_drill_stars integer DEFAULT 0,
    pos_3_gatekeeper_score numeric(5,2),
    status public.milestone_status_enum DEFAULT 'in_progress'::public.milestone_status_enum,
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT learning_milestones_pos_2_drill_stars_check CHECK (((pos_2_drill_stars >= 0) AND (pos_2_drill_stars <= 3)))
);


--
-- Name: mapping_cycles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mapping_cycles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    supervisor_id uuid NOT NULL,
    cycle_name character varying(120) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_cycle_dates CHECK ((end_date >= start_date)),
    CONSTRAINT mapping_cycles_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'active'::character varying, 'closed'::character varying])::text[])))
);


--
-- Name: parent_auth_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.parent_auth_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    token_hash bytea NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '12:00:00'::interval) NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    revoked_at timestamp with time zone
);

ALTER TABLE ONLY public.parent_auth_sessions FORCE ROW LEVEL SECURITY;


--
-- Name: parent_checkins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.parent_checkins (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    student_id uuid NOT NULL,
    milestone_id uuid NOT NULL,
    checkin_date date DEFAULT CURRENT_DATE NOT NULL,
    completed_activity text NOT NULL,
    parent_note text,
    teacher_reply text,
    created_at timestamp with time zone DEFAULT now(),
    replied_at timestamp with time zone,
    teacher_id uuid,
    sender_role character varying(20) DEFAULT 'parent'::character varying NOT NULL
);


--
-- Name: parent_login_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.parent_login_attempts (
    nisn_hash bytea NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    window_started_at timestamp with time zone DEFAULT now() NOT NULL,
    locked_until timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.parent_login_attempts FORCE ROW LEVEL SECURITY;


--
-- Name: question_bank; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.question_bank (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    jenjang character varying(20) DEFAULT 'SEMUA'::character varying,
    mapel character varying(50) NOT NULL,
    elemen character varying(80) NOT NULL,
    sub_elemen character varying(100) NOT NULL,
    cognitive_level public.question_level_enum,
    question_type public.question_type_enum NOT NULL,
    stimulus_type public.stimulus_type_enum DEFAULT 'teks'::public.stimulus_type_enum NOT NULL,
    stimulus_payload jsonb,
    pertanyaan text,
    opsi_kunci_json jsonb,
    petunjuk_visual text,
    is_curated boolean DEFAULT false,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    school_id uuid,
    competency_indicator text,
    stimulus_data jsonb,
    hint_text text,
    explanation_text text,
    is_official_exam boolean DEFAULT true NOT NULL,
    is_drill_available boolean DEFAULT true NOT NULL,
    level_code character varying(20) DEFAULT 'level_0'::character varying NOT NULL,
    question_text text,
    options_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    correct_answer jsonb DEFAULT '0'::jsonb NOT NULL,
    stimulus_content jsonb,
    is_active boolean DEFAULT true NOT NULL,
    level character varying(30),
    created_by_staff_id uuid,
    linked_group_id uuid,
    linked_order integer DEFAULT 1 NOT NULL
);


--
-- Name: school_exam_schedules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.school_exam_schedules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    cycle_id uuid NOT NULL,
    school_id uuid NOT NULL,
    created_by uuid NOT NULL,
    session_label character varying(100) DEFAULT 'Sesi Utama Sekolah'::character varying NOT NULL,
    exam_date date NOT NULL,
    start_time time without time zone DEFAULT '07:30:00'::time without time zone NOT NULL,
    end_time time without time zone DEFAULT '12:00:00'::time without time zone NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    mapel_list jsonb DEFAULT '["Bahasa Indonesia", "Matematika"]'::jsonb NOT NULL
);


--
-- Name: schools; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schools (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    npsn character varying(16) NOT NULL,
    nama_sekolah character varying(150) NOT NULL,
    jenjang character varying(20) DEFAULT 'SD'::character varying,
    alamat text,
    kecamatan character varying(100),
    kabupaten character varying(100) DEFAULT 'Pacitan'::character varying,
    kop_header_json jsonb DEFAULT '{"baris_1": "PEMERINTAH KABUPATEN PACITAN", "baris_2": "DINAS PENDIDIKAN", "baris_3": "", "alamat_kontak": "", "logo_kiri_url": "", "logo_kanan_url": ""}'::jsonb,
    nama_kepsek character varying(150),
    nip_kepsek character varying(30),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    supervisor_id uuid,
    ks_password_hash text DEFAULT '123456'::text,
    curator_access_active boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    curator_password_changed_at timestamp with time zone
);


--
-- Name: staff_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_accounts (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    role character varying(20) NOT NULL,
    login_id character varying(30) NOT NULL,
    pin_code character varying(32) DEFAULT '123456'::character varying NOT NULL,
    nama_lengkap character varying(150) NOT NULL,
    jabatan character varying(100),
    school_id uuid,
    supervisor_id uuid,
    kelas_binaan character varying(30),
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT staff_accounts_role_check CHECK (((role)::text = ANY ((ARRAY['super_admin'::character varying, 'supervisor'::character varying, 'headmaster'::character varying, 'teacher'::character varying])::text[])))
);


--
-- Name: staff_login_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_login_attempts (
    login_id_hash bytea NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    window_started_at timestamp with time zone DEFAULT now() NOT NULL,
    locked_until timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.staff_login_attempts FORCE ROW LEVEL SECURITY;


--
-- Name: staff_monitoring_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_monitoring_sessions (
    id uuid DEFAULT extensions.gen_random_uuid() NOT NULL,
    staff_id uuid NOT NULL,
    token_hash bytea NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone
);


--
-- Name: student_auth_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_auth_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    token_hash bytea NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    last_seen_at timestamp with time zone
);

ALTER TABLE ONLY public.student_auth_sessions FORCE ROW LEVEL SECURITY;


--
-- Name: student_drill_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_drill_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    question_id uuid NOT NULL,
    mapel character varying(40) NOT NULL,
    level_code character varying(20) NOT NULL,
    is_correct boolean NOT NULL,
    stars_earned integer DEFAULT 0 NOT NULL,
    attempted_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: student_exam_monitoring_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_exam_monitoring_sessions (
    id uuid DEFAULT extensions.gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    token_id uuid NOT NULL,
    mapel text NOT NULL,
    token_hash bytea NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone
);


--
-- Name: student_exam_presence; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_exam_presence (
    student_id uuid NOT NULL,
    token_id uuid NOT NULL,
    mapel text NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    is_visible boolean DEFAULT true NOT NULL
);


--
-- Name: student_login_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_login_attempts (
    nisn_hash bytea NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    window_started_at timestamp with time zone DEFAULT now() NOT NULL,
    locked_until timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.student_login_attempts FORCE ROW LEVEL SECURITY;


--
-- Name: students; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.students (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    school_id uuid NOT NULL,
    nisn character varying(20) NOT NULL,
    nama_siswa character varying(150) NOT NULL,
    kelas character varying(30) DEFAULT '6'::character varying,
    tahun_ajaran character varying(20) DEFAULT '2026/2027'::character varying,
    parent_access_code character varying(12) NOT NULL,
    active_level_bindo public.cognitive_level_enum DEFAULT 'level_0'::public.cognitive_level_enum,
    active_level_mtk public.cognitive_level_enum DEFAULT 'level_0'::public.cognitive_level_enum,
    streak_count integer DEFAULT 0,
    last_drill_date date,
    badges_json jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    teacher_id uuid,
    nama_orang_tua character varying(150),
    no_hp_ortu character varying(25),
    student_password character varying(60),
    active_level_bing public.cognitive_level_enum DEFAULT 'level_0'::public.cognitive_level_enum,
    must_change_password boolean DEFAULT false NOT NULL
);


--
-- Name: COLUMN students.must_change_password; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.students.must_change_password IS 'Legacy compatibility field. Student password changes are optional; this flag must remain false.';


--
-- Name: supervisor_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.supervisor_reports (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    supervisor_id uuid NOT NULL,
    school_id uuid,
    cycle_id uuid,
    report_title character varying(255) NOT NULL,
    report_period character varying(100) DEFAULT ''::character varying,
    summary_findings text NOT NULL,
    follow_up_plan text DEFAULT ''::text,
    status character varying(30) DEFAULT 'terkirim'::character varying NOT NULL,
    admin_feedback text,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: tka_ai_question_draft_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_ai_question_draft_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    draft_id uuid NOT NULL,
    school_id uuid NOT NULL,
    actor_session_id uuid NOT NULL,
    event_type text NOT NULL,
    previous_status text,
    new_status text NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tka_ai_question_draft_events_event_type_check CHECK ((event_type = ANY (ARRAY['generated'::text, 'review_status_changed'::text]))),
    CONSTRAINT tka_ai_question_draft_events_new_status_check CHECK ((new_status = ANY (ARRAY['generated_unreviewed'::text, 'in_review'::text, 'revision_requested'::text, 'approved'::text, 'rejected'::text])))
);

ALTER TABLE ONLY public.tka_ai_question_draft_events FORCE ROW LEVEL SECURITY;


--
-- Name: TABLE tka_ai_question_draft_events; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_ai_question_draft_events IS 'Append-only human review audit trail for isolated V1.1 AI drafts.';


--
-- Name: tka_ai_question_drafts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_ai_question_drafts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    school_id uuid NOT NULL,
    created_by_session_id uuid NOT NULL,
    framework_version_id uuid NOT NULL,
    competency_node_id uuid NOT NULL,
    cognitive_level_node_id uuid,
    jenjang text NOT NULL,
    mapel text NOT NULL,
    target_mastery_level text NOT NULL,
    question_type text NOT NULL,
    question_payload jsonb NOT NULL,
    evaluation_payload jsonb,
    generator_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    status text DEFAULT 'generated_unreviewed'::text NOT NULL,
    reviewer_session_id uuid,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    reviewed_at timestamp with time zone,
    CONSTRAINT tka_ai_question_drafts_generator_metadata_check CHECK ((jsonb_typeof(generator_metadata) = 'object'::text)),
    CONSTRAINT tka_ai_question_drafts_jenjang_check CHECK ((jenjang = ANY (ARRAY['SD'::text, 'SMP'::text]))),
    CONSTRAINT tka_ai_question_drafts_mapel_check CHECK ((mapel = ANY (ARRAY['Bahasa Indonesia'::text, 'Matematika'::text]))),
    CONSTRAINT tka_ai_question_drafts_question_payload_check CHECK ((jsonb_typeof(question_payload) = 'object'::text)),
    CONSTRAINT tka_ai_question_drafts_question_type_check CHECK ((question_type = ANY (ARRAY['pg_tunggal'::text, 'pgk_mcma'::text, 'pgk_kategori'::text]))),
    CONSTRAINT tka_ai_question_drafts_status_check CHECK ((status = ANY (ARRAY['generated_unreviewed'::text, 'in_review'::text, 'revision_requested'::text, 'approved'::text, 'rejected'::text]))),
    CONSTRAINT tka_ai_question_drafts_target_mastery_level_check CHECK ((target_mastery_level = ANY (ARRAY['intervensi'::text, 'level_0'::text, 'level_1_2'::text, 'cakap'::text, 'mahir'::text])))
);

ALTER TABLE ONLY public.tka_ai_question_drafts FORCE ROW LEVEL SECURITY;


--
-- Name: TABLE tka_ai_question_drafts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_ai_question_drafts IS 'Isolated PANDU TKA V1.1 AI drafts. Never a practice or official exam bank.';


--
-- Name: tka_competency_nodes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_competency_nodes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    framework_version_id uuid NOT NULL,
    parent_id uuid,
    node_type text NOT NULL,
    code text NOT NULL,
    label text NOT NULL,
    description text,
    source_page text,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tka_competency_nodes_node_type_check CHECK ((node_type = ANY (ARRAY['elemen'::text, 'subelemen'::text, 'kompetensi'::text, 'subkompetensi'::text, 'indikator'::text, 'level_kognitif'::text])))
);


--
-- Name: TABLE tka_competency_nodes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_competency_nodes IS 'V1.1: hierarchical competency taxonomy nodes sourced from verified framework versions.';


--
-- Name: tka_framework_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_framework_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    jenjang text NOT NULL,
    mapel text NOT NULL,
    version_label text NOT NULL,
    source_name text NOT NULL,
    source_url text,
    source_document_date date,
    status text DEFAULT 'draft'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tka_framework_versions_jenjang_check CHECK ((jenjang = ANY (ARRAY['SD'::text, 'SMP'::text, 'SMA'::text, 'SMK'::text, 'MA'::text, 'MAK'::text]))),
    CONSTRAINT tka_framework_versions_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'verified'::text, 'superseded'::text])))
);


--
-- Name: TABLE tka_framework_versions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_framework_versions IS 'V1.1: versioned official TKA framework references; additive and isolated from V1 tables.';


--
-- Name: tka_mapping_review_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_mapping_review_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    mapping_id uuid NOT NULL,
    previous_status text,
    new_status text NOT NULL,
    reviewer_ref text,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tka_mapping_review_events_new_status_check CHECK ((new_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text]))),
    CONSTRAINT tka_mapping_review_events_previous_status_check CHECK (((previous_status IS NULL) OR (previous_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text]))))
);


--
-- Name: TABLE tka_mapping_review_events; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_mapping_review_events IS 'V1.1: append-only review history for question competency mapping decisions.';


--
-- Name: tka_question_competency_mappings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_question_competency_mappings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    question_id uuid NOT NULL,
    competency_node_id uuid NOT NULL,
    mapping_role text DEFAULT 'primary'::text NOT NULL,
    mapping_status text DEFAULT 'proposed'::text NOT NULL,
    confidence numeric(4,3),
    rationale text,
    evidence_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    reviewer_ref text,
    review_note text,
    CONSTRAINT tka_question_competency_mappings_confidence_check CHECK (((confidence IS NULL) OR ((confidence >= (0)::numeric) AND (confidence <= (1)::numeric)))),
    CONSTRAINT tka_question_competency_mappings_mapping_role_check CHECK ((mapping_role = ANY (ARRAY['primary'::text, 'secondary'::text]))),
    CONSTRAINT tka_question_competency_mappings_mapping_status_check CHECK ((mapping_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text])))
);


--
-- Name: TABLE tka_question_competency_mappings; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_question_competency_mappings IS 'V1.1: proposed/reviewed mapping of existing question_bank rows to competency nodes; does not modify question_bank.';


--
-- Name: tka_v1_1_question_release_gate; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_v1_1_question_release_gate (
    question_id uuid NOT NULL,
    jenjang text NOT NULL,
    mapel text NOT NULL,
    review_status text DEFAULT 'pending_review'::text NOT NULL,
    audit_batch text,
    review_note text,
    reviewed_at timestamp with time zone,
    reviewed_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tka_v1_1_question_release_gate_jenjang_check CHECK ((jenjang = ANY (ARRAY['SD'::text, 'SMP'::text]))),
    CONSTRAINT tka_v1_1_question_release_gate_mapel_check CHECK ((mapel = ANY (ARRAY['Bahasa Indonesia'::text, 'Matematika'::text]))),
    CONSTRAINT tka_v1_1_question_release_gate_review_status_check CHECK ((review_status = ANY (ARRAY['pending_review'::text, 'content_pass'::text, 'revised_pending_recheck'::text, 'hold_visual'::text, 'hold_source'::text, 'hold_evidence'::text, 'hold_safety'::text])))
);

ALTER TABLE ONLY public.tka_v1_1_question_release_gate FORCE ROW LEVEL SECURITY;


--
-- Name: TABLE tka_v1_1_question_release_gate; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_v1_1_question_release_gate IS 'V1.1-only fail-closed content review gate. Does not alter shared question_bank active status or V1 history.';


--
-- Name: tka_v1_1_question_release_gate_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tka_v1_1_question_release_gate_events (
    id bigint NOT NULL,
    question_id uuid NOT NULL,
    previous_status text,
    new_status text NOT NULL,
    audit_batch text,
    review_note text,
    actor_ref text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.tka_v1_1_question_release_gate_events FORCE ROW LEVEL SECURITY;


--
-- Name: TABLE tka_v1_1_question_release_gate_events; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tka_v1_1_question_release_gate_events IS 'Append-only event log for V1.1 question release gate status changes.';


--
-- Name: tka_v1_1_question_release_gate_events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.tka_v1_1_question_release_gate_events ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.tka_v1_1_question_release_gate_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: user_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_profiles (
    user_id uuid NOT NULL,
    school_id uuid,
    role public.user_role_enum NOT NULL,
    nama_lengkap character varying(150) NOT NULL,
    nip character varying(30),
    jabatan character varying(100),
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: assessment_cycles assessment_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_cycles
    ADD CONSTRAINT assessment_cycles_pkey PRIMARY KEY (id);


--
-- Name: assessment_cycles assessment_cycles_token_sesi_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_cycles
    ADD CONSTRAINT assessment_cycles_token_sesi_key UNIQUE (token_sesi);


--
-- Name: assessment_sessions assessment_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_sessions
    ADD CONSTRAINT assessment_sessions_pkey PRIMARY KEY (id);


--
-- Name: assessment_sessions assessment_sessions_student_id_cycle_id_mapel_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_sessions
    ADD CONSTRAINT assessment_sessions_student_id_cycle_id_mapel_key UNIQUE (student_id, cycle_id, mapel);


--
-- Name: curator_access_credentials curator_access_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_access_credentials
    ADD CONSTRAINT curator_access_credentials_pkey PRIMARY KEY (school_id);


--
-- Name: curator_auth_attempts curator_auth_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_auth_attempts
    ADD CONSTRAINT curator_auth_attempts_pkey PRIMARY KEY (npsn);


--
-- Name: curator_auth_sessions curator_auth_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_auth_sessions
    ADD CONSTRAINT curator_auth_sessions_pkey PRIMARY KEY (id);


--
-- Name: curator_auth_sessions curator_auth_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_auth_sessions
    ADD CONSTRAINT curator_auth_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: curator_question_drafts curator_question_drafts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_question_drafts
    ADD CONSTRAINT curator_question_drafts_pkey PRIMARY KEY (id);


--
-- Name: diagnostic_sessions diagnostic_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.diagnostic_sessions
    ADD CONSTRAINT diagnostic_sessions_pkey PRIMARY KEY (id);


--
-- Name: exam_token_usages exam_token_usages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_token_usages
    ADD CONSTRAINT exam_token_usages_pkey PRIMARY KEY (id);


--
-- Name: exam_token_usages exam_token_usages_token_id_student_id_mapel_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_token_usages
    ADD CONSTRAINT exam_token_usages_token_id_student_id_mapel_key UNIQUE (token_id, student_id, mapel);


--
-- Name: exam_tokens exam_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_tokens
    ADD CONSTRAINT exam_tokens_pkey PRIMARY KEY (id);


--
-- Name: exam_tokens exam_tokens_token_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_tokens
    ADD CONSTRAINT exam_tokens_token_code_key UNIQUE (token_code);


--
-- Name: hero_announcements hero_announcements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hero_announcements
    ADD CONSTRAINT hero_announcements_pkey PRIMARY KEY (id);


--
-- Name: independent_practice_attempts independent_practice_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_attempts
    ADD CONSTRAINT independent_practice_attempts_pkey PRIMARY KEY (id);


--
-- Name: independent_practice_schedules independent_practice_schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_schedules
    ADD CONSTRAINT independent_practice_schedules_pkey PRIMARY KEY (id);


--
-- Name: independent_practice_sessions independent_practice_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_sessions
    ADD CONSTRAINT independent_practice_sessions_pkey PRIMARY KEY (id);


--
-- Name: independent_practice_sessions independent_practice_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_sessions
    ADD CONSTRAINT independent_practice_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: landing_editor_packages landing_editor_packages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.landing_editor_packages
    ADD CONSTRAINT landing_editor_packages_pkey PRIMARY KEY (id);


--
-- Name: landing_editor_products landing_editor_products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.landing_editor_products
    ADD CONSTRAINT landing_editor_products_pkey PRIMARY KEY (id);


--
-- Name: landing_editor_products landing_editor_products_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.landing_editor_products
    ADD CONSTRAINT landing_editor_products_slug_key UNIQUE (slug);


--
-- Name: landing_lead_preview_tests landing_lead_preview_tests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.landing_lead_preview_tests
    ADD CONSTRAINT landing_lead_preview_tests_pkey PRIMARY KEY (id);


--
-- Name: landing_lead_rate_limits landing_lead_rate_limits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.landing_lead_rate_limits
    ADD CONSTRAINT landing_lead_rate_limits_pkey PRIMARY KEY (key_hash, window_start);


--
-- Name: landing_leads landing_leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.landing_leads
    ADD CONSTRAINT landing_leads_pkey PRIMARY KEY (id);


--
-- Name: learning_milestones learning_milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_milestones
    ADD CONSTRAINT learning_milestones_pkey PRIMARY KEY (id);


--
-- Name: mapping_cycles mapping_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mapping_cycles
    ADD CONSTRAINT mapping_cycles_pkey PRIMARY KEY (id);


--
-- Name: parent_auth_sessions parent_auth_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_auth_sessions
    ADD CONSTRAINT parent_auth_sessions_pkey PRIMARY KEY (id);


--
-- Name: parent_auth_sessions parent_auth_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_auth_sessions
    ADD CONSTRAINT parent_auth_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: parent_checkins parent_checkins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_checkins
    ADD CONSTRAINT parent_checkins_pkey PRIMARY KEY (id);


--
-- Name: parent_login_attempts parent_login_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_login_attempts
    ADD CONSTRAINT parent_login_attempts_pkey PRIMARY KEY (nisn_hash);


--
-- Name: question_bank question_bank_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.question_bank
    ADD CONSTRAINT question_bank_pkey PRIMARY KEY (id);


--
-- Name: school_exam_schedules school_exam_schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.school_exam_schedules
    ADD CONSTRAINT school_exam_schedules_pkey PRIMARY KEY (id);


--
-- Name: schools schools_npsn_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schools
    ADD CONSTRAINT schools_npsn_key UNIQUE (npsn);


--
-- Name: schools schools_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schools
    ADD CONSTRAINT schools_pkey PRIMARY KEY (id);


--
-- Name: staff_accounts staff_accounts_login_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_accounts
    ADD CONSTRAINT staff_accounts_login_id_key UNIQUE (login_id);


--
-- Name: staff_accounts staff_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_accounts
    ADD CONSTRAINT staff_accounts_pkey PRIMARY KEY (id);


--
-- Name: staff_login_attempts staff_login_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_login_attempts
    ADD CONSTRAINT staff_login_attempts_pkey PRIMARY KEY (login_id_hash);


--
-- Name: staff_monitoring_sessions staff_monitoring_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_monitoring_sessions
    ADD CONSTRAINT staff_monitoring_sessions_pkey PRIMARY KEY (id);


--
-- Name: staff_monitoring_sessions staff_monitoring_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_monitoring_sessions
    ADD CONSTRAINT staff_monitoring_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: student_auth_sessions student_auth_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_auth_sessions
    ADD CONSTRAINT student_auth_sessions_pkey PRIMARY KEY (id);


--
-- Name: student_auth_sessions student_auth_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_auth_sessions
    ADD CONSTRAINT student_auth_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: student_drill_logs student_drill_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_drill_logs
    ADD CONSTRAINT student_drill_logs_pkey PRIMARY KEY (id);


--
-- Name: student_exam_monitoring_sessions student_exam_monitoring_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_exam_monitoring_sessions
    ADD CONSTRAINT student_exam_monitoring_sessions_pkey PRIMARY KEY (id);


--
-- Name: student_exam_monitoring_sessions student_exam_monitoring_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_exam_monitoring_sessions
    ADD CONSTRAINT student_exam_monitoring_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: student_exam_presence student_exam_presence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_exam_presence
    ADD CONSTRAINT student_exam_presence_pkey PRIMARY KEY (student_id, token_id, mapel);


--
-- Name: student_login_attempts student_login_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_login_attempts
    ADD CONSTRAINT student_login_attempts_pkey PRIMARY KEY (nisn_hash);


--
-- Name: students students_nisn_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_nisn_key UNIQUE (nisn);


--
-- Name: students students_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (id);


--
-- Name: supervisor_reports supervisor_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supervisor_reports
    ADD CONSTRAINT supervisor_reports_pkey PRIMARY KEY (id);


--
-- Name: tka_ai_question_draft_events tka_ai_question_draft_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_draft_events
    ADD CONSTRAINT tka_ai_question_draft_events_pkey PRIMARY KEY (id);


--
-- Name: tka_ai_question_drafts tka_ai_question_drafts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_question_drafts_pkey PRIMARY KEY (id);


--
-- Name: tka_competency_nodes tka_competency_nodes_framework_version_id_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_competency_nodes
    ADD CONSTRAINT tka_competency_nodes_framework_version_id_code_key UNIQUE (framework_version_id, code);


--
-- Name: tka_competency_nodes tka_competency_nodes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_competency_nodes
    ADD CONSTRAINT tka_competency_nodes_pkey PRIMARY KEY (id);


--
-- Name: tka_framework_versions tka_framework_versions_jenjang_mapel_version_label_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_framework_versions
    ADD CONSTRAINT tka_framework_versions_jenjang_mapel_version_label_key UNIQUE (jenjang, mapel, version_label);


--
-- Name: tka_framework_versions tka_framework_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_framework_versions
    ADD CONSTRAINT tka_framework_versions_pkey PRIMARY KEY (id);


--
-- Name: tka_mapping_review_events tka_mapping_review_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_mapping_review_events
    ADD CONSTRAINT tka_mapping_review_events_pkey PRIMARY KEY (id);


--
-- Name: tka_question_competency_mappings tka_question_competency_mappi_question_id_competency_node_i_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_question_competency_mappings
    ADD CONSTRAINT tka_question_competency_mappi_question_id_competency_node_i_key UNIQUE (question_id, competency_node_id);


--
-- Name: tka_question_competency_mappings tka_question_competency_mappings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_question_competency_mappings
    ADD CONSTRAINT tka_question_competency_mappings_pkey PRIMARY KEY (id);


--
-- Name: tka_v1_1_question_release_gate_events tka_v1_1_question_release_gate_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_v1_1_question_release_gate_events
    ADD CONSTRAINT tka_v1_1_question_release_gate_events_pkey PRIMARY KEY (id);


--
-- Name: tka_v1_1_question_release_gate tka_v1_1_question_release_gate_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_v1_1_question_release_gate
    ADD CONSTRAINT tka_v1_1_question_release_gate_pkey PRIMARY KEY (question_id);


--
-- Name: user_profiles user_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: idx_assessment_sessions_cycle_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assessment_sessions_cycle_id ON public.assessment_sessions USING btree (cycle_id);


--
-- Name: idx_assessment_sessions_schedule_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assessment_sessions_schedule_id ON public.assessment_sessions USING btree (schedule_id);


--
-- Name: idx_assessment_sessions_student_cycle_sched; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assessment_sessions_student_cycle_sched ON public.assessment_sessions USING btree (student_id, cycle_id, schedule_id);


--
-- Name: idx_curator_drafts_linked; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_curator_drafts_linked ON public.curator_question_drafts USING btree (linked_group_id, linked_order);


--
-- Name: idx_curator_drafts_school; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_curator_drafts_school ON public.curator_question_drafts USING btree (school_id, created_at DESC);


--
-- Name: idx_exam_token_usages_token_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_exam_token_usages_token_id ON public.exam_token_usages USING btree (token_id);


--
-- Name: idx_exam_tokens_school_teacher; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_exam_tokens_school_teacher ON public.exam_tokens USING btree (school_id, teacher_id, created_at DESC);


--
-- Name: idx_indep_attempts_sched; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_indep_attempts_sched ON public.independent_practice_attempts USING btree (schedule_id, completed_at DESC);


--
-- Name: idx_indep_sched_school; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_indep_sched_school ON public.independent_practice_schedules USING btree (school_id, is_active, start_date DESC);


--
-- Name: idx_mapping_cycles_supervisor_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mapping_cycles_supervisor_status ON public.mapping_cycles USING btree (supervisor_id, status, created_at DESC);


--
-- Name: idx_parent_checkins_student_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_parent_checkins_student_id ON public.parent_checkins USING btree (student_id);


--
-- Name: idx_question_bank_active_mapel_jenjang; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_question_bank_active_mapel_jenjang ON public.question_bank USING btree (is_active, mapel, jenjang);


--
-- Name: idx_school_exam_schedules_school_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_school_exam_schedules_school_date ON public.school_exam_schedules USING btree (school_id, exam_date DESC, created_at DESC);


--
-- Name: idx_schools_supervisor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_schools_supervisor_id ON public.schools USING btree (supervisor_id);


--
-- Name: idx_staff_accounts_school_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_staff_accounts_school_role ON public.staff_accounts USING btree (school_id, role, is_active);


--
-- Name: idx_student_drill_logs_student_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_drill_logs_student_id ON public.student_drill_logs USING btree (student_id);


--
-- Name: idx_students_school_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_students_school_id ON public.students USING btree (school_id);


--
-- Name: landing_editor_products_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX landing_editor_products_created_at_idx ON public.landing_editor_products USING btree (created_at DESC);


--
-- Name: landing_lead_preview_tests_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX landing_lead_preview_tests_created_at_idx ON public.landing_lead_preview_tests USING btree (created_at DESC);


--
-- Name: landing_leads_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX landing_leads_created_at_idx ON public.landing_leads USING btree (created_at DESC);


--
-- Name: landing_leads_sheet_sync_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX landing_leads_sheet_sync_idx ON public.landing_leads USING btree (sheet_sync_status, created_at) WHERE (sheet_sync_status = ANY (ARRAY['pending'::text, 'failed'::text]));


--
-- Name: staff_monitoring_sessions_staff_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX staff_monitoring_sessions_staff_expiry_idx ON public.staff_monitoring_sessions USING btree (staff_id, expires_at DESC);


--
-- Name: student_auth_sessions_student_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX student_auth_sessions_student_active_idx ON public.student_auth_sessions USING btree (student_id, expires_at DESC) WHERE (revoked_at IS NULL);


--
-- Name: student_exam_monitoring_sessions_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX student_exam_monitoring_sessions_expiry_idx ON public.student_exam_monitoring_sessions USING btree (expires_at);


--
-- Name: student_exam_presence_last_seen_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX student_exam_presence_last_seen_idx ON public.student_exam_presence USING btree (last_seen_at DESC);


--
-- Name: tka_ai_question_draft_events_draft_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_ai_question_draft_events_draft_idx ON public.tka_ai_question_draft_events USING btree (draft_id, created_at);


--
-- Name: tka_ai_question_drafts_school_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_ai_question_drafts_school_status_idx ON public.tka_ai_question_drafts USING btree (school_id, status, created_at DESC);


--
-- Name: tka_competency_nodes_framework_id_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX tka_competency_nodes_framework_id_uidx ON public.tka_competency_nodes USING btree (framework_version_id, id);


--
-- Name: tka_competency_nodes_parent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_competency_nodes_parent_idx ON public.tka_competency_nodes USING btree (framework_version_id, parent_id, sort_order);


--
-- Name: tka_mapping_review_events_mapping_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_mapping_review_events_mapping_idx ON public.tka_mapping_review_events USING btree (mapping_id, created_at DESC);


--
-- Name: tka_question_mappings_competency_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_question_mappings_competency_idx ON public.tka_question_competency_mappings USING btree (competency_node_id, mapping_status);


--
-- Name: tka_question_mappings_question_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_question_mappings_question_idx ON public.tka_question_competency_mappings USING btree (question_id, mapping_status);


--
-- Name: tka_question_one_approved_primary_mapping; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX tka_question_one_approved_primary_mapping ON public.tka_question_competency_mappings USING btree (question_id) WHERE ((mapping_role = 'primary'::text) AND (mapping_status = 'approved'::text));


--
-- Name: tka_v1_1_question_release_gate_events_question_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_v1_1_question_release_gate_events_question_idx ON public.tka_v1_1_question_release_gate_events USING btree (question_id, created_at DESC);


--
-- Name: tka_v1_1_question_release_gate_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tka_v1_1_question_release_gate_status_idx ON public.tka_v1_1_question_release_gate USING btree (review_status, jenjang, mapel);


--
-- Name: tka_v1_1_question_release_gate tka_v1_1_question_release_gate_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tka_v1_1_question_release_gate_audit AFTER INSERT OR UPDATE OF review_status, audit_batch, review_note, reviewed_by ON public.tka_v1_1_question_release_gate FOR EACH ROW EXECUTE FUNCTION public.tka_v1_1_log_question_release_gate_event();


--
-- Name: mapping_cycles trg_mapping_cycle_cleanup_tokens; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_mapping_cycle_cleanup_tokens AFTER DELETE OR UPDATE ON public.mapping_cycles FOR EACH ROW EXECUTE FUNCTION public.trg_cleanup_tokens_on_schedule_change();


--
-- Name: school_exam_schedules trg_school_schedule_cleanup_tokens; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_school_schedule_cleanup_tokens AFTER DELETE OR UPDATE ON public.school_exam_schedules FOR EACH ROW EXECUTE FUNCTION public.trg_cleanup_tokens_on_schedule_change();


--
-- Name: students trg_students_default_password; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_students_default_password BEFORE INSERT ON public.students FOR EACH ROW EXECUTE FUNCTION public.set_default_student_password();


--
-- Name: tka_ai_question_drafts trg_tka_ai_draft_created_event; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tka_ai_draft_created_event AFTER INSERT ON public.tka_ai_question_drafts FOR EACH ROW EXECUTE FUNCTION public.tka_ai_draft_created_event();


--
-- Name: tka_ai_question_draft_events trg_tka_ai_draft_events_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tka_ai_draft_events_immutable BEFORE DELETE OR UPDATE ON public.tka_ai_question_draft_events FOR EACH ROW EXECUTE FUNCTION public.tka_ai_draft_events_immutable();


--
-- Name: tka_ai_question_drafts trg_tka_ai_draft_guard_and_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tka_ai_draft_guard_and_audit BEFORE INSERT OR UPDATE ON public.tka_ai_question_drafts FOR EACH ROW EXECUTE FUNCTION public.tka_ai_draft_guard_and_audit();


--
-- Name: tka_ai_question_drafts trg_tka_ai_draft_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tka_ai_draft_no_delete BEFORE DELETE ON public.tka_ai_question_drafts FOR EACH ROW EXECUTE FUNCTION public.tka_ai_draft_events_immutable();


--
-- Name: tka_question_competency_mappings trg_tka_log_mapping_review_event; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tka_log_mapping_review_event AFTER INSERT OR UPDATE OF mapping_status ON public.tka_question_competency_mappings FOR EACH ROW EXECUTE FUNCTION public.tka_log_mapping_review_event();


--
-- Name: tka_question_competency_mappings trg_tka_mapping_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tka_mapping_no_delete BEFORE DELETE ON public.tka_question_competency_mappings FOR EACH ROW EXECUTE FUNCTION public.tka_prevent_mapping_delete();


--
-- Name: tka_mapping_review_events trg_tka_review_events_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tka_review_events_immutable BEFORE DELETE OR UPDATE ON public.tka_mapping_review_events FOR EACH ROW EXECUTE FUNCTION public.tka_prevent_review_event_mutation();


--
-- Name: assessment_cycles assessment_cycles_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_cycles
    ADD CONSTRAINT assessment_cycles_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.user_profiles(user_id);


--
-- Name: assessment_sessions assessment_sessions_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_sessions
    ADD CONSTRAINT assessment_sessions_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.mapping_cycles(id) ON DELETE SET NULL;


--
-- Name: assessment_sessions assessment_sessions_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_sessions
    ADD CONSTRAINT assessment_sessions_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.school_exam_schedules(id) ON DELETE SET NULL;


--
-- Name: assessment_sessions assessment_sessions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_sessions
    ADD CONSTRAINT assessment_sessions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: curator_access_credentials curator_access_credentials_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_access_credentials
    ADD CONSTRAINT curator_access_credentials_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: curator_access_credentials curator_access_credentials_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_access_credentials
    ADD CONSTRAINT curator_access_credentials_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.staff_accounts(id);


--
-- Name: curator_auth_sessions curator_auth_sessions_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_auth_sessions
    ADD CONSTRAINT curator_auth_sessions_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: curator_question_drafts curator_question_drafts_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.curator_question_drafts
    ADD CONSTRAINT curator_question_drafts_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: diagnostic_sessions diagnostic_sessions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.diagnostic_sessions
    ADD CONSTRAINT diagnostic_sessions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: exam_token_usages exam_token_usages_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_token_usages
    ADD CONSTRAINT exam_token_usages_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: exam_token_usages exam_token_usages_token_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_token_usages
    ADD CONSTRAINT exam_token_usages_token_id_fkey FOREIGN KEY (token_id) REFERENCES public.exam_tokens(id) ON DELETE CASCADE;


--
-- Name: exam_tokens exam_tokens_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_tokens
    ADD CONSTRAINT exam_tokens_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.mapping_cycles(id) ON DELETE CASCADE;


--
-- Name: exam_tokens exam_tokens_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_tokens
    ADD CONSTRAINT exam_tokens_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.school_exam_schedules(id) ON DELETE CASCADE;


--
-- Name: exam_tokens exam_tokens_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_tokens
    ADD CONSTRAINT exam_tokens_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: exam_tokens exam_tokens_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_tokens
    ADD CONSTRAINT exam_tokens_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.staff_accounts(id) ON DELETE CASCADE;


--
-- Name: hero_announcements hero_announcements_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hero_announcements
    ADD CONSTRAINT hero_announcements_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.staff_accounts(id) ON DELETE SET NULL;


--
-- Name: independent_practice_attempts independent_practice_attempts_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_attempts
    ADD CONSTRAINT independent_practice_attempts_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.independent_practice_schedules(id) ON DELETE CASCADE;


--
-- Name: independent_practice_attempts independent_practice_attempts_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_attempts
    ADD CONSTRAINT independent_practice_attempts_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: independent_practice_attempts independent_practice_attempts_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_attempts
    ADD CONSTRAINT independent_practice_attempts_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE SET NULL;


--
-- Name: independent_practice_schedules independent_practice_schedules_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_schedules
    ADD CONSTRAINT independent_practice_schedules_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: independent_practice_sessions independent_practice_sessions_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_sessions
    ADD CONSTRAINT independent_practice_sessions_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.independent_practice_schedules(id) ON DELETE CASCADE;


--
-- Name: independent_practice_sessions independent_practice_sessions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.independent_practice_sessions
    ADD CONSTRAINT independent_practice_sessions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: learning_milestones learning_milestones_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_milestones
    ADD CONSTRAINT learning_milestones_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.assessment_sessions(id) ON DELETE CASCADE;


--
-- Name: learning_milestones learning_milestones_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_milestones
    ADD CONSTRAINT learning_milestones_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: mapping_cycles mapping_cycles_supervisor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mapping_cycles
    ADD CONSTRAINT mapping_cycles_supervisor_id_fkey FOREIGN KEY (supervisor_id) REFERENCES public.staff_accounts(id) ON DELETE CASCADE;


--
-- Name: parent_auth_sessions parent_auth_sessions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_auth_sessions
    ADD CONSTRAINT parent_auth_sessions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: parent_checkins parent_checkins_milestone_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_checkins
    ADD CONSTRAINT parent_checkins_milestone_id_fkey FOREIGN KEY (milestone_id) REFERENCES public.learning_milestones(id) ON DELETE CASCADE;


--
-- Name: parent_checkins parent_checkins_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_checkins
    ADD CONSTRAINT parent_checkins_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: parent_checkins parent_checkins_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_checkins
    ADD CONSTRAINT parent_checkins_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.staff_accounts(id);


--
-- Name: question_bank question_bank_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.question_bank
    ADD CONSTRAINT question_bank_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.user_profiles(user_id);


--
-- Name: question_bank question_bank_created_by_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.question_bank
    ADD CONSTRAINT question_bank_created_by_staff_id_fkey FOREIGN KEY (created_by_staff_id) REFERENCES public.staff_accounts(id);


--
-- Name: question_bank question_bank_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.question_bank
    ADD CONSTRAINT question_bank_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: school_exam_schedules school_exam_schedules_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.school_exam_schedules
    ADD CONSTRAINT school_exam_schedules_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.staff_accounts(id);


--
-- Name: school_exam_schedules school_exam_schedules_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.school_exam_schedules
    ADD CONSTRAINT school_exam_schedules_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.mapping_cycles(id) ON DELETE CASCADE;


--
-- Name: school_exam_schedules school_exam_schedules_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.school_exam_schedules
    ADD CONSTRAINT school_exam_schedules_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: staff_accounts staff_accounts_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_accounts
    ADD CONSTRAINT staff_accounts_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: staff_accounts staff_accounts_supervisor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_accounts
    ADD CONSTRAINT staff_accounts_supervisor_id_fkey FOREIGN KEY (supervisor_id) REFERENCES public.staff_accounts(id) ON DELETE SET NULL;


--
-- Name: staff_monitoring_sessions staff_monitoring_sessions_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_monitoring_sessions
    ADD CONSTRAINT staff_monitoring_sessions_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff_accounts(id) ON DELETE CASCADE;


--
-- Name: student_auth_sessions student_auth_sessions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_auth_sessions
    ADD CONSTRAINT student_auth_sessions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_drill_logs student_drill_logs_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_drill_logs
    ADD CONSTRAINT student_drill_logs_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.question_bank(id) ON DELETE CASCADE;


--
-- Name: student_drill_logs student_drill_logs_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_drill_logs
    ADD CONSTRAINT student_drill_logs_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_exam_monitoring_sessions student_exam_monitoring_sessions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_exam_monitoring_sessions
    ADD CONSTRAINT student_exam_monitoring_sessions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_exam_monitoring_sessions student_exam_monitoring_sessions_token_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_exam_monitoring_sessions
    ADD CONSTRAINT student_exam_monitoring_sessions_token_id_fkey FOREIGN KEY (token_id) REFERENCES public.exam_tokens(id) ON DELETE CASCADE;


--
-- Name: student_exam_presence student_exam_presence_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_exam_presence
    ADD CONSTRAINT student_exam_presence_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_exam_presence student_exam_presence_token_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_exam_presence
    ADD CONSTRAINT student_exam_presence_token_id_fkey FOREIGN KEY (token_id) REFERENCES public.exam_tokens(id) ON DELETE CASCADE;


--
-- Name: students students_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: students students_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.staff_accounts(id) ON DELETE SET NULL;


--
-- Name: supervisor_reports supervisor_reports_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supervisor_reports
    ADD CONSTRAINT supervisor_reports_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.mapping_cycles(id);


--
-- Name: supervisor_reports supervisor_reports_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supervisor_reports
    ADD CONSTRAINT supervisor_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.staff_accounts(id);


--
-- Name: supervisor_reports supervisor_reports_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supervisor_reports
    ADD CONSTRAINT supervisor_reports_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id);


--
-- Name: supervisor_reports supervisor_reports_supervisor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supervisor_reports
    ADD CONSTRAINT supervisor_reports_supervisor_id_fkey FOREIGN KEY (supervisor_id) REFERENCES public.staff_accounts(id);


--
-- Name: tka_ai_question_drafts tka_ai_draft_cognitive_node_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_draft_cognitive_node_fk FOREIGN KEY (framework_version_id, cognitive_level_node_id) REFERENCES public.tka_competency_nodes(framework_version_id, id) DEFERRABLE;


--
-- Name: tka_ai_question_drafts tka_ai_draft_framework_node_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_draft_framework_node_fk FOREIGN KEY (framework_version_id, competency_node_id) REFERENCES public.tka_competency_nodes(framework_version_id, id) DEFERRABLE;


--
-- Name: tka_ai_question_draft_events tka_ai_question_draft_events_actor_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_draft_events
    ADD CONSTRAINT tka_ai_question_draft_events_actor_session_id_fkey FOREIGN KEY (actor_session_id) REFERENCES public.curator_auth_sessions(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_draft_events tka_ai_question_draft_events_draft_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_draft_events
    ADD CONSTRAINT tka_ai_question_draft_events_draft_id_fkey FOREIGN KEY (draft_id) REFERENCES public.tka_ai_question_drafts(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_draft_events tka_ai_question_draft_events_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_draft_events
    ADD CONSTRAINT tka_ai_question_draft_events_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_drafts tka_ai_question_drafts_cognitive_level_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_question_drafts_cognitive_level_node_id_fkey FOREIGN KEY (cognitive_level_node_id) REFERENCES public.tka_competency_nodes(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_drafts tka_ai_question_drafts_competency_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_question_drafts_competency_node_id_fkey FOREIGN KEY (competency_node_id) REFERENCES public.tka_competency_nodes(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_drafts tka_ai_question_drafts_created_by_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_question_drafts_created_by_session_id_fkey FOREIGN KEY (created_by_session_id) REFERENCES public.curator_auth_sessions(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_drafts tka_ai_question_drafts_framework_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_question_drafts_framework_version_id_fkey FOREIGN KEY (framework_version_id) REFERENCES public.tka_framework_versions(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_drafts tka_ai_question_drafts_reviewer_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_question_drafts_reviewer_session_id_fkey FOREIGN KEY (reviewer_session_id) REFERENCES public.curator_auth_sessions(id) ON DELETE RESTRICT;


--
-- Name: tka_ai_question_drafts tka_ai_question_drafts_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_ai_question_drafts
    ADD CONSTRAINT tka_ai_question_drafts_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE RESTRICT;


--
-- Name: tka_competency_nodes tka_competency_nodes_framework_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_competency_nodes
    ADD CONSTRAINT tka_competency_nodes_framework_version_id_fkey FOREIGN KEY (framework_version_id) REFERENCES public.tka_framework_versions(id) ON DELETE RESTRICT;


--
-- Name: tka_competency_nodes tka_competency_nodes_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_competency_nodes
    ADD CONSTRAINT tka_competency_nodes_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.tka_competency_nodes(id) ON DELETE RESTRICT;


--
-- Name: tka_mapping_review_events tka_mapping_review_events_mapping_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_mapping_review_events
    ADD CONSTRAINT tka_mapping_review_events_mapping_id_fkey FOREIGN KEY (mapping_id) REFERENCES public.tka_question_competency_mappings(id) ON DELETE RESTRICT;


--
-- Name: tka_question_competency_mappings tka_question_competency_mappings_competency_node_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_question_competency_mappings
    ADD CONSTRAINT tka_question_competency_mappings_competency_node_id_fkey FOREIGN KEY (competency_node_id) REFERENCES public.tka_competency_nodes(id) ON DELETE RESTRICT;


--
-- Name: tka_question_competency_mappings tka_question_competency_mappings_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_question_competency_mappings
    ADD CONSTRAINT tka_question_competency_mappings_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.question_bank(id) ON DELETE RESTRICT;


--
-- Name: tka_v1_1_question_release_gate_events tka_v1_1_question_release_gate_events_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_v1_1_question_release_gate_events
    ADD CONSTRAINT tka_v1_1_question_release_gate_events_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.question_bank(id) ON DELETE RESTRICT;


--
-- Name: tka_v1_1_question_release_gate tka_v1_1_question_release_gate_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tka_v1_1_question_release_gate
    ADD CONSTRAINT tka_v1_1_question_release_gate_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.question_bank(id) ON DELETE RESTRICT;


--
-- Name: user_profiles user_profiles_school_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_school_id_fkey FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE SET NULL;


--
-- Name: user_profiles user_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: parent_checkins Guru dan Pengawas dapat membaca & membalas log orang tua sekola; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Guru dan Pengawas dapat membaca & membalas log orang tua sekola" ON public.parent_checkins USING ((public.is_super_admin() OR (EXISTS ( SELECT 1
   FROM public.students s
  WHERE ((s.id = parent_checkins.student_id) AND (s.school_id = public.get_my_school_id()))))));


--
-- Name: students Isolasi data siswa berdasarkan NPSN sekolah; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Isolasi data siswa berdasarkan NPSN sekolah" ON public.students USING ((public.is_super_admin() OR (school_id = public.get_my_school_id())));


--
-- Name: assessment_sessions Isolasi hasil tes siswa per sekolah; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Isolasi hasil tes siswa per sekolah" ON public.assessment_sessions USING ((public.is_super_admin() OR (EXISTS ( SELECT 1
   FROM public.students s
  WHERE ((s.id = assessment_sessions.student_id) AND (s.school_id = public.get_my_school_id()))))));


--
-- Name: learning_milestones Isolasi milestone siswa per sekolah; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Isolasi milestone siswa per sekolah" ON public.learning_milestones USING ((public.is_super_admin() OR (EXISTS ( SELECT 1
   FROM public.students s
  WHERE ((s.id = learning_milestones.student_id) AND (s.school_id = public.get_my_school_id()))))));


--
-- Name: schools Pengawas akses semua sekolah, Kepsek/Guru hanya sekolahnya; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Pengawas akses semua sekolah, Kepsek/Guru hanya sekolahnya" ON public.schools FOR SELECT USING ((public.is_super_admin() OR (id = public.get_my_school_id())));


--
-- Name: schools Pengawas dan Kepsek dapat memperbarui profil/KOP sekolah; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Pengawas dan Kepsek dapat memperbarui profil/KOP sekolah" ON public.schools FOR UPDATE USING ((public.is_super_admin() OR (id = public.get_my_school_id())));


--
-- Name: landing_editor_packages Public can read published KITAPANDU packages; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public can read published KITAPANDU packages" ON public.landing_editor_packages FOR SELECT TO authenticated, anon USING ((id = 'pandu-tka'::text));


--
-- Name: assessment_cycles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.assessment_cycles ENABLE ROW LEVEL SECURITY;

--
-- Name: assessment_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.assessment_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: curator_access_credentials; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.curator_access_credentials ENABLE ROW LEVEL SECURITY;

--
-- Name: independent_practice_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.independent_practice_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: landing_editor_packages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.landing_editor_packages ENABLE ROW LEVEL SECURITY;

--
-- Name: landing_editor_products; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.landing_editor_products ENABLE ROW LEVEL SECURITY;

--
-- Name: landing_lead_preview_tests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.landing_lead_preview_tests ENABLE ROW LEVEL SECURITY;

--
-- Name: landing_lead_rate_limits; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.landing_lead_rate_limits ENABLE ROW LEVEL SECURITY;

--
-- Name: landing_leads; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.landing_leads ENABLE ROW LEVEL SECURITY;

--
-- Name: learning_milestones; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.learning_milestones ENABLE ROW LEVEL SECURITY;

--
-- Name: parent_auth_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.parent_auth_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: parent_checkins; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.parent_checkins ENABLE ROW LEVEL SECURITY;

--
-- Name: parent_login_attempts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.parent_login_attempts ENABLE ROW LEVEL SECURITY;

--
-- Name: question_bank; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;

--
-- Name: schools; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;

--
-- Name: staff_login_attempts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.staff_login_attempts ENABLE ROW LEVEL SECURITY;

--
-- Name: student_auth_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_auth_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: student_login_attempts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_login_attempts ENABLE ROW LEVEL SECURITY;

--
-- Name: students; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_ai_question_draft_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_ai_question_draft_events ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_ai_question_drafts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_ai_question_drafts ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_competency_nodes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_competency_nodes ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_framework_versions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_framework_versions ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_mapping_review_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_mapping_review_events ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_question_competency_mappings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_question_competency_mappings ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_v1_1_question_release_gate; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_v1_1_question_release_gate ENABLE ROW LEVEL SECURITY;

--
-- Name: tka_v1_1_question_release_gate_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tka_v1_1_question_release_gate_events ENABLE ROW LEVEL SECURITY;

--
-- Name: user_profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO postgres;

GRANT USAGE ON SCHEMA public TO anon;

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT USAGE ON SCHEMA public TO service_role;



--
-- Name: FUNCTION admin_delete_announcement(p_admin_id uuid, p_announcement_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_delete_announcement(p_admin_id uuid, p_announcement_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION admin_delete_announcement_secure(p_session_token text, p_announcement_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.admin_delete_announcement_secure(p_session_token text, p_announcement_id uuid) TO anon;

GRANT ALL ON FUNCTION public.admin_delete_announcement_secure(p_session_token text, p_announcement_id uuid) TO authenticated;



--
-- Name: FUNCTION admin_delete_supervisor(p_admin_id uuid, p_supervisor_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_delete_supervisor(p_admin_id uuid, p_supervisor_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION admin_delete_supervisor_secure(p_session_token text, p_supervisor_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.admin_delete_supervisor_secure(p_session_token text, p_supervisor_id uuid) TO anon;

GRANT ALL ON FUNCTION public.admin_delete_supervisor_secure(p_session_token text, p_supervisor_id uuid) TO authenticated;



--
-- Name: FUNCTION admin_generate_curator_pin(p_admin_session_token text, p_school_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_generate_curator_pin(p_admin_session_token text, p_school_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.admin_generate_curator_pin(p_admin_session_token text, p_school_id uuid) TO service_role;



--
-- Name: FUNCTION admin_manage_school_npsn(p_admin_id uuid, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_manage_school_npsn(p_admin_id uuid, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean) FROM PUBLIC;


--
-- Name: FUNCTION admin_manage_school_npsn_secure(p_session_token text, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.admin_manage_school_npsn_secure(p_session_token text, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean) TO anon;

GRANT ALL ON FUNCTION public.admin_manage_school_npsn_secure(p_session_token text, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean) TO authenticated;



--
-- Name: FUNCTION admin_review_supervisor_report(p_admin_id uuid, p_report_id uuid, p_status character varying, p_admin_feedback text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_review_supervisor_report(p_admin_id uuid, p_report_id uuid, p_status character varying, p_admin_feedback text) FROM PUBLIC;


--
-- Name: FUNCTION admin_review_supervisor_report_secure(p_session_token text, p_report_id uuid, p_status character varying, p_admin_feedback text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.admin_review_supervisor_report_secure(p_session_token text, p_report_id uuid, p_status character varying, p_admin_feedback text) TO anon;

GRANT ALL ON FUNCTION public.admin_review_supervisor_report_secure(p_session_token text, p_report_id uuid, p_status character varying, p_admin_feedback text) TO authenticated;



--
-- Name: FUNCTION admin_upsert_announcement(p_admin_id uuid, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_upsert_announcement(p_admin_id uuid, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer) FROM PUBLIC;


--
-- Name: FUNCTION admin_upsert_announcement_v2(p_admin_id uuid, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_upsert_announcement_v2(p_admin_id uuid, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text) FROM PUBLIC;


--
-- Name: FUNCTION admin_upsert_announcement_v2_secure(p_session_token text, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.admin_upsert_announcement_v2_secure(p_session_token text, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text) TO anon;

GRANT ALL ON FUNCTION public.admin_upsert_announcement_v2_secure(p_session_token text, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text) TO authenticated;



--
-- Name: FUNCTION admin_upsert_supervisor(p_admin_id uuid, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.admin_upsert_supervisor(p_admin_id uuid, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying) FROM PUBLIC;


--
-- Name: FUNCTION admin_upsert_supervisor_secure(p_session_token text, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.admin_upsert_supervisor_secure(p_session_token text, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying) TO anon;

GRANT ALL ON FUNCTION public.admin_upsert_supervisor_secure(p_session_token text, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying) TO authenticated;



--
-- Name: FUNCTION cleanup_out_of_schedule_exam_tokens(p_school_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cleanup_out_of_schedule_exam_tokens(p_school_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.cleanup_out_of_schedule_exam_tokens(p_school_id uuid) TO service_role;



--
-- Name: FUNCTION consume_landing_lead_rate_limit(p_key_hash text, p_window_start timestamp with time zone, p_limit integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.consume_landing_lead_rate_limit(p_key_hash text, p_window_start timestamp with time zone, p_limit integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.consume_landing_lead_rate_limit(p_key_hash text, p_window_start timestamp with time zone, p_limit integer) TO service_role;



--
-- Name: FUNCTION curator_change_password(p_session_token text, p_current_password text, p_new_password text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_change_password(p_session_token text, p_current_password text, p_new_password text) FROM PUBLIC;


--
-- Name: FUNCTION curator_get_workspace(p_session_token text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.curator_get_workspace(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.curator_get_workspace(p_session_token text) TO authenticated;



--
-- Name: FUNCTION curator_get_workspace(p_npsn character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_get_workspace(p_npsn character varying) FROM PUBLIC;


--
-- Name: FUNCTION curator_login_by_npsn(p_npsn character varying, p_author_name character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_login_by_npsn(p_npsn character varying, p_author_name character varying) FROM PUBLIC;


--
-- Name: FUNCTION curator_login_by_npsn(p_npsn character varying, p_password text, p_author_name character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_login_by_npsn(p_npsn character varying, p_password text, p_author_name character varying) FROM PUBLIC;


--
-- Name: FUNCTION curator_login_with_access(p_npsn character varying, p_credential text, p_login_method character varying, p_author_name character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_login_with_access(p_npsn character varying, p_credential text, p_login_method character varying, p_author_name character varying) FROM PUBLIC;
GRANT ALL ON FUNCTION public.curator_login_with_access(p_npsn character varying, p_credential text, p_login_method character varying, p_author_name character varying) TO anon;

GRANT ALL ON FUNCTION public.curator_login_with_access(p_npsn character varying, p_credential text, p_login_method character varying, p_author_name character varying) TO authenticated;



--
-- Name: FUNCTION curator_logout(p_session_token text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.curator_logout(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.curator_logout(p_session_token text) TO authenticated;



--
-- Name: FUNCTION curator_manage_practice_schedule(p_session_token text, p_action character varying, p_schedule_id uuid, p_title character varying, p_mapel character varying, p_jenjang character varying, p_question_count integer, p_duration_minutes integer, p_start_date date, p_end_date date, p_question_source character varying, p_is_active boolean); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.curator_manage_practice_schedule(p_session_token text, p_action character varying, p_schedule_id uuid, p_title character varying, p_mapel character varying, p_jenjang character varying, p_question_count integer, p_duration_minutes integer, p_start_date date, p_end_date date, p_question_source character varying, p_is_active boolean) TO anon;

GRANT ALL ON FUNCTION public.curator_manage_practice_schedule(p_session_token text, p_action character varying, p_schedule_id uuid, p_title character varying, p_mapel character varying, p_jenjang character varying, p_question_count integer, p_duration_minutes integer, p_start_date date, p_end_date date, p_question_source character varying, p_is_active boolean) TO authenticated;



--
-- Name: FUNCTION curator_manage_practice_schedule(p_npsn character varying, p_action character varying, p_schedule_id uuid, p_title character varying, p_mapel character varying, p_jenjang character varying, p_question_count integer, p_duration_minutes integer, p_start_date date, p_end_date date, p_question_source character varying, p_is_active boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_manage_practice_schedule(p_npsn character varying, p_action character varying, p_schedule_id uuid, p_title character varying, p_mapel character varying, p_jenjang character varying, p_question_count integer, p_duration_minutes integer, p_start_date date, p_end_date date, p_question_source character varying, p_is_active boolean) FROM PUBLIC;


--
-- Name: FUNCTION curator_submit_draft(p_session_token text, p_draft_id uuid, p_author_name character varying, p_author_role character varying, p_mapel character varying, p_jenjang character varying, p_elemen character varying, p_sub_elemen character varying, p_target_level character varying, p_suggested_level character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_linked_group_id uuid, p_linked_order integer, p_rubric_scores_json jsonb, p_rubric_total_score integer, p_curation_status character varying, p_ai_feedback_json jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_submit_draft(p_session_token text, p_draft_id uuid, p_author_name character varying, p_author_role character varying, p_mapel character varying, p_jenjang character varying, p_elemen character varying, p_sub_elemen character varying, p_target_level character varying, p_suggested_level character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_linked_group_id uuid, p_linked_order integer, p_rubric_scores_json jsonb, p_rubric_total_score integer, p_curation_status character varying, p_ai_feedback_json jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.curator_submit_draft(p_session_token text, p_draft_id uuid, p_author_name character varying, p_author_role character varying, p_mapel character varying, p_jenjang character varying, p_elemen character varying, p_sub_elemen character varying, p_target_level character varying, p_suggested_level character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_linked_group_id uuid, p_linked_order integer, p_rubric_scores_json jsonb, p_rubric_total_score integer, p_curation_status character varying, p_ai_feedback_json jsonb) TO service_role;



--
-- Name: FUNCTION curator_submit_draft(p_npsn character varying, p_draft_id uuid, p_author_name character varying, p_author_role character varying, p_mapel character varying, p_jenjang character varying, p_elemen character varying, p_sub_elemen character varying, p_target_level character varying, p_suggested_level character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_linked_group_id uuid, p_linked_order integer, p_rubric_scores_json jsonb, p_rubric_total_score integer, p_curation_status character varying, p_ai_feedback_json jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.curator_submit_draft(p_npsn character varying, p_draft_id uuid, p_author_name character varying, p_author_role character varying, p_mapel character varying, p_jenjang character varying, p_elemen character varying, p_sub_elemen character varying, p_target_level character varying, p_suggested_level character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_linked_group_id uuid, p_linked_order integer, p_rubric_scores_json jsonb, p_rubric_total_score integer, p_curation_status character varying, p_ai_feedback_json jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.curator_submit_draft(p_npsn character varying, p_draft_id uuid, p_author_name character varying, p_author_role character varying, p_mapel character varying, p_jenjang character varying, p_elemen character varying, p_sub_elemen character varying, p_target_level character varying, p_suggested_level character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_linked_group_id uuid, p_linked_order integer, p_rubric_scores_json jsonb, p_rubric_total_score integer, p_curation_status character varying, p_ai_feedback_json jsonb) TO service_role;



--
-- Name: FUNCTION ks_add_teacher(p_ks_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ks_add_teacher(p_ks_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying) FROM PUBLIC;


--
-- Name: FUNCTION ks_create_exam_schedule(p_ks_id uuid, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ks_create_exam_schedule(p_ks_id uuid, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone) FROM PUBLIC;


--
-- Name: FUNCTION ks_create_exam_schedule_v2(p_ks_id uuid, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ks_create_exam_schedule_v2(p_ks_id uuid, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb) FROM PUBLIC;


--
-- Name: FUNCTION ks_create_exam_schedule_v2_secure(p_session_token text, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.ks_create_exam_schedule_v2_secure(p_session_token text, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb) TO anon;

GRANT ALL ON FUNCTION public.ks_create_exam_schedule_v2_secure(p_session_token text, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb) TO authenticated;



--
-- Name: FUNCTION ks_delete_teacher(p_ks_id uuid, p_teacher_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ks_delete_teacher(p_ks_id uuid, p_teacher_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION ks_delete_teacher_secure(p_session_token text, p_teacher_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.ks_delete_teacher_secure(p_session_token text, p_teacher_id uuid) TO anon;

GRANT ALL ON FUNCTION public.ks_delete_teacher_secure(p_session_token text, p_teacher_id uuid) TO authenticated;



--
-- Name: FUNCTION ks_manage_exam_schedule(p_ks_id uuid, p_schedule_id uuid, p_action character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ks_manage_exam_schedule(p_ks_id uuid, p_schedule_id uuid, p_action character varying) FROM PUBLIC;


--
-- Name: FUNCTION ks_manage_exam_schedule_secure(p_session_token text, p_schedule_id uuid, p_action character varying); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.ks_manage_exam_schedule_secure(p_session_token text, p_schedule_id uuid, p_action character varying) TO anon;

GRANT ALL ON FUNCTION public.ks_manage_exam_schedule_secure(p_session_token text, p_schedule_id uuid, p_action character varying) TO authenticated;



--
-- Name: FUNCTION ks_upsert_teacher(p_ks_id uuid, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ks_upsert_teacher(p_ks_id uuid, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying) FROM PUBLIC;


--
-- Name: FUNCTION ks_upsert_teacher_secure(p_session_token text, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.ks_upsert_teacher_secure(p_session_token text, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying) TO anon;

GRANT ALL ON FUNCTION public.ks_upsert_teacher_secure(p_session_token text, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying) TO authenticated;



--
-- Name: FUNCTION parent_get_dashboard(p_nisn character varying, p_access_code character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_get_dashboard(p_nisn character varying, p_access_code character varying) FROM PUBLIC;


--
-- Name: FUNCTION parent_get_dashboard_secure(p_parent_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_get_dashboard_secure(p_parent_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.parent_get_dashboard_secure(p_parent_session_token text) TO anon;

GRANT ALL ON FUNCTION public.parent_get_dashboard_secure(p_parent_session_token text) TO authenticated;



--
-- Name: FUNCTION parent_login_with_code(p_access_code character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_login_with_code(p_access_code character varying) FROM PUBLIC;


--
-- Name: FUNCTION parent_login_with_code_secure(p_nisn character varying, p_access_code character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_login_with_code_secure(p_nisn character varying, p_access_code character varying) FROM PUBLIC;
GRANT ALL ON FUNCTION public.parent_login_with_code_secure(p_nisn character varying, p_access_code character varying) TO anon;

GRANT ALL ON FUNCTION public.parent_login_with_code_secure(p_nisn character varying, p_access_code character varying) TO authenticated;



--
-- Name: FUNCTION parent_revoke_session(p_parent_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_revoke_session(p_parent_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.parent_revoke_session(p_parent_session_token text) TO anon;

GRANT ALL ON FUNCTION public.parent_revoke_session(p_parent_session_token text) TO authenticated;



--
-- Name: FUNCTION parent_session_student_id(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_session_student_id(p_session_token text) FROM PUBLIC;


--
-- Name: FUNCTION parent_submit_checkin(p_nisn character varying, p_access_code character varying, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_submit_checkin(p_nisn character varying, p_access_code character varying, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text) FROM PUBLIC;


--
-- Name: FUNCTION parent_submit_checkin_secure(p_parent_session_token text, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.parent_submit_checkin_secure(p_parent_session_token text, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.parent_submit_checkin_secure(p_parent_session_token text, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text) TO anon;

GRANT ALL ON FUNCTION public.parent_submit_checkin_secure(p_parent_session_token text, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text) TO authenticated;



--
-- Name: FUNCTION public_get_hero_announcements(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.public_get_hero_announcements() TO anon;

GRANT ALL ON FUNCTION public.public_get_hero_announcements() TO authenticated;



--
-- Name: FUNCTION staff_delete_question(p_staff_id uuid, p_question_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_delete_question(p_staff_id uuid, p_question_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION staff_delete_question_secure(p_session_token text, p_question_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.staff_delete_question_secure(p_session_token text, p_question_id uuid) TO anon;

GRANT ALL ON FUNCTION public.staff_delete_question_secure(p_session_token text, p_question_id uuid) TO authenticated;



--
-- Name: FUNCTION staff_get_governance_data(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_governance_data(p_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_get_governance_data(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.staff_get_governance_data(p_session_token text) TO authenticated;



--
-- Name: FUNCTION staff_get_governance_data(p_staff_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_governance_data(p_staff_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_hierarchy_data(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_hierarchy_data(p_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_get_hierarchy_data(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.staff_get_hierarchy_data(p_session_token text) TO authenticated;



--
-- Name: FUNCTION staff_get_hierarchy_data(p_staff_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_hierarchy_data(p_staff_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_live_exam_monitoring(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_live_exam_monitoring(p_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_get_live_exam_monitoring(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.staff_get_live_exam_monitoring(p_session_token text) TO authenticated;



--
-- Name: FUNCTION staff_get_monitoring_overview(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_monitoring_overview(p_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_get_monitoring_overview(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.staff_get_monitoring_overview(p_session_token text) TO authenticated;



--
-- Name: FUNCTION staff_get_monitoring_overview(p_staff_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_monitoring_overview(p_staff_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_question_preview(p_session_token text, p_question_ids text[]); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_question_preview(p_session_token text, p_question_ids text[]) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_get_question_preview(p_session_token text, p_question_ids text[]) TO anon;

GRANT ALL ON FUNCTION public.staff_get_question_preview(p_session_token text, p_question_ids text[]) TO authenticated;



--
-- Name: FUNCTION staff_get_question_preview(p_staff_id uuid, p_question_ids text[]); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_question_preview(p_staff_id uuid, p_question_ids text[]) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_questions(p_staff_id uuid, p_mapel character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_questions(p_staff_id uuid, p_mapel character varying) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_questions_v2(p_staff_id uuid, p_mapel character varying, p_jenjang character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_questions_v2(p_staff_id uuid, p_mapel character varying, p_jenjang character varying) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_questions_v2_secure(p_session_token text, p_mapel character varying, p_jenjang character varying); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.staff_get_questions_v2_secure(p_session_token text, p_mapel character varying, p_jenjang character varying) TO anon;

GRANT ALL ON FUNCTION public.staff_get_questions_v2_secure(p_session_token text, p_mapel character varying, p_jenjang character varying) TO authenticated;



--
-- Name: FUNCTION staff_get_scoped_report(p_staff_id uuid, p_cycle_id uuid, p_supervisor_id uuid, p_school_id uuid, p_schedule_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_scoped_report(p_staff_id uuid, p_cycle_id uuid, p_supervisor_id uuid, p_school_id uuid, p_schedule_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_student_diagnostic_report(p_session_token text, p_student_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_student_diagnostic_report(p_session_token text, p_student_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_get_student_diagnostic_report(p_session_token text, p_student_id uuid) TO anon;

GRANT ALL ON FUNCTION public.staff_get_student_diagnostic_report(p_session_token text, p_student_id uuid) TO authenticated;



--
-- Name: FUNCTION staff_get_student_diagnostic_report(p_staff_id uuid, p_student_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_student_diagnostic_report(p_staff_id uuid, p_student_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION staff_get_supervisor_reports(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_supervisor_reports(p_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_get_supervisor_reports(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.staff_get_supervisor_reports(p_session_token text) TO authenticated;



--
-- Name: FUNCTION staff_get_supervisor_reports(p_staff_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_get_supervisor_reports(p_staff_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION staff_login(p_login_id character varying, p_pin character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_login(p_login_id character varying, p_pin character varying) FROM PUBLIC;


--
-- Name: FUNCTION staff_login_with_pin(p_login_id character varying, p_pin character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying) TO anon;

GRANT ALL ON FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying) TO authenticated;



--
-- Name: FUNCTION staff_require_any_role_session(p_session_token text, p_allowed_roles text[]); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_require_any_role_session(p_session_token text, p_allowed_roles text[]) FROM PUBLIC;


--
-- Name: FUNCTION staff_require_role_session(p_session_token text, p_expected_role text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_require_role_session(p_session_token text, p_expected_role text) FROM PUBLIC;


--
-- Name: FUNCTION staff_revoke_monitoring_session(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_revoke_monitoring_session(p_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_revoke_monitoring_session(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.staff_revoke_monitoring_session(p_session_token text) TO authenticated;



--
-- Name: FUNCTION staff_sanitize_hierarchy_payload(p_value jsonb, p_keep_nip boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_sanitize_hierarchy_payload(p_value jsonb, p_keep_nip boolean) FROM PUBLIC;


--
-- Name: FUNCTION staff_upsert_question(p_staff_id uuid, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_upsert_question(p_staff_id uuid, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean) FROM PUBLIC;


--
-- Name: FUNCTION staff_upsert_question_v2(p_staff_id uuid, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_upsert_question_v2(p_staff_id uuid, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying) FROM PUBLIC;


--
-- Name: FUNCTION staff_upsert_question_v3(p_staff_id uuid, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_upsert_question_v3(p_staff_id uuid, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying) FROM PUBLIC;


--
-- Name: FUNCTION staff_upsert_question_v3_secure(p_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.staff_upsert_question_v3_secure(p_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying) TO anon;

GRANT ALL ON FUNCTION public.staff_upsert_question_v3_secure(p_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying) TO authenticated;



--
-- Name: FUNCTION staff_validate_monitoring_session(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.staff_validate_monitoring_session(p_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.staff_validate_monitoring_session(p_session_token text) TO anon;

GRANT ALL ON FUNCTION public.staff_validate_monitoring_session(p_session_token text) TO authenticated;

GRANT ALL ON FUNCTION public.staff_validate_monitoring_session(p_session_token text) TO service_role;



--
-- Name: FUNCTION student_change_password(p_nisn character varying, p_old_password character varying, p_new_password character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_change_password(p_nisn character varying, p_old_password character varying, p_new_password character varying) FROM PUBLIC;




--
-- Name: FUNCTION student_change_password_legacy(p_nisn character varying, p_old_password character varying, p_new_password character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_change_password_legacy(p_nisn character varying, p_old_password character varying, p_new_password character varying) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_change_password_legacy(p_nisn character varying, p_old_password character varying, p_new_password character varying) TO service_role;



--
-- Name: FUNCTION student_complete_official_exam_legacy(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_complete_official_exam_legacy(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb) FROM PUBLIC;


--
-- Name: FUNCTION student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text) TO anon;

GRANT ALL ON FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text) TO authenticated;



--
-- Name: FUNCTION student_exam_heartbeat(p_session_token text, p_is_visible boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_exam_heartbeat(p_session_token text, p_is_visible boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_exam_heartbeat(p_session_token text, p_is_visible boolean) TO anon;

GRANT ALL ON FUNCTION public.student_exam_heartbeat(p_session_token text, p_is_visible boolean) TO authenticated;



--
-- Name: FUNCTION student_exam_heartbeat(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_is_visible boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_exam_heartbeat(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_is_visible boolean) FROM PUBLIC;


--
-- Name: FUNCTION student_get_drill_questions_legacy(p_nisn character varying, p_mapel character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_get_drill_questions_legacy(p_nisn character varying, p_mapel character varying) FROM PUBLIC;


--
-- Name: FUNCTION student_get_drill_questions_secure(p_student_session_token text, p_mapel character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_get_drill_questions_secure(p_student_session_token text, p_mapel character varying) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_get_drill_questions_secure(p_student_session_token text, p_mapel character varying) TO anon;

GRANT ALL ON FUNCTION public.student_get_drill_questions_secure(p_student_session_token text, p_mapel character varying) TO authenticated;



--
-- Name: FUNCTION student_get_official_exam_questions_legacy(p_nisn character varying, p_mapel character varying, p_token_code character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_get_official_exam_questions_legacy(p_nisn character varying, p_mapel character varying, p_token_code character varying) FROM PUBLIC;


--
-- Name: FUNCTION student_get_official_exam_questions_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_student_session_token text, p_exam_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_get_official_exam_questions_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_student_session_token text, p_exam_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_get_official_exam_questions_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_student_session_token text, p_exam_session_token text) TO anon;

GRANT ALL ON FUNCTION public.student_get_official_exam_questions_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_student_session_token text, p_exam_session_token text) TO authenticated;



--
-- Name: FUNCTION student_get_practice_schedules(p_npsn character varying, p_student_nisn character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_get_practice_schedules(p_npsn character varying, p_student_nisn character varying) FROM PUBLIC;


--
-- Name: FUNCTION student_get_practice_schedules_secure(p_student_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_get_practice_schedules_secure(p_student_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_get_practice_schedules_secure(p_student_session_token text) TO anon;

GRANT ALL ON FUNCTION public.student_get_practice_schedules_secure(p_student_session_token text) TO authenticated;



--
-- Name: FUNCTION student_get_profile_secure(p_student_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_get_profile_secure(p_student_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_get_profile_secure(p_student_session_token text) TO anon;

GRANT ALL ON FUNCTION public.student_get_profile_secure(p_student_session_token text) TO authenticated;



--
-- Name: FUNCTION student_login_and_profile(p_nisn character varying, p_password character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_login_and_profile(p_nisn character varying, p_password character varying) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_login_and_profile(p_nisn character varying, p_password character varying) TO anon;

GRANT ALL ON FUNCTION public.student_login_and_profile(p_nisn character varying, p_password character varying) TO authenticated;



--
-- Name: FUNCTION student_login_and_profile_legacy(p_nisn character varying, p_password character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_login_and_profile_legacy(p_nisn character varying, p_password character varying) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_login_and_profile_legacy(p_nisn character varying, p_password character varying) TO service_role;



--
-- Name: FUNCTION student_revoke_session(p_student_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_revoke_session(p_student_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_revoke_session(p_student_session_token text) TO anon;

GRANT ALL ON FUNCTION public.student_revoke_session(p_student_session_token text) TO authenticated;



--
-- Name: FUNCTION student_session_student_id(p_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_session_student_id(p_session_token text) FROM PUBLIC;


--
-- Name: FUNCTION student_start_exam(p_nisn character varying, p_token character varying, p_mapel character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_start_exam(p_nisn character varying, p_token character varying, p_mapel character varying) FROM PUBLIC;


--
-- Name: FUNCTION student_start_exam_monitoring_session_legacy(p_nisn character varying, p_token_code character varying, p_mapel character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_start_exam_monitoring_session_legacy(p_nisn character varying, p_token_code character varying, p_mapel character varying) FROM PUBLIC;


--
-- Name: FUNCTION student_start_exam_monitoring_session_secure(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_student_session_token text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_start_exam_monitoring_session_secure(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_student_session_token text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_start_exam_monitoring_session_secure(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_student_session_token text) TO anon;

GRANT ALL ON FUNCTION public.student_start_exam_monitoring_session_secure(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_student_session_token text) TO authenticated;



--
-- Name: FUNCTION student_start_practice_questions(p_npsn character varying, p_schedule_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_start_practice_questions(p_npsn character varying, p_schedule_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION student_start_practice_questions_secure(p_student_session_token text, p_schedule_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_start_practice_questions_secure(p_student_session_token text, p_schedule_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_start_practice_questions_secure(p_student_session_token text, p_schedule_id uuid) TO anon;

GRANT ALL ON FUNCTION public.student_start_practice_questions_secure(p_student_session_token text, p_schedule_id uuid) TO authenticated;



--
-- Name: FUNCTION student_submit_drill_attempt_legacy(p_nisn character varying, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_is_correct boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_submit_drill_attempt_legacy(p_nisn character varying, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_is_correct boolean) FROM PUBLIC;


--
-- Name: FUNCTION student_submit_drill_attempt_secure(p_student_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_user_answer jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_submit_drill_attempt_secure(p_student_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_user_answer jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_submit_drill_attempt_secure(p_student_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_user_answer jsonb) TO anon;

GRANT ALL ON FUNCTION public.student_submit_drill_attempt_secure(p_student_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_user_answer jsonb) TO authenticated;



--
-- Name: FUNCTION student_submit_exam(p_student_id uuid, p_cycle_id uuid, p_mapel character varying, p_answers jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_submit_exam(p_student_id uuid, p_cycle_id uuid, p_mapel character varying, p_answers jsonb) FROM PUBLIC;


--
-- Name: FUNCTION student_submit_practice_attempt(p_npsn character varying, p_schedule_id uuid, p_student_nisn character varying, p_student_name character varying, p_mapel character varying, p_total_questions integer, p_correct_count integer, p_score_percentage integer, p_answers_summary jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_submit_practice_attempt(p_npsn character varying, p_schedule_id uuid, p_student_nisn character varying, p_student_name character varying, p_mapel character varying, p_total_questions integer, p_correct_count integer, p_score_percentage integer, p_answers_summary jsonb) FROM PUBLIC;


--
-- Name: FUNCTION student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb) TO anon;

GRANT ALL ON FUNCTION public.student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb) TO authenticated;



--
-- Name: FUNCTION student_verify_exam_token(p_nisn character varying, p_token_code character varying, p_mapel character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.student_verify_exam_token(p_nisn character varying, p_token_code character varying, p_mapel character varying) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_add_school_ks(p_supervisor_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.supervisor_add_school_ks(p_supervisor_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_delete_announcement(p_supervisor_id uuid, p_announcement_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.supervisor_delete_announcement(p_supervisor_id uuid, p_announcement_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_delete_school_ks(p_supervisor_id uuid, p_school_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.supervisor_delete_school_ks(p_supervisor_id uuid, p_school_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_delete_school_ks_secure(p_session_token text, p_school_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.supervisor_delete_school_ks_secure(p_session_token text, p_school_id uuid) TO anon;

GRANT ALL ON FUNCTION public.supervisor_delete_school_ks_secure(p_session_token text, p_school_id uuid) TO authenticated;



--
-- Name: FUNCTION supervisor_manage_cycle(p_supervisor_id uuid, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.supervisor_manage_cycle(p_supervisor_id uuid, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_manage_cycle_secure(p_session_token text, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.supervisor_manage_cycle_secure(p_session_token text, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid) TO anon;

GRANT ALL ON FUNCTION public.supervisor_manage_cycle_secure(p_session_token text, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid) TO authenticated;



--
-- Name: FUNCTION supervisor_submit_report(p_supervisor_id uuid, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.supervisor_submit_report(p_supervisor_id uuid, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_submit_report_secure(p_session_token text, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.supervisor_submit_report_secure(p_session_token text, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text) TO anon;

GRANT ALL ON FUNCTION public.supervisor_submit_report_secure(p_session_token text, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text) TO authenticated;



--
-- Name: FUNCTION supervisor_upsert_announcement(p_supervisor_id uuid, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.supervisor_upsert_announcement(p_supervisor_id uuid, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_upsert_school_ks(p_supervisor_id uuid, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.supervisor_upsert_school_ks(p_supervisor_id uuid, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying) FROM PUBLIC;


--
-- Name: FUNCTION supervisor_upsert_school_ks_secure(p_session_token text, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.supervisor_upsert_school_ks_secure(p_session_token text, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying) TO anon;

GRANT ALL ON FUNCTION public.supervisor_upsert_school_ks_secure(p_session_token text, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying) TO authenticated;



--
-- Name: FUNCTION teacher_add_student_parent(p_teacher_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_add_student_parent(p_teacher_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying) FROM PUBLIC;


--
-- Name: FUNCTION teacher_bulk_import_students(p_teacher_id uuid, p_students_json jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_bulk_import_students(p_teacher_id uuid, p_students_json jsonb) FROM PUBLIC;


--
-- Name: FUNCTION teacher_bulk_import_students_secure(p_session_token text, p_students_json jsonb); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.teacher_bulk_import_students_secure(p_session_token text, p_students_json jsonb) TO anon;

GRANT ALL ON FUNCTION public.teacher_bulk_import_students_secure(p_session_token text, p_students_json jsonb) TO authenticated;



--
-- Name: FUNCTION teacher_create_journal_entry(p_teacher_id uuid, p_student_id uuid, p_activity text, p_teacher_note text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_create_journal_entry(p_teacher_id uuid, p_student_id uuid, p_activity text, p_teacher_note text) FROM PUBLIC;


--
-- Name: FUNCTION teacher_create_journal_entry_secure(p_session_token text, p_student_id uuid, p_activity text, p_teacher_note text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.teacher_create_journal_entry_secure(p_session_token text, p_student_id uuid, p_activity text, p_teacher_note text) TO anon;

GRANT ALL ON FUNCTION public.teacher_create_journal_entry_secure(p_session_token text, p_student_id uuid, p_activity text, p_teacher_note text) TO authenticated;



--
-- Name: FUNCTION teacher_delete_student(p_teacher_id uuid, p_student_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_delete_student(p_teacher_id uuid, p_student_id uuid) FROM PUBLIC;


--
-- Name: FUNCTION teacher_delete_student_secure(p_session_token text, p_student_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.teacher_delete_student_secure(p_session_token text, p_student_id uuid) TO anon;

GRANT ALL ON FUNCTION public.teacher_delete_student_secure(p_session_token text, p_student_id uuid) TO authenticated;



--
-- Name: FUNCTION teacher_generate_exam_token(p_teacher_id uuid, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_generate_exam_token(p_teacher_id uuid, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer) FROM PUBLIC;


--
-- Name: FUNCTION teacher_generate_exam_token_secure(p_session_token text, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.teacher_generate_exam_token_secure(p_session_token text, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer) TO anon;

GRANT ALL ON FUNCTION public.teacher_generate_exam_token_secure(p_session_token text, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer) TO authenticated;



--
-- Name: FUNCTION teacher_reply_checkin(p_teacher_id uuid, p_checkin_id uuid, p_reply_text text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_reply_checkin(p_teacher_id uuid, p_checkin_id uuid, p_reply_text text) FROM PUBLIC;


--
-- Name: FUNCTION teacher_reply_checkin_secure(p_session_token text, p_checkin_id uuid, p_reply_text text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.teacher_reply_checkin_secure(p_session_token text, p_checkin_id uuid, p_reply_text text) TO anon;

GRANT ALL ON FUNCTION public.teacher_reply_checkin_secure(p_session_token text, p_checkin_id uuid, p_reply_text text) TO authenticated;



--
-- Name: FUNCTION teacher_toggle_exam_token(p_teacher_id uuid, p_token_id uuid, p_is_open boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_toggle_exam_token(p_teacher_id uuid, p_token_id uuid, p_is_open boolean) FROM PUBLIC;


--
-- Name: FUNCTION teacher_toggle_exam_token_secure(p_session_token text, p_token_id uuid, p_is_open boolean); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.teacher_toggle_exam_token_secure(p_session_token text, p_token_id uuid, p_is_open boolean) TO anon;

GRANT ALL ON FUNCTION public.teacher_toggle_exam_token_secure(p_session_token text, p_token_id uuid, p_is_open boolean) TO authenticated;



--
-- Name: FUNCTION teacher_upsert_student(p_teacher_id uuid, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.teacher_upsert_student(p_teacher_id uuid, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying) FROM PUBLIC;


--
-- Name: FUNCTION teacher_upsert_student_secure(p_session_token text, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.teacher_upsert_student_secure(p_session_token text, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying) TO anon;

GRANT ALL ON FUNCTION public.teacher_upsert_student_secure(p_session_token text, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying) TO authenticated;



--
-- Name: FUNCTION tka_ai_draft_created_event(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_ai_draft_created_event() FROM PUBLIC;


--
-- Name: FUNCTION tka_ai_draft_events_immutable(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_ai_draft_events_immutable() FROM PUBLIC;


--
-- Name: FUNCTION tka_ai_draft_guard_and_audit(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_ai_draft_guard_and_audit() FROM PUBLIC;


--
-- Name: FUNCTION tka_log_mapping_review_event(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_log_mapping_review_event() FROM PUBLIC;
GRANT ALL ON FUNCTION public.tka_log_mapping_review_event() TO service_role;



--
-- Name: FUNCTION tka_prevent_mapping_delete(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_prevent_mapping_delete() FROM PUBLIC;
GRANT ALL ON FUNCTION public.tka_prevent_mapping_delete() TO service_role;



--
-- Name: FUNCTION tka_prevent_review_event_mutation(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_prevent_review_event_mutation() FROM PUBLIC;
GRANT ALL ON FUNCTION public.tka_prevent_review_event_mutation() TO service_role;



--
-- Name: FUNCTION tka_v1_1_log_question_release_gate_event(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_v1_1_log_question_release_gate_event() FROM PUBLIC;


--
-- Name: FUNCTION tka_v1_1_question_is_releasable(p_question_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tka_v1_1_question_is_releasable(p_question_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.tka_v1_1_question_is_releasable(p_question_id uuid) TO service_role;



--
-- Name: FUNCTION trg_cleanup_tokens_on_schedule_change(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.trg_cleanup_tokens_on_schedule_change() FROM PUBLIC;


--
-- Name: TABLE assessment_cycles; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE assessment_sessions; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE curator_access_credentials; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE curator_auth_attempts; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE curator_auth_sessions; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE curator_question_drafts; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE diagnostic_sessions; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE exam_token_usages; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE exam_tokens; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE hero_announcements; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE independent_practice_attempts; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE independent_practice_schedules; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE independent_practice_sessions; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE landing_editor_packages; Type: ACL; Schema: public; Owner: -
--




--
-- Name: COLUMN landing_editor_packages.published_packages; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(published_packages) ON TABLE public.landing_editor_packages TO anon;

GRANT SELECT(published_packages) ON TABLE public.landing_editor_packages TO authenticated;



--
-- Name: TABLE landing_editor_products; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE landing_lead_preview_tests; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE landing_lead_rate_limits; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE landing_leads; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE learning_milestones; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE mapping_cycles; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE parent_auth_sessions; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE parent_checkins; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE parent_login_attempts; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE question_bank; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE school_exam_schedules; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE schools; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE staff_accounts; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE staff_login_attempts; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE staff_monitoring_sessions; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE student_drill_logs; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE student_exam_monitoring_sessions; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE student_exam_presence; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE student_login_attempts; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE students; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE supervisor_reports; Type: ACL; Schema: public; Owner: -
--






--
-- Name: TABLE tka_ai_question_draft_events; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE tka_ai_question_drafts; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE tka_competency_nodes; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE tka_framework_versions; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE tka_mapping_review_events; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE tka_question_competency_mappings; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE tka_v1_1_question_release_gate; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE tka_v1_1_question_release_gate_events; Type: ACL; Schema: public; Owner: -
--




--
-- Name: SEQUENCE tka_v1_1_question_release_gate_events_id_seq; Type: ACL; Schema: public; Owner: -
--




--
-- Name: TABLE user_profiles; Type: ACL; Schema: public; Owner: -
--






--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

--
-- PostgreSQL database dump complete
--


-- PANDU TKA V1.1 explicit access model.
-- Browser roles receive no direct table privileges except the published landing packages column.
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Helpers used by authenticated RLS policies; they return only the caller's scoped identity/role.
GRANT EXECUTE ON FUNCTION public.get_my_school_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.public_get_school_practice_portal(character varying) TO anon, authenticated;

-- Public school practice portal intentionally exposes only active school schedule metadata.
GRANT EXECUTE ON FUNCTION public.public_get_school_practice_portal(character varying) TO anon, authenticated;

-- Prevent broad privileges from being inherited by future objects created as postgres.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;


-- Remove PostgreSQL's default PUBLIC EXECUTE from every existing public function,
-- then restore only the explicitly reviewed browser RPC allowlist below.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT ALL ON FUNCTION public.admin_delete_announcement_secure(p_session_token text, p_announcement_id uuid) TO anon;
GRANT ALL ON FUNCTION public.admin_delete_announcement_secure(p_session_token text, p_announcement_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.admin_delete_supervisor_secure(p_session_token text, p_supervisor_id uuid) TO anon;
GRANT ALL ON FUNCTION public.admin_delete_supervisor_secure(p_session_token text, p_supervisor_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.admin_manage_school_npsn_secure(p_session_token text, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean) TO anon;
GRANT ALL ON FUNCTION public.admin_manage_school_npsn_secure(p_session_token text, p_action character varying, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_kabupaten character varying, p_nama_kepsek character varying, p_nip_kepsek character varying, p_supervisor_id uuid, p_is_active boolean, p_curator_access_active boolean) TO authenticated;
GRANT ALL ON FUNCTION public.admin_review_supervisor_report_secure(p_session_token text, p_report_id uuid, p_status character varying, p_admin_feedback text) TO anon;
GRANT ALL ON FUNCTION public.admin_review_supervisor_report_secure(p_session_token text, p_report_id uuid, p_status character varying, p_admin_feedback text) TO authenticated;
GRANT ALL ON FUNCTION public.admin_upsert_announcement_v2_secure(p_session_token text, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text) TO anon;
GRANT ALL ON FUNCTION public.admin_upsert_announcement_v2_secure(p_session_token text, p_announcement_id uuid, p_title character varying, p_subtitle text, p_cta_label character varying, p_target_role character varying, p_theme_style character varying, p_sort_order integer, p_image_url text, p_cta_url text) TO authenticated;
GRANT ALL ON FUNCTION public.admin_upsert_supervisor_secure(p_session_token text, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying) TO anon;
GRANT ALL ON FUNCTION public.admin_upsert_supervisor_secure(p_session_token text, p_supervisor_id uuid, p_nip character varying, p_nama_lengkap character varying, p_jabatan character varying, p_pin character varying) TO authenticated;
GRANT ALL ON FUNCTION public.curator_get_workspace(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.curator_get_workspace(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.curator_login_with_access(p_npsn character varying, p_credential text, p_login_method character varying, p_author_name character varying) TO anon;
GRANT ALL ON FUNCTION public.curator_login_with_access(p_npsn character varying, p_credential text, p_login_method character varying, p_author_name character varying) TO authenticated;
GRANT ALL ON FUNCTION public.curator_logout(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.curator_logout(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.curator_manage_practice_schedule(p_session_token text, p_action character varying, p_schedule_id uuid, p_title character varying, p_mapel character varying, p_jenjang character varying, p_question_count integer, p_duration_minutes integer, p_start_date date, p_end_date date, p_question_source character varying, p_is_active boolean) TO anon;
GRANT ALL ON FUNCTION public.curator_manage_practice_schedule(p_session_token text, p_action character varying, p_schedule_id uuid, p_title character varying, p_mapel character varying, p_jenjang character varying, p_question_count integer, p_duration_minutes integer, p_start_date date, p_end_date date, p_question_source character varying, p_is_active boolean) TO authenticated;
GRANT ALL ON FUNCTION public.ks_create_exam_schedule_v2_secure(p_session_token text, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb) TO anon;
GRANT ALL ON FUNCTION public.ks_create_exam_schedule_v2_secure(p_session_token text, p_cycle_id uuid, p_session_label character varying, p_exam_date date, p_start_time time without time zone, p_end_time time without time zone, p_mapel_list jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.ks_delete_teacher_secure(p_session_token text, p_teacher_id uuid) TO anon;
GRANT ALL ON FUNCTION public.ks_delete_teacher_secure(p_session_token text, p_teacher_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.ks_manage_exam_schedule_secure(p_session_token text, p_schedule_id uuid, p_action character varying) TO anon;
GRANT ALL ON FUNCTION public.ks_manage_exam_schedule_secure(p_session_token text, p_schedule_id uuid, p_action character varying) TO authenticated;
GRANT ALL ON FUNCTION public.ks_upsert_teacher_secure(p_session_token text, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying) TO anon;
GRANT ALL ON FUNCTION public.ks_upsert_teacher_secure(p_session_token text, p_teacher_id uuid, p_nuptk character varying, p_nama_guru character varying, p_kelas_binaan character varying, p_pin_guru character varying) TO authenticated;
GRANT ALL ON FUNCTION public.parent_get_dashboard_secure(p_parent_session_token text) TO anon;
GRANT ALL ON FUNCTION public.parent_get_dashboard_secure(p_parent_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.parent_login_with_code_secure(p_nisn character varying, p_access_code character varying) TO anon;
GRANT ALL ON FUNCTION public.parent_login_with_code_secure(p_nisn character varying, p_access_code character varying) TO authenticated;
GRANT ALL ON FUNCTION public.parent_revoke_session(p_parent_session_token text) TO anon;
GRANT ALL ON FUNCTION public.parent_revoke_session(p_parent_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.parent_submit_checkin_secure(p_parent_session_token text, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text) TO anon;
GRANT ALL ON FUNCTION public.parent_submit_checkin_secure(p_parent_session_token text, p_milestone_id uuid, p_completed_activity character varying, p_parent_note text) TO authenticated;
GRANT ALL ON FUNCTION public.public_get_hero_announcements() TO anon;
GRANT ALL ON FUNCTION public.public_get_hero_announcements() TO authenticated;
GRANT ALL ON FUNCTION public.staff_delete_question_secure(p_session_token text, p_question_id uuid) TO anon;
GRANT ALL ON FUNCTION public.staff_delete_question_secure(p_session_token text, p_question_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_governance_data(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.staff_get_governance_data(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_hierarchy_data(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.staff_get_hierarchy_data(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_live_exam_monitoring(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.staff_get_live_exam_monitoring(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_monitoring_overview(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.staff_get_monitoring_overview(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_question_preview(p_session_token text, p_question_ids text[]) TO anon;
GRANT ALL ON FUNCTION public.staff_get_question_preview(p_session_token text, p_question_ids text[]) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_questions_v2_secure(p_session_token text, p_mapel character varying, p_jenjang character varying) TO anon;
GRANT ALL ON FUNCTION public.staff_get_questions_v2_secure(p_session_token text, p_mapel character varying, p_jenjang character varying) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_student_diagnostic_report(p_session_token text, p_student_id uuid) TO anon;
GRANT ALL ON FUNCTION public.staff_get_student_diagnostic_report(p_session_token text, p_student_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.staff_get_supervisor_reports(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.staff_get_supervisor_reports(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying) TO anon;
GRANT ALL ON FUNCTION public.staff_login_with_pin(p_login_id character varying, p_pin character varying) TO authenticated;
GRANT ALL ON FUNCTION public.staff_revoke_monitoring_session(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.staff_revoke_monitoring_session(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.staff_upsert_question_v3_secure(p_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying) TO anon;
GRANT ALL ON FUNCTION public.staff_upsert_question_v3_secure(p_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_question_type character varying, p_competency_indicator text, p_stimulus_type character varying, p_stimulus_data jsonb, p_question_text text, p_options_json jsonb, p_correct_answer jsonb, p_hint_text text, p_explanation_text text, p_is_official_exam boolean, p_is_drill_available boolean, p_elemen character varying, p_sub_elemen character varying, p_jenjang character varying) TO authenticated;
GRANT ALL ON FUNCTION public.staff_validate_monitoring_session(p_session_token text) TO anon;
GRANT ALL ON FUNCTION public.staff_validate_monitoring_session(p_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text) TO anon;
GRANT ALL ON FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.student_exam_heartbeat(p_session_token text, p_is_visible boolean) TO anon;
GRANT ALL ON FUNCTION public.student_exam_heartbeat(p_session_token text, p_is_visible boolean) TO authenticated;
GRANT ALL ON FUNCTION public.student_get_drill_questions_secure(p_student_session_token text, p_mapel character varying) TO anon;
GRANT ALL ON FUNCTION public.student_get_drill_questions_secure(p_student_session_token text, p_mapel character varying) TO authenticated;
GRANT ALL ON FUNCTION public.student_get_official_exam_questions_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_student_session_token text, p_exam_session_token text) TO anon;
GRANT ALL ON FUNCTION public.student_get_official_exam_questions_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_student_session_token text, p_exam_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.student_get_practice_schedules_secure(p_student_session_token text) TO anon;
GRANT ALL ON FUNCTION public.student_get_practice_schedules_secure(p_student_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.student_get_profile_secure(p_student_session_token text) TO anon;
GRANT ALL ON FUNCTION public.student_get_profile_secure(p_student_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.student_login_and_profile(p_nisn character varying, p_password character varying) TO anon;
GRANT ALL ON FUNCTION public.student_login_and_profile(p_nisn character varying, p_password character varying) TO authenticated;
GRANT ALL ON FUNCTION public.student_revoke_session(p_student_session_token text) TO anon;
GRANT ALL ON FUNCTION public.student_revoke_session(p_student_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.student_start_exam_monitoring_session_secure(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_student_session_token text) TO anon;
GRANT ALL ON FUNCTION public.student_start_exam_monitoring_session_secure(p_nisn character varying, p_token_code character varying, p_mapel character varying, p_student_session_token text) TO authenticated;
GRANT ALL ON FUNCTION public.student_start_practice_questions_secure(p_student_session_token text, p_schedule_id uuid) TO anon;
GRANT ALL ON FUNCTION public.student_start_practice_questions_secure(p_student_session_token text, p_schedule_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.student_submit_drill_attempt_secure(p_student_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_user_answer jsonb) TO anon;
GRANT ALL ON FUNCTION public.student_submit_drill_attempt_secure(p_student_session_token text, p_question_id uuid, p_mapel character varying, p_level_code character varying, p_user_answer jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb) TO anon;
GRANT ALL ON FUNCTION public.student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.supervisor_delete_school_ks_secure(p_session_token text, p_school_id uuid) TO anon;
GRANT ALL ON FUNCTION public.supervisor_delete_school_ks_secure(p_session_token text, p_school_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.supervisor_manage_cycle_secure(p_session_token text, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid) TO anon;
GRANT ALL ON FUNCTION public.supervisor_manage_cycle_secure(p_session_token text, p_action character varying, p_cycle_name character varying, p_start_date date, p_end_date date, p_notes text, p_cycle_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.supervisor_submit_report_secure(p_session_token text, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text) TO anon;
GRANT ALL ON FUNCTION public.supervisor_submit_report_secure(p_session_token text, p_school_id uuid, p_cycle_id uuid, p_report_title text, p_report_period text, p_summary_findings text, p_follow_up_plan text) TO authenticated;
GRANT ALL ON FUNCTION public.supervisor_upsert_school_ks_secure(p_session_token text, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying) TO anon;
GRANT ALL ON FUNCTION public.supervisor_upsert_school_ks_secure(p_session_token text, p_school_id uuid, p_npsn character varying, p_nama_sekolah character varying, p_jenjang character varying, p_kecamatan character varying, p_nama_ks character varying, p_nip_ks character varying, p_pin_ks character varying) TO authenticated;
GRANT ALL ON FUNCTION public.teacher_bulk_import_students_secure(p_session_token text, p_students_json jsonb) TO anon;
GRANT ALL ON FUNCTION public.teacher_bulk_import_students_secure(p_session_token text, p_students_json jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.teacher_create_journal_entry_secure(p_session_token text, p_student_id uuid, p_activity text, p_teacher_note text) TO anon;
GRANT ALL ON FUNCTION public.teacher_create_journal_entry_secure(p_session_token text, p_student_id uuid, p_activity text, p_teacher_note text) TO authenticated;
GRANT ALL ON FUNCTION public.teacher_delete_student_secure(p_session_token text, p_student_id uuid) TO anon;
GRANT ALL ON FUNCTION public.teacher_delete_student_secure(p_session_token text, p_student_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.teacher_generate_exam_token_secure(p_session_token text, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer) TO anon;
GRANT ALL ON FUNCTION public.teacher_generate_exam_token_secure(p_session_token text, p_schedule_id uuid, p_token_label character varying, p_mapel_scope character varying, p_duration_minutes integer) TO authenticated;
GRANT ALL ON FUNCTION public.teacher_reply_checkin_secure(p_session_token text, p_checkin_id uuid, p_reply_text text) TO anon;
GRANT ALL ON FUNCTION public.teacher_reply_checkin_secure(p_session_token text, p_checkin_id uuid, p_reply_text text) TO authenticated;
GRANT ALL ON FUNCTION public.teacher_toggle_exam_token_secure(p_session_token text, p_token_id uuid, p_is_open boolean) TO anon;
GRANT ALL ON FUNCTION public.teacher_toggle_exam_token_secure(p_session_token text, p_token_id uuid, p_is_open boolean) TO authenticated;
GRANT ALL ON FUNCTION public.teacher_upsert_student_secure(p_session_token text, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying) TO anon;
GRANT ALL ON FUNCTION public.teacher_upsert_student_secure(p_session_token text, p_student_id uuid, p_nisn character varying, p_nama_siswa character varying, p_kelas character varying, p_nama_ortu character varying, p_no_hp_ortu character varying, p_kode_wali character varying) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_school_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;



-- Supabase instances may have broad pre-existing default ACLs for postgres.
-- Remove inherited direct browser table/sequence access after all baseline objects exist.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- Reapply the one intentional column-only public read used by the landing editor.
REVOKE SELECT (published_packages) ON TABLE public.landing_editor_packages FROM PUBLIC, anon, authenticated;
GRANT SELECT (published_packages) ON TABLE public.landing_editor_packages TO anon, authenticated;
