# PANDU TKA V1.1 — Cakupan Audit SD/SMP dan Remediasi Awal Matematika SD

Tanggal: 2026-12-06  
Branch: `feat/pandu-tka-v1-1`  
Supabase project: `ylwvjdvteqsdudrhuosd`

## Cakupan audit

Inventaris soal aktif saat pemeriksaan:

| Jenjang | Mata pelajaran | Soal aktif | Sudah memiliki mapping |
|---|---|---:|---:|
| SD | Bahasa Indonesia | 89 | 89 |
| SD | Matematika | 88 | 88 |
| SMP | Bahasa Indonesia | 67 | 67 |
| SMP | Matematika | 60 | 56 |
| **Total** | | **304** | **300** |

Dalam bank soal aktif saat ini hanya ditemukan Bahasa Indonesia dan Matematika untuk SD dan SMP. Tidak ditemukan mata pelajaran aktif lain pada dua jenjang tersebut.

Status mapping saat inventaris:
- SD Bahasa Indonesia: 87 proposed, 2 rejected.
- SD Matematika: 88 proposed.
- SMP Bahasa Indonesia: 67 proposed.
- SMP Matematika: 56 proposed, 4 belum memiliki mapping.

## Catatan kritis: status kerangka kompetensi

Empat versi kerangka di `tka_framework_versions` (SD/SMP × Bahasa Indonesia/Matematika) masih berstatus `draft`, masing-masing bersumber pada Perkaban 47 Tahun 2025 dan portal Pusmendik. Karena itu:
- mapping tidak boleh dinaikkan menjadi `approved` sebelum kerangka dan crosswalk divalidasi;
- status `proposed` tidak boleh diperlakukan sebagai bukti final kompetensi;
- pemetaan tanpa dukungan indikator harus tetap ditahan dan tidak dipaksakan.

## Remediasi awal — Matematika SD

Pemeriksaan awal 12 butir pertama berdasarkan urutan ID menemukan beberapa petunjuk yang tidak sesuai dengan tuntutan soal. Perubahan langsung berikut sudah diterapkan dan diverifikasi di database:

| ID soal | Remediasi |
|---|---|
| `019a8c57-4deb-4491-b732-5aa5cb0ac469` | Petunjuk soal sifat trapesium sama kaki diganti dengan petunjuk yang membahas sifat geometrinya, bukan diskon belanja. |
| `0317891e-97a4-4781-9da8-9eccf78a562a` | Petunjuk soal luas bagian dalam kotak kayu diperbaiki agar membahas ketebalan kayu dan ukuran bagian dalam. |
| `0f24f69e-a274-4c2b-aa92-282564382d20` | Petunjuk soal sudut segitiga diganti dengan penggunaan jumlah sudut segitiga 180°. |
| `13f9aace-e7e8-4c4c-8015-a0c0d2130b5f` | Pembahasan pembagian paket donasi diperbaiki secara substantif: metode yang benar adalah FPB(60,84,48)=12, bukan KPK. Penjelasan jumlah tiap barang per paket juga ditulis ulang. |

## Temuan yang ditahan untuk pemeriksaan lanjutan

- Butir `0317891e-97a4-4781-9da8-9eccf78a562a`, `0f24f69e-a274-4c2b-aa92-282564382d20`, `0d1dd7a2-a745-4d96-9389-ed0a492cf95a`, `15d3cac6-5839-4628-b8c1-f42ea03d66f3`, dan `19874b53-4db8-4adb-8650-021dd7408716` memiliki stimulus yang tidak tampil sebagai payload utuh atau memerlukan pemeriksaan gambar/sumber aslinya. Petunjuk dapat diperbaiki bila jelas, tetapi kunci dan validitas butir belum boleh disahkan hanya dari potongan penjelasan.
- Butir `019a8c57-4deb-4491-b732-5aa5cb0ac469` memiliki ejaan “trapezium” pada redaksi lama; revisi redaksi lengkap menunggu pemeriksaan stimulus dan pernyataan bernomor.
- Butir `00f8faae-a6e1-48fd-962c-c7f8bfd31a2c`, `01a81d11-247f-4c76-81e6-b9585b9a5cb9`, `10a596b8-c35f-442b-a37f-70fe12c993b5`, `10b19373-17a6-4a5a-a156-f852a689e661`, dan `1826a3d6-d814-402d-86a0-911d50b93b26` memiliki tuntutan yang secara awal sejalan dengan penyajian data, operasi bilangan, pengukuran, atau KPK; tetap perlu pemeriksaan menyeluruh atas stimulus, kunci, dan indikator resmi.

## Empat soal SMP Matematika tanpa mapping

- `07eefea3-2a75-402a-8f5d-2014076d7eac`
- `6338d5cc-a7e1-4170-b0c0-6eddbfeb30d2`
- `9a04de6c-f94f-4545-9d1c-c5e48d122938`
- `e86b3735-cacd-4d1f-8900-cd668da3ba11`

Butir-butir tersebut memakai konteks alur pelayanan donor darah. Dua butir memerlukan pembacaan diagram alur; satu memakai peta koordinat; satu menanyakan urutan tahapan proses. Mapping tidak dibuat secara otomatis karena diagram dan indikator spesifik perlu diperiksa terlebih dahulu.

## Pengamanan

- Tidak ada soal dihapus atau dinonaktifkan.
- Tidak ada riwayat pengerjaan murid diubah.
- Tidak ada mapping yang disetujui otomatis.
- Perubahan terbatas pada hint dan explanation yang jelas salah/tidak relevan.
- V1 dan production tidak disentuh; pekerjaan tetap di branch V1.1.
- Perhitungan diagnostik V1.1 telah diperiksa sebelumnya: hanya mapping berstatus `approved` yang menjadi bukti kompetensi.

Dokumen ini mencatat inventaris dan remediasi awal, bukan pernyataan bahwa seluruh 304 soal telah selesai diaudit.
