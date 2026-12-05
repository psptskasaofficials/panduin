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

- CI untuk perubahan API/UI sedang menunggu GitHub Actions pada saat audit ditulis.
- Hasil build/lint/Deno type-check wajib diperiksa sebelum status implementasi dinaikkan.
- PR #11 tetap draft, tidak digabung, dan tidak ada deployment.
