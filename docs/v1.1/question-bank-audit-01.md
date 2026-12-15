# Audit Bank Soal PANDU TKA V1.1 — Temuan Awal #01

Status: **audit read-only, temuan awal, belum disetujui untuk koreksi produksi**  
Sumber data: `public.question_bank` pada proyek Supabase PANDU TKA  
Jumlah baris diperiksa secara struktural: 390 (385 aktif, 5 nonaktif)  
Tanggal pemeriksaan: 5 Desember 2026

## 1. Ruang lingkup pemeriksaan

Audit ini mencakup:
- kelengkapan jenjang, mapel, elemen, subelemen, indikator, teks soal, dan pembahasan;
- distribusi indikator dan tingkat pengulangan indikator generik;
- konsistensi bentuk jawaban dengan jumlah opsi pada seluruh butir aktif;
- pemeriksaan mendalam sampel butir yang menunjukkan ketidaksesuaian metadata, stimulus, atau penjelasan;
- pembacaan kode normalisasi soal pada branch V1.1 untuk mengetahui field yang benar-benar digunakan jalur paket ujian.

Tidak ada operasi INSERT, UPDATE, DELETE, migration, atau perubahan konfigurasi. Tidak ada data produksi yang diubah.

## 2. Ringkasan hasil struktural

### 2.1 Kelengkapan kolom utama

Seluruh 390 baris yang diperiksa memiliki:
- jenjang dan mapel;
- elemen dan subelemen;
- competency_indicator;
- teks soal pada field kanonis;
- explanation_text.

Artinya, **tidak ditemukan kolom utama yang kosong** pada pemeriksaan agregat ini. Namun, keberadaan teks tidak otomatis berarti isinya benar atau pemetaannya sesuai.

### 2.2 Konsistensi format kunci dan opsi pada butir aktif

| Jenis soal | Butir aktif | Anomali bentuk kunci/indeks |
|---|---:|---:|
| PG tunggal | 202 | 0 |
| PG kompleks MCMA | 73 | 0 |
| PG kategori | 110 | 0 |
| **Total** | **385** | **0** |

Pemeriksaan ini hanya memvalidasi bentuk data (misalnya indeks jawaban berada dalam rentang opsi dan panjang jawaban kategori sesuai jumlah opsi). Ini **belum membuktikan kunci benar secara substansi**.

## 3. Temuan pemetaan dan indikator

### 3.1 SMP — indikator terlalu generik untuk diagnosis rinci

Pada 127 butir SMP:
- Bahasa Indonesia: 67 butir hanya memiliki 9 teks indikator unik. Sebanyak 41 butir menggunakan indikator generik `Literasi Teks Informasi TKA SMP`, dan 19 butir menggunakan `Literasi Teks Fiksi TKA SMP`.
- Matematika: 60 butir hanya memiliki 4 teks indikator unik, masing-masing berupa label umum seperti `Penalaran Bilangan TKA SMP`, `Penalaran Aljabar & Perbandingan TKA SMP`, `Penalaran Geometri dan Pengukuran TKA SMP`, dan `Penalaran Data dan Ketidakpastian TKA SMP`.

Dampak:
- Sistem dapat mengelompokkan capaian secara luas per kelompok materi.
- Sistem belum memiliki resolusi indikator yang memadai untuk menyatakan secara spesifik kemampuan mana yang sudah kuat atau perlu penguatan.
- Drill yang menargetkan indikator akan terlalu luas jika hanya menggunakan empat label Matematika SMP atau label literasi generik.

Tindakan V1.1: pecah indikator berdasarkan kemampuan terukur dari isi setiap butir. Jangan menyalin satu label payung ke semua butir.

### 3.2 SD — masih ada pengelompokan yang terlalu luas

Contoh indikator yang digunakan berulang:
- Bahasa Indonesia: `Menemukan, menafsirkan, dan mengevaluasi informasi dalam teks.` digunakan pada 23 butir.
- Matematika: `Menggunakan sifat bangun, pengukuran, dan hubungan antarsatuan untuk menyelesaikan masalah.` digunakan pada 28 butir.

Label tersebut bisa menjadi deskripsi kelompok besar, tetapi perlu dipecah menjadi indikator yang benar-benar terukur berdasarkan tugas soal.

### 3.3 SMA/SMK Bahasa Inggris

Terdapat 45 indikator unik untuk 45 butir, tetapi isinya banyak berupa nomor paket dan nomor soal dari contoh/paket Pusmendik. Nomor sumber bukan indikator kompetensi. Perlu crosswalk per butir terhadap jenis teks, konteks, kompetensi membaca, dan proses berpikir yang dituntut.

## 4. Temuan ketidaksesuaian metadata / field ganda

Tabel menyimpan beberapa pasangan field yang tampaknya berasal dari generasi skema berbeda:
- `question_text` dan `pertanyaan`;
- `options_json` dan `opsi_kunci_json`;
- `correct_answer` dan `opsi_kunci_json.kunci`;
- `stimulus_content` dan `stimulus_data`;
- `stimulus_payload` sebagai field tambahan.

Perbandingan seluruh tabel menunjukkan 132 baris memiliki perbedaan pada pasangan teks soal, opsi, dan kunci lama/baru; 118 baris berbeda antara `stimulus_content` dan `stimulus_data`. Banyak perbedaan ini kemungkinan berasal dari data lama/duplikasi model, sehingga tidak boleh langsung disebut kesalahan pada tampilan aktif.

Pemeriksaan kode `src/lib/questionPackage.ts` di branch V1.1 menunjukkan jalur normalisasi paket membaca:
- `question_text`;
- `options_json`;
- `correct_answer`;
- stimulus dari `stimulus_content`, lalu fallback ke `stimulus_data`.

Karena itu, field kanonis tersebut harus dijadikan acuan audit untuk jalur paket saat ini. Field lama tetap perlu ditinjau agar tidak menimbulkan konflik pada RPC, editor, ekspor, atau jalur lain.

## 5. Butir yang memerlukan pemeriksaan khusus

### 5.1 ID `22089257-8682-415c-a2d3-4526a0442768` — aktif, SEMUA, Bahasa Indonesia

Temuan:
- Elemen dan subelelemen mengarah ke Teks Informasi dan Evaluasi/Apresiasi.
- Pertanyaan dan opsi kanonis merujuk pada tabel jadwal literasi pagi.
- Stimulus tabel pada `stimulus_content` dan `stimulus_data` juga berisi jadwal literasi pagi.
- Namun, `stimulus_payload` berisi bacaan berbeda tentang memilah sampah dari rumah.

Status: `needs_review`.

Catatan: jalur normalisasi paket yang diperiksa menggunakan `stimulus_content`/`stimulus_data`, bukan `stimulus_payload`. Dengan demikian, perbedaan ini belum membuktikan tampilan paket saat ini salah, tetapi merupakan inkonsistensi data yang perlu diperiksa pada seluruh pemakai field stimulus.

### 5.2 ID `81657f6a-ef6b-42a6-ae8e-61c20a832be0` — nonaktif, SEMUA, Bahasa Indonesia

Temuan:
- `question_text`, `options_json`, dan stimulus tabel merujuk pada jadwal literasi pagi.
- `pertanyaan`, opsi/kunci legacy, `stimulus_payload`, dan subelemen merujuk pada soal pecahan kue.
- Pembahasan justru menjelaskan tabel jadwal literasi pagi.
- Butir ini berstatus nonaktif.

Status: `needs_review`, tetap nonaktif sampai ditelaah.

Butir ini menunjukkan bahwa field lama dan baru dapat menyimpan isi yang saling bertentangan pada satu record. Jangan mengaktifkan butir hanya dengan mengganti status aktif; konten, opsi, kunci, stimulus, dan pemetaan harus diselaraskan terlebih dahulu.

### 5.3 ID `8aa7cf5a-be0a-43ce-a591-f071921ce506` — aktif, SEMUA, Matematika

Temuan:
- Soal menggunakan KPK periode 8 hari dan 6 hari, sehingga pertemuan berulang setiap 24 hari.
- Stimulus dimulai pada 10 Agustus 2024.
- Opsi mencantumkan 3 September, 27 September, dan 21 Oktober 2024.
- Kunci saat ini memilih dua opsi pertama.
- Pembahasan menyebut 21 Oktober sebagai tanggal pertemuan berikutnya juga, tetapi menyatakan bukan kunci berdasarkan suatu review.

Status: `needs_review`.

Alasan: rumusan `pilih semua jawaban benar` tidak membatasi jumlah pertemuan atau rentang tanggal yang harus dipilih, sementara penjelasan menyebut tiga tanggal yang semuanya merupakan kelipatan 24 hari dari tanggal awal. Perlu verifikasi stimulus kalender dan maksud soal; jangan mengubah kunci tanpa penelaahan.

## 6. Dampak terhadap diagnosis dan rekomendasi belajar

Temuan ini memperkuat kebutuhan untuk memisahkan:
1. **Kualitas konten soal** — pertanyaan, stimulus, opsi, kunci, pembahasan.
2. **Kualitas pemetaan** — jenjang, mapel, elemen, subelemen, kompetensi, indikator.
3. **Kualitas bukti capaian** — jumlah butir valid per indikator, ragam konteks, proses berpikir, dan konsistensi hasil.

Butir dengan status `needs_review` atau indikator yang terlalu generik tidak boleh menjadi dasar diagnosis indikator spesifik. Untuk laporan, lebih aman menampilkan `bukti belum cukup` daripada membuat klaim penguasaan yang tidak didukung data.

## 7. Rekomendasi prioritas

1. Audit seluruh record dengan field kanonis yang dipakai aplikasi, bukan mengandalkan kolom legacy.
2. Buat daftar rekonsiliasi untuk field lama/baru dan identifikasi RPC yang masih mengonsumsi field legacy.
3. Pecah indikator SMP menjadi indikator terukur berdasarkan isi soal.
4. Periksa seluruh butir SEMUA untuk jenjang yang benar-benar sesuai; jangan otomatis menganggap lintas jenjang.
5. Telaah ulang butir khusus pada Bagian 5 bersama stimulus lengkap dan kunci.
6. Buat crosswalk usulan V1.1 terpisah dari tabel produksi.
7. Setelah audit dan uji selesai, ajukan daftar perubahan untuk persetujuan sebelum perubahan data.

## 8. Batasan

Ini adalah laporan temuan awal, bukan sertifikasi mutu seluruh 390 soal. Pemeriksaan format jawaban telah dilakukan terhadap 385 butir aktif, tetapi validasi substansi setiap kunci dan seluruh stimulus belum selesai. Jangan menggunakan laporan ini untuk menyatakan bank soal sudah sesuai atau disahkan Pusmendik.
