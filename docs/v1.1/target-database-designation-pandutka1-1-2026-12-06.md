# Penetapan database tujuan PANDU TKA V1.1 — 6 Desember 2026

## Keputusan

Database `mpigeujogzqahwtwojiu` dengan nama proyek Supabase `pandutka1-1` ditetapkan sebagai satu-satunya target implementasi dan pengujian PANDU TKA V1.1.

Kandidat environment lain, termasuk `keqwqwuxgygezsphemod` dan proyek `broadcast`, tidak digunakan sebagai sumber maupun target pada pekerjaan ini.

## Pemeriksaan langsung

Pemeriksaan read-only melalui koneksi Supabase:

- Project ref: `mpigeujogzqahwtwojiu`
- Project name: `pandutka1-1`
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.12
- Region: `ap-northeast-1`
- Tabel pada schema `public`: 0
- Riwayat migrasi: 0
- Edge Functions: 0

## Konsekuensi teknis

Target adalah database kosong. Migration chain branch V1.1 saat ini tidak dapat langsung diterapkan sebagai bootstrap karena migration awal mengubah tabel operasional yang harus sudah ada, misalnya `assessment_sessions`, `school_exam_schedules`, `students`, dan `exam_tokens`.

Dokumentasi repository `docs/v1.1/database-foundation-01.md` menjelaskan bahwa fondasi kompetensi `tka_*` pernah diterapkan pada proyek Supabase yang sudah digunakan PANDU TKA, tetapi tidak menyebut project ref dan bergantung pada `public.question_bank`.

Pencarian repository untuk definisi schema inti (`students`, `schools`, `question_bank`, `assessment_sessions`, serta `cognitive_level_enum`) belum menemukan schema dump/bootstrap yang dapat diverifikasi. Karena itu, belum ada sumber yang cukup untuk membangun baseline operasional lengkap tanpa mengarang kontrak tabel, RPC, enum, grants, dan RLS.

## Kebijakan pelaksanaan

- `mpigeujogzqahwtwojiu` adalah target tunggal V1.1.
- Tidak menggunakan project V1 production sebagai sumber schema atau data.
- Tidak menyalin data pribadi siswa atau riwayat ujian.
- Tidak menerapkan migration parsial yang akan meninggalkan target dalam keadaan tidak konsisten.
- Tidak menjalankan migration chain sampai baseline schema-only tervalidasi dan seluruh konflik timestamp diselesaikan.
- Tidak mengubah `main`, merge PR, deploy frontend/Edge Functions, atau melakukan cutover domain.
- Semua langkah persiapan repository dan pengujian lokal/CI dapat dilanjutkan.

## Tahap selanjutnya

1. Rekonstruksi schema-only dari artefak repository yang dapat diverifikasi (tanpa data).
2. Inventarisasi seluruh tabel, enum, sequence, trigger, RPC, RLS, grants, dan dependency.
3. Selesaikan collision versi migration setelah chain dan baseline dirapikan.
4. Tambahkan clean-room CI yang membangun database kosong dari baseline dan menjalankan semua migration secara berurutan.
5. Review keamanan dan hasil test sebelum ada penerapan pertama pada target Supabase ini.
