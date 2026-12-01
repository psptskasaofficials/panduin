-- Migrasi Aman: Penyelarasan schedule_id, CRUD Siklus Pengawas, Monitoring Cakupan Aktif, & Report Berjenjang
-- Aman untuk data lama (idempotent DDL + backfill non-destruktif + fallback schedule_id IS NULL)

ALTER TABLE public.assessment_sessions
  ADD COLUMN IF NOT EXISTS schedule_id uuid REFERENCES public.school_exam_schedules(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_assessment_sessions_student_cycle_sched
  ON public.assessment_sessions(student_id, cycle_id, schedule_id);

-- Backfill schedule_id dari exam_tokens bila token_code cocok dengan sekolah & siklus sesi lama
WITH matched_tokens AS (
  SELECT DISTINCT ON (a.id)
    a.id AS session_id,
    t.schedule_id
  FROM public.assessment_sessions a
  JOIN public.students st ON st.id = a.student_id
  JOIN public.exam_tokens t
    ON UPPER(TRIM(t.token_code)) = UPPER(TRIM(COALESCE(a.token_code, '')))
   AND t.school_id = st.school_id
   AND (a.cycle_id IS NULL OR t.cycle_id = a.cycle_id)
  WHERE a.schedule_id IS NULL
    AND COALESCE(TRIM(a.token_code), '') <> ''
    AND t.schedule_id IS NOT NULL
  ORDER BY a.id, t.created_at DESC
)
UPDATE public.assessment_sessions a
SET schedule_id = m.schedule_id
FROM matched_tokens m
WHERE a.id = m.session_id
  AND a.schedule_id IS NULL;

-- Pastikan RPC student_complete_official_exam menyimpan schedule_id dari token
CREATE OR REPLACE FUNCTION public.student_complete_official_exam(
    p_nisn character varying,
    p_mapel character varying,
    p_token_code character varying,
    p_final_level character varying,
    p_score_pct integer,
    p_answers_audit jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.supervisor_manage_cycle(
    p_supervisor_id uuid,
    p_action character varying,
    p_cycle_name character varying DEFAULT NULL::character varying,
    p_start_date date DEFAULT NULL::date,
    p_end_date date DEFAULT NULL::date,
    p_notes text DEFAULT NULL::text,
    p_cycle_id uuid DEFAULT NULL::uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_governance_data(p_staff_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_monitoring_overview(p_staff_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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
                    SELECT COALESCE(ROUND(AVG(a.score_percentage))::int, NULL)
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
                    SELECT COALESCE(ROUND(AVG(a.score_percentage))::int, NULL)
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
                    SELECT COALESCE(ROUND(AVG(a.score_percentage))::int, NULL)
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
                    THEN 'Jadwal Terakhir (Fallback): ' || v_active_schedule.session_label
                ELSE 'Semua Sesi Sekolah (Fallback Data Lama)'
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
$function$;

CREATE OR REPLACE FUNCTION public.staff_get_scoped_report(
    p_staff_id uuid,
    p_cycle_id uuid DEFAULT NULL,
    p_supervisor_id uuid DEFAULT NULL,
    p_school_id uuid DEFAULT NULL,
    p_schedule_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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
            'session_label', COALESCE(v_target_schedule.session_label, 'Semua Sesi Sekolah (Fallback Data Lama)'),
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
$function$;
