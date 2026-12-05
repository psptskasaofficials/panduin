# PANDU TKA V1.1 — Audit Butir SMP Bahasa Indonesia Batch 06

Tanggal: 6 Desember 2026  
Cakupan: 8 butir SMP Bahasa Indonesia yang tersisa setelah batch 01–05 dan pemeriksaan rekonsiliasi.

## Hasil per butir

| Question ID | Hasil | Dasar pemeriksaan |
|---|---|---|
| `5e39fd77-897a-428f-a24f-e7cb800266ab` | Pass | Pesan pidato tentang tanggung jawab bermedia sosial dan memilah informasi didukung langsung oleh teks. Kunci [false,true,true] konsisten. Stimulus sama dengan butir judul pidato; kedua butir tetap satu kelompok stimulus, bukan dua stimulus independen. |
| `00eceddb-5d04-41c3-aa60-a7add5a1427c` | Pass | Masalah awal kelompok karawitan dinyatakan eksplisit: bilah saron retak dan menghasilkan suara sumbang. Kunci B sesuai. |
| `1f00204e-1039-40df-9f32-362c8488dc63` | Pass | Baris jadwal menunjukkan Diskusi Artikel Sains Populer di Ruang Multimedia dengan kuota 20 murid. Kunci C sesuai. Tabel tersimpan pada `stimulus_content.rows`. |
| `4abe6f79-512f-4d84-8edc-64ce00cc5c35` | Pass | Tindakan Dito tetap melakukan pengamatan saat gerimis dan membagikan catatan; pernyataan [true,false,true] sesuai stimulus. |
| `4c804597-29ab-45fd-ab33-130865acffec` | Pass | Kalimat pertama menyatakan gagasan utama tentang manfaat lubang resapan biopori; kalimat berikutnya memberi rincian. Kunci C sesuai. |
| `738f041c-667d-4474-8192-e6df6557abd2` | Pass | Tujuan memipihkan botol disebut eksplisit pada langkah terkait, yaitu menghemat ruang penampungan. Kunci D sesuai. |
| `75f5b895-e038-4555-87c2-c0ec5ab6ae4a` | Pass | Alasan kedatangan lebih awal dinyatakan langsung: berlatih operan untuk persiapan pertandingan. Kunci B sesuai. |
| `9300d27d-6707-466c-a478-84cdf98373a8` | Pass | Makna kias “lentera pengetahuan” sebagai pencerahan ilmu didukung larik terakhir tentang membaca yang menghapus keraguan. Kunci B sesuai. Teks puisi tersimpan lengkap pada `stimulus_content.body`. |

## Pemeriksaan representasi stimulus

- Kedelapan butir memiliki stimulus yang dapat dibaca dari `stimulus_content` atau `stimulus_data`.
- Renderer pratinjau dan normalisasi paket V1.1 menggunakan `stimulus_content` sebagai sumber utama, kemudian `stimulus_data`; karena itu stimulus yang tidak berada di `stimulus_payload` tetap tersedia pada jalur V1.1 yang diperiksa.
- Tidak ditemukan kebutuhan untuk menebak kunci dari gambar yang tidak tersedia pada delapan butir ini.
- Dua butir menggunakan pidato yang sama; untuk diagnosis, keduanya tidak boleh dianggap sebagai dua konteks stimulus independen.

## Batasan

- Status `pass` hanya menyatakan pemeriksaan konten, stimulus, dan kunci pada batch ini.
- Tidak ada mapping yang disetujui. Kandidat mapping tetap harus direview terhadap framework resmi.
- Tidak ada soal, kunci, atau riwayat jawaban siswa yang diubah.
- Generator tetap nonaktif; batch ini tidak mengizinkan rilis atau penggunaan diagnosis final.
