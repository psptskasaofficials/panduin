# PANDU TKA V1.1 — Audit cakupan resmi dan butir tertahan (12)

Tanggal pemeriksaan: 2026-12-06

## 1. Cakupan mata uji resmi

Portal resmi Pusmendik menyatakan:
- SD/MI dan SMP/MTs: Bahasa Indonesia dan Matematika.
- SMA/MA/SMK/MAK: Bahasa Indonesia, Matematika, Bahasa Inggris, serta dua mata pelajaran pilihan.

Sumber:
- https://pusmendik.kemendikdasmen.go.id/tka/
- https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/
- https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/
- https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/

### Cakupan bank saat audit

Bank aktif yang sudah tercatat:
- SD: Bahasa Indonesia dan Matematika.
- SMP: Bahasa Indonesia dan Matematika.
- SMA/SMK: Bahasa Inggris.

Kesenjangan cakupan:
- Bank SMA/SMK belum memiliki Bahasa Indonesia dan Matematika.
- Mata pelajaran pilihan SMA/MA dan SMK/MAK belum menjadi cakupan bank saat ini.
- Karena itu, PANDU TKA belum boleh diklaim mencakup seluruh mata uji resmi SMA/SMK. Cakupan V1.1 harus dinyatakan sesuai bank yang benar-benar tersedia.

## 2. Status fondasi kerangka dan pemetaan

Pemeriksaan database:
- 6 versi kerangka: semuanya masih berstatus `draft`.
- 79 node kompetensi.
- 394 usulan pemetaan untuk 349 soal unik.
- 394 pemetaan masih `proposed`; belum ada yang disetujui.
- Generator `draft_v1_1` pada branch hanya menerima versi kerangka berstatus `verified`, sehingga saat ini secara sengaja belum dapat menghasilkan soal.

Rincian node yang ada:
- SD Bahasa Indonesia: kompetensi dan subkompetensi.
- SD Matematika: elemen dan subelemen.
- SMP Bahasa Indonesia: kompetensi dan subkompetensi.
- SMP Matematika: elemen, subelemen, dan tiga level kognitif resmi.
- SMA/SMK Bahasa Inggris: kompetensi dan subkompetensi.

Catatan: level penguasaan internal (`intervensi`, `level_0`, `level_1_2`, `cakap`, `mahir`) bukan pengganti level/proses berpikir resmi. Keduanya harus tetap dipisahkan.

## 3. Audit soal tanpa pemetaan

Total 41 baris soal belum memiliki pemetaan:
- 37 baris berjenjang `SEMUA` (35 Matematika dan 2 Bahasa Indonesia), termasuk baris nonaktif.
- 4 soal SMP Matematika yang memerlukan pemeriksaan stimulus visual.

Empat soal SMP Matematika yang ditahan:
1. `e86b3735-cacd-4d1f-8900-cd668da3ba11` — alur pelayanan donor darah, urutan tahap setelah 25 menit.
2. `6338d5cc-a7e1-4170-b0c0-6eddbfeb30d2` — kemungkinan kejadian pada alur pelayanan donor darah (MCMA).
3. `07eefea3-2a75-402a-8f5d-2014076d7eac` — situasi beberapa pendonor dan kapasitas pelayanan donor darah.
4. `9a04de6c-f94f-4545-9d1c-c5e48d122938` — koordinat pada peta pekarangan dan ketersediaan lahan.

Keempatnya tetap ditahan sampai diagram/peta sumber diperiksa secara visual. Jangan membuat pemetaan hanya dari teks dan kunci jawaban, sebab visual menjadi bukti inti untuk menentukan kompetensi yang benar.

## 4. Status Edge Function dan biaya

Pemeriksaan source:
- Branch `feat/pandu-tka-v1-1` memuat aksi `draft_v1_1`.
- Edge Function produksi `panduin-api` masih pada versi 6 dan source aktif belum memuat aksi tersebut.
- Ini sesuai keputusan untuk tidak melakukan deployment sebelum kontrak, kompatibilitas, alur UI kurator, dan batas biaya diuji.
- Aksi tersebut memanggil Gemini 2.5 Flash. Jangan melakukan pemanggilan produksi atau menambah penggunaan berbayar sebelum ketersediaan kuota tanpa biaya dipastikan.
- Draf AI harus tetap melalui review manusia dan tidak boleh langsung masuk paket ujian atau bank aktif.

## 5. Regulasi SMK yang perlu dibedakan

Portal unduhan Pusmendik juga memuat Peraturan Kepala BKPDM Nomor 1 Tahun 2026 tentang kerangka asesmen TKA pada SMK/MAK, yang secara khusus membahas mata uji program keahlian. Regulasi ini perlu ditambahkan sebagai cakupan terpisah bila PANDU TKA kelak mengembangkan mata uji program keahlian; jangan otomatis mengganti acuan mata pelajaran wajib Bahasa Inggris dengan regulasi tersebut.

Sumber:
- https://pusmendik.kemendikdasmen.go.id/tka/unduhan/
- https://pusmendik.kemendikdasmen.go.id/uploads/wbbm/7253_Salinan%20Peraturan%20Kepala%20BKPDM%20Nomor%201%20Tahun%202026%20TKA.pdf

## 6. Keputusan audit

- Tidak ada pemetaan baru yang disetujui.
- Tidak ada baris bank soal, kunci, pembahasan, hasil ujian, atau log drill yang diubah.
- Keempat soal visual SMP Matematika tetap ditahan.
- 37 soal `SEMUA` tetap menunggu audit jenjang dan kesesuaian kurikulum.
- Perluasan SMA/SMK Bahasa Indonesia dan Matematika dicatat sebagai gap cakupan resmi, bukan diisi dengan pemetaan spekulatif.
- PR #11 tetap draft; tidak merge dan tidak deploy.
