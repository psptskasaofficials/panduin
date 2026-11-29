-- 1. RPC Guru Membalas Catatan Parent Check-In
CREATE OR REPLACE FUNCTION public.teacher_reply_checkin(
    p_teacher_id UUID,
    p_checkin_id UUID,
    p_reply_text TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.staff_accounts
        WHERE id = p_teacher_id AND role IN ('teacher', 'headmaster') AND is_active = TRUE
    ) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses ditolak: Akun pendidik tidak valid.');
    END IF;

    UPDATE public.parent_checkins
    SET teacher_reply = TRIM(p_reply_text),
        replied_at = NOW()
    WHERE id = p_checkin_id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Balasan guru berhasil dikirim ke buku penghubung orang tua.'
    );
END;
$$;

-- 2. RPC Import Massal Peserta TKA & Orang Tua (JSON Array dari CSV)
CREATE OR REPLACE FUNCTION public.teacher_bulk_import_students(
    p_teacher_id UUID,
    p_students_json JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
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

-- 3. Perbarui staff_get_hierarchy_data agar turut mengirim daftar Parent Check-In ke Guru/KS
CREATE OR REPLACE FUNCTION public.staff_get_hierarchy_data(
    p_staff_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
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
                'school_count', (SELECT COUNT(*) FROM public.schools sc WHERE sc.supervisor_id = sp.id)
            ) ORDER BY sp.nama_lengkap ASC
        ), '[]'::jsonb)
        INTO v_supervisors
        FROM public.staff_accounts sp
        WHERE sp.role = 'supervisor' AND sp.is_active = TRUE;
    END IF;

    IF v_staff.role = 'supervisor' THEN
        SELECT COALESCE(jsonb_agg(row_to_json(sc) ORDER BY sc.created_at DESC), '[]'::jsonb)
        INTO v_schools FROM public.schools sc WHERE sc.supervisor_id = v_staff.id;
    END IF;

    IF v_staff.role = 'headmaster' AND v_staff.school_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(tc) ORDER BY tc.created_at DESC), '[]'::jsonb)
        INTO v_teachers FROM public.staff_accounts tc
        WHERE tc.school_id = v_staff.school_id AND tc.role = 'teacher';
    END IF;

    IF v_staff.role = 'teacher' AND v_staff.school_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(st) ORDER BY st.nama_siswa ASC), '[]'::jsonb)
        INTO v_students FROM public.students st
        WHERE st.school_id = v_staff.school_id AND st.teacher_id = v_staff.id;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', pc.id,
                'checkin_date', pc.checkin_date,
                'completed_activity', pc.completed_activity,
                'parent_note', pc.parent_note,
                'teacher_reply', pc.teacher_reply,
                'nama_siswa', st.nama_siswa,
                'nisn', st.nisn,
                'kelas', st.kelas,
                'nama_orang_tua', st.nama_orang_tua
            ) ORDER BY pc.created_at DESC
        ), '[]'::jsonb)
        INTO v_checkins
        FROM public.parent_checkins pc
        JOIN public.students st ON st.id = pc.student_id
        WHERE st.school_id = v_staff.school_id AND st.teacher_id = v_staff.id;

    ELSIF v_staff.role = 'headmaster' AND v_staff.school_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(row_to_json(st) ORDER BY st.nama_siswa ASC), '[]'::jsonb)
        INTO v_students FROM public.students st
        WHERE st.school_id = v_staff.school_id;

        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id', pc.id,
                'checkin_date', pc.checkin_date,
                'completed_activity', pc.completed_activity,
                'parent_note', pc.parent_note,
                'teacher_reply', pc.teacher_reply,
                'nama_siswa', st.nama_siswa,
                'nisn', st.nisn,
                'kelas', st.kelas,
                'nama_orang_tua', st.nama_orang_tua
            ) ORDER BY pc.created_at DESC
        ), '[]'::jsonb)
        INTO v_checkins
        FROM public.parent_checkins pc
        JOIN public.students st ON st.id = pc.student_id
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
