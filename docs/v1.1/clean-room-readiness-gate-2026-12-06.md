# Gerbang kesiapan clean-room V1.1 — 6 Desember 2026

## Hasil pemeriksaan lanjutan

Pemeriksaan dilakukan pada head `8df2519f48b2d016ad4d265e6f3c68fb7747db88` di branch `feat/pandu-tka-v1-1`, workflow run `47652059548`, PR #11, dan project Supabase khusus `mpigeujogzqahwtwojiu`.

### Status CI yang terverifikasi

Workflow `Validate PANDU TKA V1.1 (no deployment)` selesai dengan kesimpulan `success`. Seluruh langkah pada job `validate` sukses, termasuk:

- TypeScript dan production build;
- lint dan type-check Supabase Edge Functions;
- feature flags dan scope V1.1;
- mapping assistant dan provider Cloudflare (tanpa live API call);
- autentikasi endpoint, ownership hasil, simulasi konkurensi;
- kompatibilitas serialisasi jawaban dan aturan diagnosis;
- tes PostgreSQL disposable untuk framework provenance, AI draft, release gate, framework verification, Admin mapping guard, transactional submit, login murid tanpa token, dan workflow soal Premium.

**Batas bukti CI:** workflow menjalankan tes SQL terpilih secara terpisah pada PostgreSQL disposable dengan fixture buatan tes. Workflow belum membuktikan bahwa semua 41 file migration dapat diterapkan berurutan dari database kosong setelah baseline resmi. CI lulus tidak sama dengan clean-room replay lulus.

### Bukti dependency baseline

Migration pertama, `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql`, langsung:

- `ALTER TABLE public.assessment_sessions`;
- menambahkan FK ke `public.school_exam_schedules`;
- membuat indeks dari kolom `student_id`, `cycle_id`, dan `schedule_id`;
- melakukan backfill dengan join `students` dan `exam_tokens`;
- mengganti `student_complete_official_exam` dengan dependensi enum `cognitive_level_enum`, tabel operasional, dan kolom yang sudah ada.

Jadi, chain tidak dapat dimulai pada schema kosong tanpa baseline yang mendefinisikan objek-objek itu secara kompatibel. Migration diagnostik V1.1 juga memiliki FK ke `students`, `schools`, `exam_tokens`, `school_exam_schedules`, `mapping_cycles`, `question_bank`, dan tabel framework/mapping.

### Bukti tes fitur bukan baseline

Tes `tests/sql/v1_1_transactional_submit_test.sql` membuat fixture minimal sendiri (antara lain `schools`, `students`, `question_bank`, dan tabel framework/mapping), kemudian menjalankan satu migration diagnostik. Tes ini berguna untuk perilaku transaksi dan scoring, tetapi tidak membuat/memvalidasi keseluruhan schema operasional, semua RPC aplikasi, atau urutan 41 migration.

### Risiko yang harus ditutup sebelum migration penuh

1. **Baseline inti belum ada:** kontrak kolom, enum, constraint, index, trigger, dan relasi untuk tabel operasional belum dibuktikan secara menyeluruh dari artefak V1.1 yang otoritatif.
2. **Kontrak RPC belum lengkap:** daftar pemanggilan UI sudah ada, tetapi signature, return shape, otorisasi, grants, dan implementasi untuk seluruh RPC belum dipetakan.
3. **Legacy result RPC berisiko integritas:** implementasi `student_complete_official_exam` yang terlihat pada migration menerima level, skor, dan audit jawaban dari caller; tidak boleh dipakai sebagai sumber bukti diagnosis V1.1.
4. **Version collision:** empat kelompok prefix migration duplikat masih perlu diselesaikan dengan urutan dependency yang deterministik sebelum ledger migration dapat dibangun.
5. **Istilah UI/SQL tidak konsisten:** beberapa komentar dan pesan pada migration approval guard masih menyebut “Admin Dinas”; istilah produk yang harus digunakan adalah “Admin PANDU TKA”. Ini perlu diselaraskan sebelum migration dibekukan.

## Urutan kerja aman berikutnya

1. Susun matriks RPC lengkap dari seluruh callsite UI/Edge Function, termasuk argumen, bentuk hasil yang dibaca UI, tabel/kolom, dan batas otorisasi.
2. Susun dependency DAG per migration dan identifikasi semua objek eksternal yang dibutuhkan sebelum migration pertama.
3. Rancang schema baseline V1.1 dari kontrak aplikasi yang diverifikasi; jangan mengambil schema/data dari project V1 production dan jangan menyalin data murid.
4. Uji baseline + seluruh 41 migration + seluruh SQL integration tests secara berurutan pada PostgreSQL disposable yang benar-benar kosong.
5. Audit grants, RLS/FORCE RLS, function privileges, SECURITY DEFINER/INVOKER, search_path, dan advisor findings.
6. Hanya setelah seluruh gerbang lulus, lakukan dry-run target dan apply penuh ke project khusus `mpigeujogzqahwtwojiu`.

## Status lingkungan dan batas perubahan

- Supabase `pandutka1-1`: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Schema `public`: 0 tabel pada pemeriksaan ini.
- Migration ledger: 0 entri pada pemeriksaan ini.
- Tidak ada DDL, DML, seed, migration, atau deployment yang dijalankan pada project tersebut.
- Project V1 production `ylwvjdvteqsdudrhuosd` tidak diakses atau diubah.
- PR #11 tetap Draft, terbuka, belum merge; base `main`, head `feat/pandu-tka-v1-1`.
- Domain, deployment, dan AI Generator tidak diubah; Generator tetap OFF.

**Keputusan:** jangan menjalankan migration parsial atau membuat stub RPC. Lanjutkan audit dan susun baseline sampai clean-room replay penuh terbukti.


## Addendum verifikasi terbaru — 6 Desember 2026

### CI pada head terbaru

- Head branch saat pemeriksaan: `cbd0e18a484d8c099608cb2a6cb26cbe7a5f8a76`.
- Workflow run `47653250333`, event `push`, workflow `Validate PANDU TKA V1.1 (no deployment)`: **completed / success**.
- Satu job `validate` dan seluruh 25 langkah kerja utama selesai dengan `success`, termasuk build, lint, Edge Function type-check, tes autentikasi/ownership, concurrency smoke test, serialisasi jawaban, aturan diagnosis, serta seluruh SQL test terpilih.
- Pencarian event `pull_request` untuk SHA yang sama tidak mengembalikan run; hasil yang dipakai di sini adalah run `push` yang memang tercatat pada SHA tersebut.
- Batas bukti tidak berubah: workflow belum menjalankan replay berurutan untuk baseline + seluruh 41 migration dari database kosong.

### Verifikasi sambungan login murid ke portal diagnosis

Audit kode pada head yang sama mengonfirmasi jalur berikut:

1. `student_login_and_profile` mengembalikan `student_session_token` dan `student_session_expires_at`; aplikasi menyimpan token hanya dalam state memori, bukan pada payload localStorage.
2. Ketika token ujian diverifikasi, aplikasi memeriksa masa berlaku sesi; bila token tidak ada/kedaluwarsa, login murid diperbarui melalui RPC.
3. Ketika UI diagnosis V1.1 diaktifkan melalui feature flag, `App.tsx` meneruskan `studentSessionToken`, NISN, token ujian, dan mapel ke `V11StudentDiagnosticPortal`.
4. Aksi `start_assessment` mengirim token sesi murid ke Edge Function. Server melakukan hash token dan mencocokkannya dengan `student_auth_sessions` yang belum dicabut dan belum kedaluwarsa, kemudian mencocokkan student ID hasil sesi dengan NISN, memverifikasi token ujian, dan memastikan sekolah aktif serta jenjang SD/SMP.
5. Portal tidak menghitung skor di browser; penilaian dan kepemilikan hasil ditangani jalur server V1.1.

Kesimpulan: **koneksi token sesi murid dari login aplikasi ke portal diagnosis sudah terhubung pada level kode**. Ini bukan bukti runtime/E2E pada environment V1.1, karena UI dan endpoint diagnosis tetap disabled secara default dan belum ada deployment V1.1.

### Target Supabase khusus

Pemeriksaan read-only terbaru pada project `mpigeujogzqahwtwojiu` mengembalikan:

- `public` tables: **0**.
- Migration ledger entries: **0**.

Tidak ada perubahan database yang dilakukan. Project V1 production tetap tidak disentuh.

### Status gerbang

CI lulus pada head terbaru, dan sambungan sesi murid ke UI diagnosis telah diverifikasi secara statis. Namun blocker clean-room tetap terbuka: baseline operasional otoritatif belum tersedia, kontrak RPC belum lengkap, konflik prefix migration belum diselesaikan secara deterministik, dan replay penuh 41 migration belum terbukti. Karena itu belum aman melakukan migration ke project target.


### Addendum verifikasi lanjutan — 6 Desember 2026, 20:36 WIB

- Head PR #11 terkonfirmasi: `90e077fec83c9a983b6d88864bf0dfc9fe7e9989`.
- Workflow `Validate PANDU TKA V1.1 (no deployment)`, run `47655228945`, event `push`: **completed / success**; job `validate` selesai sukses.
- Hasil tersebut memperbarui status CI untuk head dokumentasi terbaru. Cakupan bukti tetap terbatas pada workflow yang dijalankan; tidak membuktikan clean-room replay seluruh baseline + 41 migration secara berurutan.
- Pemeriksaan definisi `staff_validate_monitoring_session(text)` pada migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` menemukan bahwa file tersebut hanya memberikan `GRANT EXECUTE` kepada `service_role`; file itu **tidak mendefinisikan fungsi**. Karena itu gap definisi fungsi tetap terbuka.
- Callsite UI pada `StaffHierarchyDashboard.tsx` masih mengirim `p_session_token` ke `staff_get_hierarchy_data` dan `staff_get_governance_data`, sementara sejumlah operasi hierarchy lama mengirim ID actor seperti `p_admin_id`, `p_supervisor_id`, `p_teacher_id`, atau `p_ks_id`. Nilai ID dari browser tidak boleh dianggap sebagai bukti autentikasi; setiap implementasi baseline harus mengikat actor ke sesi server dan role/scope yang tervalidasi.
- Callsite parent check-in dikonfirmasi menggunakan `p_nisn`, `p_access_code`, `p_milestone_id`, `p_completed_activity`, dan `p_parent_note`. Kontrak ini harus dipertahankan saat rekonstruksi RPC.
- PR #11 masih **open / Draft / unmerged**. Tidak ada perubahan pada Supabase target, V1 production, deployment, domain, atau generator.

**Keputusan tetap:** jangan menerapkan migration parsial, membuat stub RPC, atau menjalankan cutover. Lanjutkan rekonstruksi kontrak schema/RPC yang dapat diverifikasi dan clean-room replay penuh.
