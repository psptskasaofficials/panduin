# Migration collision triage — 7 Desember 2026

## Tujuan dan batas

Triage read-only atas 12 file yang berbagi empat migration version pada branch `feat/pandu-tka-v1-1`. Tujuan tahap ini adalah mencatat dependency yang benar-benar tampak pada SQL, bukan menebak urutan final atau mengganti nama file.

Tidak ada file migration yang diubah, tidak ada DDL/DML yang dijalankan, dan tidak ada database hosted yang diakses.

## Manifest konflik dan temuan SQL

### Kelompok prefix `20261202` — empat file

| File | Operasi yang tampak pada SQL | Dependency yang terlihat |
|---|---|---|
| `20261202_curator_access_message_update.sql` | Replace `curator_login_by_npsn` dan `curator_get_workspace(p_npsn)` | Tabel/sekolah dan kontrak kurator legacy sudah ada; bukan bootstrap |
| `20261202_curator_subsystem_npsn_and_independent_practice.sql` | Alter `schools`, `question_bank`; create draft, schedule, attempt tables; define curator draft RPC | Core `schools` dan `question_bank` sudah ada |
| `20261202_question_bank_security_and_preview_rpc.sql` | Replace question CRUD/preview RPC | `question_bank` dan `staff_accounts` beserta kolom/role yang dibaca sudah ada |
| `20261202_student_independent_practice_no_repeat.sql` | Define schedule/attempt RPC; update/insert `independent_practice_attempts` | Tabel `independent_practice_attempts` dari migration curator subsystem harus sudah dibuat |

**Dependency yang terbukti:** file `curator_subsystem_npsn_and_independent_practice` harus mendahului `student_independent_practice_no_repeat`, karena file kedua menulis ke `independent_practice_attempts` yang dibuat file pertama. File lainnya tetap bergantung pada baseline operasional yang hilang.

### Kelompok prefix `20261203` — empat file

| File | Operasi yang tampak pada SQL | Dependency yang terlihat |
|---|---|---|
| `20261203_add_defantri_sd_bi_mtk.sql` | Insert banyak butir SD ke `question_bank` | Core `question_bank` dan kolom insert harus ada |
| `20261203_add_smp_bindo_intervensi_level0.sql` | Insert butir Bahasa Indonesia SMP ke `question_bank` | Core `question_bank` dan kolom insert harus ada |
| `20261203_deactivate_duplicate_questions.sql` | Update status soal di `question_bank` | Baris soal target harus sudah tersedia |
| `20261203_enrich_smp_matematika_tka2025_hints_keys.sql` | Update hint, kunci, pembahasan, stimulus pada soal SMP | Baris soal SMP target harus sudah tersedia |

**Dependency yang terbukti:** operasi deactivation/enrichment perlu dijalankan setelah data soal yang dituju sudah tersedia. Namun isi file saja belum membuktikan seluruh ID target, idempotensi lintas lingkungan, atau apakah seluruh target berasal dari file insert pada kelompok ini. Urutan final perlu diverifikasi terhadap predicate/ID setiap UPDATE.

### Kelompok prefix `20261204193000` — dua file

| File | Operasi yang tampak pada SQL | Dependency yang terlihat |
|---|---|---|
| `20261204193000_curator_nip_or_one_time_pin_login.sql` | Create credential table; RLS/revoke; define PIN generator dan token login | `schools`, `staff_accounts`, `curator_auth_sessions`, `curator_auth_attempts`, extensions `digest/crypt/gen_salt/gen_random_bytes` |
| `20261204193000_normalize_question_bank_element_label.sql` | Update label elemen pada `question_bank` | Core bank soal dan baris target |

Kedua file tampak tidak memiliki dependency langsung satu sama lain, tetapi keduanya memiliki dependency baseline. Versi harus unik sebelum Supabase CLI dapat memproses chain secara deterministik.

### Kelompok prefix `20261204194500` — dua file

| File | Operasi yang tampak pada SQL | Dependency yang terlihat |
|---|---|---|
| `20261204194500_curator_pin_generation_requires_admin_session.sql` | Drop versi lama dan replace PIN generator agar memvalidasi sesi Admin | `staff_monitoring_sessions`, `staff_accounts`, `schools`, credential/session tables, extensions |
| `20261204194500_reclassify_math_price_comparison_items.sql` | Update klasifikasi soal pada `question_bank` | Core bank soal dan baris target |

Kedua file tampak tidak memiliki dependency langsung satu sama lain. PIN generator versi baru harus mengikuti migration yang pertama kali mendefinisikan `admin_generate_curator_pin` (kelompok `20261204193000`).

## Urutan parsial yang didukung bukti

Dependency edges yang dapat dipastikan dari inspeksi ini:

1. `20261202_curator_subsystem_npsn_and_independent_practice.sql` → `20261202_student_independent_practice_no_repeat.sql`.
2. File yang memasukkan butir soal → migration UPDATE yang mengubah butir tersebut, setelah setiap target ID/predicate dicocokkan.
3. `20261204193000_curator_nip_or_one_time_pin_login.sql` → `20261204194500_curator_pin_generation_requires_admin_session.sql`.
4. Seluruh migration upgrade di atas → baseline schema operasional yang menyediakan tabel, kolom, enum, extensions, dan fungsi legacy yang dibutuhkan.

Ini adalah urutan parsial, bukan urutan topologis lengkap. Belum ada dasar yang cukup untuk mengganti nama migration atau menetapkan seluruh timestamp unik.

## Temuan keamanan terkait dalam kelompok PIN kurator

- Migration `20261204194500_curator_pin_generation_requires_admin_session.sql` mengganti fungsi agar token sesi Admin diperiksa terhadap `staff_monitoring_sessions`, expiry, revocation, dan role `super_admin`.
- File itu masih memberi EXECUTE kepada `anon, authenticated` pada akhir definisinya.
- Migration berikutnya `20261204195000_restrict_curator_pin_generation_to_edge_service_role.sql` kemudian mencabut akses `public, anon, authenticated` dan hanya memberi EXECUTE kepada `service_role`.

Dengan demikian migration `20261204195000` adalah hardening privilege yang wajib dipertahankan dan harus tetap sesudah definisi fungsi yang digantikannya. Tes privilege harus memeriksa effective grants setelah seluruh chain, bukan hanya isi migration individual.

## Keputusan dan pekerjaan selanjutnya

- Jangan rename 12 file hanya berdasarkan urutan alfabet.
- Sebelum rename, selesaikan dependency graph seluruh 41 migration termasuk objek yang dibuat/digunakan, ID seed/update, extension, dan fungsi yang diganti.
- Tetapkan semua migration version menjadi unik dalam format yang diterima Supabase CLI; pertahankan dependency order dan dokumentasikan pemetaan nama lama → nama baru.
- Jalankan chain penuh pada dua database PostgreSQL 17 disposable yang benar-benar kosong setelah baseline schema-only tervalidasi.
- Tambahkan tes eksplisit bahwa fungsi PIN generator hanya dapat dieksekusi service_role setelah seluruh migration selesai.
- Jika satu dependency tidak dapat dibuktikan dari source, tandai sebagai baseline dependency yang belum terselesaikan; jangan membuat stub.

## Status

**Belum aman untuk migrasi hosted.** Triage ini mempersempit dependency collision, tetapi tidak menyelesaikan baseline schema, RPC operasional yang hilang, atau full-chain replay.
