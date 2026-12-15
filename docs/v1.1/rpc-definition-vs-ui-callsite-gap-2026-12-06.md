# Matriks definisi fungsi SQL vs RPC UI — 6 Desember 2026

## Cakupan

Audit statis dilakukan pada seluruh 41 file di `supabase/migrations/` pada branch `feat/pandu-tka-v1-1`, kemudian dibandingkan dengan pemanggilan `.rpc(...)` di komponen UI utama. Tujuan audit ini adalah menemukan fungsi yang migration chain definisikan dan RPC aplikasi yang tidak memiliki definisi CREATE FUNCTION di chain.

**Catatan:** tidak adanya definisi dalam 41 migration tidak membuktikan fungsi tidak ada pada database V1 yang lama. Ini membuktikan bahwa database target kosong tidak dapat membentuk fungsi tersebut dari migration chain saat ini saja. Tidak ada akses ke schema produksi yang dilakukan untuk mengisi kekosongan ini.

## Fungsi yang didefinisikan oleh migration chain

### Fungsi operasional/legacy yang relevan
- `student_complete_official_exam`
- `supervisor_manage_cycle`
- `staff_get_governance_data`
- `staff_get_monitoring_overview`
- `staff_get_scoped_report`
- `curator_login_by_npsn`
- `curator_get_workspace`
- `curator_submit_draft`
- `staff_delete_question`
- `staff_get_questions_v2`
- `staff_upsert_question_v3`
- `staff_get_question_preview`
- `student_get_practice_schedules`
- `student_submit_practice_attempt`
- `admin_generate_curator_pin`
- `curator_login_with_access`
- `qb_strip_source_metadata`

### Fungsi internal V1.1
- Mapping audit/immutability: `tka_log_mapping_review_event`, `tka_prevent_review_event_mutation`, `tka_prevent_mapping_delete`
- AI draft persistence: `tka_ai_draft_guard_and_audit`, `tka_ai_draft_created_event`, `tka_ai_draft_events_immutable`
- Question release gate: `tka_v1_1_log_question_release_gate_event`, `tka_v1_1_question_is_releasable`
- Admin approval guard: `tka_enforce_admin_mapping_approval`
- Premium workflow: `school_premium_question_events_immutable`, `school_premium_question_no_delete`
- Student diagnostic persistence: `tka_v1_1_create_student_assessment`, `tka_v1_1_save_student_assessment_responses`, `tka_v1_1_submit_student_assessment`

Daftar di atas adalah hasil ekstraksi definisi fungsi dari migration files; trigger helper bukan RPC UI dan tidak boleh dianggap sebagai pengganti kontrak RPC aplikasi.

## RPC UI yang belum ditemukan definisinya dalam 41 migration

Berikut nama RPC yang dipanggil UI tetapi tidak ditemukan sebagai `CREATE FUNCTION` dalam migration chain yang diaudit:

### Login, profil, dan dashboard
- `staff_login_with_pin`
- `student_login_and_profile`
- `student_change_password`
- `student_verify_exam_token`
- `public_get_hero_announcements`
- `parent_get_dashboard`
- `parent_submit_checkin`

### Hierarki, sekolah, dan jadwal
- `staff_get_hierarchy_data`
- `staff_get_supervisor_reports`
- `admin_upsert_supervisor`
- `admin_delete_supervisor`
- `admin_manage_school_npsn`
- `admin_upsert_announcement_v2`
- `admin_delete_announcement`
- `supervisor_upsert_school_ks`
- `supervisor_delete_school_ks`
- `ks_upsert_teacher`
- `ks_delete_teacher`
- `teacher_upsert_student`
- `teacher_delete_student`
- `teacher_bulk_import_students`
- `ks_create_exam_schedule_v2`
- `ks_manage_exam_schedule`
- `teacher_generate_exam_token`
- `teacher_toggle_exam_token`
- `teacher_reply_checkin`
- `teacher_create_journal_entry`
- `supervisor_submit_report`
- `admin_review_supervisor_report`

### Ujian, drill, dan diagnosis
- `student_get_official_exam_questions`
- `student_get_drill_questions`
- `student_submit_drill_attempt`
- `staff_get_student_diagnostic_report`

### Curator/latihan mandiri
- `curator_manage_practice_schedule`
- `student_start_practice_questions`

### Fungsi validasi sesi yang dipanggil Edge Function
- `staff_validate_monitoring_session`

Sebagian fungsi di atas mungkin berasal dari schema operasional sebelumnya, tetapi tidak tersedia sebagai bootstrap pada branch ini. Untuk target kosong, masing-masing membutuhkan definisi otoritatif atau implementasi V1.1 baru yang kontraknya diuji. Jangan membuat stub atau mengarang signature.

## Catatan keamanan kontrak

1. Banyak RPC hierarki menerima `p_admin_id`, `p_supervisor_id`, `p_ks_id`, atau `p_teacher_id` dari browser. Baseline baru wajib membuktikan bahwa parameter aktor dicocokkan dengan sesi staf aktif dan scope yang benar; parameter ID dari client bukan bukti identitas.
2. RPC `student_complete_official_exam` ada di migration chain tetapi menerima level akhir, skor, dan audit jawaban dari caller. Fungsi ini harus diperlakukan sebagai legacy berisiko integritas, bukan sumber kebenaran untuk diagnosis V1.1.
3. `student_login_and_profile` memiliki draft SQL terpisah, tetapi draft bukan migration aktif dan tidak menyelesaikan dependensi schema inti.
4. `staff_validate_monitoring_session` dipakai oleh Edge Function Admin mapping/curator PIN, tetapi definisinya tidak ditemukan sebagai CREATE FUNCTION pada migration chain. Ini blocker eksplisit bagi clean-room baseline dan endpoint Admin.

## Kesimpulan

Migration chain saat ini mencakup banyak fitur tambahan dan beberapa RPC, tetapi bukan keseluruhan backend operasional yang dipanggil aplikasi. Baseline untuk project kosong harus meliputi schema inti **dan** semua RPC yang belum ditemukan, dengan kontrak bisnis, autentikasi, otorisasi, grants, RLS, serta tes yang sesuai. Sampai itu selesai dan clean-room replay semua migration lulus, jangan jalankan migration penuh ke `mpigeujogzqahwtwojiu`.
