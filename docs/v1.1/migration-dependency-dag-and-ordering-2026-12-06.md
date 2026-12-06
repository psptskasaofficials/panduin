# Dependency DAG dan urutan migrasi V1.1 — audit statis 6 Desember 2026

## Ringkasan

- File migration: **41**.
- Prefix versi yang bentrok: **4 kelompok**, total **12 file** memakai prefix non-unik.
- Migration pertama bukan bootstrap: langsung mengubah `assessment_sessions` dan membutuhkan tabel operasional yang sudah ada.
- Semua migration V1.1 yang membuat tabel baru bergantung pada schema inti yang belum dibangun oleh chain ini.
- Belum ada clean-room replay keseluruhan chain. Karena itu dokumen ini adalah peta dependency statis, bukan persetujuan untuk menjalankan SQL.

## 1. Konflik versi migration

Supabase migration ledger mengidentifikasi migration berdasarkan version. Prefix version pada nama file harus unik dan berurutan; file yang berbagi prefix harus diberi version baru yang unik setelah dependency aktual ditetapkan.

| Prefix bentrok | File yang berbagi prefix |
|---|---|
| `20261202` | `curator_access_message_update`, `curator_subsystem_npsn_and_independent_practice`, `question_bank_security_and_preview_rpc`, `student_independent_practice_no_repeat` |
| `20261203` | `add_defantri_sd_bi_mtk`, `add_smp_bindo_intervensi_level0`, `deactivate_duplicate_questions`, `enrich_smp_matematika_tka2025_hints_keys` |
| `20261204193000` | `curator_nip_or_one_time_pin_login`, `normalize_question_bank_element_label` |
| `20261204194500` | `curator_pin_generation_requires_admin_session`, `reclassify_math_price_comparison_items` |

Jangan sekadar mengganti nama file secara alfabetis. Urutan baru harus mengikuti dependency tabel/fungsi dan efek data, kemudian diperiksa kembali dengan Supabase CLI dan ledger kosong pada database disposable.

## 2. Dependency inti sebelum migration pertama

Migration `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql`:
- melakukan `ALTER TABLE public.assessment_sessions`;
- menambahkan FK ke `school_exam_schedules`;
- melakukan backfill dengan relasi `students`, `exam_tokens`, dan `exam_token_usages`;
- mengandalkan kolom/enum operasional seperti `cognitive_level_enum`;
- mengganti fungsi penyelesaian ujian yang membaca entitas murid, jadwal, token, dan sesi.

Karena itu, baseline sebelum migration pertama harus mendefinisikan dan menguji sekurang-kurangnya objek berikut beserta tipe kolom, PK/FK, unique/check constraints, index, dan relasi yang tepat:
- `schools`
- `students`
- `staff_accounts`
- `assessment_sessions`
- `school_exam_schedules`
- `exam_tokens`
- `exam_token_usages`
- `mapping_cycles`
- `question_bank`
- `curator_auth_sessions`
- `cognitive_level_enum` (atau tipe enum kompatibel yang dibuktikan dari pemakaian SQL)

Daftar ini adalah kandidat minimum yang terlihat dari migration/Edge Function; bukan schema final. Kolom persisnya harus diturunkan dari seluruh query dan fungsi yang benar-benar digunakan aplikasi, bukan ditebak dari nama tabel.

## 3. Peta fase dependency

### Fase A — baseline operasional V1.1
Bangun schema inti, fungsi autentikasi/sesi, dan kontrak RPC yang hilang. Harus mencakup tenant/school scoping, aktor staf, akun murid, jadwal, token, attempt/session, question bank, mapping cycle, curator session, serta fungsi validasi sesi yang dipanggil Edge Function. RLS, grants, dan privilege fungsi harus dirancang bersama schema, bukan ditambahkan belakangan.

### Fase B — migration legacy dan kurasi
Setelah baseline tersedia, migration berikut dapat diuji dalam urutan dependency:
1. `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql` — bergantung pada assessment/schedule/student/token baseline.
2. `20261202_curator_subsystem_npsn_and_independent_practice.sql` — membuat draft curator dan independent practice; mengubah `schools` serta `question_bank`.
3. `20261202_question_bank_security_and_preview_rpc.sql` — mendefinisikan RPC bank soal yang memerlukan `staff_accounts`/question schema dan session guard.
4. `20261202_curator_access_message_update.sql` — fungsi curator workspace/login; dependency kontrak sesi perlu diverifikasi.
5. `20261202_student_independent_practice_no_repeat.sql` — RPC latihan mandiri bergantung pada tabel murid, jadwal latihan, attempt, dan bank soal.
6. Kelompok data/metadata question bank pada `20261203_*` dan `20261204133000_*` sampai `20261204150500_*` — harus setelah `question_bank` dan kolom metadata baseline tersedia.
7. `20261204193000_curator_nip_or_one_time_pin_login.sql` — memerlukan `schools` dan `staff_accounts`.
8. `20261204194500_curator_pin_generation_requires_admin_session.sql`, `20261204195000_restrict_curator_pin_generation_to_edge_service_role.sql`, dan `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` — urutkan setelah definisi fungsi/session guard dan tabel kredensial; verifikasi privilege final secara katalog.
9. `20261204193000_normalize_question_bank_element_label.sql` dan `20261204194500_reclassify_math_price_comparison_items.sql` — urutkan dalam kelompok metadata sesuai kebutuhan kolom dan data yang mereka ubah.

Urutan nomor 2–9 adalah urutan kerja untuk diuji, bukan klaim bahwa dependency seluruh statement telah dibuktikan. Khusus kelompok metadata, harus dicek apakah migration saling menimpa atau mengasumsikan data/kolom yang dibuat migration lain.

### Fase C — framework dan mapping kompetensi
1. `20261205165719_pandu_tka_v1_1_competency_mapping_foundation.sql` — setelah `question_bank` dan baseline tersedia; membuat framework versions, competency nodes, question mappings, dan review events.
2. `20261205170214_pandu_tka_v1_1_framework_seed_and_mapping_batch_01.sql` — seed framework dan batch mapping awal; FK harus mengarah ke bank soal yang telah tersedia.
3. Migration taxonomy/correction dan mapping batches `20261205170305_*` sampai `20261205171330_*` — harus diurutkan berdasarkan node taxonomy yang di-seed sebelum mapping yang merujuk node tersebut. File bernama batch 05 berada setelah batch 06 secara timestamp; jangan ubah urutan tanpa memeriksa isi/upsert dan dependency.
4. `20261205171141_pandu_tka_v1_1_mapping_review_audit_triggers.sql` — setelah tabel mapping dan event tersedia.
5. `20261205171155_pandu_tka_v1_1_require_reviewer_for_mapping_approval.sql` dan `20261206120000_pandu_tka_v1_1_admin_mapping_approval_guard.sql` — setelah review/audit functions dan kontrak staff session/role tersedia.
6. `20261205184215_pandu_tka_v1_1_official_provenance_and_sd_math_levels.sql`, `20261205233356_v1_1_refine_smp_math_official_descriptions.sql`, dan `20261205233437_v1_1_verify_sd_smp_frameworks.sql` — sesudah framework dan node dasar; verifikasi constraint/seed yang diperbarui.

### Fase D — workflow fitur V1.1
- `20261205184207_tka_ai_draft_isolated_persistence.sql`: bergantung pada `schools`, `curator_auth_sessions`, dan framework/node.
- `20261205233107_v1_1_question_release_gate.sql`: bergantung pada `question_bank`.
- `20261206150000_school_premium_question_workflow.sql`: bergantung pada `schools` dan `curator_auth_sessions`.
- `20261206170000_pandu_tka_v1_1_student_diagnostic_persistence.sql`: bergantung pada murid, sekolah, token, jadwal, mapping cycle, question bank, framework, competency mapping, dan relasi assessment item.

## 4. Risiko urutan dan hal yang belum terbukti

1. Empat kelompok prefix duplikat harus diberi versi unik; sampai itu dilakukan, chain tidak memenuhi syarat migration ledger yang deterministik.
2. Migration pertama mengasumsikan tabel inti dan enum sudah ada; belum ada bootstrap SQL yang menyediakannya.
3. Banyak RPC UI dan `staff_validate_monitoring_session` tidak ditemukan sebagai CREATE FUNCTION di 41 migration. Mereka harus disediakan dengan implementasi V1.1 yang sah, bukan stub.
4. Batch framework dan mapping menggunakan `question_bank` yang sudah ada; mapping rows memerlukan framework/node yang tepat. File batch 05 secara timestamp muncul setelah batch 06 sehingga dependency semantik perlu dibuktikan.
5. Fungsi Admin approval harus mengautentikasi sesi staf dan menentukan actor ID dari server-side session; parameter `reviewer_ref`/ID yang dikirim browser bukan bukti autentikasi.
6. Migration legacy question-completion menerima skor/level/audit dari caller; jangan jadikan hasilnya sumber kebenaran diagnosis.
7. Beberapa migration melakukan UPDATE/DELETE pada bank soal. Dry-run dan test harus memeriksa jumlah row terdampak, idempotensi, dan tidak menghapus/mengubah data di luar dataset yang memang dibundel untuk target baru.

## 5. Gerbang sebelum target Supabase

Urutan pengujian yang wajib:
1. Buat disposable PostgreSQL kosong dengan versi yang sama (PostgreSQL 17).
2. Terapkan baseline schema V1.1 saja; jalankan test schema, FK, unique, dan privilege.
3. Jalankan migration versi unik secara berurutan dari ledger kosong.
4. Jalankan seluruh SQL integration tests dan seluruh Deno/Edge Function tests yang relevan.
5. Jalankan pemeriksaan katalog untuk RLS + FORCE RLS, grants, execute privileges, SECURITY DEFINER/INVOKER, dan search_path.
6. Jalankan migration replay kedua dari database kosong yang baru untuk membuktikan reproducibility.
7. Baru lakukan `supabase db push --dry-run --remote` pada project khusus `mpigeujogzqahwtwojiu`; cocokkan daftar perubahan yang direncanakan.
8. Jika tidak ada perubahan destruktif/di luar scope dan seluruh tes lulus, terapkan semua migration ke project khusus tersebut dan verifikasi ledger + schema + function privileges.

## 6. Status saat dokumen dibuat

- Head branch: `80ebcff6868d424f6237a917d4eb43cfbe55f04c` (sebelum dokumen ini).
- CI pada commit tersebut: lulus.
- Project `mpigeujogzqahwtwojiu`: 0 tabel public, 0 migration.
- Tidak ada SQL yang diterapkan pada target.
- Database V1 production tidak diakses/diubah.
- PR #11 tetap Draft dan belum merge.

**Kesimpulan:** dependency map menunjukkan bahwa langkah berikut yang benar adalah menyusun baseline schema dan RPC inti berdasarkan kontrak aplikasi, sambil memperbaiki version collision. Belum aman menjalankan full migration ke target.


## 7. Pemeriksaan artefak baseline di luar direktori migration

Pencarian seluruh tree repository menemukan hanya dua SQL draft desain di luar `supabase/migrations/` (selain SQL test), bukan bootstrap schema lengkap:

### `docs/v1.1/student-login-no-token-and-school-active-draft.sql`
Draft ini mendefinisikan ulang wrapper `student_login_and_profile(varchar, varchar)`, tetapi mengasumsikan:
- tabel `student_login_attempts` dengan `nisn_hash`, `attempt_count`, `window_started_at`, `locked_until`, dan `updated_at`;
- fungsi `student_login_and_profile_legacy(varchar, varchar)`;
- tabel `students` dengan `nisn` dan `school_id`;
- tabel `schools` dengan `is_active`;
- schema/extension `extensions.pgcrypto`.

Draft tersebut bukan migration aktif. Test terkait membuat tabel dan fungsi stub khusus untuk menguji perilaku wrapper; stub test itu bukan implementasi autentikasi produksi dan tidak boleh dipakai sebagai baseline aplikasi.

### `docs/v1.1/student-diagnostic-persistence-schema-draft.sql`
Secara eksplisit diberi label DESIGN REFERENCE ONLY. Draft diagnosis bergantung pada tabel inti `students`, `schools`, `exam_tokens`, `school_exam_schedules`, `mapping_cycles`, `question_bank`, serta framework/mapping. Jangan menganggap file draft ini sebagai sumber bootstrap independen.

### Implikasi
Baseline schema yang lengkap tidak tersedia di repository saat ini. Menyalin fixture dari tes akan menghasilkan schema palsu yang hanya cukup untuk satu skenario dan tidak memiliki seluruh constraint, RPC, authorization, RLS, atau data operasional yang dibutuhkan UI. Karena sumber schema historis yang sah belum bisa diverifikasi dan project V1 production dikecualikan, baseline operasional harus menunggu artefak schema-only non-production yang dapat diakses atau rekonstruksi kontrak penuh yang dibuktikan satu per satu.
