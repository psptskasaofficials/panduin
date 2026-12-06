# Inventaris kontrak RPC aplikasi untuk baseline V1.1 — 6 Desember 2026

## Tujuan

Melengkapi inventaris migration dengan RPC yang benar-benar dipanggil UI. Ini adalah daftar pemanggilan statis pada branch `feat/pandu-tka-v1-1`, bukan definisi signature atau bukti implementasi database. Nama fungsi yang dipanggil aplikasi harus dicocokkan dengan definisi SQL yang otoritatif sebelum baseline dapat dibuat.

## Temuan penting

- `src/lib/supabase.ts` hanya membuat client Supabase; tidak menyediakan generated Database types atau schema contract.
- Pemanggilan utama UI dilakukan melalui RPC, bukan akses tabel langsung yang dapat dijadikan sumber lengkap untuk DDL.
- Draft `student-login-no-token-and-school-active-draft.sql` mendefinisikan rancangan `student_login_and_profile`, tetapi bukan migration aktif.
- Beberapa RPC operasional penting tidak didefinisikan sebagai fungsi baru dalam chain migration yang tersedia; baseline membutuhkan implementasi asli yang tervalidasi, bukan stub.

## RPC yang dipanggil aplikasi

### Login, profil, dan dashboard
- `staff_login_with_pin`
- `student_login_and_profile`
- `student_change_password`
- `student_verify_exam_token`
- `public_get_hero_announcements`
- `parent_get_dashboard`

### Hierarki Admin, Pengawas, Kepala Sekolah, Guru
- `staff_get_hierarchy_data`
- `staff_get_governance_data`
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
- `supervisor_manage_cycle`
- `ks_create_exam_schedule_v2`
- `ks_manage_exam_schedule`
- `teacher_generate_exam_token`
- `teacher_toggle_exam_token`
- `teacher_reply_checkin`
- `teacher_create_journal_entry`
- `supervisor_submit_report`
- `admin_review_supervisor_report`

### Ujian dan diagnosis
- `student_get_official_exam_questions`
- `student_complete_official_exam`
- `staff_get_monitoring_overview`
- `staff_get_student_diagnostic_report`
- `staff_get_question_preview`
- `student_get_drill_questions`
- `student_submit_drill_attempt`

### Curator dan latihan mandiri
- `curator_get_workspace`
- `curator_login_with_access`
- `curator_manage_practice_schedule`
- `curator_logout`
- `student_start_practice_questions`
- `student_get_practice_schedules`
- `student_submit_practice_attempt`

### Pelaporan
- `staff_get_scoped_report`

## RPC yang tampak dalam migration versus kontrak aplikasi

Migration chain memang mendefinisikan/mengubah sebagian fungsi, termasuk:
- `student_complete_official_exam`
- `supervisor_manage_cycle`
- `staff_get_governance_data`
- `staff_get_monitoring_overview`
- `staff_get_scoped_report`
- fungsi curator login/workspace dan curator draft
- fungsi guard/audit untuk mapping, AI draft, release gate, premium workflow, dan diagnostic persistence.

Namun, banyak RPC login, CRUD hierarki, pengelolaan jadwal/token, latihan mandiri, dan beberapa query aplikasi tidak memiliki definisi bootstrap yang dapat diverifikasi dari file migration yang tersedia. Sebagian fungsi mungkin berasal dari schema operasional lama; tidak ada baseline resmi yang disertakan untuk membuktikannya.

## Persyaratan sebelum baseline disusun

Untuk setiap RPC di atas, inventaris lanjutan perlu mencatat:
1. signature argumen dan tipe PostgreSQL;
2. return shape yang dikonsumsi UI;
3. tabel/kolom dan enum/domain yang disentuh;
4. role yang boleh memanggil dan validasi identitas/sesi;
5. SECURITY DEFINER/INVOKER, `search_path`, dan grants;
6. transaksi, idempotensi, dan concurrency behavior;
7. apakah fungsi merupakan kontrak V1 yang harus dipertahankan atau implementasi khusus V1.1.

Jangan menulis stub RPC hanya agar build atau migration pass. Kontrak bisnis harus dipertahankan, terutama alur Admin → Pengawas → Sekolah/Kepala Sekolah → Guru → Murid, serta pemisahan login murid dari token ujian.

## Status

- Ini inventaris pemanggilan UI, belum audit lengkap signature/return shape.
- Tidak ada DDL/DML atau perubahan Supabase hosted.
- Tidak ada perubahan RPC V1.
- Target tetap `mpigeujogzqahwtwojiu`; project V1 production tetap tidak disentuh.
