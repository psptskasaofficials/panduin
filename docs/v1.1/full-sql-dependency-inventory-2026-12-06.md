# Inventaris definisi SQL dan dependensi baseline V1.1 — 6 Desember 2026

## Ringkasan

Audit dilakukan pada seluruh pohon Git branch `feat/pandu-tka-v1-1`, bukan hanya daftar file yang berubah pada PR. Pohon branch memuat **41 file migration**. Tidak ditemukan file bootstrap/schema dump SQL di luar direktori migration; file SQL non-migration yang ada hanya dua draft desain dan delapan SQL test.

**Kesimpulan:** chain 41 migration adalah rangkaian upgrade/additive, bukan bootstrap database kosong. Target `mpigeujogzqahwtwojiu` tetap tidak boleh menerima migration sebelum schema inti dan kontrak RPC yang menjadi prasyarat tersedia dalam baseline yang tervalidasi.

## Metode dan cakupan

- Membaca recursive Git tree untuk branch `feat/pandu-tka-v1-1`.
- Menginventarisasi 41 path di `supabase/migrations/`.
- Memeriksa definisi `CREATE TABLE`, `CREATE FUNCTION`, `ALTER TABLE`, foreign key `REFERENCES`, trigger, RLS, serta grants pada migration yang relevan.
- Memeriksa file SQL non-migration di seluruh branch.
- Tidak membaca atau menyalin schema/data dari project Supabase produksi.

## Artefak SQL di luar migration

Branch tidak memiliki file seperti `supabase/schema.sql`, `supabase/seed.sql`, atau dump schema baseline yang dapat dipakai untuk membuat database kosong. File SQL di luar migration:

- `docs/v1.1/student-diagnostic-persistence-schema-draft.sql` — draft desain diagnostik, bukan bootstrap; mereferensikan tabel inti yang sudah harus ada.
- `docs/v1.1/student-login-no-token-and-school-active-draft.sql` — draft RPC login murid, bukan definisi schema inti.
- Delapan file di `tests/sql/` — test migration/fitur tertentu, bukan baseline.

## Inventaris tabel yang dibuat oleh migration

Tabel berikut memang didefinisikan di migration branch. Daftar ini **bukan** pengganti schema inti.

| Kelompok | Tabel baru |
|---|---|
| Legacy curator/practice | `curator_question_drafts`, `independent_practice_schedules`, `independent_practice_attempts`, `curator_access_credentials` |
| Kompetensi V1.1 | `tka_framework_versions`, `tka_competency_nodes`, `tka_question_competency_mappings`, `tka_mapping_review_events` |
| Draft soal AI (persistensi saja) | `tka_ai_question_drafts`, `tka_ai_question_draft_events` |
| Question release gate | `tka_v1_1_question_release_gate`, `tka_v1_1_question_release_gate_events` |
| Workflow soal premium sekolah | `school_premium_subscriptions`, `school_premium_questions`, `school_premium_question_events` |
| Diagnostik murid | `tka_v1_1_student_assessment_sessions`, `tka_v1_1_student_assessment_items`, `tka_v1_1_student_responses`, `tka_v1_1_diagnostic_results`, `tka_v1_1_diagnostic_events` |

Total: 20 tabel baru yang ditemukan dari definisi migration. Sebagian besar migration ini memiliki foreign key ke tabel operasional yang tidak dibuat oleh chain.

## Prasyarat eksternal yang terbukti

| Objek yang harus sudah ada | Bukti pemakaian migration / draft | Catatan |
|---|---|---|
| `schools` | FK dari curator/practice, AI draft, premium workflow; join pada RPC login murid | Perlu definisi kolom, status sekolah, unique key, dan relasi yang tervalidasi |
| `students` | FK pada independent practice dan diagnostic persistence; RPC login dan ujian | Perlu kontrak identitas/NISN, school_id, status, dan kolom yang dipakai Edge Function |
| `staff_accounts` | FK pada `curator_access_credentials` | Perlu definisi peran/Admin dan sesi staf yang benar |
| `curator_auth_sessions` | FK dari AI draft/premium workflow dan dipakai trigger guard/audit | Perlu lifecycle, expiry/revocation, actor, dan hak akses service_role |
| `question_bank` | FK dari competency mapping/release gate; diubah metadata/kolom oleh migration lama; dipakai banyak RPC | Ini prasyarat besar: kolom soal, jenjang/mapel, status kurasi, kunci jawaban, serta kontrak RPC harus diketahui |
| `assessment_sessions` | Migration paling awal menjalankan ALTER dan mengganti/menambah perilaku fungsi hasil ujian | Harus berasal dari schema baseline yang cocok dengan kontrak V1.1; jangan menyalin riwayat siswa |
| `school_exam_schedules` | Dirujuk migration monitoring dan diagnostic persistence | Perlu relasi sekolah, cycle, waktu, dan status jadwal |
| `exam_tokens` | Dirujuk oleh alur monitoring/ujian dan diagnostic persistence | Perlu relasi jadwal/sekolah, masa berlaku, status dan penggunaan |
| `exam_token_usages` | Dirujuk oleh migration monitoring | Perlu constraint unik dan semantik konsumsi token |
| `mapping_cycles` | FK dari diagnostic persistence dan fungsi monitoring | Perlu relasi Pengawas/sekolah dan rentang tanggal siklus |

Tabel-tabel di atas tidak dibuat sebagai tabel inti oleh 41 migration yang diperiksa. Definisi lengkap dan kolom-kolomnya belum dapat disimpulkan hanya dari pemakaian FK atau RPC.

## Kontrak RPC dan fungsi eksternal

Migration paling awal mendefinisikan/mengubah fungsi untuk penyelesaian ujian murid, pengelolaan siklus Pengawas, serta laporan monitoring. Migration lain memanggil atau bergantung pada fungsi autentikasi/validasi sesi staf dan murid. Draft login murid mendefinisikan `student_login_and_profile` dengan join `students` dan `schools`.

Sebelum baseline dapat dinyatakan lengkap, perlu inventaris signature, return shape, hak execute, SECURITY DEFINER/INVOKER, `search_path`, dan pemeriksaan otorisasi untuk minimal:
- login dan validasi sesi staf/curator;
- login murid dan validasi sesi murid;
- pembuatan/pengelolaan siklus dan jadwal;
- rilis dan validasi token ujian;
- memulai, menyimpan, menyelesaikan ujian;
- query monitoring/reporting untuk Admin, Pengawas, Kepala Sekolah, dan Guru.

Tidak boleh membuat stub RPC yang hanya membuat migration lulus tetapi tidak mempertahankan perilaku dan otorisasi aplikasi.

## Benturan timestamp

Audit filename atas 41 migration menemukan benturan version prefix berikut:

| Prefix | Jumlah file |
|---|---:|
| `20261202` | 4 |
| `20261203` | 4 |
| `20261204193000` | 2 |
| `20261204194500` | 2 |

Supabase migration ledger memakai version unik. Konflik harus diselesaikan melalui pemetaan dependency order dan rencana versioning yang deterministik. Jangan rename secara acak. Target V1.1 saat ini memiliki 0 migration tercatat, tetapi jangan menganggap hal itu membuktikan tidak ada environment lain yang pernah menerapkan file-file tersebut.

## Rekomendasi baseline

1. Tetapkan schema contract resmi untuk tabel inti berdasarkan definisi aplikasi yang terverifikasi dan migration history yang sah; jangan mengambil schema/data dari V1 production.
2. Audit seluruh RPC yang dipakai UI/Edge Functions dan cocokkan setiap kolom/role/session contract.
3. Buat baseline schema-only yang idempotent/terkontrol, termasuk extension, enum/domain, indexes, triggers, RLS, grants, dan fungsi yang benar-benar diperlukan.
4. Pisahkan seed referensi framework dari data operasional dan data siswa. Seed hanya data referensi resmi yang telah diverifikasi.
5. Atur ulang seluruh 41 migration dengan version unik tanpa mengubah semantik atau dependency order.
6. Tambahkan clean-room CI: database PostgreSQL/Supabase disposable kosong → baseline → seluruh 41 migration sesuai urutan → semua SQL integration tests → audit grants/RLS/function privileges.
7. Setelah clean-room CI lulus, lakukan review keamanan dan persetujuan rilis sebelum apply ke project `mpigeujogzqahwtwojiu`.

## Status target dan batas

- Target `mpigeujogzqahwtwojiu` / `pandutka1-1`: ACTIVE_HEALTHY, PostgreSQL 17.12, public tables 0, migrations 0, Edge Functions 0 pada pemeriksaan terakhir.
- Tidak ada DDL/DML/seed atau deployment yang dijalankan pada target.
- Supabase V1 production `ylwvjdvteqsdudrhuosd` tidak diakses.
- Tidak ada data siswa/riwayat ujian yang disalin.
- PR #11 tetap draft dan belum merge; `main`, deployment, dan domain tidak diubah.
- AI Generator tetap OFF dan mapping tetap memerlukan persetujuan manual Admin PANDU TKA.
