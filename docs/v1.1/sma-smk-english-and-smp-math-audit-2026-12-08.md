# Audit SMA/SMK Bahasa Inggris dan empat soal Matematika SMP — 8 Desember 2026

## Status pekerjaan

- Audit database dilakukan secara read-only.
- Perluasan release gate dan batasan penyimpanan asesmen disiapkan sebagai migrasi baru di branch V1.1.
- Tidak ada migrasi yang dijalankan pada Supabase aktif.
- Tidak ada mapping yang dibuat, disetujui, atau diubah pada database aktif.
- Tidak ada framework SMA/SMK yang dinaikkan ke status `verified`.

## 1. SMA/SMK Bahasa Inggris

Snapshot database V1.1:

- 45 soal aktif dengan `jenjang = SMA/SMK` dan `mapel = Bahasa Inggris`.
- 90 baris mapping primary `proposed`, dua baris untuk setiap soal.
- Kedua mapping per soal menunjuk kode kompetensi yang sama pada dua framework version berbeda (SMA dan SMK); ini bukan dua kompetensi yang berbeda.
- Kedua framework version masih `draft`.
- Gate belum tersedia untuk 45 soal tersebut sebelum migrasi perluasan diterapkan.

### Verifikasi sumber resmi

Sumber primer adalah Peraturan Kepala BSKAP Nomor 045/H/AN/2025 tentang Kerangka Asesmen TKA Jenjang SMA/MA/Sederajat dan SMK/MAK, ditetapkan 14 Juli 2025.

Dokumen resmi menetapkan satu kerangka yang mencakup SMA/MA/sederajat dan SMK/MAK. Bahasa Inggris merupakan mata uji wajib pada kedua kelompok jenjang. Bagian Bahasa Inggris menyebut tiga kompetensi dan 17 subkompetensi: 5 tekstual, 7 inferensial, dan 5 evaluasi/apresiasi.

Sumber:
- PDF resmi Perkaban 045/H/AN/2025: https://pusmendik.kemendikdasmen.go.id/uploads/regulasi/5512_Salinan%20Perkaban%20Nomor%2045%20Tahun%202025%20tentang%20Kerangka%20Asesmen%20TKA_SMA_MA%20dan%20SMK_MAK.pdf
- Portal kerangka TKA Bahasa Inggris wajib: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/?jenis=mata-pelajaran-wajib&mapel=bahasa-inggris

### Ketidaksesuaian struktur framework saat ini

Perbandingan terhadap tabel kompetensi Bahasa Inggris pada PDF resmi (halaman tercetak 19–20) menunjukkan:

- Struktur database saat ini berisi 3 kompetensi dan 11 subkompetensi per framework version.
- Struktur resmi berisi 3 kompetensi dan 17 subkompetensi.
- Ada enam subkompetensi resmi yang belum direpresentasikan.
- Beberapa label/kode subkompetensi yang ada tidak sama maknanya dengan rumusan resmi, sehingga tidak boleh dianggap sebagai padanan hanya berdasarkan kode yang mirip.
- Semua node belum memiliki `source_page`.

**Keputusan audit:** kedua framework tetap `draft`. Jangan mengubahnya menjadi `verified` dan jangan menyetujui mapping sebelum struktur node diperbaiki, provenance halaman diisi, dan 45 soal ditelaah ulang terhadap kompetensi resmi. Dua mapping primary per soal juga harus ditata sebagai satu primary yang jelas; batas unik saat ini hanya mencegah lebih dari satu primary berstatus approved, bukan lebih dari satu primary proposed.

## 2. Empat soal Matematika SMP tanpa primary mapping

Keempat soal tetap belum dipetakan pada snapshot aktif:

| ID soal | Tuntutan soal | Catatan audit |
|---|---|---|
| 07eefea3-2a75-402a-8f5d-2014076d7eac | Menilai pernyataan tentang antrean/proses donor darah | Stimulus merujuk diagram alur eksternal yang belum berhasil diverifikasi. |
| 6338d5cc-a7e1-4170-b0c0-6eddbfeb30d2 | Menentukan kemungkinan kejadian pada proses donor darah | Memerlukan pembacaan diagram alur dan durasi proses secara utuh. |
| 9a04de6c-f94f-4545-9d1c-c5e48d122938 | Menentukan koordinat lahan kosong pada peta pekarangan | Memerlukan ilustrasi koordinat; daftar subelemen SMP yang tersedia belum memiliki node eksplisit untuk bidang koordinat. |
| e86b3735-cacd-4d1f-8900-cd668da3ba11 | Menentukan tahap proses donor darah setelah 25 menit | Memerlukan diagram alur dan waktu tiap tahap. |

Tiga soal donor darah berpotensi terkait penalaran kuantitatif/waktu, tetapi node `SMPM_BIL_REAL` tidak boleh dipilih hanya dari konteks angka tanpa memverifikasi diagram dan operasi matematis yang benar-benar dituntut. Soal koordinat juga tidak boleh dipaksa masuk ke node transformasi geometri jika tuntutan sebenarnya hanya membaca posisi pada bidang koordinat.

**Keputusan audit:** jangan membuat mapping otomatis untuk keempat butir. Pertahankan status belum dipetakan sampai ilustrasi asli dan tuntutan matematisnya dapat diverifikasi. Semua mapping yang kelak dibuat harus berstatus `proposed`.

## 3. Perubahan skema V1.1 yang disiapkan

Migrasi `20261208150000_v1_1_extend_sma_smk_english_release_scope.sql`:

- Mengizinkan gate untuk `SMA/SMK — Bahasa Inggris`.
- Mendaftarkan 45 soal aktif SMA/SMK Bahasa Inggris sebagai `pending_review`; tidak ada status `content_pass` otomatis.
- Memperluas nilai jenjang/mapel yang dapat disimpan pada sesi asesmen dan hasil diagnosis untuk SMA/SMK serta Bahasa Inggris.
- Memperluas release predicate agar soal gabungan SMA/SMK hanya dapat cocok dengan framework Bahasa Inggris berjenjang SMA atau SMK yang sudah `verified`, mapping primary yang `approved`, dan gate `content_pass`.

Migrasi ini hanya persiapan skema. Karena framework Bahasa Inggris masih `draft` dan mapping masih `proposed`, soal tetap tidak eligible untuk diagnosis. Endpoint asesmen dan alur token/jadwal sekolah juga masih memerlukan penyesuaian dan tes terpisah sebelum diagnosis SMA/SMK dapat diaktifkan.

## 4. Kriteria sebelum diagnosis SMA/SMK Bahasa Inggris dibuka

1. Lengkapi dan cocokkan seluruh 20 node (3 kompetensi + 17 subkompetensi) terhadap Perkaban 045/H/AN/2025.
2. Catat provenance halaman resmi pada setiap node.
3. Konsolidasikan dua framework SMA/SMK menjadi satu kerangka yang tidak menghasilkan dua primary mapping untuk setiap soal.
4. Audit ulang 45 soal satu per satu terhadap stimulus, pertanyaan, opsi, kunci, dan node resmi.
5. Pastikan gate konten selesai dan mapping tetap `proposed` sampai keputusan Admin.
6. Perbarui API Admin dan endpoint asesmen agar menggunakan framework bersama yang tepat, serta memeriksa jenjang sekolah SMA/SMK dan mata uji Bahasa Inggris.
7. Uji login murid sintetis, token/jadwal, pembuatan asesmen, snapshot soal, simpan/resume, submit, scoring server-side, hasil diagnosis, dan laporan.
8. Pertahankan generator soal dalam keadaan nonaktif; tidak ada publikasi atau persetujuan otomatis.

## 5. Status akhir

- 349 soal dalam cakupan audit: 304 SD/SMP BI/Matematika + 45 SMA/SMK Bahasa Inggris.
- 45 soal SMA/SMK Bahasa Inggris direncanakan masuk gate `pending_review` melalui migrasi.
- 4 soal SMP Matematika tetap belum dipetakan sampai bukti visual diverifikasi.
- Tidak ada mapping yang disetujui.
- Tidak ada data Supabase aktif, V1 production, merge PR, atau deployment yang diubah.
