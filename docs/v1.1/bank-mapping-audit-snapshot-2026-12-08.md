# Snapshot audit bank soal dan mapping V1.1 — 8 Desember 2026

## Tujuan dan batas audit

Audit ini mencatat snapshot read-only dari Supabase V1.1 project `mpigeujogzqahwtwojiu` pada 8 Desember 2026. Query hanya membaca metadata, jumlah, status, dan sebagian cuplikan teks; tidak ada perubahan database, status mapping, atau status konten.

Snapshot ini bukan persetujuan mapping, bukan keputusan content review, dan bukan bukti soal siap dirilis. Semua mapping tetap `proposed`.

## 1. Ringkasan bank soal aktif

| Jenjang | Mata pelajaran | Soal aktif |
|---|---|---:|
| SD | Bahasa Indonesia | 89 |
| SD | Matematika | 88 |
| SMP | Bahasa Indonesia | 67 |
| SMP | Matematika | 60 |
| SMA/SMK | Bahasa Inggris | 45 |
| SEMUA | Bahasa Indonesia | 3 |
| SEMUA | Matematika | 33 |

Untuk jalur diagnosis SD/SMP terdapat 304 soal aktif. SMA/SMK Bahasa Inggris dan kategori `SEMUA` dicatat terpisah dan tidak dianggap siap untuk runtime diagnosis V1.1.

## 2. Mapping SD/SMP

| Jenjang/mapel | Soal aktif | Punya primary mapping | Mapping ke node leaf | Mapping ke node parent | Belum punya mapping |
|---|---:|---:|---:|---:|---:|
| SD — Bahasa Indonesia | 89 | 89 | 89 | 0 | 0 |
| SD — Matematika | 88 | 88 | 83 | 5 | 0 |
| SMP — Bahasa Indonesia | 67 | 67 | 67 | 0 | 0 |
| SMP — Matematika | 60 | 56 | 36 | 20 | 4 |
| **Total** | **304** | **300** | **275** | **25** | **4** |

Semua 300 primary mapping pada cakupan SD/SMP berstatus `proposed`; tidak ditemukan mapping `approved` pada snapshot. Karena itu, jumlah soal yang memenuhi syarat mapping approved untuk diagnosis saat snapshot ini adalah **nol**.

Sebanyak 25 mapping menunjuk node parent (`elemen` atau `kompetensi`), bukan node leaf (`subelemen` atau `subkompetensi`). Mapping parent harus ditinjau dan dipetakan ulang secara terverifikasi sebelum dapat dipertimbangkan untuk diagnosis. Jangan mengubahnya otomatis.

Distribusi confidence untuk 300 mapping SD/SMP:
- High: 167
- Medium: 120
- Low atau null: 13

Confidence merupakan sinyal prioritas review, bukan bukti kebenaran dan bukan pengganti persetujuan manusia.

## 3. Empat soal SMP Matematika tanpa primary mapping

| ID soal | Temuan dari metadata |
|---|---|
| `07eefea3-2a75-402a-8f5d-2014076d7eac` | Stimulus teks dan pointer gambar tersedia di database; gambar belum berhasil diverifikasi dapat diakses |
| `6338d5cc-a7e1-4170-b0c0-6eddbfeb30d2` | Stimulus teks dan pointer gambar tersedia di database; gambar belum berhasil diverifikasi dapat diakses |
| `9a04de6c-f94f-4545-9d1c-c5e48d122938` | Stimulus bertipe gambar dengan pointer URL; isi gambar belum berhasil diverifikasi dapat diakses |
| `e86b3735-cacd-4d1f-8900-cd668da3ba11` | Stimulus teks dan pointer gambar tersedia di database; gambar belum berhasil diverifikasi dapat diakses |

Database menyimpan metadata stimulus untuk keempat soal. Namun pemeriksaan URL aset dari lingkungan audit gagal, sehingga konten visual aslinya belum dapat dibaca dan diverifikasi. Tidak dibuat rekomendasi node kompetensi dari cuplikan pertanyaan saja. Keempat soal tetap tanpa mapping sampai stimulus dan bukti kompetensinya ditinjau.

## 4. Framework

Framework SD/SMP pada snapshot berstatus `verified`:
- SD Bahasa Indonesia: 13 node, 10 leaf.
- SD Matematika: 10 node, 4 leaf.
- SMP Bahasa Indonesia: 14 node, 11 leaf.
- SMP Matematika: 17 node, 10 leaf.

Walaupun framework berstatus verified, hal ini tidak mengesahkan mapping individual. Temuan 25 mapping parent tetap harus diperbaiki melalui review.

## 5. SMA/SMK Bahasa Inggris

- 45 soal aktif unik pada bank soal.
- 90 primary mapping rows, yaitu dua kandidat per soal.
- Kandidat tersebut menunjuk dua framework berbeda: SMA dan SMK; keduanya masih `draft`.
- Masing-masing framework berisi 14 node dan seluruh 14 node tidak memiliki `source_page`; tanggal dokumen sumber juga belum terisi.
- Pada total 90 mapping rows, 20 menunjuk node `kompetensi` (parent) dan 70 menunjuk `subkompetensi`.
- Semua mapping tetap `proposed`; release gate belum memiliki baris untuk kelompok SMA/SMK tersebut.
- Runtime diagnosis V1.1 saat ini tidak mendukung SMA/SMK Bahasa Inggris.

Keputusan: audit dan persiapan tetap dalam cakupan V1.1, tetapi jangan menyetujui salah satu dari dua mapping/framework per soal. Diperlukan penetapan satu framework kanonis yang memiliki provenance resmi, crosswalk yang dapat diaudit, dan rancangan mapping tunggal sebelum kandidat disiapkan untuk review manusia. Aktivasi diagnosis memerlukan pekerjaan runtime dan tes terpisah.

## 6. Status release gate

Pada snapshot:
- SD Bahasa Indonesia: 89 `pending_review`.
- SD Matematika: 88 `pending_review`.
- SMP Bahasa Indonesia: 66 `pending_review`, 1 `content_pass`.
- SMP Matematika: 59 `pending_review`, 1 `content_pass`.

Dua baris `content_pass` tidak membuat soal eligible karena seluruh mapping primary masih `proposed`. Soal pada kategori `SEMUA` dan SMA/SMK belum memiliki release-gate row pada snapshot ini.

## 7. Konsistensi field konten

Kode pembentukan payload asesmen V1.1 menggunakan `question_text`, `options_json`, dan `stimulus_content`. Pemeriksaan database menemukan delapan soal aktif dengan perbedaan isi antara field lama `pertanyaan` dan field runtime `question_text`:

- `10b19373-17a6-4a5a-a156-f852a689e661`
- `22089257-8682-415c-a2d3-4526a0442768`
- `fea5d9c5-88af-4928-8e14-8d74eb52147c`
- `2d7b137d-16a3-4dd9-ab37-9fc028bc772d`
- `a2c4a0cc-796e-409f-86dd-d03a15379ee8`
- `3c111a03-9312-4ad2-b683-b831c8b86a08`
- `4beae269-aaaf-4e07-b363-1550960d2797`
- `bebfd520-eab0-43d0-a325-7199ad5a7953`

Field runtime terisi pada seluruh soal aktif yang diperiksa, begitu pula field opsi dan kunci jawaban. Namun delapan perbedaan tersebut perlu pemeriksaan konten terhadap stimulus, opsi, dan kunci sebelum status review dapat dinaikkan. Jangan menyalin satu field ke field lain secara massal.

Tidak ditemukan field runtime `question_text` kosong, `options_json` kosong, atau kunci jawaban kosong pada kelompok aktif yang diperiksa. Pemeriksaan struktur ini tidak membuktikan kebenaran pedagogis/kunci jawaban.

## 8. Keputusan dan tindak lanjut

1. Pertahankan semua mapping dalam status `proposed`.
2. Prioritaskan review 25 mapping parent dan empat soal SMP Matematika tanpa mapping.
3. Periksa delapan perbedaan field pertanyaan dengan stimulus dan kunci aslinya.
4. Tahan seluruh SMA/SMK Bahasa Inggris sampai framework kanonis dan provenance selesai.
5. Jangan mengubah status release gate atau data hosted sebagai bagian dari audit ini.
6. Jalankan kembali snapshot setelah review manual atau perubahan terotorisasi; angka pada dokumen ini adalah snapshot bertanggal, bukan angka real-time permanen.

## 9. Batas bukti

Audit ini menggunakan query SELECT read-only pada project V1.1 dan pemeriksaan kode di branch `feat/pandu-tka-v1-1`. URL aset stimulus tidak dapat diambil dari lingkungan audit. Tidak dilakukan browser E2E, tidak ada siswa nyata yang digunakan, dan tidak ada data hosted yang diubah.
