# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 04

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif SD Bahasa Indonesia setelah batch 01–03.

## Hasil per butir

| Question ID | Hasil | Temuan dan tindak lanjut |
|---|---|---|
| `8afd2cc6-c64f-4b3a-b850-fed93e71e4a1` | Pass | Teks menyebut pengelolaan dan daur ulang sampah; hasil yang diharapkan adalah kota bersih. Kandidat BI_INF_01 sesuai. |
| `e6bd6892-50d4-435b-afcd-244764f9d7dc` | Pass | Sikap yang tepat saat menginginkan barang baru adalah mempertimbangkan kebutuhan dan kemampuan orang tua; kunci [0,2] konsisten. |
| `f468ed27-349a-47ea-afaa-2ed8bdf7a449` | Revised | Opsi A sebelumnya hampir sinonim dengan D sehingga soal pilihan tunggal ambigu. Opsi A dan B diperjelas sebagai distraktor yang berbeda; pembahasan diperbarui. Kunci D dipertahankan. |
| `78e40c60-e88a-4a85-bc5e-688e5356adf2` | Pass | Perubahan sikap Arul didukung kalimat akhir: ia mengangguk saat diajak belajar bersama. |
| `797efc51-2b61-4dba-842b-b7c8abe82174` | Pass | Belajar kelompok dan bertanya kepada guru merupakan tindakan tepat; hanya mengandalkan keyakinan diri tanpa belajar tidak tepat. |
| `a1f10a43-1616-44b9-8399-385e2bb97745` | Pass | Kamal berubah dari malas menjadi rajin melaut setelah teguran dan pengalaman bersama Yunus. |
| `7496e1c3-a485-4b79-9d79-e6080be62f63` | Pass | Hobi menggambar Lianne dinyatakan secara eksplisit pada kalimat pembuka. |
| `8b52e7e7-9127-40eb-badc-9154007737e3` | Pass | Watak pantang menyerah didukung tindakan Lianne yang terus melatih bakat menggambar hingga menang lomba. |
| `b3364ab1-9325-4a37-853d-ecebf633709e` | Pass | Respons empatik yang sesuai adalah sedih dan kecewa karena dibandingkan; bukan marah kepada teman yang memiliki kelebihan. |
| `420ad484-9b91-4f3c-8a2f-ead5142a5627` | Revised | Salah ketik “Ananda Worro” pada opsi diperbaiki menjadi “Ananda Woro”. Kunci [true,false,true] tetap. |
| `48090690-de3f-4ab9-8120-0da8de71685e` | Revised mapping | Butir menguji arti kosakata “hampa”, bukan makna ungkapan tetap. Kandidat mapping dipindahkan dari `BI_INF_03` ke `BI_TXT_01`; status tetap `proposed`, dengan alasan dan bukti dicatat. |
| `5ffa6caf-8d44-445a-9d9e-6bf15dde4d2f` | Pass | Nilai berbagi dan membantu orang yang membutuhkan didukung alur kepala desa yang akhirnya mendermakan sebagian hartanya. Pernyataan tentang memberikan semua harta tanpa kesulitan tidak didukung. |

## Perubahan Supabase yang diverifikasi

1. `f468ed27-349a-47ea-afaa-2ed8bdf7a449`: opsi A/B dan pembahasan diperbaiki untuk menghilangkan dua jawaban yang terlalu mirip.
2. `420ad484-9b91-4f3c-8a2f-ead5142a5627`: ejaan nama Woro diperbaiki pada opsi.
3. `48090690-de3f-4ab9-8120-0da8de71685e`: mapping kandidat diperbarui ke node SD Bahasa Indonesia `BI_TXT_01` yang sesuai dengan framework version yang sama. Status tetap `proposed`; tidak ada approval.

Semua perubahan dibaca ulang dari database.

## Ringkasan batch

- 9 pass
- 3 revise
- 0 hold
- 0 mapping approved
- 0 soal dihapus atau dinonaktifkan

Tidak ada riwayat jawaban siswa yang diubah.
