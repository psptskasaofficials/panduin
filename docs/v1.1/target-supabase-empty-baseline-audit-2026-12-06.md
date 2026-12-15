# Audit target Supabase V1.1 — empty baseline confirmation (6 Desember 2026)

## Keputusan

**Jangan jalankan 41 migration yang ada ke target ini dulu.** Koneksi sekarang berhasil dan target yang benar telah diperiksa secara read-only. Project mpigeujogzqahwtwojiu adalah project aktif, tetapi schema aplikasi PANDU TKA belum dibangun. Rangkaian migration yang ada merupakan perubahan terhadap schema PANDU TKA yang sudah ada, bukan bootstrap dari database kosong.

## Identitas target dan snapshot

- Project: pandutka1-1
- Project ref: mpigeujogzqahwtwojiu
- Region: ap-northeast-1
- PostgreSQL: 17.12.0.002
- Status: ACTIVE_HEALTHY
- Waktu audit: 6 Desember 2026 (akses read-only)

Hasil pemeriksaan:
- public: **0 tabel**.
- Tabel inti public.students, public.schools, public.question_bank, dan public.staff_accounts: tidak ditemukan.
- supabase_migrations.schema_migrations: tidak ditemukan; list_migrations mengembalikan daftar kosong.
- Supabase Edge Functions pada target: **0**.
- Schema bawaan Supabase tersedia (auth, extensions, graphql, graphql_public, public, realtime, storage, vault).
- Extensions yang terlihat: pg_stat_statements, pgcrypto, plpgsql, supabase_vault, uuid-ossp.
- Supabase Issues: tidak ada issue yang dikembalikan; pemeriksaan security, performance, health berstatus complete. Karena schema aplikasi kosong, hasil ini bukan sertifikasi keamanan aplikasi PANDU TKA.

Tidak ada data siswa atau data operasional yang ditemukan/dibaca. Tidak ada DDL, DML, migrasi, function deployment, atau perubahan konfigurasi yang dilakukan.

## Inventaris migration branch

Branch feat/pandu-tka-v1-1 berisi **41 file** di supabase/migrations/.

Version prefix yang bertabrakan:

| Prefix | File |
|---|---|
| 20261202 | 20261202_curator_access_message_update.sql |
| 20261202 | 20261202_curator_subsystem_npsn_and_independent_practice.sql |
| 20261202 | 20261202_question_bank_security_and_preview_rpc.sql |
| 20261202 | 20261202_student_independent_practice_no_repeat.sql |
| 20261203 | 20261203_add_defantri_sd_bi_mtk.sql |
| 20261203 | 20261203_add_smp_bindo_intervensi_level0.sql |
| 20261203 | 20261203_deactivate_duplicate_questions.sql |
| 20261203 | 20261203_enrich_smp_matematika_tka2025_hints_keys.sql |
| 20261204193000 | 20261204193000_curator_nip_or_one_time_pin_login.sql |
| 20261204193000 | 20261204193000_normalize_question_bank_element_label.sql |
| 20261204194500 | 20261204194500_curator_pin_generation_requires_admin_session.sql |
| 20261204194500 | 20261204194500_reclassify_math_price_comparison_items.sql |

Empat kelompok version collision tersebut harus diselesaikan sebelum penggunaan Supabase CLI untuk menerapkan seluruh chain. Target ini tidak memiliki migration ledger sehingga tidak ada versi yang sudah tercatat di target untuk direkonsiliasi. Namun, PR description dan dokumen lama menyebut migration pernah diterapkan ke suatu project Supabase tanpa selalu menyebut project ref. Karena itu, jangan mengganti nama migration sebelum provenance deployment tersebut dipastikan dan dependency order setiap file ditinjau. Ini mencegah merusak ledger pada environment lain yang mungkin pernah menerima migration.

## Mengapa migration belum bisa diterapkan

1. Migration paling awal, 20261201_hierarchical_reporting_monitoring_schedule_alignment.sql, mengubah public.assessment_sessions dan mengandalkan tabel operasional yang sudah ada seperti school_exam_schedules, students, dan exam_tokens.
2. Migration fondasi kompetensi 20261205165719_pandu_tka_v1_1_competency_mapping_foundation.sql membuat tabel mapping yang memiliki foreign key ke public.question_bank.
3. Migration Premium sekolah bergantung pada public.schools dan public.curator_auth_sessions.
4. Migration persistensi diagnosis bergantung pada students, schools, exam_tokens, school_exam_schedules, mapping_cycles, question_bank, serta tabel framework/mapping.
5. Dengan demikian, menjalankan chain pada target kosong akan gagal pada dependency awal atau memerlukan pembuatan ulang schema inti yang belum tersedia sebagai bootstrap teruji.

Dokumen docs/v1.1/database-foundation-01.md menjelaskan tabel tambahan TKA yang dirancang untuk project PANDU TKA yang sudah memiliki schema operasional. Dokumen itu bukan definisi bootstrap lengkap bagi project kosong ini. Draft persistensi diagnosis juga secara eksplisit menyatakan hanya sebagai referensi desain dan bergantung pada tabel inti.

## CI dan status PR

- Workflow .github/workflows/validate-v1-1.yml pada commit audit 26b4ba1ac210f9f23a5a28019c76d632429abd55 selesai **success**, run 47646089098.
- Job memeriksa build, lint, type-check Edge Functions, tes Deno/unit, serta beberapa SQL test pada PostgreSQL disposable.
- Workflow **belum** menerapkan seluruh 41 migration dalam urutan filename pada database kosong dengan bootstrap baseline yang disepakati. CI sukses bukan bukti bahwa target Supabase ini siap menerima migration chain.
- PR #11 tetap Draft dan belum merge.

## Urutan kerja yang aman

1. Pastikan sumber schema operasional yang sah untuk V1.1. Jangan membaca atau menyalin schema/data dari V1 produksi sebagai jalan pintas.
2. Jika ada environment non-production yang memang menjadi sumber schema PANDU TKA, konfirmasi project ref-nya terlebih dahulu; lakukan inspeksi read-only dan hanya gunakan sebagai sumber schema setelah dipastikan bukan V1 production.
3. Siapkan bootstrap schema-only untuk target V1.1: tabel operasional minimum, enum/constraints, RPC yang diperlukan, role/session tables, indexes, RLS/grants, dan seed framework resmi. Jangan menyalin identitas, kredensial, atau riwayat ujian murid.
4. Reconcile seluruh 41 migration: version unik, urutan dependency, idempotensi, dan klasifikasi mana yang benar-benar bagian V1.1 versus perubahan operasional lama. Lakukan perubahan nama hanya setelah deployment provenance diperiksa.
5. Tambahkan CI yang membuat disposable PostgreSQL dari bootstrap, menerapkan seluruh migration secara berurutan, lalu menjalankan seluruh integration SQL tests.
6. Review security (RLS/FORCE RLS, grants, policies, SECURITY DEFINER/search_path, function execute grants), lalu baru rencanakan penerapan ke target V1.1 setelah ada release approval.
7. Deploy Edge Functions dan lakukan browser E2E hanya setelah baseline dan migration chain lulus.

## Batas keselamatan yang dipatuhi

- Hanya project target mpigeujogzqahwtwojiu yang diperiksa.
- Project V1 produksi ylwvjdvteqsdudrhuosd tidak diakses.
- Project lain yang tidak ditetapkan sebagai sumber schema tidak diperiksa.
- Tidak ada migrasi, DDL, DML, seed, deployment, branch Supabase berbayar, merge PR, atau cutover domain.
- AI Generator tetap OFF; mapping tetap memerlukan persetujuan Admin PANDU TKA.
