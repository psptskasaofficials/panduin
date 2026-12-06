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
