# SMP Matematika — Mapping Review Batch 01

Tanggal: 2026-12-06  
Branch: `feat/pandu-tka-v1-1`

## Hasil telaah

| Question ID | Kandidat awal | Keputusan |
|---|---|---|
| `16441248-7989-4c0d-86f8-3fb163cf6bfe` | `SMPM_DAT` | Refine ke `SMPM_DAT_DATA` |
| `3c111a03-9312-4ad2-b683-b831c8b86a08` | `SMPM_BIL_REAL` | Retain |
| `4beae269-aaaf-4e07-b363-1550960d2797` | `SMPM_BIL` | Refine ke `SMPM_BIL_REAL` |
| `4f40a2b5-c1b3-4bd2-987e-a1b25039489f` | `SMPM_BIL` | Refine ke `SMPM_BIL_REAL` |
| `530aeed9-defa-49d0-ba96-37a21bb51412` | `SMPM_BIL_REAL` | Retain |
| `53a4194d-a85d-48d4-b5c2-df962e3e384e` | `SMPM_ALJ_BARISAN` | Retain |
| `62bd012b-9037-48d1-a936-4d4f9c3bde2b` | `SMPM_BIL` | Refine ke `SMPM_BIL_REAL` |

## Dasar keputusan

- Menentukan kombinasi yang memenuhi rerata berat merupakan subelemen Data karena kerangka secara eksplisit mencakup penentuan mean.
- Menyelesaikan perubahan jumlah pekerja dan waktu menggunakan perbandingan berbalik nilai sesuai Bilangan Real.
- Menentukan faktor persekutuan dan melakukan estimasi/perhitungan harga merupakan operasi bilangan dan faktorisasi dalam subelemen Bilangan Real.
- Menghitung suku dan selisih pada panjang potongan dengan beda tetap sesuai Barisan dan Deret.

## Butir yang belum diputuskan

Tiga kandidat lain tidak diputuskan karena masing-masing memerlukan bukti gambar pola, tabel data, atau gambar penawaran yang tidak tersedia pada record teks. Kandidat tersebut tidak diberi catatan review dan tetap menunggu bukti sumber.

## Audit trail

- Tujuh mapping direview; tiga kandidat elemen umum diperhalus ke subelemen yang lebih spesifik.
- Semua tetap `proposed`; tidak ada approval.
- Event append-only: 7.
- Tidak ada perubahan konten/kunci soal, status aktif, riwayat siswa, atau gate konten.
