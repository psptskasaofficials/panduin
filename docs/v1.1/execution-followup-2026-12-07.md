# Execution follow-up — 7 Desember 2026

## Hasil pemeriksaan terbaru

Branch: `feat/pandu-tka-v1-1`  
Repository: `psptskasaofficials/panduin`  
Head yang diperiksa: `5bab15d66634109cd39a960c9c6d2e9ea7b170fa`  
Target Supabase: `mpigeujogzqahwtwojiu` (`pandutka1-1`)

Workflow run `47689136108` (run #798) selesai `success`. Job `validate` dan seluruh step yang terlihat selesai sukses: build, lint, Deno type-check, feature-flag, mapping assistant/provider tests (tanpa live API), endpoint auth/ownership, concurrency smoke, answer serialization, diagnostic rules, dan SQL tests terpilih di PostgreSQL 17.

**Interpretasi:** branch build/test suite yang tercantum lulus. Ini bukan bukti full migration replay, bukan browser E2E, dan bukan bukti project hosted siap menerima migrasi.

## Koreksi status autentikasi browser

Dokumen audit 6 Desember yang menyebut PIN staf disimpan di localStorage adalah temuan historis pada versi yang diaudit. Pemeriksaan terhadap checkpoint terbaru `staff-curator-auth-contract-checkpoint-2026-12-07.md` dan `src/App.tsx` menunjukkan remediasi persistensi sudah dilakukan: payload auth lama dibersihkan dan sesi staf disimpan di React state saja; reload memerlukan login ulang. Jangan menganggap temuan localStorage lama masih merupakan kondisi kode saat ini.

Gap yang masih terkonfirmasi:
- Logout staf masih hanya membersihkan state browser; belum memanggil server-side revoke/logout.
- Definisi `staff_login_with_pin`, tabel sesi staf, dan `staff_validate_monitoring_session(text)` belum ditemukan dalam migration chain. Migration yang memberi EXECUTE ke validator hanya berisi GRANT, bukan definisinya.
- UI kurator mengharapkan workspace berbasis `p_session_token`, schedule management, dan logout; migration lama mendefinisikan workspace berbasis NPSN, sedangkan implementasi schedule/logout token belum ditemukan. Jangan mengembalikan NPSN-only sebagai jalan pintas.

## Blocker migrasi yang belum berubah

1. Target hosted V1.1 sebelumnya terverifikasi `ACTIVE_HEALTHY`, PostgreSQL 17.12, public tables 0, migration ledger 0, Edge Functions 0. Tidak ada perubahan hosted dilakukan.
2. 41 migration belum memiliki bootstrap schema operasional lengkap. Migration awal mengubah tabel yang sudah diasumsikan ada (`assessment_sessions`, `students`, `school_exam_schedules`, `exam_tokens`); migration kompetensi dan diagnosis juga bergantung pada `question_bank`, `schools`, `mapping_cycles`, dan tabel operasional lain.
3. Ada kelompok timestamp/version duplikat: `20261202` (4 file), `20261203` (4 file), `20261204193000` (2 file), `20261204194500` (2 file). Belum diubah karena urutan dan provenance harus direkonsiliasi terlebih dahulu.
4. CI menjalankan SQL test terpilih secara terpisah, bukan seluruh baseline + 41 migration secara berurutan dari database kosong dan replay kedua kalinya.
5. RPC operasional penting masih belum memiliki definisi bootstrap yang dapat diverifikasi. Inventaris nama callsite sudah ada pada `application-rpc-contract-inventory-2026-12-06.md`, tetapi signature, return shape, tabel dependensi, grants, dan authorization belum seluruhnya terbukti.
6. Sumber schema non-production yang sah belum teridentifikasi/terakses. V1 production dikecualikan dan tidak boleh dijadikan jalan pintas.

## Gerbang sebelum migrasi hosted

Semua harus lulus sebelum menjalankan DDL pada `mpigeujogzqahwtwojiu`:
- sumber baseline schema-only otoritatif dan provenance tercatat;
- seluruh objek inti, RPC, enum, extension, trigger, index, grants, RLS, dan function search_path terdefinisi;
- migration version unik dan urutan dependency disetujui;
- full clean-room replay baseline + seluruh migration pada PostgreSQL 17 berhasil dari kosong, lalu berhasil ulang pada database kosong kedua;
- test negatif auth/role/school ownership/session expiry/revocation dan privilege audit lulus;
- browser E2E untuk alur Admin → Pengawas → Sekolah/Kepala Sekolah → Guru → Murid, jadwal, token, ujian, submit, hasil/diagnostik lulus;
- framework dan mapping yang digunakan diagnostik telah diverifikasi; mapping usulan belum otomatis disetujui;
- generator tetap OFF sampai seluruh release gate soal/kompetensi disetujui.

## Batas yang tetap berlaku

- Tidak mengakses atau mengubah Supabase V1 production.
- Tidak menjalankan migration parsial ke target V1.1.
- Tidak membuat schema/RPC stub untuk memaksa test lulus.
- Tidak menyalin data pribadi murid/riwayat ujian produksi.
- Tidak merge PR #11, mengubah `main`, deploy production, atau mengubah domain.
- Tidak mengaktifkan generator AI atau memanggil provider AI berbayar.

## Keputusan saat ini

**V1.1 belum siap migrasi hosted.** CI branch lulus untuk cakupan yang ada, tetapi baseline schema, migration chain replay, dan kontrak autentikasi/RPC masih menjadi blocker. Lanjutkan repository-only sampai semua gerbang di atas dapat dibuktikan.


## Pembaruan CI dan persistensi kredensial — 7 Desember 2026

Branch head yang diperiksa: `350eea70545c39f5e50efeb90dd1880c748f7b52`.

Workflow run [47715885962](https://github.com/psptskasaofficials/panduin/actions/runs/47715885962) (run #818) telah selesai dengan conclusion **failure** pada step readiness terakhir. Seluruh 25 step validasi sebelumnya sukses, termasuk production build, TypeScript, lint, Deno Edge Function type-check, scope/feature flags, mapping/provider tests tanpa live API, endpoint authentication/result ownership, concurrency smoke tests, answer serialization, diagnostic rules, dan seluruh SQL fixture tests yang dijalankan.

Gate terakhir memeriksa 41 file migrasi dan gagal secara fail-closed karena:
- Definisi `staff_login_with_pin()`, `staff_validate_monitoring_session()`, `curator_manage_practice_schedule()`, dan `curator_logout()` belum ada pada baseline atau migration chain.
- Benturan versi masih ada: `20261202` (4 file), `20261203` (4 file), `20261204193000` (2 file), dan `20261204194500` (2 file).
- Baseline bootstrap schema-only `supabase/schema.sql` belum tersedia.

Ini bukan regresi pada test suite yang sebelumnya lulus; step baru yang gagal adalah gate kelengkapan migrasi yang memang dirancang untuk memblokir rilis ketika bukti prasyarat belum lengkap. Tidak ada stub RPC atau penggantian GRANT yang dibuat untuk melewati gate.

### Status remediasi persistensi browser

Perubahan di branch telah menghapus password murid dari payload auth yang disimpan ke localStorage, termasuk pembersihan payload lama saat dibaca. Sesi dashboard orang tua sekarang sepenuhnya memory-only; data privat dashboard dan reusable access code tidak dipulihkan dari localStorage setelah reload sehingga orang tua harus login kembali. Sesi staf dan token kurator juga tetap memory-only. Regression tests ditambahkan dan dihubungkan ke `npm run test:v1.1`; seluruh rangkaian tersebut lulus pada run #818.

### Keputusan

Status tetap **BLOCKED — no hosted migration**. Lanjutkan pekerjaan repository-only. Jangan membuat definisi RPC berdasarkan tebakan, mengubah versi migrasi tanpa dependency/provenance review, atau menyusun baseline dari test fixtures. Target Supabase V1.1 tetap tidak disentuh.


## Hasil CI #819 dan koreksi blocker RPC — 7 Desember 2026

Workflow run [47716236130](https://github.com/psptskasaofficials/panduin/actions/runs/47716236130) pada commit `ea29f9d9eeeedc596642b61cdd2dff69fe334e57` selesai dengan conclusion **failure** hanya pada readiness gate terakhir. Build produksi, TypeScript, lint, Deno Edge Function type-check, seluruh tes scope/mapping/provider, endpoint authentication/ownership, concurrency, serialization, diagnosis, SQL fixture tests, dan lima regression test persistensi browser lulus.

Kelima regression test yang terkonfirmasi lulus:
- password murid dibuang sebelum auth payload disimpan;
- password murid pada payload legacy dibersihkan ketika auth dipulihkan;
- kontrak payload auth tersimpan tidak memuat kredensial staf;
- token kurator tidak dipulihkan/disimpan di sessionStorage;
- sesi dashboard orang tua dan access code bersifat memory-only.

Koreksi setelah pemeriksaan log mentah job #819 (job ID `146293037070`): log yang diunduh langsung dari GitHub Actions menunjukkan bahwa run #819 pada commit `ea29f9d9eeeedc596642b61cdd2dff69fe334e57` juga melaporkan **keempat** fungsi berikut tidak ditemukan:
- `staff_login_with_pin()`;
- `staff_validate_monitoring_session()`;
- `curator_manage_practice_schedule()`;
- `curator_logout()`.

Dengan demikian, ringkasan sebelumnya yang menyebut hanya dua RPC hilang adalah keliru dan harus diabaikan. Pemeriksaan run berikutnya #820 (job ID `146294525200`, commit `94858dce03f1bb147bbaec4792fac94d02875182`) mengulang hasil yang sama: keempat RPC tidak ditemukan. Kedua run memakai isi readiness guard yang identik. Tidak ada bukti bahwa definisi RPC berubah atau bahwa checkout CI berbeda dari commit yang dimaksud.

Blocker lain tidak berubah:
- empat kelompok benturan versi migrasi (`20261202`, `20261203`, `20261204193000`, `20261204194500`);
- baseline `supabase/schema.sql` belum ada;
- full-chain clean-room replay dua kali belum tersedia.

### Pembersihan jalur pemulihan sesi orang tua

Commit `3ee7e80163ad7dd930646ec954867fbc55c80b8e` menghapus pembacaan parent credentials dari inisialisasi state dan menghapus cabang effect yang sebelumnya mencoba memanggil ulang `parent_get_dashboard` dari kredensial tersimpan. State orang tua sekarang hanya dibuat setelah login interaktif. Regression test diperkuat pada commit `ea29f9d9eeeedc596642b61cdd2dff69fe334e57` untuk memastikan jalur restore lama tidak muncul kembali.

### Keputusan

Tetap **BLOCKED — no hosted migration**. Tidak membuat stub RPC, tidak mengubah SQL migrasi, dan tidak mengubah database hosted. Langkah berikutnya adalah audit semantik definisi `staff_validate_monitoring_session` dan `curator_manage_practice_schedule`, kemudian rekonstruksi kontrak `staff_login_with_pin` dan `curator_logout` dari bukti otoritatif. Jangan menurunkan gate hanya agar CI hijau.


### Koreksi hasil gate setelah verifikasi ulang

Run #819 pada commit `ea29f9d9eeeedc596642b61cdd2dff69fe334e57` sempat menampilkan hanya dua RPC yang hilang. Hasil tersebut tidak dapat direproduksi pada verifikasi ulang branch yang sama setelah dokumentasi diperbarui: workflow run [47716696162](https://github.com/psptskasaofficials/panduin/actions/runs/47716696162) pada head `94858dce03f1bb147bbaec4792fac94d02875182` melaporkan kembali **keempat** definisi RPC yang tidak tersedia: `staff_login_with_pin()`, `staff_validate_monitoring_session()`, `curator_manage_practice_schedule()`, dan `curator_logout()`.

Karena hasil dua-RPC tersebut tidak konsisten dan tidak terverifikasi ulang, jangan menganggap dua fungsi telah tersedia. Status yang dipakai untuk keputusan rilis adalah hasil terbaru yang dapat direproduksi: **empat RPC hilang**. Pemindaian statis ulang seluruh migration file juga belum menemukan definisi yang dapat dibuktikan untuk dua fungsi yang sebelumnya dianggap terdeteksi oleh gate. Investigasi perlu memeriksa apakah hasil dua-RPC berasal dari artefak/checkout yang berbeda atau dari false positive pada pemeriksaan struktural.

Dengan demikian, gate terbaru tetap memblokir pada empat RPC, empat kelompok benturan versi, dan baseline kosong yang belum tersedia.


## Verifikasi lanjutan CI #825 dan inventaris artefak SQL — 7 Desember 2026

Branch head diverifikasi tetap `e2ef651c20e990afa5c8323ad2d85c5333de0c75`. Workflow run [47718150195](https://github.com/psptskasaofficials/panduin/actions/runs/47718150195) (run #825) telah selesai dengan conclusion **failure** pada step 26, `Fail closed on incomplete V1.1 migration baseline or version collisions`. Dua puluh lima step validasi sebelumnya selesai sukses, termasuk build, lint, Deno checks, endpoint/auth/ownership, concurrency, serialization, diagnostic rules, dan SQL fixture tests.

Log mentah job ID `146299242612` mengonfirmasi gate masih melaporkan:
- Empat definisi RPC belum tersedia: `staff_login_with_pin()`, `staff_validate_monitoring_session()`, `curator_manage_practice_schedule()`, dan `curator_logout()`.
- Empat kelompok versi migrasi duplikat: `20261202` (4 file), `20261203` (4 file), `20261204193000` (2 file), dan `20261204194500` (2 file).
- `supabase/schema.sql` belum tersedia.

### Inventaris SQL repository

Pemeriksaan recursive Git tree pada commit tersebut menemukan hanya dua SQL di luar `supabase/migrations/` dan `tests/sql/`:
- `docs/v1.1/student-diagnostic-persistence-schema-draft.sql` — design reference only dan bergantung pada tabel inti yang belum dibangun.
- `docs/v1.1/student-login-no-token-and-school-active-draft.sql` — wrapper login draft yang bergantung pada tabel, fungsi legacy, dan extension yang belum dibuktikan tersedia sebagai bootstrap.

Tidak ditemukan artefak schema-only bootstrap lain di repository. SQL test fixtures juga tidak dapat menggantikan baseline karena hanya membentuk objek minimum untuk skenario tes tertentu.

### Keputusan

Tidak ada SQL migration yang diubah dan tidak ada hosted database yang disentuh. Status tetap **BLOCKED — no hosted migration**. Lanjutkan audit kontrak aplikasi dan persiapan clean-room test hanya setelah sumber baseline schema-only otoritatif tersedia. Jangan merekonstruksi tabel/RPC inti dengan tebakan atau menggunakan project V1 production sebagai sumber.


## Hardening akses RPC kurator legacy berbasis NPSN — 7 Desember 2026

Audit source menemukan bahwa `20261202_curator_access_message_update.sql` membuat `curator_get_workspace(varchar)` sebagai `SECURITY DEFINER` tanpa mencabut EXECUTE default dari PUBLIC. Fungsi tersebut hanya menerima NPSN, padahal NPSN adalah identifier sekolah dan bukan bukti autentikasi. Fungsi `curator_login_by_npsn(varchar, varchar)` juga merupakan helper legacy tanpa penerbitan sesi token dan tidak dipakai oleh alur login aktif yang menggunakan `curator_login_with_access`.

Perubahan repository-only pada branch V1.1:
- Migration baru `20261207120000_revoke_legacy_npsn_curator_rpc.sql` mencabut seluruh EXECUTE dari PUBLIC, anon, dan authenticated untuk kedua fungsi legacy.
- Test baru `tests/sql/legacy_curator_rpc_privileges_test.sql` membentuk fixture fungsi minimal, memberi grant browser role, menerapkan migration revocation, lalu memastikan anon/authenticated tidak lagi dapat menjalankannya. Fixture hanya menguji ACL; tidak mengklaim menguji semantik fungsi produksi atau menggantikan baseline.
- Workflow CI diperbarui untuk menjalankan test privilege tersebut pada PostgreSQL 17 disposable.

Commit perubahan: migration `12a8ade13d3d6935c7ae60af4ed1e60e48ff244c`, test `dfc08465cc478af08a8b235d439ac98f83da5487`, workflow `1241e9ce68eec246e6500efc96452d3df181d33c`.

Batas: ini memperketat akses pada saat migration tersebut diterapkan; tidak mengubah hosted database dan tidak menyelesaikan kebutuhan schema baseline. RPC token-based `curator_get_workspace(p_session_token)`, `curator_manage_practice_schedule`, dan `curator_logout` tetap harus didefinisikan serta diuji dengan validasi digest, expiry, revocation, school ownership, dan role. Full-chain replay tetap wajib sebelum migrasi hosted.


## Verifikasi CI #826 — tes pencabutan RPC legacy lulus, readiness tetap terblokir — 7 Desember 2026

Workflow run [47719193192](https://github.com/psptskasaofficials/panduin/actions/runs/47719193192) pada commit `8bd47b68313d12c90785828c12c1cbd51cffa20b` selesai dengan conclusion **failure** pada step readiness terakhir. Sebanyak 26 step sebelumnya berhasil, termasuk step baru `Test legacy NPSN-only curator RPC privilege revocation` pada PostgreSQL 17 disposable.

Log job `146302592988` mengonfirmasi hasil tes:
`legacy curator RPC privilege tests passed`.

Readiness guard memindai 42 file migrasi dan masih menemukan kondisi berikut:
- `staff_login_with_pin()`, `staff_validate_monitoring_session()`, `curator_manage_practice_schedule()`, dan `curator_logout()` belum memiliki definisi pada baseline/migrasi.
- Empat kelompok nomor versi masih bentrok: `20261202` (4 file), `20261203` (4 file), `20261204193000` (2 file), dan `20261204194500` (2 file).
- Baseline canonical `supabase/schema.sql` belum tersedia.

Kesimpulan: tes ACL baru lulus; hasil ini tidak mengubah keputusan **BLOCKED — no hosted migration**. Tidak ada perubahan pada Supabase hosted, V1 production, branch `main`, atau deployment. Selanjutnya prioritaskan pencarian sumber skema-only non-production yang otoritatif dan pembuktian kontrak RPC dari definisi/server flow yang nyata. Jangan membuat stub RPC atau mengubah nomor migrasi untuk sekadar meluluskan gate.


## Verifikasi CI #831 pada head 3e2587a — readiness tetap BLOCKED — 7 Desember 2026

Workflow run [47719815549](https://github.com/psptskasaofficials/panduin/actions/runs/47719815549) pada commit `3e2587abd003c09ec38e02f9ea7c54685e34de7d` selesai dengan conclusion **failure** pada step terakhir `Fail closed on incomplete V1.1 migration baseline or version collisions`.

Sebanyak 26 step validasi sebelumnya berhasil, termasuk build, lint, type-check Edge Functions, scope/generator flags, mapping analysis tests, endpoint authentication/ownership, concurrency, serialization, diagnostic rules, dan seluruh SQL fixture tests. Tes pencabutan akses RPC kurator legacy berbasis NPSN juga lulus pada PostgreSQL 17 disposable.

Log job `146304604363` mengonfirmasi readiness guard masih menemukan:
- Empat definisi RPC belum tersedia pada baseline/migration: `staff_login_with_pin()`, `staff_validate_monitoring_session()`, `curator_manage_practice_schedule()`, dan `curator_logout()`.
- Empat kelompok version collision: `20261202` (4 file), `20261203` (4 file), `20261204193000` (2 file), dan `20261204194500` (2 file).
- Baseline canonical `supabase/schema.sql` belum tersedia.

Pemeriksaan repository branch pada head yang sama juga memastikan direktori `supabase/` hanya berisi `functions/` dan `migrations/`; recursive tree migration memuat 42 file SQL dan tidak memuat artefak schema dump/baseline. Root repository juga tidak memiliki artefak backup/schema terpisah yang terlihat. File `.env` tidak dibuka atau diperiksa karena bukan sumber schema yang aman.

Kesimpulan: kegagalan #831 berasal dari readiness gate yang memang menahan penerapan sampai baseline, definisi RPC, dan version order dibuktikan. Tidak ada alasan aman untuk menghapus guard atau menambahkan stub. Tidak ada migration hosted, perubahan V1 production, merge, deployment, atau perubahan domain.


## Audit kontrak sesi kurator dan staf — bukti source-to-SQL — 7 Desember 2026

Audit dilakukan pada source branch `feat/pandu-tka-v1-1`, tanpa menjalankan RPC atau mengakses data hosted.

### 1. Kurator — jalur login dan verifikasi token

Bukti kode:
- `CuratorPortal.tsx` memanggil `curator_login_with_access(p_npsn, p_credential, p_login_method, p_author_name)`.
- Migration `20261204193000_curator_nip_or_one_time_pin_login.sql` membuat token acak, menyimpan SHA-256 digest di `curator_auth_sessions.token_hash`, dan memberi expiry 8 jam.
- Migration `20261204194500_curator_pin_generation_requires_admin_session.sql` memvalidasi sesi Admin melalui digest, expiry, revocation, status akun aktif, dan role `super_admin`.
- `panduin-api` memvalidasi sesi kurator dengan menghitung SHA-256 token, lalu mencocokkan `token_hash`, `school_id`, `revoked_at IS NULL`, dan `expires_at > now` sebelum tindakan kurator pada Edge Function.

### 2. Kurator — mismatch RPC workspace dan jadwal/logout

Bukti aktif UI:
- `CuratorPortal.tsx` memanggil `curator_get_workspace(p_session_token)`.
- UI memanggil `curator_manage_practice_schedule(p_session_token, ...)` untuk create/toggle jadwal.
- UI memanggil `curator_logout(p_session_token)` saat logout.
- `panduin-api` juga memanggil `curator_get_workspace(p_session_token)` sebelum tindakan Edge Function.

Bukti SQL:
- Migration `20261202_curator_access_message_update.sql` mendefinisikan `curator_get_workspace(p_npsn varchar)`, bukan signature token.
- Migration `20261207120000_revoke_legacy_npsn_curator_rpc.sql` mencabut EXECUTE browser role untuk fungsi legacy berbasis NPSN.
- Tidak ditemukan definisi `curator_manage_practice_schedule` atau `curator_logout` pada migration chain yang diaudit.
- Guard readiness juga masih mengonfirmasi definisi empat RPC kritis belum ada, termasuk `curator_manage_practice_schedule` dan `curator_logout`.

Implikasi: setelah revocation migration diterapkan, jalur langsung UI untuk `curator_get_workspace(p_session_token)` tetap membutuhkan implementasi token-based yang benar. Jangan memulihkan akses fungsi NPSN lama atau membuat overload permissive sebagai workaround. Logout server-side juga belum terbukti; penghapusan token dari React state saja bukan revocation sesi.

### 3. Kurator — jalur submit draft lama

`panduin-api` terlebih dahulu memverifikasi sesi token dan mengambil sekolah dari workspace. Namun penyimpanan draft legacy berikutnya memanggil `curator_submit_draft(p_npsn, ...)`. Fungsi SQL tersebut berada di migration `20261202_curator_subsystem_npsn_and_independent_practice.sql` dan menerima NPSN sebagai parameter identitas sekolah.

Edge Function saat ini melakukan validasi sesi sebelum pemanggilan tersebut, tetapi fungsi SQL legacy tetap harus dinilai dari sisi hak EXECUTE dan jalur pemanggilan langsung. Perbaikan yang aman adalah mengikat operasi database ke session ID/school ID yang tervalidasi server, bukan mengandalkan NPSN dari browser. Jangan menganggap validasi di satu Edge Function otomatis mengamankan semua jalur RPC langsung.

### 4. Staf — ketidakcocokan token dan ID actor

Bukti aktif UI pada `StaffHierarchyDashboard.tsx`:
- Data dashboard memanggil `staff_get_hierarchy_data(p_session_token)`, `staff_get_governance_data(p_session_token)`, dan `staff_get_supervisor_reports(p_session_token)`.
- Operasi administratif lain masih mengirim actor ID dari state browser, misalnya `p_admin_id`, `p_supervisor_id`, `p_ks_id`, dan `p_teacher_id` pada operasi create/update/delete sekolah, pengawas, guru, murid, siklus, jadwal, serta token ujian.
- Pembuatan PIN kurator berbeda: UI mengirim `adminSessionToken` ke Edge Function, yang memvalidasi sesi Admin sebelum RPC.

Bukti SQL:
- Migration `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql` mendefinisikan `staff_get_governance_data(p_staff_id uuid)`, bukan `p_session_token`.
- Migration yang sama juga memiliki beberapa RPC hierarchy/report dengan pola parameter `p_supervisor_id` atau `p_staff_id`.
- Migration `20261202_question_bank_security_and_preview_rpc.sql` mendefinisikan operasi bank soal dengan `p_staff_id uuid`.
- Migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` hanya memberikan GRANT EXECUTE untuk `staff_validate_monitoring_session(text)`; tidak mendefinisikan fungsi tersebut.
- Guard readiness masih menandai `staff_login_with_pin()` dan `staff_validate_monitoring_session()` belum memiliki definisi.

Implikasi: ID staf yang dikirim browser tidak boleh dipakai sebagai bukti autentikasi. Seluruh operasi privileged harus memperoleh actor ID, role, dan scope dari sesi server yang tervalidasi, kemudian memeriksa ownership/relasi record pada saat mutasi. Kontrak token dashboard juga harus konsisten antara UI, Edge Function, SQL signature, dan test.

### 5. Catatan keamanan tambahan yang perlu ditutup

- Fungsi legacy `curator_submit_draft(p_npsn, ...)` harus diaudit privilege EXECUTE-nya secara terpisah; validasi token Edge Function tidak melindungi pemanggilan SQL langsung bila browser role masih memiliki akses.
- Fungsi `curator_get_workspace(p_npsn)` yang lama adalah `SECURITY DEFINER`; revocation migration menutup akses browser role saat diterapkan, tetapi tidak menggantikan fungsi token-based yang dibutuhkan UI.
- Validasi PIN memakai hash bcrypt, sedangkan jalur NIP membandingkan input dengan nilai `nip_kepsek` pada tabel sekolah. Baseline dan desain credential harus memastikan penyimpanan kredensial serta rate-limit login memadai; jangan memindahkan nilai credential ke log atau laporan.
- Logout harus mencabut sesi di server dan menghapus token dari client, dengan test bahwa token yang dicabut langsung ditolak.
- Setiap fungsi `SECURITY DEFINER` perlu audit eksplisit untuk EXECUTE grants, search_path, identitas actor, scope sekolah/siklus, dan transaksi.

### 6. Keputusan dan tindak lanjut

Belum ada perubahan SQL aplikasi dalam audit ini karena baseline inti belum tersedia dan belum ada clean-room replay. Tidak dibuat stub atau overload baru.

Urutan implementasi yang aman:
1. Tetapkan kontrak sesi staf dan kurator: token input, digest lookup, expiry, revocation, active account, role, scope, return shape.
2. Buat matriks seluruh RPC aktif: callsite UI/Edge Function, signature SQL, privileges, objek data, actor source, scope, dan test.
3. Implementasikan ulang jalur kurator token-based (workspace, jadwal, logout, submit draft) dengan actor/session lookup dalam database dan revocation server-side.
4. Ganti semua operasi staf privileged yang menerima actor ID browser dengan signature berbasis session token atau jalur Edge Function yang memvalidasi sesi; actor ID diambil server-side.
5. Tambahkan tes positif/negatif untuk expired/revoked token, role salah, school ownership salah, actor spoofing, dan direct browser RPC access.
6. Baru setelah baseline sah tersedia, jalankan full clean-room replay PostgreSQL 17 dua kali.

Status tetap **BLOCKED — no hosted migration**. Tidak ada akses atau perubahan ke database V1 production, target V1.1, `main`, deployment, atau domain.


## 2026-12-07 — pemeriksaan cabang dan artefak skema GitHub

Pemeriksaan read-only lanjutan dilakukan untuk mencari sumber schema-only non-production tanpa membaca file konfigurasi/credential:

- Root tree branch `main` diperiksa secara rekursif. Artefak SQL yang ditemukan hanya migration di `supabase/migrations/` dan test SQL; tidak ditemukan `supabase/schema.sql`, `schema.sql`, database dump, atau backup SQL.
- Direktori `supabase/` pada `main` dan `feat/pandu-tka-v1-1` hanya menampilkan `functions/` dan `migrations/`; tidak ada baseline schema di direktori tersebut.
- Pencarian file dengan path persis `supabase/schema.sql`, `schema.sql`, dan `database/schema.sql` pada enam cabang kandidat yang diperiksa (`main`, `feature/question-bank-audit-main`, `feature/deep-question-bank-audit`, `feature/question-bank-source-cleanup`, `feature/curator-login-npsn-nip`, `feature/curator-pin-access-option`, serta enam cabang security/fix terkait) tidak menemukan file tersebut.
- Pemeriksaan ini adalah inventaris cabang dan path yang diketahui, bukan bukti bahwa tidak pernah ada artefak di semua commit historis, fork, atau penyimpanan eksternal. Tidak ada file `.env` atau credential yang dibuka.

### Kesimpulan

Repository yang diperiksa belum menyediakan baseline schema-only yang dapat disahkan. Migration fragments, SQL fixtures, dan draft schema dokumentasi tidak cukup untuk merekonstruksi objek awal secara aman. Tidak dibuat `supabase/schema.sql` sintetis dan tidak dilakukan perubahan pada migration aplikasi.

### Jalur tindak lanjut yang diizinkan

1. Minta/temukan artefak schema-only dari pemilik sumber non-production yang secara eksplisit disetujui, dengan tabel/kolom/constraint/index/trigger/view/function/extension/RLS/grant/role contract lengkap dan tanpa data pengguna maupun credential.
2. Verifikasi asal-usul, project ref, waktu ekspor, versi PostgreSQL, dan bahwa sumber bukan database V1 production.
3. Bandingkan artefak tersebut dengan seluruh migration chain dan kontrak UI/Edge Function sebelum menyusun baseline.
4. Jalankan replay dua kali pada PostgreSQL 17 disposable, termasuk assertion objek, grants, RLS, RPC signature, dan test integrasi.

Status tetap **BLOCKED — no hosted migration**. Target Supabase V1.1 dan database V1 production tidak disentuh.
