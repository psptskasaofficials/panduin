# PANDU TKA V1.1 — Ringkasan Audit Bank Soal SD/SMP

Tanggal: 6 Desember 2026  
Repository: `psptskasaofficials/panduin`  
Branch: `feat/pandu-tka-v1-1`  
PR: #11 (tetap draft, belum merge)

## Cakupan dan hasil historis

Seluruh 304 soal aktif pada empat kombinasi jenjang/mapel SD dan SMP telah melalui audit konten pertama. Tabel berikut mempertahankan rekap historis putaran audit awal, bukan status gate terkini.

| Jenjang | Mata pelajaran | Aktif | Pass | Direvisi | Ditahan |
|---|---|---:|---:|---:|---:|
| SD | Matematika | 88 | 49 | 10 | 29 |
| SD | Bahasa Indonesia | 89 | 53 | 30 | 6 |
| SMP | Matematika | 60 | 18 | 1 | 41 |
| SMP | Bahasa Indonesia | 67 | 29 | 8 | 30 |
| **Total** | | **304** | **149** | **49** | **106** |

Pass berarti konten/kunci konsisten dengan bukti yang tersedia. Direvisi berarti ada koreksi konten, stem, opsi, kunci, hint, pembahasan, atau kandidat mapping yang telah dibaca ulang dari database. Ditahan berarti bukti visual/sumber/prompt belum cukup atau item memerlukan peninjauan keselamatan; kunci tidak disertifikasi.

## Penanganan soal yang ditahan

- 106 soal tetap aktif untuk menjaga data dan riwayat; tidak ada soal dihapus atau dinonaktifkan.
- 102 item ditahan karena visual, sumber, stimulus, atau bukti yang tidak lengkap.
- 4 item ditahan tanpa diproses karena memerlukan peninjauan keselamatan.
- Kunci pada item yang ditahan tidak boleh dipakai sebagai bukti diagnosis final sampai ditinjau dan disahkan.
- Tidak ada riwayat jawaban siswa yang diubah.

## Status framework dan mapping

- Empat framework SD/SMP kini berstatus `verified` setelah 54 node direkonsiliasi dengan Perkaban 047/H/AN/2025 dan portal Pusmendik. Lihat `docs/v1.1/official-framework-structural-validation.md`.
- Inventaris mapping untuk 304 item: 298 `proposed`, 2 `rejected`, 4 belum dipetakan; 0 `approved`.
- Tidak ada mapping yang diubah menjadi `approved`.
- Perubahan kandidat mapping yang dilakukan pada beberapa item hanya memperbaiki arah kandidat dan alasan/evidence; statusnya tetap `proposed`.
- Sistem diagnosis V1.1 hanya boleh menggunakan mapping yang benar-benar berstatus `approved`; mapping `proposed`, `rejected`, dan item tanpa mapping tidak boleh menyumbang bukti kompetensi.

## Catatan perubahan database

Koreksi item-level diterapkan pada `public.question_bank` di Supabase. Tidak ada perubahan pada kode V1, RPC V1, skema database, atau deployment selama audit konten ini. Karena tabel bank soal dipakai bersama, perubahan konten dapat terlihat oleh alur aplikasi yang membaca tabel tersebut. PR tetap draft dan belum di-merge.

## Laporan batch

### SD Matematika
- `docs/v1.1/sd-math-question-audit-batch-01.md`
- `docs/v1.1/sd-math-question-audit-batch-02.md`
- `docs/v1.1/sd-math-question-audit-batch-03.md`
- `docs/v1.1/sd-math-question-audit-batch-04.md`
- `docs/v1.1/sd-math-question-audit-batch-05.md`
- `docs/v1.1/sd-math-question-audit-batch-06.md`
- `docs/v1.1/sd-math-question-audit-batch-07.md`
- `docs/v1.1/sd-math-question-audit-batch-08.md`
- `docs/v1.1/sd-math-audit-completion-summary.md`

### SD Bahasa Indonesia
- `docs/v1.1/question-item-audit-sd-bi-batch-01.md` sampai `question-item-audit-sd-bi-batch-08.md`
- `docs/v1.1/sd-bi-audit-completion-summary.md`
- `docs/v1.1/sd-bi-mapping-review-batch-01.md`
- `docs/v1.1/sd-bi-mapping-review-batch-02.md`
- `docs/v1.1/sd-bi-mapping-review-batch-03.md`
- `docs/v1.1/sd-bi-mapping-review-batch-04.md`
- `docs/v1.1/sd-bi-mapping-review-batch-05.md`
- `docs/v1.1/sd-bi-mapping-review-batch-06.md`
- `docs/v1.1/sd-bi-mapping-review-batch-07.md`
- `docs/v1.1/sd-bi-mapping-review-batch-08.md`
- `docs/v1.1/sd-bi-mapping-review-batch-09.md`
- `docs/v1.1/sd-bi-mapping-review-batch-10.md`
- `docs/v1.1/sd-bi-mapping-review-batch-11.md`
- `docs/v1.1/sd-bi-mapping-review-batch-12.md`
- `docs/v1.1/sd-bi-mapping-review-batch-13.md`
- `docs/v1.1/sd-bi-mapping-review-batch-14.md`

### SMP Matematika
- `docs/v1.1/question-item-audit-smp-math-batch-01.md` sampai `question-item-audit-smp-math-batch-05.md`

### SMP Bahasa Indonesia
- `docs/v1.1/question-item-audit-smp-bi-batch-01.md` sampai `question-item-audit-smp-bi-batch-06.md`

## Status gerbang pelepasan terkini (rekonsiliasi item-level 6 Desember 2026)

Seluruh 304 ID kini memiliki status gerbang di Supabase. Status ini berbeda dari rekap historis di atas karena merupakan keputusan pelepasan terkini setelah rekonsiliasi ID dan re-audit:

| Jenjang | Mata pelajaran | `content_pass` | `revised_pending_recheck` | Hold | Total |
|---|---|---:|---:|---:|---:|
| SD | Bahasa Indonesia | 53 | 30 | 6 | 89 |
| SD | Matematika | 54 | 5 | 29 | 88 |
| SMP | Bahasa Indonesia | 29 | 8 | 30 | 67 |
| SMP | Matematika | 18 | 1 | 41 | 60 |
| **Total** | | **154** | **44** | **106** | **304** |

Rincian hold: 87 visual, 10 source, 5 evidence, dan 4 safety. Tidak ada baris `pending_review`; 0 soal lolos fungsi pelepasan karena 0 mapping utama berstatus `approved`. Empat ID yang salah ketik di laporan SMP BI batch 02 dicocokkan ulang berdasarkan isi soal dan stimulus. Laporan item-level batch 01 Matematika SD dan batch 06 SMP Bahasa Indonesia telah dilengkapi.

Lihat `docs/v1.1/question-release-gate-manifest-reconciliation.md` dan `docs/v1.1/question-release-gate-implementation.md`.

## Gerbang sebelum rilis

1. Pulihkan dan verifikasi stimulus visual/sumber untuk 102 item yang ditahan karena bukti belum lengkap.
2. Lakukan peninjauan keselamatan terhadap 4 item yang tidak diproses.
3. Verifikasi keempat framework SD/SMP terhadap dokumen resmi dan ubah status framework hanya setelah pemeriksaan selesai.
4. Lakukan review independen untuk semua kandidat mapping; hanya mapping dengan bukti kuat yang boleh disetujui.
5. Uji integrasi diagnosis dengan alur jawaban siswa dan validasi regresi V1 sebelum merge.
6. Pertahankan generator soal V1.1 dalam keadaan nonaktif sampai seluruh gerbang mutu, keamanan, dan integritas data terpenuhi.

**Kesimpulan:** audit konten pertama telah mencakup 304/304 soal aktif. Ini bukan persetujuan rilis atau sertifikasi diagnosis; 106 soal masih ditahan dan belum ada mapping yang disetujui.


## Telaah kandidat mapping SD Bahasa Indonesia — pembaruan 6 Desember 2026

Inventaris SD BI: 87 mapping `proposed`, 2 `rejected`, 0 `approved`. Setelah batch 14, seluruh 87 mapping `proposed` SD BI telah memiliki catatan review atau `reviewer_ref`; 0 kandidat tersisa tanpa catatan. Semua kandidat tetap `proposed`; belum ada yang disetujui.

### Batch 01
- Lima kandidat direview ulang; satu node kandidat diperbaiki, tiga dipertahankan setelah pembacaan ulang, dan satu borderline tetap provisional.
- Seluruh mapping tetap `proposed`; delapan event review append-only tercatat.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-01.md`.

### Batch 02
- Dua belas kandidat ditelaah terhadap tuntutan soal, stimulus, opsi/kunci, dan rumusan node leaf resmi.
- Semua dipertahankan pada node semula dan tetap `proposed`; 12 event review append-only tercatat.
- Tiga tindak lanjut QA konten terpisah ditandai untuk pengecekan stimulus/opsi.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-02.md`.

### Batch 03
- Enam kandidat ditelaah; satu diperhalus dari `BI_INF_01` ke `BI_INF_02`, lima dipertahankan.
- Semua tetap `proposed`; enam event review append-only tercatat.
- Satu item yang memerlukan ilustrasi tetap `hold_visual`.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-03.md`.

### Batch 04
- Enam kandidat dipertahankan pada node semula dan tetap `proposed`.
- Enam event review append-only tercatat. Satu item peribahasa masih `revised_pending_recheck`.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-04.md`.

### Batch 05
- Enam kandidat dipertahankan pada node semula dan tetap `proposed`.
- Enam event review append-only tercatat; tidak ada perubahan pada gate konten.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-05.md`.

### Batch 06
- Enam kandidat ditelaah terhadap stimulus, tuntutan soal, opsi/kunci, dan rumusan node resmi; semua tetap `proposed`.
- Enam event review append-only tercatat.
- Satu kandidat makna kata “hampa” ditandai perlu adjudikasi independen karena rumusan node belum sepenuhnya cocok. Dua item masih `revised_pending_recheck`.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-06.md`.

### Batch 07
- Enam kandidat ditelaah terhadap tuntutan soal, stimulus, opsi/kunci, dan rumusan node resmi; seluruhnya tetap `proposed`.
- Enam event review append-only tercatat. Dua item masih `revised_pending_recheck`; satu item bergantung pada ilustrasi yang belum tersedia di record stimulus yang diperiksa.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-07.md`.

### Batch 08
- Enam kandidat ditelaah terhadap tuntutan soal, stimulus, opsi/kunci, dan rumusan node resmi; seluruhnya tetap `proposed`.
- Enam event review append-only tercatat. Dua item masih `revised_pending_recheck`; satu kandidat ditandai perlu adjudikasi independen karena tuntutan soal mencampur pengambilan informasi tersurat dan inferensi.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-08.md`.

### Batch 09
- Enam kandidat ditelaah; seluruhnya tetap `proposed`.
- Enam keputusan unik dicatat. Terdapat 12 event log append-only karena enam event tambahan tercatat dari pemanggilan ulang redundan; tidak ada perubahan state mapping dari pemanggilan ulang tersebut. Tiga item masih `revised_pending_recheck`, satu `hold_visual`; dua kandidat ditandai perlu adjudikasi independen atau tetap provisional.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-09.md`.

### Batch 10
- Enam kandidat ditelaah terhadap tuntutan soal, stimulus, opsi/kunci, dan rumusan node resmi; seluruhnya tetap `proposed`.
- Enam event review append-only tercatat. Dua item masih `revised_pending_recheck`; satu item perlu konfirmasi kelengkapan ilustrasi yang disebut dalam stem.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-10.md`.

### Batch 11
- Enam kandidat ditelaah; seluruhnya tetap `proposed`.
- Enam event review append-only tercatat. Satu item masih `revised_pending_recheck`, satu item `hold_visual`.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-11.md`.

### Batch 12
- Enam kandidat ditelaah; seluruhnya tetap `proposed`.
- Enam event review append-only tercatat. Dua item masih `revised_pending_recheck`; tidak ada perubahan gate konten.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-12.md`.

### Batch 13
- Enam kandidat ditelaah; satu kandidat diperhalus dari `BI_TXT_04` ke `BI_EVA_01`, lima kandidat dipertahankan.
- Enam event review append-only tercatat; seluruh mapping tetap `proposed`.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-13.md`.

### Batch 14
- Satu kandidat terakhir ditelaah; mapping `BI_EVA_03` dipertahankan karena soal meminta simpulan respons emosional tokoh fiksi.
- Satu event review append-only tercatat. Mapping tetap `proposed`; item masih `revised_pending_recheck`.
- Laporan: `docs/v1.1/sd-bi-mapping-review-batch-14.md`.

**Catatan keseluruhan:** tidak ada mapping yang disetujui pada batch 01–14. Status `proposed` tidak digunakan sebagai bukti diagnosis. Review mapping tidak mengubah isi soal, kunci, status gate konten, atau riwayat jawaban siswa.


## Telaah kandidat mapping SD Matematika — pembaruan 6 Desember 2026

Inventaris SD Matematika: 88 mapping primary `proposed`, 0 `approved`. Hingga batch 05, 23 kandidat telah ditelaah dan memiliki catatan reviewer; seluruh 23 tetap `proposed`, tidak ada approval. Event review append-only: 23.

| Batch | Kandidat ditelaah | Perubahan node | Status |
|---|---:|---:|---|
| 01 | 6 | 0 | 6 proposed |
| 02 | 5 | 0 | 5 proposed |
| 03 | 3 | 1 (elemen → Pengukuran) | 3 proposed |
| 04 | 6 | 1 (elemen → Pengukuran) | 6 proposed |
| 05 | 3 | 0 | 3 proposed |
| **Total** | **23** | **2** | **23 proposed, 0 approved** |

Catatan:
- Dua penyempurnaan node mempersempit kandidat elemen Geometri dan Pengukuran ke subelemen Pengukuran karena tuntutan butir secara spesifik mengukur panjang/bangun datar.
- Kandidat yang membutuhkan gambar, jadwal, atau grafik yang belum tersedia pada record yang diperiksa tidak diputuskan hanya berdasarkan teks stem. Item gate konten tidak diubah.
- Inventaris review per 6 Desember: 88 proposed, 23 reviewed, 65 belum direview. Dari 65 yang belum direview, 31 memiliki gate `content_pass` dan 34 masih menunggu penyelesaian gate konten.
- Semua review tetap non-approval. Mapping `proposed` tidak dipakai sebagai bukti diagnosis.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-01.md` sampai `docs/v1.1/sd-math-mapping-review-batch-05.md`.


### SD Matematika — pembaruan batch 06–07

- Batch 06: satu kandidat skala peta diperhalus dari `SDM_GEO` ke `SDM_GEO_PEN` karena inti tugasnya pengukuran panjang/skala; tetap `proposed`.
- Batch 07: empat kandidat dipertahankan: pengukuran volume, waktu, jarak-kecepatan-waktu, dan pengolahan frekuensi suara; semuanya tetap `proposed`.
- Total SD Matematika hingga batch 07: **28/88** kandidat `proposed` telah direview, 28 event append-only, 0 approved. Tersisa 60 belum direview; 26 di antaranya memiliki gate `content_pass`, sedangkan 34 masih menunggu gate konten.
- Tidak ada konten/kunci, status aktif, riwayat siswa, atau gate konten yang diubah dalam review mapping.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-06.md` dan `docs/v1.1/sd-math-mapping-review-batch-07.md`.


### SD Matematika — pembaruan batch 08

- Tiga kandidat tambahan ditelaah: pengaruh perubahan dimensi terhadap volume bangun ruang, operasi campuran pecahan/desimal/persen, dan perbandingan berbagai representasi bilangan rasional.
- Ketiganya tetap `proposed`; 3 event append-only tercatat.
- Total SD Matematika hingga batch 08: **31/88** kandidat telah direview, 31 event, 0 approved. Tersisa 57 belum direview; 23 memiliki gate `content_pass`, 34 masih menunggu gate konten.
- Item yang membutuhkan bukti visual/peta yang belum tersedia tetap belum direview. Tidak ada perubahan pada gate konten, isi/kunci soal, status aktif, atau riwayat siswa.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-08.md`.


### SD Matematika — pembaruan batch 09

- Tiga kandidat tambahan ditelaah: aritmetika sosial diskon, konversi volume, dan operasi pecahan/persen dalam pembagian kuantitas.
- Ketiganya tetap `proposed`; 3 event append-only tercatat.
- Total SD Matematika hingga batch 09: **34/88** kandidat telah direview, 34 event, 0 approved. Tersisa 54 belum direview; 20 memiliki gate `content_pass`, 34 masih menunggu gate konten.
- Item yang memerlukan visual yang belum tersedia tidak diputuskan. Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-09.md`.


### SD Matematika — pembaruan batch 10

- Tiga kandidat ditelaah dan dipertahankan pada `SDM_BIL_RAS`: operasi pecahan/desimal pada resep, pengurangan-pembagian desimal untuk menentukan berat per buah, dan operasi campuran persen/bilangan bulat/desimal/pecahan.
- Ketiganya tetap `proposed`; 3 event append-only tercatat.
- Antrean batch memuat sembilan kandidat lain yang memerlukan gambar, grafik, tabel, peta, atau ilustrasi yang tidak tersedia pada record teks yang diperiksa. Kandidat tersebut tidak diberi catatan review dan tetap menunggu bukti sumber.
- Total SD Matematika hingga batch 10: **37/88** kandidat telah direview, 37 event, 0 approved. Tersisa 51 belum direview; 17 memiliki gate `content_pass`, 34 masih menunggu gate konten.
- Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-10.md`.


### SD Matematika — pembaruan batch 11

- Dua kandidat tambahan ditelaah: sisa pembagian panjang rotan (operasi bilangan cacah) dan pembagian sisa pita menjadi bagian sama panjang (pengukuran panjang).
- Keduanya tetap `proposed`; 2 event append-only tercatat.
- Total SD Matematika hingga batch 11: **39/88** kandidat telah direview, 39 event, 0 approved. Tersisa 49 belum direview; 15 memiliki gate `content_pass`, 34 masih menunggu gate konten.
- Kandidat yang memerlukan gambar, grafik, peta, atau ilustrasi yang belum tersedia tetap belum diputuskan. Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-11.md`.


### SD Matematika — pembaruan batch 12

- Dua kandidat tambahan ditelaah: operasi campuran bilangan cacah dengan prioritas operasi, dan pemilihan kotak berdasarkan kapasitas 64 kubus satuan.
- Keduanya tetap `proposed`; 2 event append-only tercatat.
- Total SD Matematika hingga batch 12: **41/88** kandidat telah direview, 41 event, 0 approved. Tersisa 47 belum direview; 13 memiliki gate `content_pass`, 34 masih menunggu gate konten.
- Kandidat yang memerlukan bukti visual yang belum tersedia tetap tidak diputuskan. Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-12.md`.


### SD Matematika — pembaruan batch 13

- Satu kandidat volume kubus dan dua balok diperhalus dari `SDM_GEO` ke `SDM_GEO_PEN`, karena tuntutan soal secara spesifik menghitung volume bangun ruang dan tinggi balok.
- Mapping tetap `proposed`; satu event append-only tercatat; tidak ada approval.
- Total SD Matematika hingga batch 13: **42/88** kandidat telah direview, 42 event, 0 approved. Tersisa 46 belum direview; 12 memiliki gate `content_pass`, 34 masih menunggu gate konten.
- Kandidat yang memerlukan bukti visual yang belum tersedia tetap tidak diputuskan. Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-13.md`.


## Telaah kandidat mapping SMP Bahasa Indonesia — pembaruan 6 Desember 2026

### Batch 01
- Tujuh kandidat ditelaah terhadap tuntutan soal, stimulus lengkap, opsi/kunci, dan definisi subkompetensi resmi.
- Kandidat dipertahankan pada node semula: informasi tersurat, evaluasi keterpahaman melalui unsur kebahasaan, simpulan nilai teks fiksi, serta penggunaan istilah bidang teknologi/ekonomi.
- Seluruh tujuh mapping tetap `proposed`; 7 event review append-only tercatat; tidak ada approval.
- Satu kandidat yang membutuhkan tabel jadwal tidak diputuskan karena tabel sumber tidak tersedia pada record yang diperiksa.
- Tidak ada perubahan konten/kunci soal, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/smp-bi-mapping-review-batch-01.md`.


### SMP Bahasa Indonesia — pembaruan batch 02
- Sembilan kandidat tambahan ditelaah: prediksi peristiwa, evaluasi kesesuaian isi dan kredibilitas sumber, gagasan pokok/pesan/sifat tokoh, hubungan antargagasan, serta informasi tersurat.
- Seluruh sembilan mapping tetap `proposed`; 9 event review append-only tercatat; tidak ada approval.
- Satu kandidat tabel jadwal tetap belum direview karena tabel sumber tidak tersedia.
- Kumulatif SMP BI: **16/67** mapping `proposed` telah direview, 16 event, 0 approved. Tersisa 51 belum direview; 13 memiliki gate `content_pass`, 38 masih menunggu gate konten.
- Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/smp-bi-mapping-review-batch-02.md`.


### SMP Bahasa Indonesia — pembaruan batch 03
- Delapan kandidat tambahan ditelaah: informasi prosedural dan tujuan tokoh, simpulan konteks cerita, bahasa kias puisi, respons emosional tokoh, evaluasi judul, hubungan antarinformasi, dan makna istilah.
- Tujuh mapping dipertahankan; satu diperhalus dari `BI_INF_01` ke `BI_EVA_03` karena fokusnya respons emosional tokoh fiksi.
- Seluruh delapan tetap `proposed`; 8 event review append-only tercatat; tidak ada approval.
- Dua kandidat tidak diputuskan: satu karena tabel sumber tidak tersedia, satu ditunda untuk peninjauan khusus.
- Kumulatif SMP BI: **24/67** mapping `proposed` telah direview, 24 event, 0 approved. Tersisa 43 belum direview; 5 memiliki gate `content_pass`, 38 masih menunggu gate konten.
- Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/smp-bi-mapping-review-batch-03.md`.


### SMP Bahasa Indonesia — pembaruan batch 04
- Dua kandidat tambahan ditelaah: sasaran pidato yang dinyatakan langsung dan manfaat ekonomi yang disebut eksplisit dalam teks.
- Satu mapping dipertahankan; satu diperhalus dari `BI_EVA_01` ke `BI_TXT_04` karena tuntutan soal berupa penemuan informasi tersurat.
- Keduanya tetap `proposed`; 2 event review append-only tercatat; tidak ada approval.
- Tiga kandidat lain tetap belum diputuskan: satu menunggu tabel sumber dan dua ditunda untuk peninjauan khusus.
- Kumulatif SMP BI: **26/67** mapping `proposed` telah direview, 26 event, 0 approved. Tersisa 41 belum direview; 3 memiliki gate `content_pass`, 38 masih menunggu gate konten.
- Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/smp-bi-mapping-review-batch-04.md`.


## Telaah kandidat mapping SMP Matematika — pembaruan 6 Desember 2026

### Batch 01
- Tujuh kandidat ditelaah terhadap tuntutan soal, stimulus, opsi/kunci, dan node subelemen resmi.
- Tiga kandidat elemen umum diperhalus ke subelemen yang lebih spesifik: rerata ke `SMPM_DAT_DATA`, serta faktorisasi/estimasi dan operasi harga ke `SMPM_BIL_REAL`.
- Empat kandidat dipertahankan: perbandingan berbalik nilai, operasi bilangan real, dan barisan aritmetika.
- Seluruh tujuh mapping tetap `proposed`; 7 event review append-only tercatat; tidak ada approval.
- Tiga kandidat lain tidak diputuskan karena bukti gambar pola, tabel data, atau gambar penawaran belum tersedia.
- Kumulatif SMP Matematika: **7/56** mapping `proposed` telah direview, 7 event, 0 approved. Tersisa 49 belum direview; 11 memiliki gate `content_pass`, 38 masih menunggu gate konten.
- Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/smp-math-mapping-review-batch-01.md`.


### SMP Matematika — pembaruan batch 02
- Enam kandidat tambahan ditelaah: pola bilangan, perbandingan berbalik nilai, bentuk aljabar, pertidaksamaan linear, dan peluang kejadian tunggal.
- Empat mapping dipertahankan; dua diperhalus dari elemen `SMPM_DAT` ke subelemen `SMPM_DAT_PEL`.
- Seluruh enam tetap `proposed`; 6 event review append-only tercatat; tidak ada approval.
- Empat kandidat lain tidak diputuskan karena bukti gambar/tabel yang diperlukan belum tersedia.
- Kumulatif SMP Matematika: **13/56** mapping `proposed` telah direview, 13 event, 0 approved. Tersisa 43 belum direview; 5 memiliki gate `content_pass`, 38 masih menunggu gate konten.
- Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/smp-math-mapping-review-batch-02.md`.


### SMP Matematika — pembaruan batch 03
- Satu kandidat tambahan ditelaah: penggunaan fungsi linear untuk menentukan nilai keluaran dari input tertentu.
- Mapping `SMPM_ALJ_FUNGSI` dipertahankan; status tetap `proposed`; 1 event append-only tercatat.
- Kumulatif SMP Matematika: **14/56** mapping `proposed` telah direview, 14 event, 0 approved. Tersisa 42 belum direview; 4 memiliki gate `content_pass`, 38 masih menunggu gate konten.
- Kandidat yang memerlukan bukti pola, tabel, atau penawaran visual yang belum tersedia tidak diputuskan.
- Tidak ada perubahan konten/kunci, status aktif, riwayat siswa, atau gate konten.
- Laporan: `docs/v1.1/smp-math-mapping-review-batch-03.md`.


## Rekap konsolidasi telaah mapping SD/SMP — 6 Desember 2026

| Jenjang | Mapel | Kandidat `proposed` | Sudah direview | Belum direview | `content_pass` tetapi belum direview | Menunggu gate konten |
|---|---|---:|---:|---:|---:|---:|
| SD | Bahasa Indonesia | 87 | 87 | 0 | 0 | 0 |
| SD | Matematika | 88 | 48 | 40 | 11 | 29 |
| SMP | Bahasa Indonesia | 67 | 36 | 31 | 1 | 30 |
| SMP | Matematika | 56 | 16 | 40 | 3 | 37 |
| **Total** | | **298** | **187** | **111** | **15** | **96** |

- Keempat kelompok masih memiliki **0 mapping approved**. Semua review yang dicatat hanya merupakan telaah kandidat; status tetap `proposed`.
- Sebanyak 18 kandidat yang gate kontennya `content_pass` belum diputuskan karena memerlukan bukti visual/tabel yang belum tersedia atau peninjauan khusus. Tidak ada keputusan paksa dari teks yang tidak lengkap.
- Sebanyak 96 kandidat lain menunggu penyelesaian gate konten sebelum dapat diprioritaskan untuk review mapping.
- Semua perubahan mapping dibatasi pada kandidat node, `reviewer_ref`, dan catatan review; tidak ada perubahan konten/kunci soal, status aktif, riwayat siswa, atau status gate konten.
- Generator V1.1 tetap disabled; RPC V1 tidak disentuh; PR #11 tetap Draft dan belum merge/deploy.


## Recheck gate konten — pembaruan 6 Desember 2026
- Seluruh 44 butir `revised_pending_recheck` telah diperiksa ulang terhadap laporan item-level, stimulus, opsi, kunci, hint, dan pembahasan; 44/44 dipindahkan ke `content_pass`.
- Dua butir Matematika SD mendapat perbaikan redaksi tambahan saat recheck agar pernyataan geometri dan kapasitas parkir tidak ambigu.
- Sebelas baris dengan perbedaan field duplikat diselaraskan hanya pada field mirror mengikuti `question_text`, `options_json`, dan `correct_answer`. Pemeriksaan sesudahnya menunjukkan nol mismatch tersisa.
- Gate terbaru untuk 304 soal aktif: **198 content_pass, 106 held, 0 revised_pending_recheck, 0 pending_review**. Hold tidak berubah dan tidak ada item yang dihapus/dinonaktifkan.
- Dari 129 mapping yang belum direview, 33 kini memiliki gate `content_pass` dan 96 masih menunggu penyelesaian gate konten. Mapping tetap 0 approved.
- Release predicate tetap 0/304 releasable sampai primary mapping disetujui. Generator tetap disabled; V1 RPC tidak disentuh; tidak ada riwayat siswa yang diubah.
- Gate event log bertambah menjadi 652 event append-only. Laporan recheck: `docs/v1.1/question-recheck-preflight-2026-12-06.md`.


## Mapping review lanjutan — pembaruan 6 Desember 2026
- SD Matematika batch 14: empat kandidat direview. Dua tetap pada `SDM_GEO_OBJ`, dua tetap pada `SDM_GEO_PEN`. Empat event append-only dicatat.
- SMP Bahasa Indonesia batch 05: tujuh kandidat direview. Enam dipertahankan; satu kandidat sifat tokoh diperhalus dari `BI_INF_02` ke `BI_INF_01`. Tujuh event append-only dicatat.
- Seluruh 11 mapping tetap `proposed`; tidak ada approval. Kandidat yang memerlukan bukti gambar tetap belum diputuskan.
- Progres terbaru: **187/298 reviewed**, 111 belum direview, 15 di antaranya sudah `content_pass` tetapi masih menunggu telaah mapping/evidence, dan 96 menunggu gate konten.
- Total mapping review events yang tercatat di database: 586; 0 event berstatus approved. Generator tetap disabled; tidak ada perubahan V1 RPC atau riwayat siswa.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-14.md` dan `docs/v1.1/smp-bi-mapping-review-batch-05.md`.


## Mapping review lanjutan — batch 15 SD Math, batch 06 SMP BI, batch 04 SMP Math
- SD Matematika batch 15: satu kandidat data tabel direview dan dipertahankan pada `SDM_DAT_PEN`.
- SMP Bahasa Indonesia batch 06: satu kandidat pencarian informasi eksplisit pada tabel direview dan dipertahankan pada `BI_TXT_04`.
- SMP Matematika batch 04: dua kandidat direview. Satu diperhalus dari elemen `SMPM_BIL` ke `SMPM_DAT_DATA` untuk interpretasi tabel; satu ke `SMPM_BIL_REAL` untuk operasi bilangan rasional.
- Empat event review append-only dicatat; seluruh mapping tetap `proposed`, 0 approved.
- Progres terbaru: **184/298 reviewed**, 114 belum direview; 18 dari yang belum direview sudah `content_pass`, sedangkan 96 masih menunggu gate konten.
- Total mapping review events: 589; 0 approved. Release predicate tetap 0/304. Generator tetap disabled; V1 RPC dan riwayat siswa tidak disentuh.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-15.md`, `docs/v1.1/smp-bi-mapping-review-batch-06.md`, dan `docs/v1.1/smp-math-mapping-review-batch-04.md`.


## Mapping review lanjutan — batch 16 SD Math dan batch 07 SMP BI
- SD Matematika batch 16: satu kandidat diagram batang direview dan dipertahankan pada `SDM_DAT_PEN`.
- SMP Bahasa Indonesia batch 07: dua kandidat berbasis teks direview; satu dipertahankan pada `BI_INF_03` untuk prediksi peristiwa dan satu pada `BI_TXT_04` untuk informasi tersurat.
- Tiga event review append-only dicatat; seluruh mapping tetap `proposed`; tidak ada approval.
- Progres terbaru: **187/298 reviewed**, 111 belum direview; 15 di antaranya sudah `content_pass` tetapi masih menunggu telaah mapping/evidence, sedangkan 96 menunggu gate konten.
- Total mapping review events: 589; 0 approved. Release predicate tetap 0/304.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-16.md` dan `docs/v1.1/smp-bi-mapping-review-batch-07.md`.


## Koreksi konsolidasi — status database terbaru 6 Desember 2026

Catatan ini menjadi sumber angka terbaru apabila bagian historis di atas menampilkan progres yang lebih lama.

- Gate untuk 304 soal aktif: 198 `content_pass`, 106 held (87 `hold_visual`, 10 `hold_source`, 5 `hold_evidence`, 4 `hold_safety`), 0 `revised_pending_recheck`, dan 0 `pending_review`.
- Mapping primary: 298 `proposed`, 2 `rejected`, 4 belum dipetakan; 187/298 mapping `proposed` telah direview, 111 belum direview.
- Dari 111 yang belum direview, 15 sudah `content_pass` tetapi menunggu verifikasi stimulus visual/tabel/gambar (SD Matematika 11, SMP Bahasa Indonesia 1, SMP Matematika 3); 96 masih menunggu penyelesaian gate konten.
- Seluruh mapping hasil review tetap `proposed`; 0 approved. Release predicate 0/304.
- Antrean 15 kandidat tercatat pada `docs/v1.1/visual-evidence-review-queue-2026-12-06.md`. Tidak ada keputusan paksa tanpa bukti visual yang tepat.
- Gate events: 652; mapping review events: 589. Tidak ada perubahan pada status aktif soal atau riwayat jawaban siswa dalam pemeriksaan antrean ini.
- Generator tetap disabled; RPC V1 tidak disentuh; PR #11 tetap Draft, belum merge, dan tidak ada deployment production.


## Revisi soal untuk menyelesaikan blocker konten — 6 Desember 2026

- Tiga soal Matematika SD direvisi dari sumber yang tersedia, bukan sekadar mengganti status gate:
  - `30677748-0163-4411-939f-d50d5f4a529f`: konteks diganti menjadi stok bahan bengkel dengan tabel dua kriteria yang lengkap; jawaban multi-pilih diverifikasi ulang.
  - `19874b53-4db8-4adb-8650-021dd7408716`: seluruh rincian belanja, harga, diskon, dan uang yang diserahkan ditulis eksplisit sehingga tidak lagi bergantung pada gambar eksternal.
  - `0317891e-97a4-4781-9da8-9eccf78a562a`: dimensi kotak terbuka dan rubik dijelaskan lengkap; pernyataan dan pembahasan luas/volume dikoreksi.
- Ketiganya melalui `revised_pending_recheck` dan lulus recheck menjadi `content_pass`. Teks, opsi/kunci, stimulus, hint, dan pembahasan dibaca ulang setelah perubahan.
- Gate terbaru 304 soal: **201 content_pass**, 85 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 103 masih held. Tidak ada soal dihapus/dinonaktifkan.
- Dari mapping primary yang belum direview, 18 kini sudah `content_pass` dan 93 masih menunggu gate konten. Seluruh mapping hasil review tetap `proposed`; 0 approved.
- Laporan: `docs/v1.1/question-revision-pass-batch-01-2026-12-06.md`.
- Tidak ada perubahan pada riwayat siswa, RPC V1, generator flag, atau deployment production.


## Pembaruan lanjutan revisi soal — status database terbaru 6 Desember 2026

- Dua butir Matematika SD tambahan direvisi menjadi stimulus teks mandiri dan lulus recheck:
  - `0f24f69e-a274-4c2b-aa92-282564382d20`: sudut segitiga A=68°, C=47°, sehingga x=65°; kunci [Benar, Benar, Salah].
  - `15d3cac6-5839-4628-b8c1-f42ea03d66f3`: susunan kardus 4×3×3=36; tampak atas 12; kunci opsi A.
- Total revisi yang berhasil lulus recheck pada batch ini: 5 soal SD Matematika.
- Gate terbaru: **203 content_pass**, 83 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 304, sehingga 101 masih held.
- Dari mapping primary yang belum direview, 20 kini `content_pass` dan 91 masih menunggu gate konten. Semua mapping tetap non-approved.
- Event gate append-only: 662. Tidak ada perubahan status aktif soal atau riwayat siswa.
- Laporan lengkap: `docs/v1.1/question-revision-pass-batch-01-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment.


## Rekap terbaru revisi mandiri soal — 6 Desember 2026

- Tiga butir tambahan SD Matematika direvisi dan lulus recheck: `8f3d399d-90cd-40c9-aa24-8cf5e99ba06e` (data panen stroberi), `1d8c38bf-f044-454f-8d93-6cd760d9c23b` (jarak/kecepatan/waktu), dan `4429352c-ce3c-488a-89de-d50c3f4be8be` (skala peta).
- Total keseluruhan batch revisi yang lulus recheck: **8 butir**. Semua stimulus yang sebelumnya bergantung pada visual eksternal kini dinyatakan lengkap dalam teks; opsi, kunci, hint, dan pembahasan dibaca ulang.
- Gate database terbaru: **206 content_pass**, 80 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 304 dan 98 masih held.
- Mapping primary belum direview: 23 sudah `content_pass`, 88 masih menunggu gate konten. Mapping tetap 0 approved.
- Gate event log: 668. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/question-revision-pass-batch-01-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Status terkini setelah sembilan revisi soal — 6 Desember 2026

- Butir SD Matematika `ad9cc7fd-a782-4687-9102-a9ca5e953a77` juga direvisi menjadi stimulus teks mandiri; jumlah tanaman yang sebelumnya hanya tampak pada diagram kini tersedia lengkap dan kunci diperiksa ulang.
- Total batch revisi: **9 butir lulus recheck**.
- Gate database: **207 content_pass**, 79 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 304, 97 masih held.
- Mapping primary belum direview: 24 sudah `content_pass`, 87 masih menunggu gate konten. Mapping approved tetap 0.
- Gate event log: 670. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/question-revision-pass-batch-01-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Pembaruan revisi Matematika SMP — batch 02 (6 Desember 2026)

- Empat soal Matematika SMP berhasil direkonstruksi menjadi stimulus teks mandiri dan lulus recheck: fungsi linear, SPLDV konteks bazar, sudut berpelurus, dan model biaya air.
- Semua angka yang diperlukan kini eksplisit; perhitungan, opsi/kunci, hint, pembahasan, dan mirror text/options/key diverifikasi setelah perubahan.
- Total gate terbaru untuk 304 soal aktif SD/SMP BI/Matematika: **211 content_pass**, 75 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; 93 masih held.
- Mapping primary yang belum direview: 28 sudah `content_pass`, 83 masih menunggu gate konten. Empat mapping batch ini tetap `proposed` dan belum direview; total approved tetap 0.
- Gate event log: 678. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/smp-math-question-revision-batch-02-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Pembaruan setelah tujuh revisi Matematika SMP — 6 Desember 2026

- Tiga butir tambahan direvisi dan lulus recheck: modus data 12 minggu, pola susunan batu bata, dan perbandingan luas juring. Total batch Matematika SMP #02 menjadi **7 soal lulus recheck**.
- Gate database terbaru: **214 content_pass**, 72 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 304, 90 masih held.
- Mapping primary belum direview: 31 sudah `content_pass`, 80 masih menunggu gate. Semua mapping batch #02 tetap `proposed`; approved tetap 0.
- Gate event log: 684. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/smp-math-question-revision-batch-02-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Status setelah delapan revisi Matematika SMP batch 02 — 6 Desember 2026

- Satu butir tambahan tentang pembagian persediaan minyak direvisi dengan volume tangki dan kapasitas jeriken yang lengkap, lalu lulus recheck. Total batch 02 kini **8 soal lulus recheck**.
- Gate database terbaru: **215 content_pass**, 71 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 304, 89 masih held.
- Mapping primary belum direview: 32 sudah `content_pass`, 79 masih menunggu gate. Mapping batch 02 tetap `proposed`; approved tetap 0.
- Gate event log: 686. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/smp-math-question-revision-batch-02-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Status terbaru — sembilan revisi Matematika SMP batch 02

- Soal relasi dan fungsi direkonstruksi menjadi daftar domain-kodomain serta pasangan relasi yang eksplisit; lulus recheck. Total batch 02 kini **9 soal lulus recheck**.
- Gate database: **216 content_pass**, 70 `hold_visual`, 4 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 304, 88 masih held.
- Mapping primary belum direview: 33 sudah `content_pass`, 78 masih menunggu gate. Mapping batch 02 tetap `proposed`; approved tetap 0.
- Gate event log: 688. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/smp-math-question-revision-batch-02-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Revisi Bahasa Indonesia SD batch 02 — status 6 Desember 2026

- Dua butir tambahan direvisi dan lulus recheck: menyusun kalimat menjadi paragraf padu serta penulisan kata depan `di/ke`.
- Gate database terbaru: **218 content_pass**, 70 `hold_visual`, 2 `hold_evidence`, 10 `hold_source`, 4 `hold_safety`; total 304, 86 masih held.
- Mapping primary belum direview: 35 sudah `content_pass`, 76 masih menunggu gate. Mapping tetap `proposed`; approved tetap 0.
- Gate event log: 692. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/sd-bi-question-revision-batch-02-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Revisi SD batch 03 — status terbaru 6 Desember 2026

- Dua soal tambahan berstatus hold-evidence berhasil direvisi menjadi stimulus mandiri dan lulus recheck: evaluasi kesesuaian judul bacaan serta perubahan jumlah kendaraan di area parkir.
- Gate database terbaru: **220 content_pass**, 70 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304, 84 masih held. Tidak ada hold-evidence yang tersisa.
- Gate event log: 696. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/sd-question-revision-batch-03-2026-12-06.md`.
- Mapping tetap perlu direview terpisah; generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Mapping Review SMP Matematika batch 05 — 6 Desember 2026

- Sembilan mapping primary direview setelah soal lulus content gate. Empat mapping diperhalus ke subelemen yang lebih tepat: hubungan sudut, luas juring, modus data, dan operasi bilangan/keterbagian kapasitas.
- Seluruh sembilan mapping tetap `proposed`; tidak ada approval otomatis.
- Total mapping primary: 394; sudah direview 198; approved 0. Event review mapping append-only: 598.
- Laporan: `docs/v1.1/smp-math-mapping-review-batch-05.md`.
- Gate konten tidak berubah pada batch mapping ini; generator tetap disabled; V1 RPC tidak disentuh; tidak ada deployment.


## Revisi visual batch 04 — status 6 Desember 2026

- Dua soal SD direvisi menjadi stimulus mandiri dan lulus recheck: deskripsi kawasan jalan kota untuk Bahasa Indonesia serta data ukuran sepatu dan tabel frekuensi untuk Matematika.
- Gate terbaru: **222 content_pass**, 68 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304, 82 masih held.
- Mapping primary belum direview: 26 sudah content_pass, 76 masih menunggu gate. Approved tetap 0.
- Gate event log: 700. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/sd-smp-question-revision-batch-04-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.

## Mapping Review SD Matematika batch 06 — 6 Desember 2026

- Sebelas mapping primary ditinjau terhadap tuntutan utama soal dan deskripsi subelemen framework.
- Kandidat dipetakan lebih spesifik ke Pengukuran, Objek Geometri, Bilangan Rasional, dan Penyajian/Penggunaan Data.
- Seluruh 11 mapping tetap `proposed`; tidak ada approval otomatis.
- Total mapping primary: 394; reviewed 209; approved 0. Event review mapping append-only: 609.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-06.md`.


## Mapping Review SD Matematika batch 06 — 6 Desember 2026

- Sebelas mapping primary ditinjau terhadap tuntutan utama soal dan deskripsi subelemen framework; diarahkan ke Pengukuran, Objek Geometri, Bilangan Rasional, atau Penyajian/Penggunaan Data.
- Seluruh 11 mapping tetap `proposed`; tidak ada approval otomatis.
- Total mapping primary: 394; reviewed 209; approved 0. Event review mapping append-only: 609.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-06.md`.


## Revisi visual batch 05 — status 6 Desember 2026

- Dua soal SD direvisi menjadi stimulus teks mandiri dan lulus recheck: tabel jumlah siswa selama enam tahun ajaran serta perhitungan kapasitas akuarium.
- Gate terbaru: **224 content_pass**, 66 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304, 80 masih held.
- Mapping primary belum direview: 17 sudah `content_pass`, 74 masih menunggu gate. Approved tetap 0.
- Gate event log: 704. Tidak ada soal dihapus/dinonaktifkan atau riwayat jawaban siswa diubah.
- Laporan: `docs/v1.1/sd-smp-question-revision-batch-05-2026-12-06.md`.
- Generator disabled; RPC V1 tidak disentuh; PR tetap Draft; tidak ada deployment production.


## Mapping Review SD Matematika batch 07 — 6 Desember 2026

- Tiga kandidat direview setelah verifikasi stimulus dan pembahasan: konversi jarak antarkandang, pecahan/persen halaman buku, dan luas layang-layang.
- Semua tetap `proposed`; tidak ada approval. Total mapping primary reviewed 212/394, approved 0; event review log 612.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-07.md`.


## Mapping Review SD Matematika batch 17 — 6 Desember 2026

- Tiga mapping direview setelah data stimulus dan pembahasan terverifikasi: volume akuarium, tabel jumlah siswa, serta konversi pecahan ke persen.
- Semua tetap `proposed`; tidak ada approval. Total mapping primary reviewed 215/394, approved 0; event review log 615.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-17.md`.


## Revisi visual batch 06 — 6 Desember 2026

- Dua soal SD Matematika direvisi menjadi stimulus teks mandiri: jadwal kursus berulang dan penyambungan tiga tongkat. Keduanya lulus recheck; semua tanggal, panjang, operasi, opsi, dan kunci diverifikasi.
- Gate tetap 224 `content_pass`, 66 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304, 80 masih held. Gate event log 708.
- Laporan: `docs/v1.1/sd-smp-question-revision-batch-06-2026-12-06.md`.

## Mapping Review SD Matematika batch 18 — 6 Desember 2026

- Empat mapping ditelaah setelah stimulus lengkap tersedia: jadwal/KPK, panjang tongkat sambungan, pembacaan diagram protein, dan keliling bangun gabungan.
- Semua tetap `proposed`; tidak ada approval. Total mapping primary reviewed 219/394, approved 0; event review log 619.
- Dari mapping primary yang belum direview, 7 sudah `content_pass` dan 74 masih menunggu gate konten. Kandidat dengan visual/sumber yang belum tersedia tetap tidak dipaksakan.
- Laporan: `docs/v1.1/sd-math-mapping-review-batch-18.md`.


## Revisi visual batch 07 — enam soal Matematika SMP

- Enam soal SMP direvisi menjadi stimulus teks mandiri berdasarkan angka/ekspresi yang tersimpan dalam pembahasan: volume tangki dan kemasan, unsur bentuk aljabar, pertidaksamaan linear, operasi pangkat, kesebangunan persegi panjang, dan peluang setelah pengambilan.
- Keenamnya lulus recheck; semua perhitungan, opsi, kunci, dan mirror diverifikasi.
- Gate terbaru: **230 content_pass**, 60 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304, 74 masih held. Gate event log: 720.
- Laporan: `docs/v1.1/sd-smp-question-revision-batch-07-2026-12-06.md`.

## Mapping Review SMP Matematika batch 06 — 6 Desember 2026

- Enam mapping ditinjau setelah soal lulus content gate: volume/kapasitas, bentuk aljabar, pertidaksamaan linear, pangkat, kesebangunan, dan peluang.
- Semua tetap `proposed`; tidak ada approval. Total mapping primary reviewed 225/394, approved 0; event review log 625.
- Antrean mapping yang belum direview: 7 sudah `content_pass`, 74 masih menunggu gate konten.
- Laporan: `docs/v1.1/smp-math-mapping-review-batch-06.md`.


## Revisi visual batch 08 — tiga soal Matematika SMP

- Tiga soal direvisi menjadi stimulus teks mandiri: rata-rata waktu per minggu selama tiga fase, peluang telur berdasarkan usia, dan bentuk aljabar total belanja. Semua hitungan dan kunci diperiksa ulang.
- Gate terbaru: **233 content_pass**, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304, 71 masih held. Gate event log: 726.
- Laporan: `docs/v1.1/sd-smp-question-revision-batch-08-2026-12-06.md`.

## Mapping Review SMP Matematika batch 07 — 6 Desember 2026

- Tiga mapping ditinjau setelah soal lulus gate: rata-rata data, peluang kejadian tunggal, dan bentuk aljabar.
- Semua tetap `proposed`; tidak ada approval. Total mapping primary reviewed 228/394, approved 0; event review log 628.
- Antrean mapping belum direview: 7 sudah `content_pass`, 68 masih menunggu gate konten.
- Laporan: `docs/v1.1/smp-math-mapping-review-batch-07.md`.


## Triase bukti visual batch 01 — 6 Desember 2026

- Sampel antrean `hold_visual` SD/SMP ditelaah dari record stem, stimulus, opsi, kunci, hint, dan pembahasan.
- Pada sampel yang diperiksa, data visual atau tabel sumber belum cukup untuk merekonstruksi seluruh stimulus dan memverifikasi semua pernyataan. Sebagian pembahasan hanya menyimpan hasil/angka parsial; hal ini tidak cukup untuk mengesahkan kunci.
- Tidak ada item yang dinaikkan gate-nya secara spekulatif. Tidak ada perubahan isi/kunci, status aktif, atau riwayat jawaban siswa dalam triase ini.
- Snapshot database diverifikasi ulang: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304. Mapping approved tetap 0.
- Laporan: `docs/v1.1/visual-evidence-triage-batch-01-2026-12-06.md`.
- Generator tetap disabled; RPC V1 tidak disentuh; PR #11 tetap Draft; tidak ada merge atau deployment production.


## Triase bukti visual batch 02 — 6 Desember 2026

- Tujuh record `hold_visual` Matematika SMP ditelaah dengan membandingkan stem, opsi, kunci, hint, pembahasan, dan payload stimulus.
- Data teks yang tersedia belum cukup untuk memulihkan dan memverifikasi keseluruhan visual/opsi pada kandidat yang diperiksa. Tidak ada butir yang memenuhi syarat untuk dinaikkan gate-nya.
- Semua kandidat tetap `hold_visual`; tidak ada perubahan isi/kunci, status aktif, mapping, atau riwayat jawaban siswa.
- Snapshot gate terverifikasi: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; total 304.
- Laporan: `docs/v1.1/visual-evidence-triage-batch-02-2026-12-06.md`.
- Mapping approved tetap 0; generator tetap disabled; V1/RPC V1 tidak disentuh; tidak ada merge atau deployment production.


## Triase bukti sumber batch 01 — 6 Desember 2026
- Sepuluh butir `hold_source` SD/SMP BI/Matematika ditelaah ulang pada record soal, stimulus, opsi/kunci, hint, pembahasan, dan metadata URL.
- Aset resmi Pusmendik yang dicoba dibuka tidak dapat diakses melalui pemeriksa web; tidak ada bukti sumber lengkap yang cukup untuk mengesahkan kunci.
- Seluruh 10 butir tetap `hold_source`; tidak ada perubahan soal/kunci/stimulus/status aktif/riwayat siswa.
- Snapshot database terverifikasi: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety` (304 total).
- Laporan: `docs/v1.1/source-evidence-triage-batch-01-2026-12-06.md`.

## Mapping review lanjutan — batch 08
- Tiga primary mapping direview setelah pemeriksaan ulang bukti: visualisasi sisi dadu SD, pecahan bagian kue SD, dan inferensi hubungan peristiwa pada teks SMP Bahasa Indonesia.
- Ketiganya tetap `proposed`; tidak ada approval. Tiga event review append-only tercatat.
- Tiga kandidat lain yang masih bergantung pada aset eksternal/visual atau data stimulus yang belum dapat diverifikasi tidak dipaksakan untuk direview.
- Snapshot database: 229 primary mapping `proposed` telah memiliki catatan review; 0 approved. Total event mapping review: 631.
- Gate konten tidak berubah. Generator tetap disabled; V1/RPC V1 tidak disentuh; PR #11 tetap Draft; tidak ada merge/deployment.


## Mapping review batch 09 — 6 Desember 2026
- Empat primary mapping SD/SMP Matematika yang telah `content_pass` direview terhadap tuntutan kompetensi dan node kerangka.
- Kandidat luas bangun gabungan dinilai paling sesuai ke `SDM_GEO_PEN`; dua soal persentase cashback ke `SMPM_BIL_REAL`; soal pola susunan bertingkat ke `SMPM_ALJ_BARISAN`.
- Keempatnya tetap `proposed`; empat event append-only tercatat. Tidak ada approval.
- Tidak ada lagi primary mapping in-scope berstatus `content_pass` yang belum memiliki catatan review.
- Snapshot database: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; primary mapping 392 `proposed`, 2 `rejected`, 0 `approved`; 233 catatan review; 635 review events.
- Laporan: `docs/v1.1/mapping-review-batch-09-2026-12-06.md`.


## Audit integrasi diagnosis V1.1 — 6 Desember 2026

- Modul `src/lib/v1_1DiagnosticAnalysis.mjs` dan unit tests tersedia, tetapi alur submit ujian pada `StudentExamPortal.tsx` yang diperiksa masih memakai `buildCognitiveAnalysis` berbasis label kompetensi teks.
- Integrasi diagnosis kompetensi V1.1 end-to-end belum terbukti. Jalur V1 tidak diubah.
- Tindak lanjut wajib: jalur ujian V1.1 terisolasi, filter soal dengan gate/mapping/framework sah, bawa ID node kompetensi kanonis, persistensi terpisah, dan tes integrasi end-to-end.
- Generator tetap nonaktif; tidak ada perubahan jawaban/riwayat siswa, soal, kunci, mapping, gate, RPC, merge, atau deployment.
- Laporan: `docs/v1.1/diagnostic-integration-audit-2026-12-06.md`.


## Desain integrasi diagnosis V1.1 — 6 Desember 2026

- CI run `47594455586` pada head `ca07c561334fa07dc4cc91c177588974b438d94b` selesai **success** untuk build, lint, Edge Function type-check, scope/generator, tes diagnosis, dan migrasi PostgreSQL terkait.
- Pemeriksaan skema menemukan tabel historis `assessment_sessions` dan `diagnostic_sessions`, tetapi tidak ada tabel persistensi diagnosis V1.1 terisolasi. Keduanya tidak akan dipakai ulang agar riwayat V1 tidak tercampur.
- `panduin-api` saat ini memakai autentikasi sesi kurator; itu tidak cukup untuk endpoint diagnosis murid. Jalur murid harus memakai autentikasi murid server-side yang diverifikasi secara terpisah.
- Snapshot gate saat pemeriksaan: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`; mapping primary 298 `proposed`, 2 `rejected`, 0 `approved`.
- Karena 0 mapping approved, belum ada soal yang memenuhi predicate rilis. Tidak ada paket ujian V1.1 yang boleh dibentuk.
- Dokumen desain: `docs/v1.1/diagnostic-integration-design-2026-12-06.md`.
- Belum ada perubahan kode diagnosis murid, skema, RPC V1, atau riwayat siswa pada tahap desain ini. Feature flag diagnosis harus tetap OFF sampai autentikasi, persistensi terisolasi, API, dan tes E2E lulus.


## Audit adjudikasi mapping dan autentikasi murid — 6 Desember 2026

- Audit skema menunjukkan `reviewer_ref` pada tabel mapping adalah teks bebas, bukan identitas akun/sesi terverifikasi. Trigger log mewajibkan catatan untuk status review, tetapi tidak memastikan reviewer independen atau dua tahap persetujuan. Event append-only menjaga jejak perubahan, bukan independensi.
- Snapshot terbaru: 304 soal aktif SD/SMP BI/Matematika; gate 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`. Primary mapping 298 `proposed`, 2 `rejected`, 0 `approved`, 4 belum dipetakan. Predicate rilis tetap 0 soal eligible.
- Keputusan: tidak ada mapping yang disetujui sampai identitas adjudikator terverifikasi dan berbeda dari reviewer sebelumnya. Label batch tidak dianggap identitas reviewer.
- Fungsi login murid sudah membuat token sesi 12 jam dan menyimpan digest ke `student_auth_sessions` (RLS + FORCE RLS). Namun, `src/App.tsx` saat ini membuang token yang dikembalikan dan menyimpan kredensial aktif di localStorage; portal V1.1 harus melakukan autentikasi ulang dan menggunakan token di memori portal, bukan memakai sesi kurator atau NISN saja.
- Tidak ada perubahan database, soal, mapping, gate, jawaban/riwayat siswa, RPC V1, generator, merge, atau deployment dalam audit ini.
- Laporan: `docs/v1.1/mapping-adjudication-and-student-auth-audit-2026-12-06.md`.


### Identitas reviewer independen — temuan teknis lanjutan
- Ditemukan sesi staf terverifikasi melalui `staff_login_with_pin` dan `staff_monitoring_sessions`: token digest, `staff_id`, expiry, dan revoke status; role akun mencakup teacher, headmaster, supervisor, super_admin.
- Tabel sesi staf tidak memiliki RLS/policy, sehingga validasi hanya boleh melalui Edge Function server-side; jangan beri akses langsung ke klien.
- Role reviewer pertama dan adjudikator kedua belum ditetapkan secara kebijakan. Tidak ada mapping yang disetujui; independensi harus divalidasi dengan `staff_id` berbeda, bukan `reviewer_ref` teks.


## Penyederhanaan approval mapping oleh Admin Dinas — 6 Desember 2026
- Sesuai arahan pemilik proyek, tidak ada alur dua reviewer/adjudikator. Persetujuan akhir dilakukan satu pihak: Admin Dinas dengan akun aktif role `super_admin`.
- Tab `Approve Mapping V1.1` ditambahkan pada dashboard Admin. Antrean hanya menampilkan primary mapping `proposed` yang soal aktif SD/SMP BI/Matematika berstatus `content_pass` dan node/kerangka resmi `verified` cocok.
- Admin dapat Approve atau Tolak; catatan opsional. Server memvalidasi sesi staf + role Admin dan merekam `admin:<staff_id>` beserta event audit.
- API: `admin_list_v1_1_mapping_approvals`, `admin_review_v1_1_mapping`; UI: `src/components/V11MappingApprovalPanel.tsx`.
- Migration guard baru: `supabase/migrations/20261206120000_pandu_tka_v1_1_admin_mapping_approval_guard.sql`. Belum diterapkan ke database aktif.
- Preflight read-only: 228 mapping memenuhi syarat tampil pada antrean Admin. Ini bukan approval; status approved database tetap 0 sampai Admin benar-benar memutuskan.
- Belum ada hasil CI untuk head implementasi terbaru. PR #11 tetap Draft/unmerged, tidak ada deployment. Generator tetap disabled; V1 dan riwayat murid tidak diubah.

- Tes PostgreSQL disposable untuk guard approval Admin ditambahkan pada `tests/sql/admin_mapping_approval_guard_test.sql` dan dihubungkan ke workflow `validate-v1-1.yml`; mencakup approval Admin aktif yang valid, penolakan role non-Admin, dan penolakan soal yang masih held.
