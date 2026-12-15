# Revisi soal Matematika SMP — batch 02
Tanggal: 6 Desember 2026

## Ringkasan
Empat soal Matematika SMP yang sebelumnya bergantung pada diagram/grafik atau stimulus visual direkonstruksi menjadi soal teks mandiri. Rekonstruksi hanya menggunakan angka, relasi, dan hasil perhitungan yang sudah tersimpan dalam petunjuk/pembahasan sumber. Tidak ada data visual yang ditebak.

Semua empat soal melewati status `revised_pending_recheck`, lalu dibaca ulang dari database. Teks, stimulus, opsi, kunci, petunjuk, pembahasan, dan kolom mirror diverifikasi. Seluruhnya lulus gate konten.

## Rincian

| Question ID | Kompetensi utama | Perbaikan | Hasil verifikasi |
|---|---|---|---|
| `10340a94-576e-4d11-82ff-d65506e4ff43` | Fungsi linear | Dua pasangan kuota-harga ditulis eksplisit: (5 GB, Rp14.000) dan (10 GB, Rp23.000). | Gradien 1.800 dan konstanta 5.000; fungsi dan opsi D benar. |
| `19e6b6ca-11db-488f-bf8a-fa1d74ec66e7` | SPLDV | Dua paket bazar ditulis eksplisit sebagai 3p+2c=58.000 dan 2p+3c=62.000. | p=10.000, c=14.000; 3p+c=44.000; opsi C benar. |
| `1c117d03-2458-4a85-9cc9-67e103b36201` | Sudut berpelurus | Diagram diganti dengan relasi dua garis berpotongan dan ukuran sudut yang dinyatakan lengkap. | 72+(4x+12)=180, x=24°; opsi B benar. |
| `2ee6a63d-ff04-4d0f-a6b2-768993268994` | Model biaya/fungsi | Tarif tetap, tarif per m³, dan total tagihan ditulis eksplisit. | Pemakaian 60 m³; biaya variabel Rp120.000; butir Benar/Salah [Benar, Benar, Salah]. |

## Batasan dan status
- Ini adalah revisi konten, bukan persetujuan pemetaan kompetensi.
- Mapping primary untuk empat soal tetap berstatus `proposed` dan belum direview; tidak ada mapping yang di-auto-approve.
- Tidak ada soal yang dihapus atau dinonaktifkan.
- Tidak ada perubahan pada jawaban siswa, riwayat pengerjaan, RPC V1, atau status generator.
- Generator tetap disabled; PR #11 tetap Draft dan belum merge; tidak ada deployment production.


## Revisi lanjutan dalam batch yang sama

| Question ID | Perbaikan | Hasil recheck |
|---|---|---|
| `397828e4-beb4-4b58-a7e8-95105f3bf871` | Data 12 minggu ditulis eksplisit agar modus dapat dihitung tanpa diagram. | Lulus; 14 jam muncul 4 kali, paling sering. |
| `51a61841-9857-4ca5-9b91-b10d528a3501` | Aturan banyak batu bata tiap tingkat dinyatakan eksplisit. | Lulus; tingkat ke-10 memiliki 10 segitiga + 11 persegi panjang = 21. |
| `212ece1c-8db2-4b8a-b25c-95ae3cfe70b1` | Stimulus juring disederhanakan menjadi dua sudut pusat yang eksplisit; opsi disusun ulang agar satu jawaban benar. | Lulus; 35°/70° = 1/2, sehingga luas juring C setengah luas juring A. |

Ketiga butir melewati `revised_pending_recheck` lalu `content_pass`. Total batch 02 sekarang **7 soal lulus recheck**.


## Revisi tambahan — pembagian persediaan minyak

| Question ID | Perbaikan | Hasil recheck |
|---|---|---|
| `61789a55-2f91-4c4b-9950-ef0901d80a75` | Volume tangki A/B dan kapasitas jeriken yang sebelumnya berada pada gambar kini ditulis lengkap di stimulus. | Lulus; kondisi seluruh minyak habis, jeriken harus penuh, dan kedua pelanggan menerima kedua jenis minyak diverifikasi. Kunci [Tidak Mungkin, Mungkin, Tidak Mungkin]. |

Butir ini melewati `revised_pending_recheck` lalu `content_pass`. Total batch 02 menjadi **8 soal lulus recheck**.


## Revisi lanjutan — relasi dan fungsi

| Question ID | Perbaikan | Hasil recheck |
|---|---|---|
| `750e5ef9-9171-43f2-b8d7-8ab4d823cffa` | Tiga diagram panah diganti dengan daftar domain, kodomain, dan pasangan relasi yang eksplisit. | Lulus; relasi 1 memiliki anggota domain dengan dua pasangan, relasi 2 memiliki anggota domain tanpa pasangan, relasi 3 memberi setiap anggota tepat satu pasangan. Kunci [Bukan Fungsi, Bukan Fungsi, Fungsi]. |

Butir ini melewati `revised_pending_recheck` lalu `content_pass`. Total batch 02 menjadi **9 soal lulus recheck**.
