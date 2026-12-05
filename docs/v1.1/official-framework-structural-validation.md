# Verifikasi Struktur Kerangka Resmi TKA SD/SMP

Tanggal verifikasi: 6 Desember 2026  
Acuan utama: Peraturan Kepala BSKAP Nomor 047/H/AN/2025 tentang Kerangka Asesmen TKA jenjang SD/MI/sederajat dan SMP/MTs/sederajat, ditetapkan 24 Juli 2025.

## Sumber primer

- PDF resmi Perkaban 047/H/AN/2025: https://pusmendik.kemendikdasmen.go.id/uploads/regulasi/6023_Salinan%20Perkaban%20Nomor%2047%20Tahun%202025%20tentang%20Kerangka%20Asesmen%20TKA_SD_MI%20dan%20SMP_MTs.pdf
- Portal resmi TKA SD: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/
- Portal resmi TKA SMP: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/

## Hasil rekonsiliasi struktur database

| Jenjang / Mapel | Struktur resmi yang diperiksa | Node di DB | Halaman cetak |
|---|---|---:|---|
| SD — Bahasa Indonesia | 3 kompetensi membaca + 10 subkompetensi | 13 | 9–10 |
| SD — Matematika | 3 elemen + 4 subelemen + 3 level kognitif | 10 | 11–15 |
| SMP — Bahasa Indonesia | 3 kompetensi membaca + 11 subkompetensi | 14 | 16–17 |
| SMP — Matematika | 4 elemen + 10 subelemen + 3 level kognitif | 17 | 19–25 |
| **Total** |  | **54** |  |

Seluruh 54 node mempunyai referensi halaman. Tidak ditemukan node tanpa halaman sumber. Struktur hierarki dan jumlah node cocok dengan lampiran resmi.

### Poin pemeriksaan substantif

- Bahasa Indonesia SD dan SMP sama-sama berfokus pada keterampilan membaca dan tiga kompetensi besar, tetapi daftar subkompetensinya berbeda. Kode internal tidak dipakai sebagai pengganti istilah resmi.
- Matematika SD memuat Bilangan, Geometri dan Pengukuran, serta Data. Empat subelemennya mencakup Bilangan Rasional, Objek Geometri, Pengukuran, dan Penyajian dan Penggunaan Data.
- Matematika SD memiliki tiga level kognitif. Level Penalaran pada lampiran SD memuat empat proses berpikir; tidak ditambahkan proses generalisasi yang tercantum pada kerangka SMP.
- Matematika SMP memuat Bilangan, Aljabar, Geometri dan Pengukuran, serta Data dan Peluang. Sepuluh subelemennya telah direkonsiliasi, termasuk Barisan dan Deret, Transformasi Geometri, Data, dan Peluang.
- Matematika SMP memiliki tiga level kognitif; level Penalaran mencakup lima proses berpikir termasuk generalisasi.

## Perbaikan deskripsi yang dilakukan

Deskripsi empat subelemen Matematika SMP diperinci agar tidak menghilangkan batasan resmi:
- Objek Geometri: hubungan antar-sudut pada garis berpotongan/sejajar-transversal, sudut segitiga, Teorema Pythagoras, kongruensi/kesebangunan, dan jaring-jaring bangun ruang.
- Transformasi Geometri: ditegaskan sebagai transformasi tunggal dan konteks pada bidang.
- Pengukuran: diperinci menjadi daerah segi banyak/lingkaran dan gabungannya serta volume prisma, limas, dan bola.
- Data: mencakup perumusan pertanyaan, penyajian/penginterpretasian, penentuan dan penaksiran mean/median/modus/range, perbandingan ukuran pemusatan/penyebaran, dan bentuk penyajian data resmi.

Perubahan deskripsi dicatat pada migrasi `20261205233356_v1_1_refine_smp_math_official_descriptions.sql`.

## Uji migrasi

Tes PostgreSQL 17 `tests/sql/framework_verification_test.sql` menjalankan kedua migrasi refinement dan verifikasi pada fixture 54 node, lalu memastikan empat framework berubah menjadi `verified`, jumlah node tetap 54, halaman sumber terisi, dan empat deskripsi Matematika SMP telah diperinci. Tes ini menjadi bagian dari workflow validasi V1.1.

## Keputusan status

Keempat versi kerangka SD/SMP ditetapkan `verified` setelah pemeriksaan struktur dan sumber primer ini. Status ini hanya menyatakan bahwa struktur kerangka resmi telah diverifikasi.

**Tidak ada mapping soal yang disetujui oleh perubahan ini.** Seluruh mapping tetap mengikuti status review masing-masing; usulan mapping tidak otomatis menjadi approved. Gerbang konten V1.1 juga tetap fail-closed: 304 soal masih `pending_review` sampai manifest audit per ID direkonsiliasi. Generator tetap nonaktif.
