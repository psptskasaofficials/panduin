# PANDU TKA V1.1 — Evidence Triage Visual Batch 01

Tanggal: 6 Desember 2026  
Cakupan: sampel antrean `hold_visual` SD/SMP, Bahasa Indonesia dan Matematika.  
Branch: `feat/pandu-tka-v1-1`  
PR: #11 (Draft; tidak di-merge).

## Hasil triase

Pemeriksaan record bank soal, stimulus, opsi, kunci, hint, dan pembahasan menemukan beberapa pola blocker:
- Opsi atau stimulus masih merujuk gambar eksternal, sementara record teks tidak memuat representasi yang cukup untuk memulihkan isi gambar.
- Pembahasan menyebut sebagian angka/hasil, tetapi tidak menyimpan seluruh data yang diperlukan untuk menghitung ulang dan memverifikasi semua pernyataan.
- Jadwal, diagram, atau bentuk geometri yang disebut dalam stem tidak memiliki data lengkap yang dapat diverifikasi dari record.
- Ada item yang memiliki ketidaksesuaian instruksi/dukungan bukti; kunci lama tidak dapat dipakai sebagai satu-satunya dasar sertifikasi.

## Keputusan

- Tidak ada item pada sampel yang dinaikkan status gate-nya hanya berdasarkan tebakan atau rekonstruksi parsial.
- Item tetap pada status hold yang sudah tercatat. Tidak ada perubahan pada soal, opsi, kunci, status aktif, atau riwayat jawaban siswa dalam triase ini.
- Stimulus baru hanya boleh dibuat sebagai penulisan ulang mandiri bila seluruh fakta dan angka yang diperlukan tersedia dan dapat dihitung ulang. Jika tidak, item tetap ditahan sampai sumber visual asli atau data setara tersedia.
- Mapping yang bergantung pada item tersebut juga tidak disetujui.

## Snapshot gate terverifikasi

| Status | Jumlah |
|---|---:|
| `content_pass` | 233 |
| `hold_visual` | 57 |
| `hold_source` | 10 |
| `hold_safety` | 4 |
| **Total** | **304** |

## Pengamanan

Generator tetap nonaktif. Mapping `proposed` bukan mapping `approved`. Tidak ada perubahan V1/RPC V1, merge PR, atau deployment production.

## Tindak lanjut

Prioritaskan pengambilan sumber visual asli/arsip resmi untuk 57 item visual. Setelah bukti tersedia, lakukan rekonstruksi stimulus, hitung ulang kunci secara independen, sinkronkan mirror fields, dan jalankan gate `revised_pending_recheck` sebelum `content_pass`.
