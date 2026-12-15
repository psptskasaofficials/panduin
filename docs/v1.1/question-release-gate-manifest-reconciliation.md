# PANDU TKA V1.1 — Rekonsiliasi Manifest Gerbang Soal

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Supabase project: `ylwvjdvteqsdudrhuosd`

## Hasil rekonsiliasi database

Seluruh 304 soal aktif SD/SMP Bahasa Indonesia dan Matematika telah memiliki satu status item-level pada `tka_v1_1_question_release_gate`.

| Jenjang | Mapel | content_pass | revised_pending_recheck | hold | Total |
|---|---|---:|---:|---:|---:|
| SD | Bahasa Indonesia | 53 | 30 | 6 | 89 |
| SD | Matematika | 54 | 5 | 29 | 88 |
| SMP | Bahasa Indonesia | 29 | 8 | 30 | 67 |
| SMP | Matematika | 18 | 1 | 41 | 60 |
| **Total** | | **154** | **44** | **106** | **304** |

Rincian 106 hold:
- 87 `hold_visual`
- 10 `hold_source`
- 5 `hold_evidence`
- 4 `hold_safety`

Tidak ada baris `pending_review`. Semua 304 status berasal dari laporan item-level atau pemeriksaan ulang yang didokumentasikan; tidak ada status yang diisi dengan menebak berdasarkan agregat saja.

## Rekonsiliasi ID SMP Bahasa Indonesia

Empat baris pada laporan batch 02 memiliki ID yang tidak cocok dengan ID di bank soal aktif. Saya mencocokkan prompt, teks stimulus, dan kunci untuk menemukan record yang benar. Status kemudian ditulis ke ID database yang tepat, bukan ke ID typo pada dokumen:

| ID di laporan lama (salah ketik) | ID bank soal yang dicocokkan | Status |
|---|---|---|
| `a4c1c60d-2b8a-4b3d-9dd9-4b1b5d0c5f0a` | `a4c1e520-41ee-44c4-aca9-2717d1d6ba91` | `content_pass` |
| `aa03e1e8-2f8a-4b86-8f84-9bdc4cda5b2d` | `aa03be41-e38b-44f9-8c43-9a9d9d007abf` | `hold_visual` |
| `5ecf4c65-8d4c-4a1a-b9e6-0cb8b5b7e7bd` | `5ecfedc8-6f23-482c-a792-d0209357a422` | `content_pass` |
| `dcc7a2d3-0c66-4a43-88a8-f2a29b7b88c4` | `dcc7c5bc-a081-4702-9cca-ab729d098764` | `content_pass` |

Rekonsiliasi dilakukan berdasarkan kecocokan isi soal dan stimulus, bukan sekadar kedekatan urutan ID.

## Laporan item-level yang dilengkapi

### Matematika SD — Batch 01
File: `docs/v1.1/sd-math-question-audit-batch-01.md`

- 12 soal ditinjau ulang langsung dari record Supabase.
- 6 `content_pass`, 2 `revised_pending_recheck`, 4 `hold_visual`.
- Data frekuensi pada satu soal dihitung ulang dari seluruh 24 nilai; tabel frekuensi dan kunci C konsisten.
- Dua soal membutuhkan revisi redaksi/kejelasan; empat soal tetap ditahan karena bukti gambar eksternal belum dapat disertifikasi.

### Bahasa Indonesia SMP — Batch 06
File: `docs/v1.1/question-item-audit-smp-bi-batch-06.md`

- 8 soal ditinjau ulang; seluruhnya `content_pass`.
- Stimulus tersedia pada `stimulus_content` atau `stimulus_data`; renderer dan normalisasi paket V1.1 menggunakan `stimulus_content` sebagai sumber utama.
- Dua soal memakai satu pidato yang sama. Keduanya tidak boleh dihitung sebagai dua konteks stimulus independen dalam diagnosis.

## Verifikasi Supabase setelah update

| Pemeriksaan | Hasil |
|---|---:|
| Baris gerbang untuk soal aktif SD/SMP | 304 |
| Status `pending_review` | 0 |
| Status `content_pass` | 154 |
| Status `revised_pending_recheck` | 44 |
| Status hold | 106 |
| Event audit awal + perubahan | 608 |
| Framework SD/SMP `verified` | 4 |
| Mapping utama `approved` | 0 |
| Soal yang lolos fungsi `tka_v1_1_question_is_releasable` | 0 |

Semua perubahan status menghasilkan event audit; event tidak dihapus atau diperbarui. Tidak ada perubahan pada `question_bank.is_active`, isi soal, kunci, atau riwayat jawaban siswa pada langkah rekonsiliasi ini.

## Mengapa belum ada soal yang dilepas

Gerbang konten hanyalah satu syarat. Fungsi pelepasan juga mewajibkan:
1. framework berstatus `verified`;
2. mapping utama ke node yang tepat berstatus `approved`;
3. soal aktif dan berada dalam cakupan SD/SMP.

Framework sudah terverifikasi, tetapi mapping utama masih 298 `proposed`, 2 `rejected`, 4 `unmapped`, dan 0 `approved`. Maka 0 soal dapat dilepas. Status konten `content_pass` tidak otomatis menyetujui mapping.

## Batas rilis dan kompatibilitas

- Generator V1.1 tetap nonaktif.
- RPC V1 yang dipakai alur ujian/latihan lama tidak disentuh.
- Tidak ada merge PR atau deployment produksi.
- Tidak ada soal, kunci, atau riwayat siswa dihapus/dinonaktifkan.
- 44 butir revisi menunggu pemeriksaan ulang; 106 hold tetap tertahan.
