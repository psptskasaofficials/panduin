# PANDU TKA V1.1 — PostgreSQL integration test (16)

Tanggal: 2026-12-06

## Keputusan lingkungan uji

Supabase project `panduintka` tidak memiliki development branch. Penawaran biaya branch adalah US$0.01344 per jam. Karena batasan proyek adalah tanpa layanan berbayar, tidak dibuat Supabase branch dan tidak ada biaya branch yang disetujui.

Sebagai pengganti, migration diuji pada container PostgreSQL 17 sementara di GitHub Actions. Container hanya hidup selama job dan tidak menggunakan data produksi.

## Koreksi migration

Indeks unik gabungan `tka_competency_nodes(framework_version_id, id)` dipindahkan sebelum pembuatan tabel draf. Ini diperlukan karena foreign key gabungan pada tabel draf membutuhkan target unik sudah tersedia saat `CREATE TABLE` dijalankan.

## Pengujian yang dijalankan

File: `tests/sql/ai_draft_persistence_test.sql`

Fixture membuat tabel prasyarat minimal yang sesuai dengan kolom yang digunakan migration, lalu menjalankan migration sebenarnya. Pengujian memverifikasi:

- Migration berhasil dijalankan pada PostgreSQL 17.
- Draft valid dapat dibuat hanya dengan framework berstatus verified, node kompetensi yang sesuai, dan sesi pembuat aktif.
- Event `generated` tercatat otomatis.
- Transisi `generated_unreviewed → in_review → approved` berhasil.
- Status `approved` terminal.
- Payload/provenance tidak dapat diubah setelah dibuat.
- Audit events tidak dapat di-update atau dihapus.
- Draft tidak dapat dihapus.
- RLS dan FORCE RLS aktif pada kedua tabel.
- `anon` dan `authenticated` tidak memiliki hak tabel.
- `service_role` hanya memiliki hak minimum yang dirancang; event bersifat append-only.

## Hasil CI

- Commit: `5c9958f2761981b2cccbf26166c4b8bc727c5623`
- Workflow: `47550470186`
- Hasil: **success**
- Build, lint, Deno type-check, dan PostgreSQL migration integration test lulus.

## Batasan yang masih berlaku

- Fixture PostgreSQL adalah pengujian terisolasi dengan skema prasyarat minimal, bukan salinan lengkap produksi.
- Belum dilakukan pengujian terhadap seluruh skema dan data produksi.
- Migration tetap belum diterapkan ke Supabase produksi.
- Edge Function belum di-deploy dan UI kurator belum diintegrasikan.
- PR #11 tetap draft dan belum digabung.
