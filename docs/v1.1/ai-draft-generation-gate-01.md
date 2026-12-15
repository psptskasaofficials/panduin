# V1.1 — Gerbang Generate Draf Soal Berbasis Kerangka Resmi

## Tujuan

Menyiapkan aksi `draft_v1_1` pada Edge Function `panduin-api` untuk membantu kurator membuat draf soal pada kompetensi yang sudah tercatat di `tka_framework_versions` dan `tka_competency_nodes`.

Aksi ini membuat **satu draf**, bukan paket ujian langsung. Paket ujian murid tetap dibentuk dari bank soal yang telah lolos kurasi dan persetujuan.

## Gerbang wajib

1. Sesi kurator harus valid melalui RPC `curator_get_workspace`.
2. Jenjang berasal dari sekolah pada sesi kurator; klien tidak dapat mengganti jenjang.
3. Versi kerangka harus cocok dengan jenjang dan mata uji, serta berstatus `verified`.
4. Node sasaran harus berada di versi kerangka tersebut dan bertipe `subkompetensi` atau `subelemen`.
5. Level kognitif resmi, jika diberikan, harus berupa node `level_kognitif` pada versi kerangka yang sama.
6. Target penguasaan internal harus salah satu dari `intervensi`, `level_0`, `level_1_2`, `cakap`, atau `mahir`.
7. Bentuk soal dan kunci jawaban diperiksa ulang oleh validator server sebelum draf dikembalikan.

## Pemisahan konsep

- `targetLevel` adalah target penguasaan internal bank soal.
- `cognitiveLevelNodeId` menunjuk level kognitif resmi, jika kerangka mata uji mendefinisikannya.
- Keduanya tidak boleh dipertukarkan atau disimpulkan satu sama lain oleh AI.

## Kontrak aksi

Aksi baru: `draft_v1_1`.

Input utama:
- `sessionToken`
- `mapel`
- `frameworkVersionId`
- `competencyNodeId`
- `targetLevel`
- `questionType`
- opsional: `cognitiveLevelNodeId`

Respons sukses membawa draf tervalidasi dan metadata asal kerangka/kompetensi dengan status `generated_unreviewed`.

## Batas keselamatan

- Aksi tidak menyimpan soal ke `question_bank`.
- Aksi tidak mempromosikan draf ke bank latihan atau bank ujian.
- Aksi tidak menyetujui pemetaan kompetensi.
- Evaluasi rubrik dan penyimpanan draf kurator tetap merupakan langkah terpisah.
- Draf wajib diperiksa manusia, termasuk validitas isi, kunci, pembahasan, kesesuaian jenjang, stimulus, dan pemetaan.
- Jika kerangka belum berstatus `verified`, aksi menolak pembuatan draf.

## Kondisi saat implementasi

Pada audit 2026-12-06, seluruh versi kerangka yang sudah di-seed masih berstatus `draft`. Karena itu, aksi baru akan menolak pembuatan draf sampai proses verifikasi kerangka selesai. Ini disengaja agar AI tidak menghasilkan soal berdasarkan taksonomi yang belum disahkan.

## Deployment

Perubahan ini baru berada di branch `feat/pandu-tka-v1-1`. Edge Function produksi belum di-deploy ulang. Aktivasi memerlukan pemeriksaan kode, uji kontrak, dan uji kompatibilitas dengan alur kurator yang sudah berjalan.
