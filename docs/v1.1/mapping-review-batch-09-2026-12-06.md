# PANDU TKA V1.1 — Review Mapping Batch 09
Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: empat primary mapping SD/SMP Matematika yang berstatus `proposed`, sudah `content_pass`, dan belum memiliki catatan review.

## Hasil review
| Jenjang/mapel | Area soal | Node yang dinilai paling sesuai |
|---|---|---|
| SD Matematika | Luas bangun gabungan dan selisih luas | `SDM_GEO_PEN` — Pengukuran |
| SMP Matematika | Cashback berbasis persentase dan batas maksimum | `SMPM_BIL_REAL` — Bilangan Real |
| SMP Matematika | Perbandingan cashback pada nominal transaksi berbeda | `SMPM_BIL_REAL` — Bilangan Real |
| SMP Matematika | Pola kebutuhan bahan pada susunan bertingkat | `SMPM_ALJ_BARISAN` — Barisan dan Deret |

## Keputusan dan batasan
- Empat mapping telah diberi catatan reviewer dan empat event review append-only tercatat.
- Keempatnya tetap `proposed`; tidak ada mapping yang di-approve.
- Pada tiga butir, penyajian opsi/stimulus masih bergantung pada aset gambar eksternal. Klasifikasi kompetensi dapat dinilai dari tuntutan soal yang tersimpan, tetapi keterbacaan aset tetap perlu dijaga pada pengujian render.
- Tidak ada perubahan pada teks soal, opsi, kunci, stimulus, status aktif, atau riwayat jawaban siswa.
- Tidak ada mapping in-scope `content_pass` yang tersisa tanpa catatan review.

## Snapshot verifikasi
- Gate soal tetap: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety` (304 total).
- Primary mappings: 392 `proposed`, 2 `rejected`, 0 `approved`.
- Primary mapping dengan catatan review: 233.
- Total mapping review events: 635.
- Generator tetap disabled; V1/RPC V1 tidak disentuh; PR #11 tetap Draft dan belum merge; tidak ada deployment production.
