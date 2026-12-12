# SD Matematika — Mapping Review Batch 04

Tanggal: 2026-12-06  
Branch: `feat/pandu-tka-v1-1`

## Hasil telaah

| Question ID | Kandidat awal | Keputusan telaah |
|---|---|---|
| `5652a90d-6210-4bb0-8c8f-e28e9b9cdd7a` | `SDM_GEO_PEN` | Retain |
| `5dd618fb-817a-40e5-93f3-eb3096bdbd01` | `SDM_GEO` | Refine ke `SDM_GEO_PEN` |
| `65924390-3d92-4371-8b75-d59c125ad9c0` | `SDM_BIL_RAS` | Retain |
| `70d73b4b-c197-43ca-93f9-aed678f5316a` | `SDM_GEO_PEN` | Retain |
| `7729c9e4-30f2-40dc-b8de-49d015523aba` | `SDM_BIL_RAS` | Retain |
| `7f01db67-3059-497b-8c0e-aa399fec2ca1` | `SDM_BIL_RAS` | Retain |

## Dasar keputusan

- Menghitung waktu pulang setelah rangkaian durasi perjalanan, kegiatan, dan istirahat termasuk pengukuran waktu.
- Menghitung luas, keliling, dan selisih luas bingkai merupakan pengukuran bangun datar; node elemen umum diperhalus ke subelemen Pengukuran.
- Mengurutkan pecahan, desimal, dan persen serta operasi campuran bilangan tersebut sesuai cakupan Bilangan Rasional.
- Menghitung volume kubus dan volume air tambahan sesuai subelemen Pengukuran.

## Batasan dan audit trail

- Enam mapping ditelaah; dua node berada pada subelemen spesifik yang dipertahankan, satu node diperhalus dari elemen ke subelemen, dan tiga kandidat dipertahankan.
- Semua enam mapping tetap `proposed`; tidak ada approval.
- Event append-only: 6.
- Tidak ada perubahan pada konten/kunci soal, status aktif, riwayat siswa, atau gate konten.
