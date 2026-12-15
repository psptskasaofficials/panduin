# Checkpoint rekonstruksi baseline schema V1.1 — 6 Desember 2026

## Status keputusan

**Target tetap: `mpigeujogzqahwtwojiu` / `pandutka1-1`. Belum aman menjalankan migration.** Audit ini read-only terhadap Supabase. Tidak ada DDL, DML, seed, atau perubahan hosted database.

## Verifikasi langsung target

Pemeriksaan ulang pada 6 Desember 2026 menghasilkan:

- Project ref: `mpigeujogzqahwtwojiu`
- Nama: `pandutka1-1`
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.12, region `ap-northeast-1`
- Tabel pada schema `public`: 0
- Migration yang tercatat: 0
- Edge Functions: 0

Dengan demikian target memang database kosong dan belum memiliki baseline operasional.

## Bukti sumber schema dalam repository

1. Migration pertama yang diaudit, `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql`, memulai dengan `ALTER TABLE public.assessment_sessions` dan mengandalkan tabel `school_exam_schedules`, `students`, serta `exam_tokens`. Ini migration upgrade, bukan bootstrap.
2. Migration competency foundation `20261205165719_pandu_tka_v1_1_competency_mapping_foundation.sql` membuat empat tabel TKA, tetapi foreign key mapping-nya menunjuk ke `public.question_bank(id)`. Jadi migration ini juga bukan baseline mandiri.
3. Migration diagnostic persistence `20261206170000_pandu_tka_v1_1_student_diagnostic_persistence.sql` mengandalkan tabel operasional `students`, `schools`, `exam_tokens`, `school_exam_schedules`, `mapping_cycles`, `question_bank`, serta tabel framework/mapping TKA.
4. Draft schema diagnostic di `docs/v1.1/student-diagnostic-persistence-schema-draft.sql` juga secara eksplisit mereferensikan tabel-tabel dasar tersebut; file ini bukan definisi baseline.
5. Audit chain sebelumnya mencatat 41 file migration dan benturan prefix versi `20261202` (4 file), `20261203` (4 file), `20261204193000` (2 file), dan `20261204194500` (2 file). Nama dan urutan belum boleh diubah sebelum dependency order lengkap diverifikasi.

## Matriks dependensi minimum yang sudah terbukti

| Area | Artefak/tabel yang dibutuhkan | Status pada target |
|---|---|---|
| Identitas sekolah dan murid | `schools`, `students` | Belum ada |
| Akun dan peran operasional | `staff_accounts` | Belum ada |
| Siklus, jadwal, token | `mapping_cycles`, `school_exam_schedules`, `exam_tokens`, `exam_token_usages` | Belum ada |
| Bank soal dan hasil ujian lama | `question_bank`, `assessment_sessions` | Belum ada |
| Login murid V1.1 | `student_auth_sessions` dan kontrak RPC login/token yang kompatibel | Belum ada |
| Kerangka dan pemetaan kompetensi | `tka_framework_versions`, `tka_competency_nodes`, `tka_question_competency_mappings`, `tka_mapping_review_events` | Belum ada |
| Persistensi diagnostik V1.1 | `tka_v1_1_student_assessment_sessions`, `tka_v1_1_student_assessment_items`, `tka_v1_1_student_responses`, `tka_v1_1_diagnostic_results`, `tka_v1_1_diagnostic_events` | Belum ada |

Daftar ini adalah dependensi minimum yang terlihat dari artefak yang diperiksa, bukan klaim bahwa seluruh schema aplikasi telah terinventarisasi.

## CI terbaru

Commit `6d0a98b8d894685383ed363777d8a65235d8a6e7`:

- Workflow run `47650911858` — **success**
- Job `validate` — **success**
- Build, lint, Deno checks, unit tests, endpoint/auth tests, dan SQL tests yang terdaftar di workflow semuanya selesai sukses.

Commit sebelumnya `5ded16d9b8a99be4e583d1d1eb834e1584b98f15`, workflow run `47650719310` — **success**.

**Batas arti CI:** workflow saat ini menguji beberapa migration/test SQL secara terpisah. Workflow belum membuktikan bahwa seluruh 41 migration dapat diterapkan berurutan pada database kosong setelah bootstrap.

## Tindakan aman berikutnya

1. Inventarisasi setiap migration dan fungsi/RPC yang dirujuk, lalu buat dependency graph berbasis definisi SQL aktual.
2. Telusuri repository dan artefak schema-only resmi untuk sumber definisi tabel inti. Jangan menyimpulkan DDL dari pemanggilan tabel atau tipe di aplikasi.
3. Jika tidak ada artefak sumber yang otoritatif, dokumentasikan gap per tabel/kolom/function dan siapkan proposal baseline untuk review; jangan membuat schema tiruan.
4. Setelah baseline disetujui secara teknis, susun ulang versi migration yang bertabrakan dengan urutan deterministik.
5. Tambahkan clean-room CI yang membuat database disposable kosong, menerapkan baseline dan seluruh migration, lalu menjalankan seluruh SQL integration tests.
6. Baru setelah clean-room CI lulus, lakukan review RLS, grants, RPC privileges/search_path, dan Edge Function secrets sebelum rencana apply ke target.

## Batas keamanan dan rilis

- Jangan mengakses atau mengubah Supabase V1 production `ylwvjdvteqsdudrhuosd`.
- Jangan menyalin data pribadi murid atau riwayat ujian produksi.
- Jangan memakai project lain sebagai sumber/target tanpa keputusan eksplisit.
- Jangan apply migration parsial ke target.
- Jangan merge PR #11, deploy, mengubah `main`, DNS, atau domain aplikasi.
- AI Generator tetap OFF; persetujuan mapping tetap manual oleh Admin PANDU TKA.
