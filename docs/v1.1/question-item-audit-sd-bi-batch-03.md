# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 03

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif SD Bahasa Indonesia berikutnya setelah batch 01–02.  
Acuan: kerangka resmi Pusmendik SD Bahasa Indonesia; seluruh mapping tetap `proposed`.

## Hasil per butir

| Question ID | Hasil | Temuan dan tindak lanjut |
|---|---|---|
| `95f5d4c3-5c3d-4827-a574-afdf9aaed170` | Pass | Bagan yang benar memuat lokasi dekat Pantai Congot, zona Jembatan Api-Api, dan satwa udang; seluruhnya didukung teks. Kandidat BI_TXT_03 sesuai karena menyusun informasi ke bagan. |
| `94cb056a-f8b2-4ad3-8e87-03f127dc2d72` | Pass | Makna “permata tersembunyi” didukung dua opsi benar: tempat indah yang belum dikenal luas dan lokasi jarang diketahui dengan banyak daya tarik. Kandidat BI_INF_03 sesuai untuk makna ungkapan. |
| `a941eaf3-cb67-4ebd-bfb4-844a5d282ab7` | Hold — ambiguitas argumen | Evaluasi judul “Indahnya Hutan-Hutan Mangrove di Indonesia” terhadap teks satu lokasi Kulon Progo. Pendapat Amara/Bima masuk akal, tetapi argumen Jena bahwa satu lokasi merupakan bagian dari hutan mangrove Indonesia juga dapat dipertahankan. Revisi judul/dialog atau kriteria penilaian agar hanya ada satu interpretasi yang dapat dibenarkan; jangan mengesahkan kunci sebelum itu. |
| `83a374cc-495d-40e8-844c-3f7458ee1bcd` | Pass | Kondisi awal bakwan berisi daging; teks menyebut perkembangan berikutnya berupa sayuran dan pilihan tambahan udang/sosis/bakso. Kunci [false, true, false] konsisten dengan instruksi SEBELUM/SESUDAH. Kandidat BI_INF_02 relevan dengan perubahan objek dalam teks nonfiksi. |
| `d5903b0f-f0f8-47de-a96e-d39514cdaf23` | Pass | Nilai moral yang didukung dialog: peduli lingkungan dan memulai perubahan dari kebiasaan kecil, seperti membawa botol isi ulang. |
| `668cf2d9-acd6-4cbb-89db-8b4fbc2a241e` | Pass | “Tutup mata” bermakna mengabaikan masalah sampah plastik; opsi pertama benar. |
| `70d017c0-ed8e-464a-86b2-7f2a2185f1b4` | Revised | Prompt sebelumnya menyebut tindakan peduli lingkungan “seperti Alvin”, padahal teladan utama dalam cerita adalah Salma dan Siva. Prompt diperjelas menjadi “terinspirasi dari cerita Salma dan Siva”; penjelasan diselaraskan. Kunci [true, false, true] dipertahankan. |
| `fce322a1-1da6-4f20-80f3-c650fc51e063` | Revised | Stimulus sebelumnya menyatakan secara mutlak bahwa meteor akan habis terbakar. Redaksi diperbaiki agar akurat: sebagian besar partikel kecil penyebab hujan meteor habis terbakar di atmosfer sebelum mencapai permukaan Bumi. Kunci D tetap didukung teks yang telah diperbaiki. |
| `c4ae392d-fc87-4a56-b3e5-015a68ff50b4` | Pass | Dua hal yang membuat tokoh senang dinyatakan eksplisit: melihat hujan meteor bersama ayah dan langit cerah agar meteor tampak jelas. |
| `dce68028-4ef2-4ded-8971-8ebfbc7abc1e` | Pass | Teks menyebut bentuk roket, ikan, dan menara bersama Pasukan Kotak; dua jawaban yang ditawarkan dan benar adalah roket serta menara. |
| `bb3751dc-d186-4ecf-a876-b5f3bc092c93` | Pass | Kunjungan pertama menggunakan kapal dari bawah jembatan Musi; jembatan ponton digunakan pada kunjungan kedua. |
| `93c3e11b-880a-438e-a7b0-1fe704874ccf` | Pass | Penerapan nilai keteladanan: menerima perubahan rencana dan mencari kegiatan alternatif yang menyenangkan. Opsi A sesuai dengan respons Adit dan Danu ketika acara dibatalkan hujan. |

## Perubahan Supabase yang diverifikasi

1. `70d017c0-ed8e-464a-86b2-7f2a2185f1b4`: prompt dan penjelasan diperbaiki agar merujuk kepada Salma dan Siva, bukan Alvin.
2. `fce322a1-1da6-4f20-80f3-c650fc51e063`: stimulus dan penjelasan diperbaiki untuk membedakan meteoroid dan meteor serta menghindari klaim absolut. Pemeriksaan memastikan baris baru adalah newline, bukan karakter literal `\\n`.

## Ringkasan batch

- 9 pass
- 2 revise
- 1 hold
- 0 mapping approved
- 0 soal dihapus atau dinonaktifkan

Semua mapping tetap `proposed`. Tidak ada riwayat jawaban siswa yang diubah.
