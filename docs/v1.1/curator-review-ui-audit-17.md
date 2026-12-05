# PANDU TKA V1.1 — isolated curator review UI (17)

Tanggal: 2026-12-06

## Perubahan branch

- Menambahkan tab khusus **Draf AI V1.1** di Studio Kurator.
- Tab memanggil action API `list_drafts_v1_1`, yang memvalidasi sesi kurator aktif dan membatasi query berdasarkan `school_id` dari sesi server.
- Daftar menampilkan stimulus teks/tabel/grafik, opsi, kunci jawaban, petunjuk, pembahasan, provenance framework/kompetensi, status, catatan, dan event audit.
- Menambahkan kontrol review sesuai transisi status yang diizinkan database: mulai review, minta revisi, lanjutkan review, setujui, dan tolak.
- Semua perubahan status mengirim catatan reviewer minimal 8 karakter dan dicatat melalui trigger database.
- Status akhir approved/rejected ditampilkan sebagai arsip dan tidak menyediakan aksi promosi ke bank.
- Tab lama **Bank Terkurasi** dan alur penyimpanan V1 tidak diubah.

## Pemisahan dan batasan

- Tab V1.1 menggunakan API baru, bukan RPC lama `curator_submit_draft` atau action `save`.
- Listing dibatasi 100 draf terbaru per sekolah; audit event hanya diambil untuk draf yang tampil.
- UI ini tidak melakukan insert ke `question_bank`, tidak mengubah kunci atau pembahasan bank, dan tidak mengubah hasil ujian/log drill.
- UI generator AI V1.1 belum diaktifkan/dihubungkan ke jalur persistensi baru. Semua versi kerangka masih berstatus draft dan belum memenuhi prasyarat verified.
- Migration belum diterapkan ke Supabase, Edge Function belum di-deploy, dan karena itu panel belum dapat dipakai pada produksi sampai langkah tersebut disetujui dan dijalankan melalui prosedur aman.

## Verifikasi

- GitHub Actions run `47550817492` untuk commit `72c17211b93ddd5debfdabedd20a03c935937b27` lulus seluruh tahap: `npm ci`, production build, lint, Deno install, Deno type-check, dan integration test migration pada PostgreSQL 17 sementara.
- Pemeriksaan kode tambahan mencocokkan tombol review UI dengan transisi yang diizinkan trigger database. Format kunci jawaban UI juga sesuai normalisasi API untuk `pg_tunggal`, `pgk_mcma`, dan `pgk_kategori`.
- Ini belum menggantikan uji browser end-to-end maupun uji integrasi dengan Supabase non-produksi.
- Pemeriksaan workflow deployment menemukan GitHub Pages hanya deploy dari branch `main`. Mengarahkan branch V1.1 ke workflow/site yang sama berisiko menimpa situs V1. Karena itu preview tidak diterbitkan melalui GitHub Pages yang sama.
- Preview yang aman memerlukan project/lingkungan preview terpisah dan backend terisolasi. Migration V1.1 belum diterapkan, Edge Function belum di-deploy, dan kerangka resmi masih berstatus draft; menghubungkan preview ke backend produksi sekarang tidak aman dan tidak akan dilakukan.
- PR #11 tetap draft, tidak digabung, dan tidak ada deployment.
