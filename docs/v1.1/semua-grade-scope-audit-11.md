# Audit Cakupan Jenjang untuk Soal Legacy Berlabel SEMUA — Batch 11

Tanggal: 5 Desember 2026  
Status: **2 butir BI memiliki usulan SD; 37 butir SEMUA lainnya masih ditahan untuk audit cakupan jenjang.**

## 1. Temuan Bahasa Indonesia (4 baris)

| ID awal | Status | Temuan |
|---|---|---|
| `13c4e7cc` | Usulan SD | Stimulus secara eksplisit menyebut siswa kelas VI SD; dipetakan ke BI SD → Pemahaman Tekstual → informasi tersurat. |
| `22089257` | Usulan SD | Stimulus tabel menyebut jadwal literasi SD Negeri; dipetakan sementara ke BI SD → informasi tersurat. |
| `81657f6a` | Ditahan | Duplikat tidak aktif dari `22089257`; subelemen legacy salah menunjuk materi pecahan, padahal mapel Bahasa Indonesia. Tidak diubah. |
| `fea5d9c5` | Ditahan | Stimulus membahas konservasi penyu sebagai teks informasi, tetapi label legacy menyebut Teks Fiksi dan jenjang tidak eksplisit. |

Dua usulan SD di atas tetap berstatus `proposed`; label `jenjang=SEMUA` pada tabel lama tidak diubah.

## 2. Temuan Matematika (35 baris)

- 35 baris, 33 aktif dan 2 tidak aktif.
- Dua pasangan duplikat teridentifikasi:
  - `8f821986` dan `dfe0cedc`: soal yang sama tentang pilihan paket paling hemat; baris kedua tidak aktif dan label elemennya berbeda.
  - `a2c4a0cc` dan `dddd4ba5`: soal yang sama tentang rata-rata hasil tangkapan ikan; baris kedua tidak aktif dan subelemen legacy-nya berbeda.
- `01fa01f4` menilai keluaran diagram alur algoritma; perlu dipastikan apakah termasuk ruang lingkup TKA Matematika atau latihan berpikir komputasional umum.
- Soal lain mencakup pecahan, rasio, KPK, operasi hitung, interpretasi diagram, rata-rata, luas/keliling, volume, sudut, waktu, dan pengukuran. Materi tersebut dapat beririsan antara SD dan SMP, tetapi tidak semua tingkat kesulitan cocok untuk kedua jenjang.
- Karena tag `SEMUA` membuat soal dapat muncul lintas jenjang, pemetaan ke kerangka SD atau SMP tanpa pemeriksaan tingkat kesulitan dapat menghasilkan diagnosis yang salah. Seluruh 35 baris sengaja belum dipetakan.

## 3. Kebijakan sementara

1. Jangan menganggap label SEMUA sebagai bukti bahwa soal cocok untuk semua jenjang.
2. Jangan mengubah jenjang lama, status aktif, kunci, atau pembahasan selama audit ini.
3. Tetapkan cakupan jenjang per butir berdasarkan stimulus, tuntutan kognitif, konsep prasyarat, dan tingkat kesulitan.
4. Untuk soal yang layak lintas jenjang, buat usulan terpisah ke versi kerangka SD dan SMP hanya jika keduanya memang sesuai.
5. Untuk duplikat tidak aktif, pertahankan catatan dan jangan membuat pemetaan ganda.
6. Setelah review, gunakan proses persetujuan dengan reviewer_ref dan review_note.

## 4. Status keseluruhan

- 2 dari 4 soal Bahasa Indonesia SEMUA memiliki usulan SD.
- 2 soal Bahasa Indonesia masih ditahan (termasuk satu duplikat tidak aktif).
- 35 soal Matematika SEMUA masih ditahan.
- Tidak ada data legacy yang diubah.
