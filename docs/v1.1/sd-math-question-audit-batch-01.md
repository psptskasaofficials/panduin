# PANDU TKA V1.1 — Audit Matematika SD Batch 01

Tanggal: 6 Desember 2026  
Cakupan: 12 butir Matematika SD pertama yang belum memiliki laporan item-level terstruktur. Audit ini membaca ulang data aktif Supabase, stimulus yang tersimpan, opsi, kunci, hint, dan pembahasan.

## Hasil per butir

| Question ID | Status gate | Hasil pemeriksaan |
|---|---|---|
| `00f8faae-a6e1-48fd-962c-c7f8bfd31a2c` | `content_pass` | Piktogram tersimpan sebagai SVG data URI. Skala 1 ikon = 2 buku; Rina 10, Dika 8, Siti 6. Kunci [Benar, Benar, Salah] konsisten. |
| `01a81d11-247f-4c76-81e6-b9585b9a5cb9` | `content_pass` | Selisih 30 April ke 14 Juni adalah 45 hari; setara 6 minggu 3 hari. Kunci [Benar, Benar, Salah] konsisten. |
| `10b19373-17a6-4a5a-a156-f852a689e661` | `revised_pending_recheck` | Diagram SVG tersedia dan menunjukkan lajur 24 m × 4 m dengan 3 mobil. Perhitungan 24 ÷ 2 = 12 ruang, lalu 1 mobil keluar sehingga 10 ruang tersisa, sesuai maksud yang tampak. Namun stem menyebut “lebar jalan tiap 1 mobil” sementara operasi menggunakan panjang lajur. Redaksi perlu menjelaskan dimensi yang dihitung dan peran ukuran 4 m agar tidak ambigu. |
| `1826a3d6-d814-402d-86a0-911d50b93b26` | `content_pass` | KPK(2,3,4) = 12 minggu. Opsi dan kunci indeks 2 sesuai. |
| `019a8c57-4deb-4491-b732-5aa5cb0ac469` | `revised_pending_recheck` | Ada typo “trapezium” dan pernyataan (1) “memiliki sepasang sudut sama besar” ambigu karena trapesium sama kaki memiliki dua pasang sudut alas yang sama besar. Opsi B dan C berpotensi sama-sama benar. Usulan revisi: ubah pernyataan (1) menjadi “memiliki tepat satu pasang sudut sama besar” (salah), benahi ejaan, lalu uji ulang keunikan kunci C. |
| `0317891e-97a4-4781-9da8-9eccf78a562a` | `hold_visual` | Kunci memerlukan verifikasi gambar untuk dimensi sisi luar/dalam dan ukuran rubik. Satu pernyataan juga memakai satuan luas untuk volume; jangan sertifikasi sebelum gambar dan seluruh hitungan diverifikasi. |
| `10a596b8-c35f-442b-a37f-70fe12c993b5` | `content_pass` | Mina Sejahtera 18.785; Mina Mulia 26.747; Mina Makmur 20.649; total 66.181. Kunci C sesuai. |
| `13f9aace-e7e8-4c4c-8015-a0c0d2130b5f` | `content_pass` | Pembagian sama banyak memakai FPB(60,84,48)=12. Isi per paket 5, 7, dan 4; kunci [Benar, Benar, Salah] sesuai. |
| `19874b53-4db8-4adb-8650-021dd7408716` | `hold_visual` | Harga dan diskon berada pada gambar eksternal; belum ada salinan tabel harga yang bisa diverifikasi secara independen dari stimulus teks. Tahan sampai gambar terbaca dan semua angka dicocokkan. |
| `0f24f69e-a274-4c2b-aa92-282564382d20` | `hold_visual` | Nilai sudut pada pembahasan bergantung pada diagram eksternal. Tahan sampai diagram sudut dan labelnya diperiksa langsung. |
| `0d1dd7a2-a745-4d96-9389-ed0a492cf95a` | `content_pass` | Stimulus memuat 24 nilai lengkap. Frekuensi terhitung: 70=3, 75=3, 80=4, 85=7, 90=3, 95=2, 100=2. Opsi C dan kunci indeks 2 tepat. Status hold lama dicabut berdasarkan verifikasi ulang data lengkap. |
| `15d3cac6-5839-4628-b8c1-f42ea03d66f3` | `hold_visual` | Jumlah kardus dan tinggi susunan bergantung pada dua gambar eksternal. Stimulus teks tidak cukup untuk menghitung susunan; tahan sampai kedua gambar tersedia dan terbaca. |

## Rekap batch

- `content_pass`: 6
- `revised_pending_recheck`: 2
- `hold_visual`: 4
- Total: 12

## Catatan

- Status `content_pass` hanya menyatakan bahwa stimulus, tuntutan, opsi, dan kunci dapat diverifikasi dari data yang tersedia.
- Status `revised_pending_recheck` berarti ada revisi redaksi/kejelasan yang harus selesai dan diperiksa ulang sebelum lulus.
- Butir `hold_visual` tidak dihapus atau dinonaktifkan; kunci belum disertifikasi.
- Tidak ada mapping yang disetujui dan tidak ada riwayat siswa yang diubah.
- Generator V1.1 tetap nonaktif.
