# Antrean kandidat pemetaan parent ke leaf — V1.1

Tanggal snapshot: 8 Desember 2026  
Sumber: audit read-only Supabase V1.1 dan framework SD/SMP berstatus verified  
Branch: `feat/pandu-tka-v1-1`

## Status dan batas penggunaan

Dokumen ini adalah **rekomendasi kandidat untuk review**, bukan perubahan database. Tidak ada mapping yang dibuat, diubah, ditarik, atau disetujui di Supabase. Seluruh 25 mapping yang saat ini menunjuk node parent tetap berstatus `proposed`.

Kolom kandidat di bawah hanya membantu reviewer memilih butir yang perlu diperiksa. Sebelum mapping kandidat dibuat di alur administrasi, reviewer harus memeriksa soal lengkap, stimulus, opsi, kunci, indikator, dan definisi node pada dokumen resmi. Kandidat tidak boleh diperlakukan sebagai `approved` atau `content_pass`.

## 1. SD Matematika — 5 mapping parent

Node leaf yang tersedia:
- `SDM_GEO_PEN` — Pengukuran — `b6b34ac1-ea35-497f-bfa8-d4915d42471f`
- `SDM_GEO_OBJ` — Objek Geometri — `1fdc20c7-8fbf-4f7c-9083-13a6dc338e22`

| Question ID | Kandidat leaf | Dasar awal | Keyakinan review |
|---|---|---|---|
| `8f129e41-33ce-43f9-8b4d-d592dc10c931` | `SDM_GEO_PEN` | Mengukur sudut pada bangun layang-layang | Medium |
| `cb16d75a-3b6d-4873-9373-ef716574f45f` | `SDM_GEO_PEN` | Luas bangun datar gabungan | High |
| `cccac7a3-e844-4836-b852-068433292f07` | `SDM_GEO_OBJ` | Visualisasi susunan kubus dari tampak atas, depan, dan samping | High |
| `eb6e4714-c64c-4544-89d6-6ad803e3f686` | **Tahan — stimulus perlu diverifikasi** | Teks runtime hanya menyebut gambar; tuntutan geometri tidak dapat ditentukan tanpa gambar | Belum dapat dinilai |
| `f864ceed-5015-4f57-ad7d-56d0d2a745e2` | `SDM_GEO_OBJ` | Jaring-jaring kubus dan hubungan sisi berhadapan | High |

## 2. SMP Matematika — 20 mapping parent

Node leaf yang tersedia:
- `SMPM_BIL_REAL` — Bilangan Real — `6a673dbe-1ddc-4527-bddb-5f60a49f5f7b`
- `SMPM_GEO_OBJEK` — Objek Geometri — `f7266872-6f91-45f9-a169-dc643262590d`
- `SMPM_GEO_PENG` — Pengukuran — `875755f6-07cf-45b6-b48a-148caf3ebfde`
- `SMPM_GEO_TRANS` — Transformasi Geometri — `a080f185-19a2-4432-b43f-ddb3eb728f51`
- `SMPM_DAT_DATA` — Data — `669c53f8-a20f-486b-a4b6-516f64c9aa8e`
- `SMPM_DAT_PEL` — Peluang — `2ff00c10-80fe-4f5f-b671-2c0d51e3b950`

| Question ID | Kandidat leaf | Dasar awal | Keyakinan review |
|---|---|---|---|
| `30c1de16-bc92-4a86-9223-4e41bea2ced1` | `SMPM_GEO_TRANS` | Translasi posisi robot | High |
| `395c0087-8304-475b-af6d-a402fdb47869` | `SMPM_GEO_TRANS` | Translasi dua segitiga pada koordinat Kartesius | High |
| `3a4fcd1b-c6cd-4671-ae40-688f2c2e0539` | `SMPM_GEO_PENG` | Menentukan panjang bahan pagar tangga dari ilustrasi dan tinggi anak tangga | Medium — perlu verifikasi gambar dan cakupan indikator panjang |
| `5120d638-aba7-4243-99fb-a2369743a47c` | `SMPM_GEO_PENG` | Luas kolam lingkaran dan area taman | High |
| `52a2db53-6e2f-4add-9cf1-19b1998ddbd2` | `SMPM_GEO_PENG` | Kebutuhan karton/kemasan prisma segitiga | Medium — periksa apakah tuntutan utama luas, volume, atau optimasi |
| `628fcce3-7905-49d3-a5e8-12880d40af15` | `SMPM_DAT_DATA` | Memilih diagram garis yang merepresentasikan data produksi | High |
| `6d6aac99-7897-45d8-808b-67f648c4e464` | `SMPM_GEO_PENG` | Menghitung kebutuhan cat berdasarkan bentuk/luas dinding dan kemasan | Medium |
| `6e6951fb-006b-45ff-9819-8602d8835f71` | `SMPM_DAT_DATA` | Mengambil informasi suhu dari visual/informasi penyimpanan makanan | Medium — verifikasi grafik sumber |
| `74404d11-c6f5-4ba7-bbca-f60beb2bfb72` | `SMPM_DAT_DATA` | Membaca dan menafsirkan diagram batang | High |
| `76accc9e-dfd4-413c-b122-81b9140d8d06` | `SMPM_DAT_PEL` | Memperkirakan peluang kegagalan sensor dari data pengujian | High |
| `7bf6488d-8a5b-4d65-935e-384e3ac281c1` | **Tahan — stimulus perlu diverifikasi** | Pertanyaan hanya meminta nilai b dari gambar; objek dan relasi matematis tidak diketahui tanpa gambar | Belum dapat dinilai |
| `86a11ac5-4fff-417c-9ebd-55d60f5b35f0` | `SMPM_GEO_TRANS` | Mengidentifikasi transformasi tunggal segitiga | High |
| `8e45d77a-007c-4504-bbba-1a15aef346b4` | `SMPM_GEO_OBJEK` | Relasi sudut pada dua pasang garis sejajar dan rangka segitiga | High |
| `8f708871-c9fb-4d3f-b50e-f1b0d77fb7a7` | `SMPM_BIL_REAL` | Membandingkan nominal transaksi dan persentase cashback | High |
| `a04deabe-b34b-4ba2-88bc-b9e65d118776` | `SMPM_GEO_PENG` | Kebutuhan bata ringan berbentuk balok pada monumen | High |
| `bdadf661-fd9c-4b5a-b2ed-a6c9b092274f` | `SMPM_BIL_REAL` | Rasio cairan A:B dan volume larutan | High |
| `be3040df-ada9-4841-b48b-b52c649d3468` | `SMPM_GEO_OBJEK` | Jaring-jaring prisma segitiga dan keterhubungan rusuk | High |
| `da4f2bc6-1ea6-40aa-86bb-7ce4dc124623` | `SMPM_DAT_DATA` | Interpretasi dua kelompok data koperasi | Medium — periksa peran persentase dalam penalaran utama |
| `dd0fec77-7219-4c50-8a4b-1d23963f0341` | `SMPM_GEO_OBJEK` | Relasi/sifat segitiga | Medium — periksa gambar dan seluruh pernyataan |
| `dfab6696-6875-4e1c-91d1-57cb103fea08` | `SMPM_BIL_REAL` | Perhitungan cashback dengan batas nominal dan dua transaksi | High |

Keyakinan pada tabel adalah prioritas review awal, bukan confidence yang disimpan di database atau nilai kelulusan. Khusus butir yang bergantung pada gambar, reviewer harus memastikan aset dan isi visualnya dapat dibaca sebelum mengubah kandidat menjadi mapping.

## 3. Empat soal SMP Matematika tanpa mapping

Soal berikut belum memiliki primary mapping. Metadata database memuat stimulus atau pointer aset, tetapi akses visual belum berhasil diverifikasi pada lingkungan audit. Tidak dibuat kandidat node karena bukti belum cukup:

- `07eefea3-2a75-402a-8f5d-2014076d7eac`
- `6338d5cc-a7e1-4170-b0c0-6eddbfeb30d2`
- `9a04de6c-f94f-4545-9d1c-c5e48d122938`
- `e86b3735-cacd-4d1f-8900-cd668da3ba11`

## 4. Langkah review yang disarankan

1. Reviewer memeriksa soal dan stimulus asli dari sumber yang sah.
2. Reviewer menguji kecocokan kandidat terhadap deskripsi leaf node dan indikator kompetensi.
3. Jika kandidat tidak cocok, pilih node lain dengan alasan tertulis atau pertahankan status tanpa mapping.
4. Buat/ubah mapping melalui alur administrasi resmi sebagai `proposed`; jangan langsung `approved`.
5. Review konten dan release gate dilakukan terpisah. Mapping yang disetujui belum otomatis membuat konten `content_pass`.

## 5. Perubahan sistem

Tidak ada SQL untuk mengubah data hosted yang disertakan atau dijalankan. Dokumen ini tidak mengubah data Supabase, tidak mengaktifkan diagnosis, dan tidak memberi kewenangan persetujuan kepada AI.
