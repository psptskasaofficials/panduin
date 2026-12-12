# Audit baseline database dan rantai migration V1.1 — 6 Desember 2026

## Ringkasan keputusan

**Belum aman menjalankan seluruh migration ke project Supabase V1.1.** Audit statis menemukan dua blocker struktural: beberapa file migration memiliki version/timestamp yang sama, dan kumpulan migration yang ada merupakan rangkaian perubahan tambahan terhadap schema PANDU TKA yang sudah ada—bukan bootstrap database kosong. CI saat ini menguji sejumlah migration secara terpisah, bukan seluruh direktori secara berurutan.

Tidak ada query atau perubahan database hosted dalam audit ini.

## Temuan

### 1. Migration version tidak unik — blocker

Branch `feat/pandu-tka-v1-1` berisi 41 file di `supabase/migrations/`. Pemeriksaan prefix version filename menemukan:

| Version prefix | Jumlah file |
|---|---:|
| `20261202` | 4 |
| `20261203` | 4 |
| `20261204193000` | 2 |
| `20261204194500` | 2 |

Supabase mensyaratkan migration memiliki timestamp unik. Dokumentasi troubleshooting Supabase juga menyebut timestamp conflicts dan menganjurkan timestamp unik. Seluruh nama yang bertabrakan harus direkonsiliasi sebelum menjalankan `supabase migration list/up/db reset` terhadap rangkaian ini.

**Tindakan aman:** jangan mengganti nama file secara membabi buta. Pertama cocokkan dengan `supabase_migrations.schema_migrations` pada target V1.1. Bila belum pernah diterapkan, buat rencana penamaan ulang berurutan yang mempertahankan dependency order. Bila ada yang sudah tercatat, perlu rencana rekonsiliasi khusus agar tidak mengubah arti version history.

### 2. Tidak ada bootstrap schema untuk database kosong — blocker

Migration paling awal yang ditemukan, `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql`, langsung menjalankan `ALTER TABLE public.assessment_sessions` dan menggunakan tabel seperti `school_exam_schedules`, `students`, dan `exam_tokens`. Ini membuktikan rangkaian dimulai dari schema aplikasi yang sudah ada, bukan database PostgreSQL/Supabase kosong.

Migration diagnosis terbaru juga mengandalkan tabel dasar `students`, `schools`, `exam_tokens`, `school_exam_schedules`, `mapping_cycles`, `question_bank`, `tka_framework_versions`, `tka_question_competency_mappings`, dan `tka_competency_nodes`. Edge Function login murid juga membutuhkan baseline autentikasi seperti `student_auth_sessions` dan RPC login/token yang kompatibel.

Project V1.1 yang masih kosong tidak dapat menerima rangkaian ini sebelum ada bootstrap schema V1.1 yang ditinjau. Baseline tersebut harus dibangun dari sumber schema yang sah, tanpa menyalin data pribadi/riwayat murid produksi secara otomatis.

### 3. CI belum menjalankan keseluruhan migration chain — blocker verifikasi

Workflow `.github/workflows/validate-v1-1.yml` menjalankan PostgreSQL 17 dan sejumlah SQL test pada database disposable. Beberapa migration diuji satu per satu melalui test khusus (misalnya framework provenance, question release gate, framework verification, mapping approval, premium workflow, dan transactional submit).

Namun workflow belum menjalankan semua 41 file migration dari direktori `supabase/migrations/` dalam urutan filename pada satu database kosong. Tidak ada langkah `supabase db reset` atau ekuivalen yang memvalidasi keseluruhan chain. Keberhasilan test individual tidak membuktikan chain dapat diterapkan dari awal sampai akhir.

### 4. Project target tidak tersedia pada koneksi Supabase saat audit

Koneksi Supabase yang aktif hanya menampilkan project `keqwqwuxgygezsphemod` dan `ylwvjdvteqsdudrhuosd`. Project target `mpigeujogzqahwtwojiu` tidak muncul; permintaan baca langsung ke ref tersebut ditolak oleh permission layer.

Project `ylwvjdvteqsdudrhuosd` diketahui sebagai V1 produksi dan **sengaja tidak diakses**. Karena itu audit ini tidak mengklaim mengetahui migration history, schema, status project, atau data pada target V1.1.

## Urutan remediasi yang disarankan

1. Sambungkan akses baca ke akun/organisasi yang memiliki project `mpigeujogzqahwtwojiu`. Jangan gunakan project V1 sebagai pengganti.
2. Ambil metadata read-only target: status project, migration history, tabel/kolom dasar, extension, dan issues/advisors. Jangan jalankan DDL.
3. Cocokkan migration history target dengan 41 file; selesaikan konflik version secara sadar.
4. Tentukan sumber baseline schema yang benar untuk PANDU TKA V1.1. Buat bootstrap yang hanya membawa schema, RPC, dan seed framework yang diperlukan; tidak menyalin riwayat/identitas murid produksi tanpa persetujuan dan desain migrasi data terpisah.
5. Tambahkan pipeline CI yang menerapkan seluruh migration chain secara berurutan ke database disposable kosong dengan baseline yang disepakati, lalu jalankan seluruh SQL integration tests.
6. Jalankan pemeriksaan keamanan RLS, grants, function search_path/privilege, dan Supabase issues/advisors pada environment V1.1 yang terisolasi.
7. Baru setelah semua di atas lulus, rencanakan browser E2E login → token ujian → asesmen → autosave/resume → submit → hasil.

## Batas perubahan

- Tidak ada database hosted yang dibaca atau diubah selama audit ini.
- Tidak ada migration yang diterapkan, diubah nama, atau dihapus.
- Tidak ada branch Supabase yang dibuat (untuk menghindari biaya compute).
- Tidak ada perubahan pada project V1, PR merge, deployment, atau domain.
- AI Generator tetap OFF; mapping tetap memerlukan persetujuan manual Admin PANDU TKA.

## Sumber dokumentasi

- Supabase Troubleshooting — Migration issues / Timestamp conflicts: https://supabase.com/docs/guides/deployment/branching/troubleshooting
- Supabase Database Migrations: https://supabase.com/docs/guides/deployment/database-migrations
