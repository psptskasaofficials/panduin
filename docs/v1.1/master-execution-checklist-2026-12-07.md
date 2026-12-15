# PANDU TKA V1.1 — Master Execution Checklist
**Tanggal baseline:** 2026-12-07  
**Repository:** `psptskasaofficials/panduin`  
**Branch kerja:** `feat/pandu-tka-v1-1`  
**PR:** #11 (Draft, open, belum merge)  
**Target database V1.1:** `mpigeujogzqahwtwojiu` (`https://mpigeujogzqahwtwojiu.supabase.co`)

Dokumen ini adalah daftar kendali pelaksanaan V1.1. Status **Selesai** berarti pekerjaan kode/dokumentasi telah ada; bukan otomatis berarti sudah lolos uji runtime, diterapkan ke target, atau siap produksi.

## Batas keselamatan dan perubahan
- [x] Semua pekerjaan lanjutan dibatasi pada branch `feat/pandu-tka-v1-1`.
- [x] Database target migrasi hanya project V1.1 `mpigeujogzqahwtwojiu`.
- [x] Database produksi V1 `ylwvjdvteqsdudrhuosd` tidak boleh diubah.
- [x] Tidak menyalin data pribadi maupun riwayat ujian murid.
- [x] Generator soal AI tetap OFF.
- [ ] Tidak melakukan merge PR, perubahan `main`, deployment produksi, perubahan DNS/domain, atau cutover `app.kitapandu.id` tanpa persetujuan eksplisit.
- [ ] Tidak mengubah RPC V1 tanpa persetujuan eksplisit.
- [ ] Tidak menerapkan migrasi parsial atau membuat stub RPC hanya agar migrasi lolos.

## Ringkasan status
| Area | Status | Catatan |
|---|---|---|
| Perbaikan UX dasar dan penanganan error | Sebagian besar selesai pada kode | Runtime/manual verification masih perlu |
| Monitoring & Question Bank loading/retry/empty state | Selesai pada kode | Belum UAT menyeluruh |
| Mobile staff navigation & target sentuh | Selesai pada kode | Perlu cek perangkat nyata |
| Accessibility | Sebagian | Audit keyboard, fokus, dan label belum lengkap |
| SEO metadata | Selesai pada kode | Belum dideploy |
| Inventaris 41 migrasi | Selesai sebagai audit statis | Belum membuktikan replay penuh |
| Schema baseline/bootstrap | **BLOCKED / belum tersedia** | Tidak ada schema-only baseline terverifikasi |
| Staff auth/session/RPC | **BLOCKED** | Definisi dan signature aktif tidak konsisten/tidak ditemukan di chain |
| Curator auth/session/RPC | Sebagian / **BLOCKED** | Jalur workspace dan beberapa RPC masih NPSN-based atau tidak ditemukan |
| Clean-room migration replay | Belum dikerjakan | Wajib sebelum apply target |
| End-to-end workflow & diagnostic | Belum tervalidasi | Perlu baseline, auth, dan schema |
| Cloudflare Workers AI live integration | Belum tervalidasi | Secrets/provider belum diverifikasi |
| Deployment V1.1 | Belum dilakukan | Target DB terakhir kosong |

## P0 — Penghambat wajib diselesaikan sebelum migrasi target
### P0.1 — Baseline schema otoritatif
- [ ] Temukan atau rekonstruksi schema-only baseline dari sumber yang sah dan dapat diverifikasi.
- [ ] Inventaris seluruh tabel, enum, view, trigger, index, constraint, sequence, RLS policy, grants, dan fungsi yang menjadi prasyarat migrasi.
- [ ] Tandai objek yang hanya diketahui dari asumsi/hasil scan; jangan jadikan asumsi sebagai DDL.
- [ ] Verifikasi baseline terhadap dependency setiap migrasi.
**Bukti/kelulusan:** schema baseline terdokumentasi, dapat dibuat pada PostgreSQL kosong, dan tidak memuat data pribadi murid.

### P0.2 — Urutan dan replay 41 migrasi
- [ ] Petakan dependency statement-level seluruh 41 file SQL.
- [ ] Selesaikan empat kelompok prefix timestamp duplikat tanpa rename/reorder spekulatif.
- [ ] Periksa anomali urutan batch mapping (batch 05 dan 06).
- [ ] Audit UPDATE/DELETE data question bank untuk dampak jumlah baris dan idempotensi.
- [ ] Jalankan replay lengkap dari database PostgreSQL kosong.
- [ ] Jalankan replay kedua dari kondisi kosong untuk membuktikan repeatability.
- [ ] Jalankan seluruh tes SQL dan tambahkan fixture yang kurang.
**Bukti/kelulusan:** dua replay bersih berhasil; tidak ada migrasi yang dilewati, stub, atau perubahan produksi.

### P0.3 — Staff authentication/session
- [ ] Tetapkan kontrak login `staff_login_with_pin(p_login_id,p_pin)` sesuai kebutuhan UI dan schema yang terverifikasi.
- [ ] Definisikan penyimpanan sesi kanonis, token digest, expiry, revocation, status akun, dan role.
- [ ] Implementasikan validator sesi staff yang dipakai Edge Function; grant EXECUTE saja tidak cukup.
- [ ] Selaraskan signature RPC aktif: hierarchy, supervisor reports, diagnostic report, governance, monitoring overview, question preview.
- [ ] Hilangkan kepercayaan pada actor ID/scope yang dikirim browser; identitas dan cakupan harus diturunkan dari sesi tervalidasi di server.
- [ ] Implementasikan logout/revocation server-side.
- [ ] Tambahkan negative tests: token malformed/invalid/expired/revoked, akun nonaktif, role salah, actor ID palsu, lintas sekolah, dan akses tanpa sesi.
**Bukti/kelulusan:** kontrak UI, Edge Function, SQL, dan grants konsisten; tes positif dan negatif lolos.

### P0.4 — Curator authentication/session
- [ ] Audit alur `curator_login_with_access` dan penyimpanan digest sesi.
- [ ] Ganti jalur workspace berbasis NPSN saja dengan validasi token sesi; NPSN hanya identitas sekolah, bukan bukti autentikasi.
- [ ] Implementasikan/selaraskan `curator_manage_practice_schedule` dan `curator_logout` sesuai call site.
- [ ] Pastikan `curator_submit_draft` memvalidasi sesi dan kepemilikan sekolah di database, bukan hanya mengandalkan Edge Function.
- [ ] Audit `admin_generate_curator_pin`: identitas admin berasal dari sesi tervalidasi, bukan parameter actor dari browser.
- [ ] Uji token invalid/expired/revoked, akses lintas sekolah, sekolah nonaktif, akses tanpa sesi, dan logout.
**Bukti/kelulusan:** semua jalur curator tervalidasi di server dan tidak dapat dilewati melalui direct RPC.

### P0.5 — Privileged RPC, grants, RLS
- [ ] Buat matriks setiap RPC: caller yang sah, signature, role/scope, grants, RLS, dan jalur pemanggilan.
- [ ] Audit seluruh fungsi SECURITY DEFINER, search_path, ownership, EXECUTE grants, serta actor/scope dari browser.
- [ ] Cabut akses fungsi legacy hanya setelah pengganti dan regression tests siap.
- [ ] Verifikasi anon/authenticated/service_role mendapat hak minimum yang diperlukan.
**Bukti/kelulusan:** tidak ada akses lintas sekolah atau privileged action yang hanya bergantung pada parameter browser.

## P1 — Implementasi target dan validasi alur bisnis
### P1.1 — Migrasi ke target V1.1
- [ ] Pastikan clean-room replay dan seluruh P0 lulus.
- [ ] Tinjau `supabase db push --dry-run` terhadap project ref `mpigeujogzqahwtwojiu`.
- [ ] Cocokkan daftar migrasi yang akan diterapkan dengan manifest yang telah diuji.
- [ ] Terapkan seluruh migrasi secara terkontrol hanya ke project V1.1.
- [ ] Verifikasi schema, migration ledger, RLS, grants, dan fungsi setelah apply.
**Bukti/kelulusan:** target V1.1 memiliki schema lengkap dan ledger sesuai; produksi V1 tidak tersentuh.

### P1.2 — Integrasi seluruh peran
- [ ] Admin PANDU TKA mendaftarkan Pengawas dan menetapkan rentang siklus.
- [ ] Pengawas mengelola sekolah dan Kepala Sekolah sesuai cakupan penugasan.
- [ ] Sekolah/Kepala Sekolah membuat jadwal ujian di dalam rentang siklus.
- [ ] Guru merilis token untuk jadwal yang dibuat sekolah.
- [ ] Murid login dan mengikuti ujian menggunakan token yang dirilis untuk jadwal tersebut.
- [ ] Pastikan login murid tidak menerbitkan token ujian dan sekolah harus aktif.
**Bukti/kelulusan:** satu siklus ujian penuh lulus pada lingkungan V1.1 dengan akun uji sintetis.

### P1.3 — Kerangka kompetensi, bank soal, dan kurasi
- [ ] Verifikasi elemen/subelemen/kompetensi/indikator sesuai kerangka resmi Pusmendik TKA per jenjang dan mata pelajaran yang tersedia.
- [ ] Verifikasi provenance sumber, status mapping, reviewer, dan audit approval.
- [ ] Uji question release gate dan konsistensi mapping soal.
- [ ] Pastikan Admin PANDU TKA menyetujui mapping secara manual; AI hanya memberi analisis/rekomendasi.
**Bukti/kelulusan:** sampel soal dan mapping ditinjau, disetujui, dan dapat ditelusuri sumbernya.

### P1.4 — Diagnostik dan pelaporan
- [ ] Uji penyimpanan hasil asesmen dan pemetaan ke kompetensi.
- [ ] Validasi perhitungan kekuatan/area pengembangan dari data hasil yang benar.
- [ ] Uji laporan murid, sekolah, Pengawas, dan Admin sesuai scope masing-masing.
- [ ] Uji rekomendasi belajar berbasis kompetensi yang perlu dikembangkan.
**Bukti/kelulusan:** hasil laporan konsisten dengan jawaban/hasil asesmen uji dan tidak bocor lintas sekolah.

### P1.5 — UAT, mobile, accessibility, dan UX
- [x] Monitoring dan Question Bank: timeout 15 detik, loading skeleton, retry, dan empty state eksplisit pada kode.
- [x] Deduplication request Monitoring pada kode.
- [x] Tab staff mobile dapat digulir horizontal dan target tab minimal 44px pada kode.
- [x] Kelas teks 10/11px yang diaudit dinaikkan minimal ke 12px.
- [x] Navigasi publik disembunyikan setelah login pada kode.
- [x] Metadata SEO dasar ditambahkan pada `index.html`.
- [ ] Uji fisik tampilan mobile untuk semua role.
- [ ] Audit keyboard-only, focus order/visibility, semantic labels, live regions, dan kontras.
- [ ] Audit loading/error/empty states pada seluruh layar, bukan hanya Monitoring dan Question Bank.
- [ ] Verifikasi akun demo pada environment uji; jangan menganggap kredensial aktif hanya karena teks UI tersedia.
- [ ] Verifikasi canonical/OG metadata melalui hasil deployment preview.
**Bukti/kelulusan:** UAT per role ditandatangani; tidak ada blocker aksesibilitas atau alur utama.

## P2 — Integrasi opsional dan kesiapan operasional
### P2.1 — AI mapping provider
- [ ] Konfigurasikan Cloudflare Workers AI secrets hanya di environment server yang tepat.
- [ ] Uji panggilan provider live dan penanganan timeout/rate-limit/provider error.
- [ ] Pastikan AI hanya menghasilkan analisis; approval tetap manual oleh Admin PANDU TKA.
- [ ] Pertahankan generator soal AI OFF sampai ada keputusan dan pengujian terpisah.
**Bukti/kelulusan:** integrasi provider teruji tanpa mengekspos secret; tidak ada auto-approval.

### P2.2 — Performance, observability, dan release readiness
- [ ] Uji beban untuk monitoring, bank soal, login, ujian, dan laporan.
- [ ] Audit logging agar tidak mencatat token, PIN, atau data pribadi yang tidak diperlukan.
- [ ] Siapkan backup/restore dan prosedur rollback khusus target V1.1.
- [ ] Verifikasi konfigurasi environment frontend menggunakan URL dan anon key V1.1; service_role tidak pernah berada di frontend.
- [ ] Susun release checklist dan smoke test pascadeploy.
**Bukti/kelulusan:** performa dan observability memenuhi kriteria; prosedur rollback diuji.

## Catatan teknis yang harus tetap terlihat
1. Scan statis menemukan call site `staff_login_with_pin(p_login_id,p_pin)`, tetapi definisi tidak ditemukan dalam 41 migrasi yang ditinjau.
2. `staff_validate_monitoring_session(p_session_token)` memiliki grant untuk `service_role` pada satu migrasi, tetapi implementasi tidak ditemukan di chain yang ditinjau.
3. Beberapa RPC staff token-based tidak ditemukan definisinya; sementara sebagian fungsi lama menggunakan `p_staff_id`, sehingga signature UI dan SQL tidak konsisten.
4. `curator_get_workspace(p_npsn)` adalah jalur SECURITY DEFINER berbasis NPSN; NPSN bukan bukti sesi.
5. Hasil scan statis tidak membuktikan fungsi-fungsi tersebut tidak ada di database V1 live; schema-only baseline tetap harus diperoleh secara sah dan diverifikasi.
6. Pemeriksaan terakhir project V1.1 menunjukkan 0 tabel dan 0 migration ledger. Belum ada migrasi diterapkan.
7. Tidak ada clean-room replay penuh 41 migrasi yang telah dibuktikan berhasil.

## Urutan eksekusi berikutnya
1. P0.1 baseline schema.
2. P0.2 dependency map dan clean-room replay.
3. P0.3–P0.5 auth, RPC, grants, RLS, serta tes negatif.
4. P1.1 dry-run lalu migrasi penuh ke project V1.1.
5. P1.2–P1.5 integrasi alur, kompetensi, diagnostik, dan UAT.
6. P2 hanya setelah seluruh P0/P1 lulus.

**Aturan status:** setiap item baru boleh dicentang setelah ada bukti (commit, test output, migration ledger, hasil UAT, atau verifikasi environment) yang tercatat.