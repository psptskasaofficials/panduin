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

Kamus Bahasa Inggris masih belum memuat seluruh subkompetensi resmi. Kamus SMA/SMK juga belum lengkap untuk Bahasa Indonesia dan Matematika. Seluruh versi tetap `draft`; belum boleh digunakan sebagai acuan final diagnosis.

## 4. Batch usulan pemetaan pertama

Total 347 soal unik memiliki usulan pemetaan (392 record pemetaan karena Bahasa Inggris dipetakan ke versi SMA dan SMK); seluruhnya berstatus `proposed`:
| Kelompok | Total soal | Ada usulan | Belum dipetakan |
|---|---:|---:|---:|
| SD Bahasa Indonesia | 89 | 89 | 0 |
| SD Matematika | 90 | 90 | 0 |
| SEMUA Bahasa Indonesia | 4 | 0 | 4 |
| SEMUA Matematika | 35 | 0 | 35 |
| SMP Bahasa Indonesia | 67 | 67 | 0 |
| SMP Matematika | 60 | 56 | 4 |
| SMA/SMK Bahasa Inggris | 45 | 45 | 0 |
| **Total** | **390** | **347** | **43** |

### Cara membaca status usulan

- 90 soal SD Matematika: usulan tingkat elemen berdasarkan label lama. Label `Data dan Ketidakpastian` diarahkan sementara ke elemen resmi `Data`; satu label `Aljabar & Perbandingan` diarahkan sementara ke `Bilangan` karena indikator lama menyebut rasio. Seluruhnya tetap harus diperiksa isi butir dan subelemennya.
- 38 soal SMP Matematika: usulan tingkat elemen untuk label lama Bilangan, Geometri dan Pengukuran, dan Data dan Ketidakpastian. Sebanyak 18 dari 22 butir berlabel gabungan `Aljabar & Perbandingan` sudah ditelaah dan diusulkan ke subelemen resmi (Bilangan Real, Bentuk Aljabar, Fungsi, Barisan dan Deret). Empat butir masih ditahan: tiga butir diagram alur donor darah dan satu butir peta koordinat yang perlu pemeriksaan visual/konsep.
- 67 soal SMP Bahasa Indonesia: seluruh butir sudah memiliki usulan subkompetensi resmi setelah telaah manual #03–#06. Tujuh usulan memiliki confidence di bawah 0,60, terutama butir yang memerlukan pemeriksaan gambar/puisi atau pemeriksaan ulang relevansi evaluatif.
- 89 soal SD Bahasa Indonesia belum dipetakan karena label teks fiksi/informasi/sastra bukan bukti kompetensi yang diukur oleh masing-masing butir.
- 39 soal berlabel `SEMUA` belum dipetakan karena jenjang harus dibuktikan dari isi, tuntutan kognitif, dan konteks.
- 45 soal Bahasa Inggris SMA/SMK memiliki usulan untuk kedua versi jenjang, karena Perkaban 45/2025 berlaku untuk SMA/MA dan SMK/MAK. Tiga kandidat per versi masih berada di tingkat kompetensi umum karena subkompetensi yang tepat belum jelas.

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
2. Telaah 90 soal SD Matematika untuk memastikan subelemen, indikator, proses berpikir, stimulus, kunci, dan pembahasan.
3. Telaah 4 soal SMP Matematika yang masih belum dipetakan, khususnya diagram alur donor darah dan peta koordinat.
4. Telaah 47 soal SMP Bahasa Indonesia yang belum masuk sampel manual.
5. Telaah 89 soal SD Bahasa Indonesia, khususnya label `Teks Sastra` yang bukan elemen resmi tersendiri.
6. Audit 39 soal `SEMUA` untuk menentukan kelayakan jenjang; jangan otomatis mengaktifkan untuk semua jenjang.
7. Validasi apakah 45 soal Bahasa Inggris legacy benar-benar sesuai untuk SMA maupun SMK; Perkaban 45/2025 memberi kerangka bersama untuk kedua jenjang.
8. Setelah review manual, ubah status ke `in_review` lalu `approved` hanya dengan alasan dan catatan reviewer yang dapat ditelusuri.

**Peringatan:** 148 record di database adalah usulan awal, bukan pernyataan bahwa soal telah sesuai atau telah disahkan sebagai soal TKA resmi. PANDU TKA tetap merupakan bank soal internal yang menggunakan kerangka publik sebagai acuan.
