# Temuan Uji Fungsional PANDU TKA — 26 Desember 2026

## Verifikasi ulang dan diagnosis

- Login murid, Materi Fokus, Drill Matematika, dan Drill Bahasa Indonesia berhasil pada pengujian dengan jawaban terpilih.
- Latihan Mandiri gagal karena UI memanggil RPC legacy `student_get_practice_schedules(p_npsn, p_student_nisn)`, sedangkan Production hanya memberi EXECUTE ke `postgres` dan `service_role`. Hak akses `anon` dan `authenticated` memang tidak diberikan.
- Production sudah memiliki RPC versi aman berbasis token sesi: `student_get_practice_schedules_secure`, `student_start_practice_questions_secure`, dan `student_submit_practice_attempt_secure`. UI belum menggunakannya.
- RPC Drill saat ini sudah menghitung jumlah key JSONB dengan `jsonb_object_keys` dan menormalkan hasil penilaian menjadi boolean. Namun payload kosong/null masih perlu ditolak sebagai validasi aplikasi, bukan dicatat sebagai jawaban salah.

## Perbaikan yang disiapkan

1. Ubah Latihan Mandiri agar seluruh alur daftar jadwal, mulai paket, dan kirim jawaban menggunakan RPC secure berbasis `studentSessionToken` dan token sesi latihan.
2. Gunakan skor hasil verifikasi server sebagai sumber nilai; jangan menghitung nilai final di browser.
3. Nonaktifkan tombol penyelesaian Latihan Mandiri sampai semua jawaban terisi.
4. Tambahkan guard UI Drill untuk PG tunggal, PGK MCMA, dan PGK kategori.
5. Tambahkan validasi backend RPC Drill agar payload null/kosong/salah format menghasilkan respons aplikasi terkontrol dan tidak membuat log.

## Batas verifikasi

Perubahan kode perlu melewati CI dan uji browser. Migrasi backend belum diterapkan ke Production dan aplikasi Production belum di-deploy. Tidak ada data murid yang diubah atau dihapus dalam pemeriksaan ini.
