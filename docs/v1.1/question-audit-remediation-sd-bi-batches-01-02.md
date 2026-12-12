# PANDU TKA V1.1 — Tindak Lanjut Temuan Audit Soal SD Bahasa Indonesia

Tanggal: 2026-12-06  
Lingkup: tindak lanjut langsung atas temuan audit batch 01 dan 02.  
Database: project `ylwvjdvteqsdudrhuosd`  
Branch kode: `feat/pandu-tka-v1-1`

## Prinsip perubahan

- Tidak menghapus soal dan tidak mengubah riwayat pengerjaan murid.
- Perbaikan redaksi, opsi, dan petunjuk dilakukan hanya pada temuan yang jelas.
- Pemetaan yang diperbaiki tetap berstatus `proposed`; tidak ada pemetaan yang dinaikkan menjadi `approved`.
- Pemetaan yang tidak memiliki bukti kecocokan kompetensi resmi ditandai `rejected`. Kode analisis diagnostik V1.1 telah diperiksa: hanya mapping berstatus `approved` yang dihitung sebagai bukti kompetensi; status lain dikecualikan.

## Perubahan yang diterapkan

| ID soal | Perubahan |
|---|---|
| `040833dd-35b9-4131-8912-6740663caaf3` | Memperbaiki spasi pada dua opsi yang kata-katanya menempel. |
| `10351b06-700b-4546-84e8-74a3604e0aed` | Memperbaiki salah ketik/pengulangan pada opsi pertama menjadi kalimat utuh: “Sehat itu mahal harganya sehingga hanya orang kaya yang bisa sehat.” |
| `2acaa543-e294-4e4f-84ad-4ff526d8797a` | Mengganti frasa “amanat cerita” menjadi instruksi yang sesuai dengan teks informasi tentang tanah longsor; petunjuk diarahkan pada penyebab dan dampak dalam teks. |
| `2ada27c9-2a12-4518-963e-c2c98ae2bb6f` | Memperjelas redaksi pertanyaan dan mengganti petunjuk generik dengan petunjuk memahami kata “kikir” berdasarkan konteks. Mapping kandidat diperbaiki dari `BI_INF_03` ke `BI_TXT_01`, tetap `proposed`. |
| `2f2c67ff-cab4-4488-a28a-1868ec70eacb` | Mengganti petunjuk generik dengan petunjuk hubungan sebab-akibat dalam cerita. Mapping kandidat diperbaiki dari `BI_INF_02` ke `BI_INF_01`, tetap `proposed`. |
| `373b130b-2436-41d4-b024-a4bc2f9f2411` | Memperbaiki petunjuk yang sebelumnya membahas pantun/rima, padahal stimulus berupa cerita kura-kura. |

## Pemetaan yang ditinjau

| ID soal | Hasil |
|---|---|
| `1e309ddc-4a48-4a0b-87b3-3a82b1ffa49b` | Kandidat dipindahkan dari `BI_INF_02` ke `BI_EVA_03` karena pertanyaan mengukur respons emosional tokoh. Tetap `proposed`. |
| `2ada27c9-2a12-4518-963e-c2c98ae2bb6f` | Kandidat `BI_TXT_01`, bukan `BI_INF_03`; tetap `proposed`. |
| `2f2c67ff-cab4-4488-a28a-1868ec70eacb` | Kandidat `BI_INF_01`, bukan `BI_INF_02`; tetap `proposed`. |
| `1818e97e-33ce-4f88-a8d2-631d53b770cc` | Mapping lama ditandai `rejected`: soal kaidah penulisan kata depan belum terbukti sesuai indikator TKA SD yang tersedia. Soal tidak dihapus. |
| `34bec279-e640-46fc-bd80-6ea4ca3a026b` | Mapping lama `BI_TXT_02` ditandai `rejected` karena soal menguji inferensi latar waktu, bukan identifikasi objek melalui kosakata. Belum dipaksakan ke node lain. Soal tidak dihapus. |

## Belum diselesaikan / perlu verifikasi lanjutan

1. Dua soal visual pada batch 01 dan satu soal visual pada batch 02 tetap ditahan sampai aset gambar dapat diperiksa secara langsung.
2. Filter scoring telah diverifikasi pada `src/lib/v1_1DiagnosticAnalysis.mjs`: hanya `mappingStatus === "approved"` yang dihitung. Mapping `proposed` dan `rejected` dikecualikan dari bukti kompetensi.
3. Opsi dan kunci jawaban pada setiap butir tetap perlu pemeriksaan konsistensi lanjutan sebelum kurasi akhir.
4. Semua mapping kandidat tetap `proposed`; persetujuan final membutuhkan validasi kurator terhadap kerangka resmi.

## Verifikasi database

Setelah perubahan, query verifikasi mengonfirmasi:
- Perbaikan opsi dan petunjuk tersimpan.
- Mapping kandidat untuk tiga soal telah menunjuk ke node dalam `framework_version_id` yang sama.
- Dua mapping yang belum memiliki dukungan kompetensi ditandai `rejected`.
- Tidak ada soal yang dihapus atau dinonaktifkan.
- Tidak ada mapping yang disetujui otomatis.
- Kode analisis diagnostik mengecualikan semua mapping yang statusnya bukan `approved`.

Perubahan database ini dilakukan langsung pada project Supabase yang sudah digunakan. Dokumen ini mencatat tindak lanjut; belum ada merge PR atau deployment produksi.
