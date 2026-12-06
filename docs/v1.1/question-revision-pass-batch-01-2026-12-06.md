# PANDU TKA V1.1 — Laporan revisi soal untuk menyelesaikan blocker konten

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: SD Matematika. Tiga butir direvisi agar stimulus, tuntutan, opsi, kunci, dan pembahasan dapat diperiksa tanpa bergantung pada bukti eksternal yang tidak tersedia.

## Ringkasan hasil

Tiga butir berhasil direvisi dan lulus recheck item-level. Gate masing-masing berpindah melalui `revised_pending_recheck` lalu `content_pass`, dengan event audit otomatis tercatat. Status mapping kompetensi tetap terpisah dan tidak diubah menjadi `approved`.

| Question ID | Perbaikan | Hasil recheck |
|---|---|---|
| `30677748-0163-4411-939f-d50d5f4a529f` | Mengganti konteks rentang gizi yang tidak tepat menjadi persoalan stok bahan di bengkel; seluruh data dua kriteria ditampilkan dalam tabel mandiri; kunci multi-jawaban dihitung ulang. | Lulus; Paket P dan Q memenuhi kedua batas minimum, Paket R tidak. |
| `19874b53-4db8-4adb-8650-021dd7408716` | Memindahkan seluruh rincian harga, jumlah barang, diskon, dan uang yang diserahkan ke stimulus teks; ketergantungan pada gambar eksternal dihapus. | Lulus; subtotal Rp307.500, diskon Rp15.000, total bayar Rp292.500, kembalian Rp7.500; kunci benar/salah konsisten. |
| `0317891e-97a4-4781-9da8-9eccf78a562a` | Menyatakan ukuran kotak terbuka dan rubik secara eksplisit; menghapus ketergantungan pada diagram; memperbaiki pernyataan dan pembahasan satuan luas/volume. | Lulus; luas bagian dalam 2.976 cm², luas alas luar 676 cm², volume ruang dalam 14.400 cm³, volume rubik 27 cm³; kunci konsisten. |

## Pemeriksaan integritas

- Teks utama dan field mirror `pertanyaan` sama untuk ketiga butir.
- Opsi dan kunci diperiksa terhadap runtime source; field mirror opsi/kunci yang tersedia juga konsisten.
- Stimulus diperiksa ulang setelah ditulis. Tabel pada butir pertama sama dengan data pada stimulus SVG di ketiga kolom stimulus; dua butir lainnya menggunakan stimulus teks mandiri.
- Hint dan pembahasan ditulis ulang agar langkah perhitungan dapat ditelusuri.
- Ketiga butir tetap aktif. Tidak ada jawaban atau riwayat siswa yang diubah.
- Status mapping tidak disentuh dan tidak ada mapping yang disetujui.
- Generator tetap disabled; RPC V1 tidak disentuh; tidak ada deployment.

## Dampak pada gate bank soal

| Status | Sebelum revisi | Sesudah revisi |
|---|---:|---:|
| `content_pass` | 198 | 201 |
| `hold_visual` | 87 | 85 |
| `hold_evidence` | 5 | 4 |
| `hold_source` | 10 | 10 |
| `hold_safety` | 4 | 4 |
| **Total** | **304** | **304** |

Tiga blocker konten berhasil ditutup. Sebanyak 103 butir masih ditahan; 4 butir yang memerlukan peninjauan keselamatan tetap ditahan dan tidak diubah dalam pekerjaan ini.

Mapping yang belum direview kini terdiri atas 18 kandidat yang sudah `content_pass` dan 93 kandidat yang masih menunggu penyelesaian gate konten. Pemetaan yang direview tetap `proposed`; persetujuan mapping dan release predicate tetap terpisah dari content gate.

## Langkah berikutnya

Prioritaskan butir hold visual/source yang dapat dibuat mandiri dengan menulis ulang stimulus dan data secara lengkap, tanpa mengubah kompetensi yang diukur. Jika data sumber tidak cukup untuk merekonstruksi fakta/angka/konteks secara sahih, pertahankan hold dan siapkan butir orisinal pengganti sebagai kandidat baru; jangan menebak kunci atau menghapus riwayat item lama.


## Revisi tambahan pada batch yang sama

| Question ID | Perbaikan | Hasil recheck |
|---|---|---|
| `0f24f69e-a274-4c2b-aa92-282564382d20` | Mengganti diagram yang tidak tersedia dengan dua sudut segitiga yang dinyatakan langsung pada stimulus teks: A = 68° dan C = 47°. | Lulus; x = 65°, A sudut lancip, jumlah sudut segitiga 180°; kunci [Benar, Benar, Salah] cocok. |
| `15d3cac6-5839-4628-b8c1-f42ea03d66f3` | Membuat ulang soal susunan kardus dengan ukuran bagian dalam kardus besar dan ukuran kardus kecil dinyatakan eksplisit; jumlah dan tampak atas dapat dihitung tanpa gambar. | Lulus; susunan 4 × 3 × 3 = 36 kardus, tinggi 3 lapis, tampak atas 12 kardus; opsi A (pernyataan 1 dan 2) benar. |

Kedua butir juga melewati `revised_pending_recheck` lalu `content_pass`. Teks, opsi, kunci, stimulus, hint, dan pembahasan dibaca ulang. Total batch revisi kini 5 butir lulus recheck.


## Revisi tambahan berikutnya

| Question ID | Perbaikan | Hasil recheck |
|---|---|---|
| `8f3d399d-90cd-40c9-aa24-8cf5e99ba06e` | Data panen stroberi yang sebelumnya hanya berupa gambar ditulis sebagai tabel jumlah cabang empat pohon; pernyataan dan pembahasan dihitung ulang. | Lulus; hasil pohon 1–4 adalah 60, 30, 45, dan 15 buah; kunci [Benar, Salah, Benar]. |
| `1d8c38bf-f044-454f-8d93-6cd760d9c23b` | Rute dan jarak yang sebelumnya bergantung pada gambar ditulis lengkap untuk Naila dan Jasmin. | Lulus; Naila tiba 10.53, waktu tempuh Jasmin 12 menit, sehingga Jasmin berangkat 10.41 (opsi D). |
| `4429352c-ce3c-488a-89de-d50c3f4be8be` | Informasi jarak sebenarnya, jarak peta semula, dan pembesaran linear dinyatakan eksplisit. | Lulus; skala semula 1:500.000, jarak peta baru 20 cm, skala baru 1:250.000; kunci [Salah, Benar, Benar]. |

Ketiganya melewati `revised_pending_recheck` lalu `content_pass`. Total keseluruhan batch revisi sekarang 8 butir lulus recheck.


## Revisi tambahan — data tanaman obat

| Question ID | Perbaikan | Hasil recheck |
|---|---|---|
| `ad9cc7fd-a782-4687-9102-a9ca5e953a77` | Mengganti diagram tanaman yang tidak tersedia dengan daftar jumlah empat jenis tanaman dalam stimulus teks. | Lulus; kunyit 9, kencur 4, jahe 7, lengkuas 8; kunyit terbanyak, opsi A. |

Butir ini juga melewati `revised_pending_recheck` lalu `content_pass`. Total batch revisi kini **9 butir lulus recheck**.
