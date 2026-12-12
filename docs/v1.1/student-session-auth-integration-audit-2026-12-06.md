# Audit autentikasi murid untuk diagnosis V1.1 — 6 Desember 2026

## Ringkasan

Audit read-only menemukan bahwa fondasi sesi murid sebenarnya sudah tersedia dan lebih baik daripada asumsi desain awal: RPC `student_login_and_profile(p_nisn, p_password)` menerbitkan token acak 32-byte, menyimpan hanya SHA-256 token di `student_auth_sessions`, dan menetapkan masa berlaku 12 jam. RPC mengembalikan `student_session_token` dan `student_session_expires_at`.

Namun, aplikasi React saat ini tidak mempertahankan token tersebut. `App.tsx` membentuk `nextStudentData` dari profil, sekolah, sesi ujian, ringkasan drill, dan password aktif, tetapi mengabaikan dua properti token yang dikembalikan RPC. Token karena itu tidak diteruskan ke `StudentExamPortal`.

Jalur ujian saat ini tetap memakai RPC V1 `student_get_official_exam_questions` dan `student_complete_official_exam`, serta menghitung hasil di browser melalui `evaluateQuestionAnswer` dan `buildCognitiveAnalysis`. Jalur ini tidak boleh diubah sebagai bagian dari integrasi diagnosis V1.1.

## Temuan terverifikasi

1. `student_auth_sessions` memiliki kolom `id`, `student_id`, `token_hash`, `created_at`, `expires_at`, `revoked_at`, dan `last_seen_at`.
2. `student_login_and_profile` membuat token dengan `extensions.gen_random_bytes(32)`, menyimpan digest SHA-256-nya, dan mengembalikan token mentah hanya pada respons login.
3. `student_session_student_id(text)` memetakan token ke `student_id` dengan memeriksa digest, `revoked_at IS NULL`, dan `expires_at > now()`.
4. Hak eksekusi saat audit:
   - `student_session_student_id(text)`: hanya `postgres`; `service_role`, `anon`, dan `authenticated` tidak dapat mengeksekusinya.
   - `student_login_and_profile(varchar,varchar)`: `anon` dan `authenticated` dapat mengeksekusi; `service_role` tidak memiliki hak eksplisit.
5. `App.tsx` mengabaikan `student_session_token` dan `student_session_expires_at` pada login murid. Refresh dashboard juga memanggil ulang login dan membangun ulang objek profil tanpa menyimpan token baru.
6. `StudentExamPortal.tsx` tidak menerima prop token sesi murid. Pengambilan soal dan submit hasil masih menggunakan RPC V1 berbasis NISN/token ujian.
7. Edge Function `panduin-api` menggunakan service-role client dan saat ini hanya memiliki jalur autentikasi kurator/Admin; belum ada action diagnosis murid. Jangan memakai token kurator untuk identitas murid.
8. Tabel persistensi diagnosis V1.1 yang dirancang belum ada di database aktif.
9. Tidak ada Supabase development branch yang tersedia saat pemeriksaan. Tidak ada migration diagnosis murid yang diterapkan.

## Rancangan teknis yang dikunci untuk implementasi berikutnya

### Autentikasi

- Saat login sukses, simpan `student_session_token` dan `student_session_expires_at` pada state memori aplikasi; jangan menulis token ke localStorage, URL, log, atau telemetry.
- Teruskan token hanya ke komponen/jalur V1.1 yang membutuhkannya. Jangan mengganti autentikasi RPC V1 yang sedang berjalan.
- Pada refresh halaman, lakukan login ulang melalui alur autentikasi murid yang sudah ada untuk memperoleh token baru; jangan mengandalkan token kedaluwarsa atau menyimpan token mentah secara persisten.
- Edge Function memvalidasi token dengan `student_session_student_id` melalui service role. Identitas murid harus selalu berasal dari hasil validasi server, bukan dari NISN/student ID yang dikirim klien.
- Migration V1.1 yang terisolasi perlu memberi `EXECUTE` kepada `service_role` untuk fungsi validator tersebut. Jangan mengubah isi fungsi dan jangan memberi hak ke `anon` atau `authenticated`.

### API diagnosis V1.1

- Tambahkan action terpisah untuk memulai sesi, mengambil paket, mengirim jawaban, dan membaca hasil diagnosis.
- Seluruh action harus menolak token kosong, tidak valid, kedaluwarsa, atau dicabut.
- Server hanya memilih soal yang memenuhi predicate rilis V1.1: aktif, shared official bank, SD/SMP, Bahasa Indonesia/Matematika, `content_pass`, primary mapping `approved`, framework `verified`, dan node leaf yang sesuai.
- Snapshot sesi menyimpan question ID, competency node ID, framework version, serta kunci jawaban di sisi server. Kunci tidak boleh masuk payload browser.
- Submit menerima jawaban murid; server mengambil kunci dari snapshot dan menghitung correctness. Jangan menerima `is_correct`, skor, level, atau mapping dari klien.
- Gunakan transaksi/constraint unik untuk menolak submit ganda dan memastikan sesi hanya dapat diselesaikan sekali.
- Jawaban kosong atau bentuk jawaban tidak valid tidak dihitung sebagai bukti salah.
- Feature flag diagnosis V1.1 tetap OFF sampai skema terisolasi, API, tes akses lintas murid, replay, expiry, idempotensi, dan browser E2E lulus.

## Batas perubahan

- Tidak mengubah RPC V1, `StudentExamPortal` V1, hasil/riwayat ujian lama, tabel historis, password murid, atau data bank soal.
- Tidak menerapkan migration ke Supabase aktif.
- Tidak membuat Supabase branch berbayar tanpa persetujuan biaya eksplisit.
- PR #11 tetap Draft, belum merge; tidak ada deployment production.

## Langkah berikutnya

1. Siapkan migration V1.1 untuk lima tabel diagnosis terisolasi, indeks, constraint, RLS + FORCE RLS, pencabutan akses langsung klien, dan grant validator terbatas ke service_role.
2. Siapkan action Edge Function diagnosis murid dengan validasi sesi server-side dan jawaban dihitung server.
3. Tambahkan integrasi UI V1.1 yang terpisah dari alur ujian V1.
4. Jalankan tes migration pada PostgreSQL disposable dan CI; setelah tersedia lingkungan Supabase V1.1 yang terisolasi, verifikasi integrasi database dan E2E sebelum mengaktifkan feature flag.

## Implementasi pengikatan sesi login ke asesmen V1.1 — 6 Desember 2026

Perbaikan berikut telah ditambahkan pada branch `feat/pandu-tka-v1-1`:

1. Setelah login, aplikasi mengambil `student_session_token` dari RPC login dan menyimpannya hanya pada React state (memori). Token dan waktu kedaluwarsanya tidak dimasukkan ke objek profil yang ditulis ke localStorage; keduanya hanya disimpan di memori aplikasi.
2. Profil murid yang dipulihkan dari localStorage tidak memuat token login; saat murid akan memulai tes, aplikasi melakukan autentikasi ulang melalui RPC login yang sama bila token belum ada atau sudah kedaluwarsa. Perubahan password juga membuat token lama dibuang dan autentikasi ulang dilakukan pada awal tes berikutnya.
3. Portal diagnosis V1.1 meneruskan token login tersebut hanya pada permintaan `start_assessment`. Token sesi asesmen yang diterbitkan server tetap menjadi kredensial untuk autosave, submit, resume, dan pembacaan hasil.
4. Edge Function menghitung SHA-256 token login, mencari digest pada `student_auth_sessions`, dan mensyaratkan `revoked_at IS NULL` serta `expires_at > now()`. Identitas student ID hasil pencarian kemudian harus sama dengan student ID yang cocok dengan NISN dan token ujian.
5. Token login kosong/tidak valid/kedaluwarsa/dicabut ditolak; token login milik murid lain tidak dapat dipasangkan dengan NISN murid lain. Identitas dari klien tidak dipakai sebagai sumber otorisasi.

### Batas verifikasi

- Perubahan ini hanya pada branch V1.1. Tidak ada perubahan pada RPC login, RPC ujian V1, StudentExamPortal V1, atau riwayat ujian.
- Tes Deno ditambahkan untuk sesi login wajib dan mismatch identitas. Hasil CI untuk commit terbaru harus diperiksa sebelum menyatakan tes lulus.
- Pemeriksaan runtime terhadap tabel `student_auth_sessions` pada project Supabase V1.1 khusus belum dilakukan. Project tersebut harus memiliki tabel dan kolom dasar autentikasi murid yang sama; jika tidak tersedia, endpoint gagal tertutup dan tidak boleh diaktifkan.
- Tidak ada migration yang diterapkan, secret yang dikonfigurasi, Edge Function yang dideploy, atau feature flag yang diaktifkan.

### Hasil CI setelah integrasi autentikasi

- Commit: `ab68602c8668b466318e0f4a5484296f72f07f5f`
- GitHub Actions run: [47645344456](https://github.com/psptskasaofficials/panduin/actions/runs/47645344456) — **success**.
- TypeScript/build, lint, Edge Function type-check, serta tes SQL disposable dalam workflow berhasil.
- Tes Edge Function autentikasi/ownership: **12 passed, 0 failed**, termasuk token login wajib, storage validasi tidak tersedia (fail-closed), mismatch identitas, dan filter sesi dicabut/kedaluwarsa.
- Keberhasilan CI ini menguji kode dengan mock dan database disposable; bukan bukti koneksi runtime ke project Supabase V1.1, bukan browser E2E, dan bukan persetujuan aktivasi feature flag.
- PR #11 tetap Draft/unmerged. Tidak ada migrasi hosted, deployment, atau perubahan V1.
