# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 05

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif SD Bahasa Indonesia berikutnya setelah batch 01–04.

## Hasil per butir

| Question ID | Hasil | Temuan dan tindak lanjut |
|---|---|---|
| `638bca0a-cd47-48ec-bbea-e0ed832853cd` | Revised — key corrected | Teks menyatakan pembukaan resmi pukul 09.00 oleh Bupati Kulon Progo. Pernyataan ketiga sebelumnya salah ditandai Tidak Sesuai; dikoreksi menjadi Sesuai. Kunci sekarang [true, false, true]. Penjelasan dirinci untuk ketiga pernyataan. |
| `7ae4a4f7-7267-41bc-8fa9-cae6d17c6792` | Pass | Amanat puisi mendukung penghargaan terhadap jasa guru dan pengakuan bahwa guru sabar/bijaksana; ajakan belajar tanpa henti tidak dinyatakan sebagai amanat. |
| `7d65e73e-aa18-408f-98e3-e121e29c72cc` | Revised | Stimulus diperjelas bahwa Desi kecewa karena gagal menjadi juara, tetapi tetap bangga atas perjuangannya. Opsi dan pembahasan diselaraskan agar dua respons emosional tersebut punya bukti eksplisit. |
| `95835c2d-743f-45fe-bee3-7c1b16c5b554` | Revised | “Banting tulang” dan “mandi keringat” sama-sama dapat menggambarkan kerja keras, sehingga ada dua jawaban yang mungkin. Opsi D diganti menjadi “Angkat tangan” agar hanya “Banting tulang” yang sesuai. Pembahasan diperjelas. |
| `beb88194-0f96-453f-9566-554ec34f24d2` | Revised | Pernyataan ketiga sebelumnya terlalu kuat (“setiap pagi saat ombak tinggi...”). Diubah menjadi “tetap berusaha mencari ikan meskipun ombak tinggi dan angin kencang sering menghadang”, sesuai bukti stimulus. Kunci tetap [false, true, true]. |
| `f1ef44c9-79d4-4546-acad-d2fa02a097cf` | Pass | Makna ungkapan “penyejukku dikala matahari menyengat” didukung dua pernyataan: guru menenangkan dan membantu murid saat kesulitan. |
| `4545f7a6-a2b6-420c-a65c-cf4acfe99551` | Pass | Drama menyebut ibu membantu mengambil topi dan Hani mengucapkan terima kasih; kunci [true, false, true] konsisten. |
| `6a207f46-197c-469e-9d10-d4dba0f34608` | Revised | Kategori “Fakta/Tidak Fakta” kurang tepat untuk menilai pernyataan dalam cerita fiksi. Prompt diubah menjadi “Sesuai/Tidak Sesuai dengan isi cerita” dan pembahasan disesuaikan. |
| `9662e4b2-1b84-4df7-a3c1-4601aabaf7d5` | Pass | Kalimat utama adalah kekhawatiran Ghefira terhadap keselamatan kucing; kalimat lain menjelaskan alasan dan tindakan pencarian. |
| `a65c2ac8-dbcc-4894-b84c-a9f5a41b20f7` | Pass | Kalimat yang sesuai dengan larangan ibu untuk tidak keluar saat hujan adalah bermain di dalam rumah. |
| `c5d1d80b-ebf8-4ac4-ad90-9a90fd6c059e` | Pass | Susi menunjukkan kepedulian dan ketanggapan dengan segera membantu mengejar topi Hani; bukan acuh. |
| `c89674a3-31b0-431e-af2b-341c565dfde0` | Revised mapping | Butir meminta penerapan pesan untuk mengingatkan saudara/teman agar menghindari bahaya dalam kehidupan sehari-hari. Kandidat dipindahkan dari `BI_TXT_04` ke `BI_EVA_01`; status tetap `proposed`, disertai alasan dan bukti. |

## Perubahan Supabase yang diverifikasi

- `638bca0a-cd47-48ec-bbea-e0ed832853cd`: kunci pernyataan ketiga dibetulkan menjadi benar dan pembahasan diperinci.
- `7d65e73e-aa18-408f-98e3-e121e29c72cc`: stimulus, opsi, dan pembahasan diperjelas untuk respons emosional Desi.
- `95835c2d-743f-45fe-bee3-7c1b16c5b554`: distraktor sinonim “Mandi keringat” diganti “Angkat tangan”.
- `beb88194-0f96-453f-9566-554ec34f24d2`: pernyataan ringkasan diperjelas agar tidak melebih-lebihkan frekuensi cuaca buruk.
- `6a207f46-197c-469e-9d10-d4dba0f34608`: label pertanyaan diubah dari fakta ke kesesuaian isi cerita; penjelasan diselaraskan.
- `c89674a3-31b0-431e-af2b-341c565dfde0`: kandidat mapping diubah ke node SD BI `BI_EVA_01` pada framework version yang sama. Tetap `proposed`.

Semua perubahan dibaca ulang dari database.

## Ringkasan batch

- 6 pass
- 6 revise
- 0 hold
- 0 mapping approved
- 0 soal dihapus atau dinonaktifkan

Tidak ada riwayat jawaban siswa yang diubah.
