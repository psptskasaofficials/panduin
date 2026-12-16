# PANDU TKA V1.2.1 — Audit Token, Session, Autosave, dan Finalisasi

Tanggal audit: 2026-12-17
Audit baseline: repository `psptskasaofficials/panduin`, ref `main`
Implementasi kerja: `feat/token-session-lifecycle-v1-2-1` (dibuat dari `main`)
Batas: audit kode statis; tidak mengakses atau mengubah database produksi, DNS, secrets, atau environment deployment.

## Ringkasan arsitektur yang ditemukan

Terdapat dua jalur ujian yang berbeda dan tidak boleh dicampur tanpa verifikasi pemilihan UI:

1. Jalur ujian resmi V1:
   - UI: `src/components/StudentExamPortal.tsx`
   - Pemilihan/verifikasi token: `src/App.tsx` memanggil Edge Function `pandu-tka-v1-1-assessment`, action `verify_exam_token`.
   - Edge Function meneruskan ke RPC `student_verify_exam_token`.
   - Pembuatan sesi: RPC `student_start_exam_monitoring_session_secure` -> `student_start_exam_monitoring_session_legacy`.
   - Soal: RPC `student_get_official_exam_questions_secure`.
   - Autosave/resume: migration `20261215180000_student_exam_autosave_resume_v1.sql`, tabel `student_exam_progress`, RPC `student_save_exam_progress_secure` dan `student_get_exam_progress_secure`.
   - Finalisasi: RPC `student_complete_official_exam_secure` -> `student_complete_official_exam_legacy`.

2. Jalur asesmen diagnosis V1.1:
   - Edge Function `supabase/functions/pandu-tka-v1-1-assessment/index.ts`.
   - Tabel `tka_v1_1_student_assessment_sessions`, `tka_v1_1_student_responses`, `tka_v1_1_diagnostic_results`.
   - Memiliki mekanisme session token hash yang dirotasi saat `start_assessment` untuk sesi yang sudah ada.
   - Memiliki status `in_progress`, `submitted`, dan `expired`.
   - Jalur ini terpisah dari RPC V1 di atas. Audit ini tidak mengubahnya.

## Temuan faktual pada jalur ujian resmi V1

### Verifikasi token
- `student_verify_exam_token` memeriksa identitas murid, sekolah aktif, token, jadwal, siklus, waktu, dan cakupan mapel.
- RPC menolak token bila sudah ada hasil yang cocok pada `assessment_sessions` atau `exam_token_usages`.
- Edge Function `verify_exam_token` memvalidasi sesi login murid lalu memanggil RPC tersebut.
- `src/App.tsx` juga melakukan pemeriksaan riwayat jadwal pada sisi UI. Pemeriksaan UI bukan pengganti validasi server.

### Pembuatan sesi
- `student_start_exam_monitoring_session_secure` memvalidasi bahwa NISN sesuai dengan sesi login murid.
- Fungsi legacy memanggil verifikasi token, membuat token sesi acak, menyimpan SHA-256 hash pada `student_exam_monitoring_sessions`, lalu mengembalikan token sesi plaintext ke browser.
- Struktur tabel saat baseline: `id, student_id, token_id, mapel, token_hash, created_at, expires_at, revoked_at`.
- Fungsi legacy selalu membuat sesi baru; tidak ditemukan pencarian dan pengembalian sesi aktif yang sudah ada pada fungsi tersebut.

### Autosave/resume
- `student_exam_progress` menyimpan JSON seluruh jawaban, flag ragu, dan indeks soal.
- `student_save_exam_progress_secure` memvalidasi sesi login dan token sesi yang hash-nya cocok, belum dicabut, dan belum kedaluwarsa.
- Penyimpanan melakukan upsert seluruh kolom progres. Tidak ada `session_version` atau penanda pemilik perangkat pada fungsi tersebut.
- `student_get_exam_progress_secure` hanya memulihkan progres untuk token sesi yang diberikan.
- UI menyimpan token sesi pada `localStorage` dengan key berdasarkan NISN, token ujian, dan mapel. Perangkat lain tidak memiliki token sesi itu secara otomatis.

### Finalisasi
- `student_complete_official_exam_secure` mengunci baris sesi dengan `FOR UPDATE`, memvalidasi ulang token, dan menghitung hasil di server menggunakan `question_bank.correct_answer`.
- Fungsi memanggil fungsi legacy untuk menyimpan hasil, kemudian mencabut sesi yang sedang difinalisasi.
- Jika permintaan diulang setelah sesi dicabut, pencarian sesi aktif gagal; tidak ditemukan jalur replay yang mengembalikan hasil final yang sama.
- Fungsi penyimpanan progres tidak memeriksa apakah hasil final untuk token tersebut sudah tercatat.
- Jangan mengubah bagian perhitungan kunci, ketepatan jawaban, skor, atau level saat implementasi lifecycle.

### Auto-submit
- `StudentExamPortal.tsx` menghitung sisa waktu dari `expires_at`.
- Pemeriksaan statis terhadap komponen menunjukkan timer hanya memperbarui `secondsLeft`; tidak ditemukan pemanggilan otomatis `handleSubmitExam` saat waktu habis.
- Tombol submit manual memanggil RPC finalisasi.
- Karena itu auto-submit belum terbukti tersedia pada baseline.

## Rencana tahap implementasi

1. Tahap 2: buat resume server-side yang idempotent untuk pasangan token/NISN/mapel dan binding jadwal/siklus; pertahankan pemeriksaan eligibility awal. Perlu putuskan desain token sesi yang aman untuk handoff tanpa menyimpan plaintext token di database.
2. Tahap 3: tambahkan fencing token `session_version` dan operasi handoff atomik. Semua operasi save, load, dan submit harus menolak versi lama dengan kode `SESSION_MOVED`.
3. Tahap 4: finalisasi atomik dan replay-safe. Simpan identitas hasil final yang dapat dikembalikan pada retry; pastikan autosave setelah final ditolak.
4. Tahap 5: durasi pendek dan reset hanya di Preview/non-production, dikendalikan server-side, disertai audit. Tidak boleh ada bypass yang dapat diaktifkan browser.

## Gate keselamatan

- Jangan jalankan migration pada database produksi.
- Jangan ubah DNS atau konfigurasi deployment production.
- Jangan ubah kunci jawaban, logika grading, skor, level, atau analisis kognitif.
- Jangan menambahkan dependensi atau layanan berbayar.
- Jalankan pengujian SQL hanya pada database lokal/preview yang secara eksplisit bukan produksi.
- Jika database uji gratis tidak tersedia, siapkan migration dan test harness tanpa mengklaim uji integrasi database lulus.

## Status

Audit statis baseline selesai. Implementasi dan uji runtime belum dilakukan pada saat dokumen ini dibuat.
