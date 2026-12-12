# PANDU TKA V1.1 — Fokus SD/SMP dan Hasil Sensus Awal Bank Soal #21

Tanggal pemeriksaan: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Jenis pekerjaan: audit read-only dan dokumentasi  
Cakupan aktif: SD dan SMP — Bahasa Indonesia dan Matematika  
Ditunda: SMA dan SMK

## 1. Keputusan ruang lingkup

Atas arahan pemilik proyek:
- Seluruh pekerjaan pemetaan, audit kompetensi, audit kualitas butir, dan perbaikan kerangka V1.1 dipusatkan pada SD dan SMP.
- SMA dan SMK ditahan. Jangan menambah atau memvalidasi mapping untuk kedua jenjang tersebut pada tahap ini.
- Soal yang terbukti tidak sesuai dengan kerangka SD/SMP atau tidak layak secara substansi boleh dikeluarkan dari cakupan soal V1.1.
- Ketidakadaan mapping saja bukan bukti bahwa soal tidak sesuai. Setiap pengeluaran harus mempunyai alasan berbasis isi soal dan sumber resmi.

## 2. Sumber primer dan cakupan resmi

Sumber primer utama: Peraturan Kepala BSKAP Nomor 047/H/AN/2025 tentang Kerangka Asesmen TKA Jenjang SD/MI/Sederajat dan SMP/MTs/Sederajat, ditetapkan 24 Juli 2025.

URL:
https://pusmendik.kemendikdasmen.go.id/uploads/regulasi/6023_Salinan%20Perkaban%20Nomor%2047%20Tahun%202025%20tentang%20Kerangka%20Asesmen%20TKA_SD_MI%20dan%20SMP_MTs.pdf

Crosswalk halaman PDF (nomor halaman tercetak dalam dokumen):
- Halaman 7–10: jenis soal dan kerangka Bahasa Indonesia SD, termasuk teks informasi/fiksi, karakteristik teks, kompetensi dan subkompetensi.
- Halaman 10–15: kerangka Matematika SD, termasuk bilangan, geometri dan pengukuran, data, serta tiga level kognitif.
- Halaman 16–17: kerangka Bahasa Indonesia SMP, termasuk karakteristik teks informasi/fiksi dan subkompetensi.
- Halaman 18–25: kerangka Matematika SMP, termasuk bilangan, aljabar, geometri dan pengukuran, data dan peluang, serta proses berpikir.

Portal resmi untuk pemeriksaan silang:
- https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/
- https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/

Catatan: kerangka SD dan SMP menggunakan kompetensi Bahasa Indonesia yang berfokus pada membaca dan tiga kelompok kompetensi (pemahaman tekstual, pemahaman inferensial, evaluasi dan apresiasi). Elemen/label legacy bank soal tidak boleh dianggap sebagai taksonomi resmi tanpa crosswalk.

## 3. Sensus awal database (read-only)

Sensus dilakukan pada `public.question_bank` dan tabel mapping V1.1. Hanya hitungan agregat yang dicatat di dokumen ini; tidak ada perubahan data.

| Label jenjang | Mata pelajaran | Soal aktif | Memiliki mapping | Belum memiliki mapping |
|---|---|---:|---:|---:|
| SD | Bahasa Indonesia | 89 | 89 | 0 |
| SD | Matematika | 88 | 88 | 0 |
| SMP | Bahasa Indonesia | 67 | 67 | 0 |
| SMP | Matematika | 60 | 56 | 4 |
| SEMUA | Bahasa Indonesia | 3 | 2 | 1 |
| SEMUA | Matematika | 33 | 0 | 33 |

Ringkasan:
- 304 soal aktif berlabel langsung SD/SMP.
- 300 soal berlabel langsung SD/SMP mempunyai setidaknya satu mapping.
- Empat soal Matematika SMP belum memiliki mapping.
- Ada 36 soal aktif berlabel `SEMUA`; jangan otomatis memasukkannya ke SD atau SMP. Masing-masing harus dinilai terhadap batas materi dan tuntutan kompetensi di kedua jenjang.
- Semua mapping yang diperiksa masih berstatus `proposed`; belum ada mapping yang disetujui.
- Keempat versi kerangka SD/SMP yang ada masih berstatus `draft`. Seluruh 51 node (13 SD Bahasa Indonesia, 7 SD Matematika, 14 SMP Bahasa Indonesia, 17 SMP Matematika) belum memiliki `source_page`.

Angka di atas merupakan snapshot saat pemeriksaan, bukan jaminan jumlah terkini setelah tanggal audit.

## 4. Temuan awal dari inspeksi isi butir

Inspeksi contoh isi butir menunjukkan bahwa audit tidak cukup hanya mencocokkan label kompetensi:
- Ada butir Bahasa Indonesia SD tentang cerita fabel yang petunjuknya justru menyebut ciri pantun. Ini merupakan cacat konsistensi petunjuk dan perlu revisi; bukan alasan otomatis menghapus butir.
- Ada butir Bahasa Indonesia yang bergantung pada gambar/diagram di opsi. Butir demikian harus ditahan untuk pemeriksaan visual, bukan disetujui berdasarkan teks yang diekstrak saja.
- Ada butir dengan opsi teks yang tampak tergabung tanpa spasi atau salah ketik. Perlu pemeriksaan mutu redaksi dan tampilan.
- Empat soal Matematika SMP yang belum memiliki mapping meliputi stimulus alur layanan donor darah dan soal koordinat/peta pekarangan. Keduanya belum dapat dinyatakan di luar kerangka hanya karena belum terpetakan; telaah tuntutan matematis dan aset stimulus diperlukan terlebih dahulu.

Temuan ini bersifat awal dan belum mewakili audit penuh seluruh 304 butir.

## 5. Kriteria keputusan per soal

Setiap soal harus dinilai secara mandiri:
1. Jenjang: tuntutan prasyarat, konteks, representasi, dan kedalaman kompetensi sesuai SD atau SMP.
2. Mata pelajaran: benar-benar mengukur Bahasa Indonesia membaca atau kompetensi Matematika dalam kerangka.
3. Kompetensi: tuntutan utama soal cocok dengan redaksi kompetensi/subkompetensi resmi.
4. Materi: berada dalam cakupan elemen dan sub-elemen resmi jenjang tersebut.
5. Stimulus: lengkap, terbaca, relevan, tidak memberi informasi yang bertentangan.
6. Pertanyaan dan opsi: jelas, satu makna, tidak ambigu, bebas kesalahan substansial.
7. Kunci: tepat, konsisten dengan bentuk soal, dan seluruh opsi/label kategori tervalidasi.
8. Pembahasan dan petunjuk: menjelaskan alasan yang benar dan sesuai dengan butir.
9. Visual: semua gambar, diagram, grafik, peta, tabel, dan opsi berbasis gambar diperiksa secara visual.
10. Redundansi: soal duplikat atau hampir duplikat diidentifikasi agar bank tidak membengkak tanpa variasi kompetensi.

Status audit:
- `pass`: layak dan punya bukti mapping yang kuat.
- `revise`: kompetensi sesuai tetapi butir, kunci, opsi, petunjuk, atau pembahasan perlu diperbaiki.
- `hold_visual`: bukti visual belum dapat diperiksa.
- `insufficient_evidence`: bukti belum cukup untuk memutuskan.
- `out_of_scope`: terbukti tidak mengukur kompetensi TKA SD/SMP yang relevan.
- `reject`: cacat substansial, kunci salah yang tidak dapat diperbaiki secara wajar, atau kualitas butir tidak layak.

`out_of_scope` dan `reject` harus disertai alasan dan bukti spesifik. Keduanya tidak boleh dipakai hanya karena mapping belum tersedia.

## 6. Kebijakan pengeluaran/penghapusan

Arahan pemilik proyek mengizinkan soal yang benar-benar tidak sesuai untuk dikeluarkan. Namun, langkah aman:
- Pertama, keluarkan dari pool kandidat V1.1 melalui daftar eksklusi yang dapat diaudit.
- Jangan melakukan hard-delete langsung dari `question_bank` hanya berdasarkan label atau hasil query mapping. Bank soal terhubung dengan riwayat penggunaan; penghapusan fisik berisiko menghilangkan jejak audit dan merusak referensi historis.
- Untuk soal yang telah diputuskan `out_of_scope` atau `reject`, catat ID, alasan, bukti, reviewer, dan keputusan. Setelah dependensi historis serta dampak V1 diperiksa, penonaktifan dari penggunaan aktif dapat diajukan sebagai tindakan terpisah.
- Jangan mengubah `is_active`, menghapus baris, mengubah kunci, atau memodifikasi soal produksi pada audit ini.
- Soal `revise` diperbaiki pada jalur V1.1 terpisah dan tidak boleh mengubah V1 sebelum persetujuan dan uji regresi.

## 7. Urutan kerja

P0 — Audit seluruh 89 soal Bahasa Indonesia SD dan 67 soal Bahasa Indonesia SMP, termasuk jenis teks, kompetensi membaca, kualitas stimulus, kunci, dan pembahasan.

P0 — Audit seluruh 88 soal Matematika SD dan 60 soal Matematika SMP, dengan crosswalk elemen/sub-elemen dan proses berpikir resmi.

P0 — Tuntaskan empat soal Matematika SMP yang belum memiliki mapping; jangan mengarang node untuk menampung soal.

P1 — Audit 36 soal `SEMUA` satu per satu; putuskan apakah masing-masing layak SD, SMP, keduanya dengan bukti terpisah, atau `out_of_scope`.

P1 — Audit aset visual, soal grup/stimulus bersama, kunci, dan duplikasi.

P2 — Susun daftar eksklusi dan daftar revisi yang disertai bukti. Persetujuan kurator tetap wajib sebelum mapping berstatus approved atau butir dipakai dalam generator.

## 8. Batas keselamatan

- Pemeriksaan database dalam audit ini read-only.
- Tidak ada soal yang dihapus, dinonaktifkan, atau diubah.
- Tidak ada perubahan kunci, opsi, pembahasan, log latihan, atau sesi ujian.
- Tidak ada mapping yang dipromosikan menjadi `approved`.
- Tidak ada versi kerangka yang dinaikkan menjadi `verified`.
- Generator tetap nonaktif.
- SMA/SMK tetap ditahan.
- V1 dan produksi tidak disentuh.
- PR #11 tetap draft dan tidak digabung.
