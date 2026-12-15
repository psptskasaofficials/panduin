# Audit Pemetaan Soal SMP PANDU TKA V1.1 — Temuan #02

Status: **audit read-only; usulan crosswalk; belum disetujui untuk perubahan produksi**  
Sumber data: `public.question_bank` proyek Supabase PANDU TKA  
Ruang lingkup: 127 soal aktif SMP (67 Bahasa Indonesia, 60 Matematika)  
Tanggal pemeriksaan: 5 Desember 2026

## 1. Acuan resmi yang digunakan

Acuan utama adalah kerangka TKA SMP Pusmendik:
- Bahasa Indonesia: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/?jenis=mata-pelajaran-wajib&mapel=bahasa-indonesia
- Matematika: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/?jenis=mata-pelajaran-wajib&mapel=matematika

Nama kompetensi, elemen, dan subelemen resmi harus dipertahankan sebagai nama baku. Label internal boleh disimpan sebagai alias analitik, tetapi tidak boleh menggantikan istilah resmi.

## 2. Bahasa Indonesia SMP — 67 butir

### 2.1 Kondisi pemetaan saat ini

| Elemen saat ini | Butir aktif | Indikator unik |
|---|---:|---:|
| Teks Informasi | 44 | 5 |
| Teks Fiksi | 23 | 4 |
| **Total** | **67** | **9** |

Dari 9 indikator tersebut:
- 41 soal Teks Informasi memakai indikator generik `Literasi Teks Informasi TKA SMP`.
- 19 soal Teks Fiksi memakai indikator generik `Literasi Teks Fiksi TKA SMP`.
- 7 soal sudah mempunyai indikator lebih spesifik.

Dengan demikian, 60 dari 67 soal (89,6%) belum mempunyai indikator kompetensi yang cukup rinci untuk diagnosis individual.

### 2.2 Taksonomi resmi yang harus menjadi acuan

| Kompetensi resmi | Subkompetensi resmi |
|---|---|
| Pemahaman Tekstual | Mengidentifikasi penggunaan istilah dalam berbagai bidang |
| Pemahaman Tekstual | Mengidentifikasi objek dan/atau latar berdasarkan kosakata yang digunakan dalam teks fiksi atau nonfiksi |
| Pemahaman Tekstual | Mengidentifikasi informasi penting yang tersurat dalam teks |
| Pemahaman Tekstual | Menyusun kerangka atau bagan berdasarkan bagian-bagian penting dalam teks |
| Pemahaman Inferensial | Menyimpulkan ide pokok, gagasan pendukung, tokoh, peristiwa, latar, dan/atau nilai-nilai dalam dan/atau antarteks |
| Pemahaman Inferensial | Menjelaskan kelogisan hubungan antarperistiwa, antargagasan, dan/atau antarinformasi dalam dan/atau antarteks |
| Pemahaman Inferensial | Memprediksi peristiwa dalam teks |
| Pemahaman Inferensial | Menjelaskan bahasa kias dan citraan yang digunakan dalam teks fiksi |
| Evaluasi dan Apresiasi | Menilai relevansi peristiwa dalam teks dengan kehidupan sehari-hari |
| Evaluasi dan Apresiasi | Menilai kesesuaian dan/atau keakuratan unsur, kebahasaan, atau isi berdasarkan perbandingan informasi dalam dan/atau antarteks |
| Evaluasi dan Apresiasi | Menyimpulkan respons emosional terhadap unsur teks fiksi |

### 2.3 Contoh pemetaan awal dari isi soal

| Pola tugas dalam soal | Arah kompetensi | Contoh kemampuan yang diukur |
|---|---|---|
| Menemukan siapa, apa, objek, alat, lokasi, informasi eksplisit | Pemahaman Tekstual | Mengidentifikasi informasi penting yang tersurat |
| Mengidentifikasi makna istilah atau kosakata dalam konteks | Pemahaman Tekstual atau Inferensial | Ditentukan dari apakah makna dinyatakan langsung atau harus disimpulkan |
| Menjelaskan sebab, alasan, pesan, amanat, nilai, makna kias | Pemahaman Inferensial | Menyimpulkan makna yang tidak dinyatakan langsung |
| Memperkirakan akibat atau peristiwa selanjutnya | Pemahaman Inferensial | Memprediksi peristiwa dalam teks |
| Membandingkan dua teks, menilai pendapat, keakuratan informasi, atau penggunaan bahasa | Evaluasi dan Apresiasi | Menilai kesesuaian/keakuratan isi atau unsur |
| Menilai tanggapan terhadap puisi/cerita | Evaluasi dan Apresiasi | Menyimpulkan respons emosional terhadap unsur teks fiksi |

Catatan: pengelompokan berdasarkan kata tanya saja tidak cukup. Setiap soal harus diperiksa bersama stimulus, opsi, dan tuntutan berpikirnya.

### 2.4 Hasil klasifikasi indikatif

Penyaringan awal berdasarkan pola redaksi pertanyaan menghasilkan:
- 13 soal dengan indikasi Pemahaman Tekstual;
- 24 soal dengan indikasi Pemahaman Inferensial;
- 10 soal dengan indikasi Evaluasi dan Apresiasi;
- 20 soal perlu telaah manual.

Angka ini **bukan hasil klasifikasi final**. Klasifikasi otomatis berbasis pola kata hanya dipakai untuk menyusun antrean telaah; tidak boleh digunakan langsung untuk mengubah metadata atau menghitung capaian siswa.

### 2.5 Usulan indikator terukur

Indikator akhir perlu ditulis sebagai kemampuan yang dapat diamati, misalnya:
- menemukan informasi faktual tertentu dari paragraf atau tabel;
- mengidentifikasi tujuan, latar, atau objek berdasarkan petunjuk eksplisit;
- menyusun urutan peristiwa berdasarkan informasi teks;
- menyimpulkan hubungan sebab-akibat antarbagian teks;
- menyimpulkan sifat atau motivasi tokoh berdasarkan tindakan;
- memprediksi akibat berdasarkan informasi yang tersedia;
- menafsirkan makna ungkapan atau citraan dalam konteks;
- menilai keakuratan informasi dengan membandingkan dua sumber/teks;
- menilai kesesuaian pendapat dengan bukti dalam teks;
- menyimpulkan respons emosional terhadap unsur puisi atau cerita.

Contoh tersebut merupakan rumusan indikator kerja internal, bukan kutipan atau nama subkompetensi resmi. Setiap indikator harus ditautkan ke satu subkompetensi resmi dan satu atau lebih butir yang benar-benar mengukurnya.

## 3. Matematika SMP — 60 butir

### 3.1 Kondisi pemetaan saat ini

| Elemen saat ini | Butir aktif | Indikator unik |
|---|---:|---:|
| Aljabar & Perbandingan | 22 | 1 |
| Bilangan | 10 | 1 |
| Data dan Ketidakpastian | 11 | 1 |
| Geometri dan Pengukuran | 17 | 1 |
| **Total** | **60** | **4** |

Semua soal pada masing-masing kelompok menggunakan indikator payung. Ini belum cukup untuk mengidentifikasi kemampuan matematika spesifik yang perlu diperkuat.

### 3.2 Elemen dan subelemen resmi SMP

**Bilangan**
- Bilangan Real: perbandingan dan sifat bilangan; operasi aritmetika; estimasi; faktorisasi prima; rasio (skala, proporsi, laju perubahan); perbandingan senilai dan berbalik nilai.

**Aljabar**
- Persamaan dan Pertidaksamaan Linier.
- Bentuk Aljabar.
- Fungsi.
- Barisan dan Deret.

**Geometri dan Pengukuran**
- Objek Geometri.
- Transformasi Geometri.
- Pengukuran.

**Data dan Peluang**
- Data.
- Peluang.

### 3.3 Crosswalk awal untuk kelompok Aljabar & Perbandingan (22 butir)

Penelaahan isi soal menunjukkan pembagian sementara berikut:

| Arah pemetaan | Jumlah kandidat | Dasar |
|---|---:|---|
| Aljabar | 15 | Fungsi, relasi, bentuk aljabar, SPL, pertidaksamaan, barisan dan pola |
| Bilangan | 3 | Perbandingan berbalik nilai pada masalah produktivitas/tenaga kerja |
| Geometri | 1 | Posisi titik pada koordinat/peta bidang |
| Belum dapat diputuskan | 3 | Soal alur pelayanan donor darah yang membutuhkan interpretasi urutan dan durasi waktu |

Angka di atas adalah kandidat pemetaan berdasarkan isi yang terbaca, bukan hasil perubahan database. Tiga soal alur donor darah tidak dipaksakan ke elemen matematika tertentu sebelum stimulus visual/diagram dan proses berpikirnya diperiksa secara lengkap.

### 3.4 Subelemen yang perlu dibedakan

| Materi pada isi soal | Arah subelemen resmi |
|---|---|
| Fungsi harga paket internet dan fungsi berat produksi | Aljabar → Fungsi |
| Diagram relasi/fungsi | Aljabar → Fungsi |
| SPL harga jajanan atau variabel | Aljabar → Persamaan dan Pertidaksamaan Linier |
| Operasi dan penyederhanaan ekspresi | Aljabar → Bentuk Aljabar |
| Pertidaksamaan biaya dan garis bilangan | Aljabar → Persamaan dan Pertidaksamaan Linier |
| Pola pagar, pola titik, dan barisan potongan kayu | Aljabar → Barisan dan Deret |
| Produktivitas pegawai dan waktu kerja berbanding terbalik | Bilangan → Bilangan Real (perbandingan berbalik nilai) |
| Faktor, pecahan, operasi bilangan, estimasi harga, pangkat | Bilangan → Bilangan Real |
| Pembacaan diagram, tabel, ukuran pemusatan, frekuensi | Data → Data |
| Peluang kejadian tunggal, peluang empiris, frekuensi relatif | Data dan Peluang → Peluang |
| Sudut, Pythagoras, kongruensi/kesebangunan, jaring-jaring | Geometri dan Pengukuran → Objek Geometri |
| Translasi dan rotasi | Geometri dan Pengukuran → Transformasi Geometri |
| Luas, keliling, volume | Geometri dan Pengukuran → Pengukuran |

Pemetaan setiap butir harus tetap memeriksa kompetensi kognitif dan proses berpikirnya; topik saja tidak cukup untuk menentukan tingkat kognitif.

### 3.5 Ringkasan kandidat seluruh Matematika SMP

| Elemen tujuan | Jumlah kandidat |
|---|---:|
| Bilangan | 13 |
| Aljabar | 15 |
| Geometri dan Pengukuran | 18 |
| Data dan Peluang — Data | 6 |
| Data dan Peluang — Peluang | 5 |
| Belum dapat diputuskan | 3 |
| **Total** | **60** |

Kandidat Geometri mencakup 17 butir dari kelompok lama Geometri dan 1 butir koordinat dari kelompok Aljabar & Perbandingan. Kandidat Bilangan mencakup 10 butir lama Bilangan dan 3 butir perbandingan berbalik nilai dari kelompok Aljabar & Perbandingan.

## 4. Pemeriksaan stimulus dan media

Pemeriksaan struktur menunjukkan:

| Mapel | Butir aktif | Body teks kosong | Memiliki alternatif visual/tabel terstruktur |
|---|---:|---:|---:|
| Bahasa Indonesia | 67 | 5 | 5 |
| Matematika | 60 | 21 | 21 |

Tidak ada butir dalam ringkasan ini yang body teksnya kosong sekaligus tidak memiliki alternatif visual/tabel yang terdeteksi. Jadi, angka body kosong tidak boleh dianggap sebagai soal tanpa stimulus. Namun, semua gambar, tabel, diagram, dan grafik tetap perlu dilihat saat validasi isi dan pemetaan.

## 5. Tingkat kognitif dan proses berpikir

Field internal `cognitive_level` (misalnya `level_0`, `level_1_2`, `cakap`, `mahir`, `prasyarat`) bukan nama resmi level kognitif TKA.

Untuk Matematika SMP, acuan resmi memiliki tiga level:
1. Pengetahuan dan Pemahaman;
2. Aplikasi;
3. Penalaran.

Setiap soal perlu dipetakan ke proses berpikir yang benar-benar diminta, seperti menghitung, memahami informasi, mengelompokkan, mengidentifikasi, memodelkan, mengaplikasikan, menginterpretasikan, menganalisis, memecahkan masalah, mengevaluasi, menyimpulkan, atau melakukan generalisasi.

Label internal lama harus dipertahankan selama masa transisi dan dipisahkan dari field resmi; jangan mengonversi satu ke satu secara otomatis.

## 6. Dampak terhadap diagnosis siswa

Dengan hanya 4 indikator Matematika SMP dan 2 indikator payung dominan Bahasa Indonesia SMP, sistem dapat memberikan ringkasan umum, tetapi belum dapat menyimpulkan kelemahan yang rinci.

Sebelum laporan menyatakan kompetensi tertentu kuat atau lemah, sistem perlu memastikan:
- soal sudah lolos pemeriksaan substansi dan kunci;
- pemetaan resmi dan indikator terukur sudah tervalidasi;
- jumlah bukti per indikator cukup;
- ada variasi butir dan konteks;
- tingkat kognitif/proses berpikir diketahui;
- hasil tidak didominasi oleh beberapa butir yang memakai stimulus sama.

Jika syarat belum terpenuhi, tampilkan **bukti belum cukup**.

## 7. Tindakan V1.1 yang diusulkan

1. Bentuk kamus resmi SMP dengan kode/label kompetensi, subkompetensi, elemen, dan subelemen.
2. Buat tabel silang dari label lama ke label resmi; jangan langsung menimpa label lama.
3. Telaah manual 20 soal Bahasa Indonesia yang belum terklasifikasi dengan yakin.
4. Telaah tiga soal alur donor darah dan satu soal koordinat sebelum menetapkan crosswalk Matematika.
5. Pecah indikator generik menjadi indikator terukur berdasarkan butir.
6. Petakan proses berpikir/level kognitif resmi secara terpisah dari mastery level internal.
7. Jalankan validasi ulang dan uji paket/diagnostik di lingkungan terpisah sebelum mengajukan perubahan produksi.

## 8. Batasan dan keputusan

- Semua angka crosswalk kandidat di dokumen ini adalah hasil audit dan penalaran awal, bukan perubahan data.
- Belum dilakukan koreksi kunci, pembahasan, stimulus, atau metadata.
- Belum semua media visual diperiksa secara visual.
- Tidak ada perubahan pada Supabase produksi.
- Dokumen ini bukan pernyataan bahwa seluruh soal resmi, disahkan, atau diterbitkan Pusmendik. Butir bank soal PANDU TKA tetap merupakan konten internal yang dipetakan terhadap kerangka asesmen resmi.


## 9. Telaah manual lanjutan Bahasa Indonesia SMP — progres

Pemeriksaan lanjutan dilakukan terhadap 60 butir yang memakai indikator payung generik. Pemeriksaan ini membaca tuntutan pertanyaan, teks stimulus yang tersimpan, dan opsi jawaban. Hasil berikut adalah **arah klasifikasi kerja**, belum penetapan metadata per butir.

### 9.1 Pola kemampuan yang teridentifikasi

| Pola tugas yang ditemukan | Arah pemetaan kerja | Catatan validasi |
|---|---|---|
| Menemukan tokoh, objek, atau informasi yang dinyatakan langsung | Pemahaman Tekstual — mengidentifikasi informasi penting yang tersurat | Pastikan jawaban benar-benar eksplisit dalam teks |
| Menemukan contoh, fakta, atau istilah yang dijelaskan dalam bacaan | Pemahaman Tekstual — informasi tersurat / penggunaan istilah | Bedakan pencarian definisi langsung dari penafsiran konteks |
| Menafsirkan istilah seperti istilah teknologi atau ekonomi dalam konteks | Pemahaman Tekstual — mengidentifikasi penggunaan istilah | Jika makna tidak dijelaskan langsung, dapat memerlukan inferensi; telaah konteks |
| Menyusun urutan kejadian atau kerangka isi teks | Pemahaman Tekstual — menyusun kerangka/bagan atau informasi tersurat | Urutan yang memerlukan hubungan sebab-akibat dapat masuk inferensial |
| Menyimpulkan pesan, nilai, alasan, hubungan antargagasan, atau akibat | Pemahaman Inferensial — menyimpulkan / menjelaskan hubungan | Periksa apakah kesimpulan memerlukan penggabungan beberapa petunjuk |
| Memperkirakan kejadian atau dampak yang mungkin terjadi | Pemahaman Inferensial — memprediksi peristiwa | Jangan klasifikasikan sebagai prediksi jika jawaban tertulis eksplisit |
| Menilai keakuratan informasi, pendapat, atau perbedaan dua teks | Evaluasi dan Apresiasi — menilai kesesuaian/keakuratan berdasarkan perbandingan | Harus ada dasar bukti yang dibandingkan |
| Menyimpulkan tanggapan emosional terhadap puisi atau cerita | Evaluasi dan Apresiasi — menyimpulkan respons emosional | Pastikan yang dinilai respons terhadap unsur fiksi, bukan sekadar menemukan informasi |

### 9.2 Contoh butir yang telah ditelaah secara substansi teks

- Cerita Dinda dan Sarah: pertanyaan tentang siapa yang berbicara/berada di ruang keluarga mengarah ke informasi tersurat; pertanyaan tentang kemungkinan akibat jika Dinda tidak mengajak Sarah bermain mengarah ke prediksi peristiwa; pertanyaan tentang sifat tokoh mengarah ke penyimpulan karakter.
- Cerita Seno dan aturan adat: pertanyaan tentang pelajaran dari peristiwa mengarah ke penyimpulan nilai; pertanyaan tentang akibat jika tokoh mematuhi aturan mengarah ke prediksi berdasarkan kondisi cerita.
- Puisi tentang perempuan pekerja: pertanyaan yang meminta penilaian pendapat murid tentang suasana haru berpotensi mengukur respons emosional; puisi harus diperiksa utuh sebelum indikator ditetapkan.
- Teks peluang karier hijau: pertanyaan tentang contoh pekerjaan yang disebutkan mengarah ke informasi tersurat; pertanyaan tentang kredibilitas data mengarah ke evaluasi bukti/sumber.
- Teks ulasan dua tempat: pertanyaan tentang perbedaan informasi dan kecocokan pendapat pembaca mengarah ke perbandingan dan evaluasi isi/penyajian.
- Teks prosedur SCOBY: pertanyaan tentang alat, bahan, dan alasan langkah tertentu perlu dibedakan antara menemukan informasi tersurat dan menyimpulkan hubungan tujuan-langkah.

Contoh di atas sengaja tidak memuat ID atau kutipan lengkap soal. Pemetaan final tetap harus mengacu pada subkompetensi resmi yang tepat dan tidak boleh hanya berdasarkan kata tanya.

### 9.3 Koreksi pemeriksaan struktur stimulus visual

Pemeriksaan ulang terhadap 67 butir aktif Bahasa Indonesia SMP menemukan:
- 5 butir memiliki body teks kosong.
- 4 dari 5 menyimpan gambar pada properti `image_url`.
- 1 butir menyimpan alamat gambar pada properti `url`, bukan `image_url`.
- Dengan demikian, kelima butir mempunyai rujukan media, tetapi variasi nama properti perlu diperhitungkan dalam validasi tampilan.
- Total 49 butir mempunyai properti `image_url` pada stimulus; 3 butir menyimpan rujukan gambar di opsi.

Satu butir puisi dengan properti `url` tersebut tidak boleh dinyatakan tanpa stimulus hanya karena pemeriksaan awal hanya membaca `image_url`. Namun, keterbacaan dan keberhasilan render gambar tetap belum terverifikasi secara visual. Akses sumber gambar tidak berhasil diperiksa pada sesi ini.

### 9.4 Batasan dan tindak lanjut

1. Klasifikasi 60 butir masih berupa telaah substansi awal, belum crosswalk final per butir.
2. Gambar, infografik, peta, dan diagram belum seluruhnya diverifikasi secara visual; rujukan URL saja tidak membuktikan gambar dapat dibuka atau tampil benar.
3. Satu butir dengan properti gambar `url` perlu diuji pada komponen tampilan; fungsi pengelompokan konteks sudah mengenali `url`, tetapi hal itu sendiri belum membuktikan komponen stimulus merendernya.
4. Perlu pemeriksaan khusus terhadap stimulus bersama yang dipakai beberapa butir agar satu stimulus tidak dihitung sebagai banyak bukti independen tanpa pertimbangan.
5. Tidak ada perubahan metadata, kunci, pembahasan, atau isi soal di Supabase. Bagian ini hanya dokumentasi audit pada cabang V1.1.
