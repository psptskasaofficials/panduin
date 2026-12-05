# PANDU TKA V1.1 — Audit Butir SMP Matematika Batch 01

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif SMP Matematika pertama dalam audit.

## Hasil per butir

| Question ID | Hasil | Temuan dan tindak lanjut |
|---|---|---|
| `62bd012b-9037-48d1-a936-4d4f9c3bde2b` | Pass | Harga awal 2 pulpen + 2 pensil = Rp40.000; potongan sesuai harga barang termurah Rp8.000; total Rp32.000. Hint dan pembahasan diperjelas. |
| `4f40a2b5-c1b3-4bd2-987e-a1b25039489f` | Pass | Harga tepat 19,6×Rp12.750 = Rp249.900. Pernyataan <Rp260.000, >Rp240.000, dan estimasi 20×Rp12.500 semuanya benar. Pembahasan diperjelas. |
| `4beae269-aaaf-4e07-b363-1550960d2797` | Pass | Nilai ketiga bilangan 1.080, 360, dan 1.260; FPB 180. Opsi C (180) dan D (90) keduanya faktor persekutuan. Pembahasan diperinci. |
| `bdadf661-fd9c-4b5a-b2ed-a6c9b092274f` | Hold — safety | Butir membahas pencampuran larutan disinfektan/pembasmi kuman. Tidak diproses atau dihitung; tahan untuk peninjauan keamanan dan jangan digunakan dalam paket latihan sampai ditinjau dengan prosedur yang aman. |
| `5b99d826-8951-4dae-93d7-99b60ce80ddc` | Revised | Notasi berat “21/4 kg” ambigu. Diperjelas menjadi “2¼ kilogram”; kunci B Rp157.500 menjadi konsisten dengan stimulus. Hint dan pembahasan diperbaiki. |
| `530aeed9-defa-49d0-ba96-37a21bb51412` | Pass | Beban kerja 12×60 = 720 orang-hari; untuk 18 pegawai waktu yang diperlukan 40 hari. Hint dan pembahasan diperjelas. |
| `9b3dc8cc-f9e4-4b2f-81c4-b33d18b611bc` | Pass | Target 900 orang-hari; realisasi 100 orang-hari dalam 10 hari pertama; sisa 800. Dengan 15 pegawai selama 50 hari hanya 750 orang-hari, sehingga tidak cukup. Kunci [true,true,false] konsisten; pembahasan diperinci. |
| `3c111a03-9312-4ad2-b683-b831c8b86a08` | Pass | Total 1.200 orang-hari; setelah 24 hari tersisa 720 orang-hari dan 24 hari efektif, sehingga perlu 30 pegawai. Kunci A dan C konsisten; stem, hint, dan pembahasan diperjelas. |
| `e86b3735-cacd-4d1f-8900-cd668da3ba11` | Hold visual | Soal urutan layanan donor darah bergantung pada diagram alur yang belum dapat diverifikasi. Tidak ada key atau mapping yang diubah. |
| `6338d5cc-a7e1-4170-b0c0-6eddbfeb30d2` | Hold visual | Pernyataan tentang waktu tunggu dan urutan pendonor bergantung pada diagram alur yang belum dapat diverifikasi. Tidak ada key atau mapping yang diubah. |
| `07eefea3-2a75-402a-8f5d-2014076d7eac` | Hold visual | Pernyataan waktu kedatangan dan tahapan pendonor bergantung pada diagram alur yang belum dapat diverifikasi. Tidak ada key atau mapping yang diubah. |
| `bebfd520-eab0-43d0-a325-7199ad5a7953` | Pass | ((x+2)(3+y)+(x+2)(1-y)=4(x+2)). Hint dan pembahasan diperjelas. |

## Perubahan Supabase yang diverifikasi

- `62bd012b-9037-48d1-a936-4d4f9c3bde2b`: hint dan pembahasan promo diperinci.
- `4f40a2b5-c1b3-4bd2-987e-a1b25039489f`: spasi stimulus dan penjelasan estimasi diperbaiki.
- `4beae269-aaaf-4e07-b363-1550960d2797`: stem dan pembahasan FPB diperjelas.
- `5b99d826-8951-4dae-93d7-99b60ce80ddc`: berat diperjelas menjadi 2¼ kg; kunci tetap B.
- `530aeed9-defa-49d0-ba96-37a21bb51412`: hint dan pembahasan beban kerja diperinci.
- `9b3dc8cc-f9e4-4b2f-81c4-b33d18b611bc`: hint dan pembahasan ketertinggalan proyek diperinci.
- `3c111a03-9312-4ad2-b683-b831c8b86a08`: stem, hint, dan pembahasan sisa waktu efektif diperjelas.
- `bebfd520-eab0-43d0-a325-7199ad5a7953`: stem, hint, dan pembahasan bentuk aljabar diperjelas.

Semua perubahan dibaca ulang dari Supabase.

## Ringkasan batch

- 7 pass
- 1 revise
- 4 hold (1 safety, 3 visual)
- 0 mapping approved
- 0 soal dihapus atau dinonaktifkan

Tidak ada riwayat jawaban siswa yang diubah.
