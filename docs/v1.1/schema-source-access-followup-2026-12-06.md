# Follow-up: pemeriksaan sumber schema non-production (6 Desember 2026)

## Hasil akses

Pengguna mengizinkan audit read-only terhadap project Supabase `keqwqwuxgygezsphemod` sebagai kandidat sumber schema non-production. Tool Supabase mengembalikan `You do not have permission to perform this action` saat `get_project` dipanggil. Tidak ada metadata, schema, migration ledger, atau data project tersebut yang berhasil dibaca. Tidak dilakukan upaya melewati pembatasan izin.

## Bukti repository yang berhasil diperiksa

- `docs/v1.1/database-foundation-01.md` menyatakan fondasi kompetensi telah diterapkan pada project Supabase yang sudah digunakan PANDU TKA. Dokumen menyebut tabel operasional V1 yang sudah ada (`question_bank`, `assessment_sessions`, `student_drill_logs`) dipertahankan, bukan dibuat ulang. Dokumen tersebut tidak menyebut project ref.
- `supabase/migrations/20261201_hierarchical_reporting_monitoring_schedule_alignment.sql` dimulai dengan `ALTER TABLE public.assessment_sessions` dan memakai `school_exam_schedules`, `students`, `exam_tokens`, serta `exam_token_usages`. Ini adalah migration upgrade, bukan baseline bootstrap.
- `supabase/migrations/20261206170000_pandu_tka_v1_1_student_diagnostic_persistence.sql` bergantung pada tabel operasional dan tabel TKA lain yang sudah tersedia.
- `.github/workflows/validate-v1-1.yml` menjalankan tes pada PostgreSQL disposable dan tes migration tertentu secara terpisah; workflow tidak membangun baseline lengkap lalu menjalankan semua migration secara berurutan.

## Kesimpulan

Belum ada bukti yang cukup untuk menetapkan `keqwqwuxgygezsphemod` sebagai sumber schema. Persetujuan pengguna untuk audit tidak mengatasi izin teknis akun integrasi. Project V1 produksi tetap dikecualikan. Jangan mengekspor schema dari project yang tidak bisa diverifikasi, jangan menyalin data siswa, dan jangan menjalankan migration ke target V1.1.

## CI

Commit audit `e8e8f9699d04b2d7896694d9270d2450f48c1f74` selesai dengan workflow run `47649101202` — **success**. Build, lint, Deno type-check, unit/integration tests, dan SQL tests yang tercantum pada workflow lulus. Hasil ini tidak membuktikan bahwa 41 migration bisa diterapkan penuh dari baseline kosong.

## Langkah aman berikutnya

1. Pulihkan izin baca untuk project non-production yang memang ditetapkan sebagai sumber schema, atau gunakan artefak schema-only resmi yang sudah ada di repository/backup yang tervalidasi.
2. Catat project ref sumber dan provenance migration yang pernah diterapkan.
3. Bentuk bootstrap schema-only yang lengkap dan bebas data siswa/riwayat ujian.
4. Selesaikan konflik versi 41 migration dan buat CI full-chain pada PostgreSQL disposable.
5. Baru setelah itu rencanakan penerapan ke project V1.1 dengan persetujuan rilis.

## Batas perubahan

Tidak ada query yang berhasil terhadap project `keqwqwuxgygezsphemod`; tidak ada akses ke V1 production; tidak ada DDL/DML, migration, seed, deployment, Supabase branch, merge PR, atau domain cutover.