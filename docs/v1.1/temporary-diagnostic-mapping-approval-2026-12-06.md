# Persetujuan sementara mapping diagnosis V1.1 — 6 Desember 2026

## Keputusan
Atas instruksi eksplisit pemilik proyek, persetujuan sementara diberikan untuk mapping primary yang:
- soal aktif dan berada pada jenjang SD/SMP;
- mata pelajaran Bahasa Indonesia atau Matematika;
- release gate `content_pass`;
- framework berstatus `verified` dan jenjang/mapel-nya cocok;
- node kompetensi merupakan leaf `subkompetensi` atau `subelemen`;
- memiliki catatan review yang sudah tersimpan.

Persetujuan ini khusus untuk membuka jalur diagnosis V1.1. Persetujuan bukan publikasi otomatis, bukan promosi soal Premium ke bank bersama, dan tidak mengubah isi, opsi, kunci, status aktif, maupun riwayat murid.

## Hasil operasi
- **228 mapping primary** berhasil diubah dari `proposed` menjadi `approved`.
- Seluruh 228 perubahan tercatat pada `tka_mapping_review_events` sebagai keputusan Admin.
- Predicate database `tka_v1_1_question_is_releasable` kini mengembalikan **228 soal releasable**.
- Distribusi mapping disetujui:
  - SD Bahasa Indonesia: 85
  - SD Matematika: 71
  - SMP Bahasa Indonesia: 37
  - SMP Matematika: 35

## Pengecualian yang tetap berlaku
- 57 `hold_visual`, 10 `hold_source`, dan 4 `hold_safety` tetap ditahan.
- Dari soal `content_pass`, 3 mapping menuju node tingkat `elemen`, bukan leaf kompetensi; tidak disetujui untuk diagnosis per kompetensi.
- 2 mapping yang sebelumnya `rejected` tetap ditolak.
- Mapping lain yang tidak memenuhi predicate tetap `proposed`; tidak ada persetujuan massal di luar daftar eligible.

## Integritas dan batas
- Operasi hanya memperbarui status mapping, identitas reviewer Admin, catatan keputusan, dan timestamp.
- Tidak ada perubahan pada tabel bank soal, kunci jawaban, respons/riwayat murid, RPC V1, generator, atau deployment.
- Generator tetap disabled.
- PR #11 tetap Draft dan belum merge.
- Persetujuan mapping saja **belum mengaktifkan ujian diagnosis murid**. Jalur autentikasi sesi murid, API paket/submit yang server-authoritative, persistensi diagnosis V1.1, laporan berjenjang, serta E2E masih harus dibangun dan diuji.
- Migrasi baru tidak diterapkan ke project Supabase bersama. Daftar branch Supabase saat audit kosong.

## Verifikasi pasca-operasi
- Mapping primary: 228 `approved`, 164 `proposed`, 2 `rejected`.
- Event review baru: 228 dengan reviewer Admin.
- Database release predicate: 228 releasable.
- Gate konten: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`.

## Langkah teknis berikutnya
1. Implementasikan endpoint V1.1 terpisah yang memvalidasi token dari `student_login_and_profile` melalui `student_auth_sessions`.
2. Bentuk paket ujian hanya dari predicate release V1.1 dan snapshot server-side; jangan memanggil RPC V1 untuk submit.
3. Validasi jawaban di server, hitung diagnosis menggunakan ID node kanonis, dan simpan ke tabel V1.1 terisolasi.
4. Bangun laporan murid, guru, kepala sekolah, dan Pengawas sesuai cakupan akses.
5. Jalankan unit, SQL security, integration, browser E2E, serta regresi V1 sebelum feature flag diagnosis diaktifkan.
