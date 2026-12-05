# PANDU TKA V1.1 — Seed Kerangka Resmi dan Usulan Pemetaan Batch 01

Tanggal: 5 Desember 2026  
Status: **data awal tersimpan; seluruh pemetaan masih usulan dan belum disetujui**

## 1. Sumber acuan resmi

- Portal kerangka SD/MI dan mata pelajaran: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/
- Portal kerangka SMP/MTs dan mata pelajaran: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/
- Portal kerangka SMA/MA/SMK/MAK: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/
- Portal unduhan dan regulasi: https://pusmendik.kemendikdasmen.go.id/tka/unduhan/
- Buletin Asesmen Vol. 27 Edisi 2 Tahun 2025 memuat tabel kompetensi/subkompetensi Bahasa Indonesia SD/SMP dan matriks Matematika SMP.

Sumber resmi yang diperiksa pada sesi ini menegaskan:
- SD Matematika memiliki elemen Bilangan, Geometri dan Pengukuran, Data.
- SMP Matematika memiliki elemen Bilangan, Aljabar, Geometri dan Pengukuran, Data dan Peluang.
- Bahasa Indonesia SD/SMP menggunakan tiga kompetensi membaca: Pemahaman Tekstual, Pemahaman Inferensial, Evaluasi dan Apresiasi.
- Bahasa Inggris SMA/SMK wajib mengukur membaca pada tiga kompetensi tersebut; teks mengakomodasi kompleksitas CEFR A2 dan B1.

## 2. Versi kerangka yang dibuat

Enam versi kerangka dibuat dengan status `draft`:
1. SD — Bahasa Indonesia
2. SD — Matematika
3. SMP — Bahasa Indonesia
4. SMP — Matematika
5. SMA — Bahasa Inggris
6. SMK — Bahasa Inggris

SMA dan SMK dipisahkan pada kamus resmi. Namun, bank soal lama Bahasa Inggris masih berlabel `SMA/SMK`, sehingga 45 butir tersebut belum dipetakan ke salah satu jenjang.

## 3. Node kerangka yang tersimpan

Total 79 node:
- Bahasa Indonesia SD: 3 kompetensi dan 10 subkompetensi.
- Bahasa Indonesia SMP: 3 kompetensi dan 11 subkompetensi sesuai matriks resmi SMP (dikoreksi setelah pemeriksaan langsung halaman kerangka SMP).
- Matematika SD: 3 elemen dan 4 subelemen.
- Matematika SMP: 4 elemen, 10 subelemen, dan 3 level kognitif (deskripsi proses berpikir).
- Bahasa Inggris SMA: 3 kompetensi tingkat atas.
- Bahasa Inggris SMK: 3 kompetensi tingkat atas.

Kamus Bahasa Inggris sudah dilengkapi 11 subkompetensi resmi pada masing-masing versi SMA dan SMK. Kerangka SMA/SMK Bahasa Indonesia dan Matematika belum dibuat karena belum menjadi cakupan bank soal aktif yang diaudit. Seluruh versi tetap `draft`; belum boleh digunakan sebagai acuan final diagnosis.

## 4. Batch usulan pemetaan pertama

Total 349 soal unik memiliki usulan pemetaan (394 record pemetaan karena Bahasa Inggris dipetakan ke versi SMA dan SMK); seluruhnya berstatus `proposed`:
| Kelompok | Total soal | Ada usulan | Belum dipetakan |
|---|---:|---:|---:|
| SD Bahasa Indonesia | 89 | 89 | 0 |
| SD Matematika | 90 | 90 | 0 |
| SEMUA Bahasa Indonesia | 4 | 2 | 2 |
| SEMUA Matematika | 35 | 0 | 35 |
| SMP Bahasa Indonesia | 67 | 67 | 0 |
| SMP Matematika | 60 | 56 | 4 |
| SMA/SMK Bahasa Inggris | 45 | 45 | 0 |
| **Total** | **390** | **349** | **41** |

### Cara membaca status usulan

- 90 soal SD Matematika: seluruhnya memiliki usulan; 77 diarahkan ke subelemen resmi (Bilangan Rasional, Penyajian dan Penggunaan Data, Objek Geometri, Pengukuran), sedangkan 13 tetap pada elemen karena label/indikator terlalu generik. Label lama `Data dan Ketidakpastian` diarahkan sementara ke elemen resmi `Data`; satu label `Aljabar & Perbandingan` diarahkan sementara ke `Bilangan` karena indikator menyebut rasio.
- 56 soal SMP Matematika: 38 usulan masih pada tingkat elemen dari label lama Bilangan, Geometri dan Pengukuran, dan Data dan Ketidakpastian; 18 butir berlabel gabungan `Aljabar & Perbandingan` sudah ditelaah dan diusulkan ke subelemen resmi (Bilangan Real, Bentuk Aljabar, Fungsi, Barisan dan Deret). Empat butir masih ditahan: tiga diagram alur donor darah dan satu peta koordinat yang perlu pemeriksaan visual/konsep.
- 67 soal SMP Bahasa Indonesia: seluruh butir sudah memiliki usulan subkompetensi resmi setelah telaah manual #03–#06. Tujuh usulan memiliki confidence di bawah 0,60, terutama butir yang memerlukan pemeriksaan gambar/puisi atau pemeriksaan ulang relevansi evaluatif.
- 89 soal SD Bahasa Indonesia: seluruhnya sudah memiliki usulan subkompetensi setelah telaah manual #07–#09. Label lama Teks Fiksi/Teks Informasi/Teks Sastra diperlakukan sebagai kategori teks, bukan elemen resmi.
- Soal berlabel `SEMUA`: dua butir Bahasa Indonesia memiliki usulan SD karena stimulus menyebut SD/SD Negeri secara eksplisit; dua baris BI lain (termasuk satu duplikat tidak aktif) masih ditahan. Seluruh 35 soal Matematika SEMUA masih ditahan sampai cakupan SD/SMP dan kesesuaian tingkat kesulitan dipastikan.
- 45 soal Bahasa Inggris SMA/SMK memiliki usulan untuk kedua versi jenjang (90 record), karena Perkaban 45/2025 berlaku untuk SMA/MA dan SMK/MAK. Tiga kandidat unik masih berada di tingkat kompetensi umum karena subkompetensi yang tepat belum jelas.

## 5. Pengamanan dan dampak

- Tidak ada kolom, kunci jawaban, pembahasan, atau teks pada `question_bank` yang diubah.
- Tidak ada data hasil ujian, drill, siswa, atau sekolah yang diubah.
- Tidak ada pemetaan yang berstatus `approved`.
- Tidak ada versi kerangka yang berstatus `verified`.
- Tidak ada akses klien baru yang diberikan ke tabel V1.1.
- Tidak ada perubahan Edge Function `panduin-api`.
- Tidak ada merge ke `main` atau deployment.

## 6. Langkah audit berikutnya

1. Tinjau tiga kandidat Bahasa Inggris yang masih berada di tingkat kompetensi umum, lalu validasi tingkat kesulitan dan kualitas stimulus.
2. Telaah 13 soal SD Matematika yang masih pada tingkat elemen dan validasi 77 usulan subelemen, indikator, proses berpikir, stimulus, kunci, serta pembahasan.
3. Telaah 4 soal SMP Matematika yang masih belum dipetakan, khususnya diagram alur donor darah dan peta koordinat.
4. Lakukan review mutu final terhadap 67 usulan SMP Bahasa Indonesia, terutama tujuh yang confidence-nya di bawah 0,60.
5. Lakukan review mutu final terhadap 89 usulan SD Bahasa Indonesia, khususnya label `Teks Sastra` yang bukan elemen resmi tersendiri.
6. Audit 37 soal `SEMUA` yang masih belum memiliki pemetaan; jangan otomatis menganggap semuanya cocok untuk semua jenjang.
7. Validasi apakah 45 soal Bahasa Inggris legacy benar-benar sesuai untuk SMA maupun SMK; Perkaban 45/2025 memberi kerangka bersama untuk kedua jenjang.
8. Setelah review manual, ubah status ke `in_review` lalu `approved` hanya dengan alasan dan catatan reviewer yang dapat ditelusuri.

**Peringatan:** 394 record pemetaan di database mewakili 349 soal unik. Semuanya hanya usulan awal, bukan pernyataan bahwa soal telah sesuai atau telah disahkan sebagai soal TKA resmi. PANDU TKA tetap merupakan bank soal internal yang menggunakan kerangka publik sebagai acuan.
