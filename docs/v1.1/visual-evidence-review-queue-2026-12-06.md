# PANDU TKA V1.1 — antrean verifikasi bukti visual dan stimulus

Tanggal pemeriksaan: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: SD/SMP, Bahasa Indonesia dan Matematika.

## Hasil pemeriksaan

Pemeriksaan ulang terhadap primary mapping berstatus `proposed` yang belum memiliki catatan reviewer menemukan 15 kandidat dengan gate konten `content_pass`. Kandidat-kandidat berikut tetap menunggu pemeriksaan langsung atas stimulus visual/tabel/gambar yang menjadi bagian dari tuntutan soal.

### SD Matematika — 11 kandidat

- `27c2df80-f3f4-4654-8a8c-0f1ca524d83e`
- `29c7216e-4762-4ff5-904a-c9182e92bda8`
- `2e45dcee-9e86-4bc7-8360-a2ce5c239c90`
- `9f3db2a2-e5ea-41db-b46a-3ad0141dd354`
- `b1785db8-459d-457d-b733-bf87c868b4aa`
- `b7fd25ba-1a8b-48e2-92c8-5d52d45c12e8`
- `cb16d75a-3b6d-4878-9373-ef716574f45f`
- `cecbfdc2-d72d-4427-a579-d871f8b584a5`
- `db614221-f621-4fbf-84e1-d831544eda02`
- `f83c2aa8-163f-49be-acd7-2a20c8fe69c4`
- `f9847308-8cdf-4d07-8f8d-829023cf4d60`

### SMP Bahasa Indonesia — 1 kandidat

- `07fbe2c9-9c5a-4f19-8a85-b8623692b3ca`

### SMP Matematika — 3 kandidat

- `146ef2a0-40ac-4b47-b54f-bac5993683b6`
- `8f708871-c9fb-4d3f-b50e-f1b0d77fb7a7`
- `dfab6696-6875-4e1c-91d1-57cb103fea08`

## Keputusan audit

- Tidak ada dari 15 kandidat yang dipaksa mendapat keputusan mapping berdasarkan teks yang tidak lengkap.
- Seluruh mapping tetap `proposed`; tidak ada approval.
- Tidak ada perubahan isi soal, opsi, kunci, status aktif, gate konten, atau riwayat jawaban siswa dalam pemeriksaan ini.
- Verifikasi visual harus dilakukan dari aset sumber yang tepat dan dicocokkan dengan stimulus, opsi, kunci, serta pembahasan. Setelah bukti lengkap tersedia, kandidat dapat ditelaah kembali satu per satu.

## Status antrean keseluruhan

| Kelompok | Jumlah |
|---|---:|
| Soal aktif SD/SMP pada empat kombinasi jenjang/mapel | 304 |
| Gate `content_pass` | 198 |
| Gate held | 106 |
| Mapping primary `proposed` | 298 |
| Mapping telah direview | 187 |
| Mapping belum direview | 111 |
| Belum direview tetapi gate `content_pass` | 15 |
| Belum direview dan masih menunggu gate konten | 96 |
| Mapping approved | 0 |
| Soal lolos release predicate | 0 |

Rincian hold: 87 `hold_visual`, 10 `hold_source`, 5 `hold_evidence`, dan 4 `hold_safety`.

## Pengamanan rilis

Generator V1.1 tetap disabled. PR tetap Draft dan belum merge. Tidak ada deployment production. RPC V1, jawaban/kunci siswa, dan riwayat siswa tidak disentuh.
