# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 08

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 5 butir aktif SD Bahasa Indonesia yang tersisa pada inventaris 89 soal.

## Hasil per butir

| Question ID | Hasil | Temuan dan tindak lanjut |
|---|---|---|
| `ab27a491-7826-4f50-a1e6-82a3cfbfe707` | Pass | Puisi “Menjaga Alam” menyampaikan ajakan menjaga hutan, sungai, dan udara agar bumi lestari untuk generasi mendatang. Opsi B paling tepat. |
| `cbc78a59-18f3-4b98-8534-0437a9191f38` | Revised | Prosedur tapai singkong memiliki langkah 3 “rebus singkong hingga matang”, tetapi pertanyaan salah menyebut langkah 7 sebagai proses memasak. Nomor langkah diperbaiki menjadi langkah ke-3. Kunci [false,false,true] tetap. |
| `cf10e77e-7c7e-44b3-b6a5-8796f22b8462` | Pass | Pidato Hari Pahlawan menyatakan generasi muda melanjutkan perjuangan melalui belajar, melawan kebodohan/kemalasan, dan menjaga persatuan. Opsi B sesuai; spasi pada opsi C diperbaiki. |
| `e433462b-32c6-4fc4-a409-011183ea827f` | Revised | Pertanyaan tentang dampak tidak mengaduk selai nanas salah menyebut proses itu sebagai langkah 7, padahal proses memasak dan mengaduk adalah langkah 3. Stem diperbaiki menjadi langkah ke-3; kunci D tetap. |
| `ef08ec9e-712e-42e3-aa33-0477ef8eac91` | Revised mapping | Bagian yang ditandai menunjukkan Alya merasa bersalah dan menyesal setelah mengambil kue tanpa izin. Kandidat mapping dipindahkan dari `BI_INF_02` ke `BI_EVA_03` (respons emosional terhadap unsur teks fiksi); status tetap `proposed`. |

## Perubahan Supabase yang diverifikasi

- `cbc78a59-18f3-4b98-8534-0437a9191f38`: rujukan langkah diperbaiki dari 7 ke 3.
- `e433462b-32c6-4fc4-a409-011183ea827f`: stem diperbaiki dari langkah 7 ke langkah 3; hint diperjelas.
- `cf10e77e-7c7e-44b3-b6a5-8796f22b8462`: spasi kata pada opsi diperbaiki.
- `ef08ec9e-712e-42e3-aa33-0477ef8eac91`: kandidat mapping dipindahkan ke `BI_EVA_03`, tetap proposed, dengan alasan dan bukti tercatat.

## Ringkasan batch

- 2 pass
- 3 revise
- 0 hold
- 0 mapping approved
- 0 soal dihapus atau dinonaktifkan

Tidak ada riwayat jawaban siswa yang diubah.
