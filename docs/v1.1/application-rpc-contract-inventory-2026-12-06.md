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


## Addendum — audit callsite lanjutan UI (6 Desember 2026)

Pemeriksaan langsung pada callsite UI di head branch setelah inventaris awal menemukan empat RPC yang belum tercantum pada daftar awal:

- `parent_submit_checkin` — `src/components/ParentDashboard.tsx`
- `staff_get_questions_v2` — `src/components/QuestionBankManager.tsx`
- `staff_upsert_question_v3` — `src/components/QuestionBankManager.tsx`
- `staff_delete_question` — `src/components/QuestionBankManager.tsx`

Daftar awal juga perlu mempertahankan nama RPC lain yang sudah tercatat; temuan ini merupakan penambahan, bukan pengganti. Dengan demikian inventaris sebelumnya belum lengkap dan baseline belum boleh disusun hanya dari daftar RPC awal.

### Kontrak yang terlihat pada callsite

- `parent_submit_checkin` dipanggil dengan `p_nisn`, `p_access_code`, `p_student_id`, `p_checkin_type`, dan `p_note`. Karena identitas orang tua diberikan melalui NISN dan access code, implementasi harus memverifikasi pasangan kredensial dan kepemilikan murid di server.
- `staff_get_questions_v2`, `staff_upsert_question_v3`, dan `staff_delete_question` dipanggil dengan `p_staff_id` serta parameter data soal/identitas soal. Mengirim `p_staff_id` dari browser bukan bukti autentikasi; fungsi harus mengikat ID itu ke sesi staf terverifikasi dan memeriksa cakupan peran/jenjang/mapel di server.

### Batas audit ini

Audit ini mengekstrak nama dan argumen yang tampak pada pemanggilan UI. Ini belum membuktikan signature SQL aktual, tipe PostgreSQL, return shape lengkap, privileges, RLS, maupun definisi fungsi pada lingkungan asal. Ketiga RPC pengelolaan bank soal dan RPC check-in orang tua harus tetap berstatus **kontrak belum terverifikasi** sampai implementasi otoritatif dan tes otorisasi ditemukan.

File UI yang diperiksa mencakup `src/App.tsx`, `StaffHierarchyDashboard.tsx`, `StudentExamPortal.tsx`, `StudentIndependentPractice.tsx`, `CuratorPortal.tsx`, `MonitoringAnalyticsView.tsx`, `ScopedReportPanel.tsx`, `ParentDashboard.tsx`, `MicroDrillPortal.tsx`, dan `QuestionBankManager.tsx`.


## Addendum — rekonsiliasi RPC UI + Edge Function terhadap SQL chain (6 Desember 2026)

Pemeriksaan dilakukan ulang pada head branch `937fb969901b15f3b7313b7180293ecd4621f737`. File yang diperiksa meliputi seluruh callsite RPC pada `src/App.tsx`, komponen hierarki, portal murid/orang tua/kurator, bank soal, monitoring, laporan, serta `supabase/functions/panduin-api/index.ts` dan `pandu-tka-v1-1-assessment/index.ts`.

### Koreksi argumen check-in orang tua

Catatan addendum sebelumnya menyebut argumen lama. Callsite aktif `ParentDashboard.tsx` sekarang mengirim:

- `p_nisn`
- `p_access_code`
- `p_milestone_id`
- `p_completed_activity`
- `p_parent_note`

Implementasi SQL harus memvalidasi kode akses, memastikan milestone dan aktivitas terikat pada murid yang benar, serta tidak mempercayai identitas yang dikirim browser tanpa verifikasi server. Kontrak sebelumnya yang mencantumkan `p_student_id`, `p_checkin_type`, dan `p_note` tidak cocok dengan callsite saat ini dan harus dianggap usang.

### RPC aplikasi/Edge Function yang memiliki definisi dalam migration chain

Pencocokan nama menunjukkan definisi SQL yang tersedia untuk sebagian kontrak, antara lain:

- `supervisor_manage_cycle`
- `staff_get_governance_data`
- `staff_get_monitoring_overview`
- `staff_get_scoped_report`
- `staff_get_questions_v2`
- `staff_upsert_question_v3`
- `staff_delete_question`
- `staff_get_question_preview`
- `curator_get_workspace`
- `curator_login_with_access`
- `curator_submit_draft`
- `student_get_practice_schedules`
- `student_submit_practice_attempt`
- `student_complete_official_exam`
- `admin_generate_curator_pin`

Beberapa fungsi di atas tetap belum dapat dianggap siap produksi hanya karena definisinya ada. Signature, return shape, privileges, actor binding, dan dependensi tabelnya tetap harus diaudit. Khusus `student_complete_official_exam`, fungsi legacy menerima skor, level akhir, dan audit jawaban dari caller; fungsi itu bukan sumber kebenaran untuk hasil diagnosis V1.1.

### RPC yang dipanggil tetapi tidak memiliki definisi bootstrap yang ditemukan di migration chain

Daftar berikut perlu implementasi otoritatif atau implementasi V1.1 yang dirancang dan diuji secara eksplisit. Tidak boleh diganti stub:

**Login, sesi, profil, dan dashboard**
- `staff_login_with_pin`
- `student_login_and_profile` — hanya ditemukan dalam draft SQL nonaktif `docs/v1.1/student-login-no-token-and-school-active-draft.sql`, bukan migration.
- `student_change_password`
- `student_verify_exam_token`
- `public_get_hero_announcements`
- `parent_get_dashboard`
- `staff_validate_monitoring_session` — dipakai oleh Edge Function untuk autentikasi Admin, termasuk pembuatan PIN kurator dan approval mapping.

**Hierarki dan operasional sekolah**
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

**Ujian, monitoring, latihan, dan orang tua**
- `student_get_official_exam_questions`
- `staff_get_student_diagnostic_report`
- `student_get_drill_questions`
- `student_submit_drill_attempt`
- `student_start_practice_questions`
- `parent_submit_checkin`

**Kurator**
- `curator_manage_practice_schedule`
- `curator_logout`

### Kontrak Edge Function yang tidak boleh terlewat

Selain RPC yang dipanggil UI, `panduin-api` memanggil `staff_validate_monitoring_session`, `admin_generate_curator_pin`, `curator_get_workspace`, dan `curator_submit_draft`. Dari empat nama ini, hanya tiga terakhir yang memiliki definisi pada migration chain; `staff_validate_monitoring_session` tetap merupakan dependensi baseline yang belum ditemukan definisinya. Fungsi `admin_generate_curator_pin` harus tetap dibatasi pada sesi Admin PANDU TKA yang tervalidasi server-side.

Edge Function asesmen V1.1 juga memanggil `student_verify_exam_token` serta RPC `tka_v1_1_create_student_assessment`, `tka_v1_1_save_student_assessment_responses`, dan `tka_v1_1_submit_student_assessment`. Tiga RPC persistence terakhir didefinisikan oleh migration diagnostik V1.1; `student_verify_exam_token` tetap membutuhkan implementasi baseline yang tervalidasi.

### Temuan keamanan lintas kontrak

- Parameter seperti `p_staff_id`, `p_supervisor_id`, `p_admin_id`, `p_nisn`, atau `p_npsn` dari browser bukan bukti autentikasi. Fungsi harus mengambil aktor dari sesi tervalidasi dan memeriksa scope peran di server.
- Fungsi Admin harus menegakkan role `super_admin` pada sesi yang masih aktif, bukan hanya memeriksa UUID atau role yang dikirim client.
- Fungsi Guru/Kepala Sekolah/Pengawas harus menegakkan relasi hirarki dan cakupan sekolah/siklus di server.
- Check-in orang tua harus mengikat kode akses, milestone, dan murid dalam satu verifikasi server-side.
- Token ujian harus diperiksa terhadap sekolah aktif, jadwal/siklus yang berlaku, mata pelajaran, dan murid yang sedang login. Login murid tidak boleh menerbitkan token ujian.
- Jangan menganggap tes dengan fixture SQL sebagai bukti bahwa kontrak legacy yang hilang telah tersedia pada baseline.

### Kesimpulan rekonsiliasi

Inventaris nama RPC kini mencakup callsite UI dan Edge Function yang diperiksa. Namun, sekitar dua puluh lebih RPC operasional penting masih tidak memiliki definisi bootstrap yang dapat diverifikasi dari repository chain. Baseline operasional belum dapat ditulis dengan aman sampai signature/return contract, schema dependency, actor authorization, dan perilaku bisnisnya diperoleh dari artefak sumber yang otoritatif. Tidak ada migration atau stub yang dibuat dalam audit ini.
