# PANDU TKA V1.1 — Kamus Kompetensi dan Crosswalk Kerangka Resmi

Status: **draft audit / belum menjadi aturan produksi**  
Tanggal pemeriksaan sumber: 5 Desember 2026  
Target branch: `feat/pandu-tka-v1-1`  
Dampak: dokumentasi saja. Tidak mengubah database, bank soal, atau aplikasi V1.

## 1. Tujuan dan prinsip

Dokumen ini menjadi acuan pemetaan bank soal PANDU TKA ke kerangka asesmen TKA yang dipublikasikan Pusat Asesmen Pendidikan (Pusmendik). Tujuannya bukan menyalin atau mengklaim sebagai instrumen resmi pemerintah, melainkan memastikan soal latihan PANDU TKA memiliki keterkaitan yang dapat ditelusuri dengan kompetensi pada kerangka publik.

Prinsip:
1. Nama elemen dan subelemen resmi disimpan persis sesuai jenjang dan mata pelajaran.
2. Kompetensi/subkompetensi resmi dibedakan dari indikator operasional buatan PANDU TKA.
3. Setiap butir memiliki satu pemetaan utama yang dapat dijelaskan; pemetaan sekunder hanya bila memang diperlukan.
4. Tingkat kognitif butir tidak disamakan dengan level penguasaan internal PANDU TKA.
5. Butir yang belum dapat dipetakan diberi status `needs_review` atau `unmapped`, bukan dipaksakan masuk kategori terdekat.
6. Label `SEMUA` tidak otomatis berarti cocok untuk semua jenjang. Setiap butir harus ditelaah konten dan tuntutan kognitifnya.
7. Jangan mengubah metadata V1 secara langsung. Simpan usulan pemetaan V1.1 terpisah sampai audit dan persetujuan selesai.

## 2. Struktur hirarki pemetaan

Gunakan urutan:

`Kerangka/Tahun → Jenjang → Mata pelajaran → Elemen/Muatan → Subelemen/Submateri → Kompetensi resmi → Subkompetensi/Proses berpikir → Indikator operasional → Butir soal`

Tambahan atribut pada tingkat butir:
- `question_id`: identitas butir yang sudah ada.
- `framework_id` dan `framework_version`: rujukan kerangka.
- `official_element`, `official_subelement`, `official_competency`, `official_subcompetency`: label rujukan.
- `operational_indicator`: perilaku/kemampuan terukur yang ditargetkan butir.
- `cognitive_process`: proses berpikir yang benar-benar dituntut butir.
- `mapping_status`: `confirmed`, `needs_review`, `unmapped`, atau `not_applicable`.
- `mapping_note`: alasan pemetaan atau catatan reviewer.

Indikator operasional bukan istilah resmi kecuali sama persis dengan teks kerangka. Hindari menyebut label internal sebagai kompetensi resmi.

## 3. Kerangka resmi yang menjadi sumber utama

### 3.1 SD/MI sederajat

**Bahasa Indonesia**
- Fokus keterampilan: membaca.
- Jenis teks: teks informasi dan teks fiksi.
- Kompetensi: Pemahaman Tekstual; Pemahaman Inferensial; Evaluasi dan Apresiasi.
- Subkompetensi harus mengikuti matriks resmi SD, bukan dibuat dari label elemen bank soal.

**Matematika**
- Elemen resmi: Bilangan; Geometri dan Pengukuran; Data.
- Subelemen yang tampak pada matriks: Bilangan Rasional; Objek Geometri; Pengukuran; Penyajian dan Penggunaan Data.
- Cakupan penting: pecahan senilai/perbandingan pecahan/relasi pecahan-desimal-persen/operasi bilangan cacah dan pecahan/KPK-FPB; bangun datar dan visualisasi bangun ruang; pengukuran panjang, volume, berat, waktu, laju perubahan, keliling-luas-volume, sudut, estimasi; penyajian dan penggunaan data.

**Implikasi pemetaan**
- `Aljabar & Perbandingan` bukan elemen resmi Matematika SD yang terpisah. Perbandingan pecahan dapat masuk Bilangan → Bilangan Rasional jika isi soal memang sesuai.
- `Data dan Ketidakpastian` perlu dinormalisasi menjadi Data pada jenjang SD.
- `Teks Sastra` bukan elemen resmi tersendiri dalam kerangka Bahasa Indonesia SD yang diperiksa. Tinjau isi setiap butir: dapat masuk Teks Fiksi jika sesuai karakteristik teks fiksi; jangan otomatis mengonversi tanpa pemeriksaan.

### 3.2 SMP/MTs sederajat

**Bahasa Indonesia**
- Fokus keterampilan: membaca.
- Jenis teks: teks informasi dan teks fiksi; teks informasi dapat tunggal atau jamak.
- Kompetensi: Pemahaman Tekstual; Pemahaman Inferensial; Evaluasi dan Apresiasi.
- Subkompetensi pada matriks mencakup identifikasi informasi/istilah, penyusunan kerangka/bagan, simpulan ide pokok dan unsur teks, hubungan antargagasan/peristiwa, prediksi, penilaian relevansi/akurasi/kesesuaian, serta respons terhadap unsur teks fiksi. Gunakan redaksi resmi penuh saat menyusun kamus final.

**Matematika**
- Elemen resmi: Bilangan; Aljabar; Geometri dan Pengukuran; Data dan Peluang.
- Proses kognitif resmi dikelompokkan ke: Pengetahuan dan Pemahaman; Aplikasi; Penalaran.
- Proses berpikir mencakup menghitung, memahami informasi, mengelompokkan, mengidentifikasi, memodelkan, mengaplikasikan, menginterpretasikan, menganalisis, memecahkan masalah, mengevaluasi, menyimpulkan, dan melakukan generalisasi.
- Bilangan mencakup bilangan bulat/rasional/irasional, pangkat bulat, akar, notasi ilmiah; rasio dan perbandingan senilai/berbalik nilai juga perlu ditelaah sesuai subelemen resmi.

**Implikasi pemetaan**
- `Aljabar & Perbandingan` harus dipecah berdasarkan isi: konsep aljabar ke Aljabar; rasio/perbandingan dapat berada pada Bilangan sesuai matriks.
- `Data dan Ketidakpastian` perlu diperiksa dan dinormalisasi menjadi Data dan Peluang bila isi butir sesuai.
- Label `Penalaran ...` saat ini pada bank soal adalah label internal; jangan dianggap otomatis sebagai subelemen atau indikator resmi.

### 3.3 SMA/MA sederajat

Mata pelajaran wajib pada portal kerangka: Bahasa Indonesia, Matematika, Bahasa Inggris. Terdapat pula mata pelajaran pilihan, termasuk versi tingkat lanjut; jangan mencampurkan mata pelajaran wajib dengan tingkat lanjut.

**Bahasa Indonesia wajib**
- Fokus membaca.
- Kompetensi utama: Pemahaman Tekstual; Pemahaman Inferensial; Evaluasi dan Apresiasi.
- Matriks SMA memiliki subkompetensi yang lebih tinggi/kompleks daripada SD, misalnya teks akademik, hubungan makna antarkalimat/paragraf, evaluasi akurasi/kecukupan/ketepatan informasi dan bahasa.

**Matematika wajib**
- Elemen resmi yang dipublikasikan: Bilangan; Aljabar; Geometri dan Pengukuran; Data dan Peluang; Trigonometri.
- Proses kognitif: Pengetahuan dan Pemahaman; Aplikasi; Penalaran.
- Submateri harus diambil dari matriks SMA, tidak digeneralisasi dari daftar SD/SMP.

**Bahasa Inggris wajib**
- Fokus keterampilan membaca.
- Jenis teks: descriptive, recount, narrative, procedure, analytical exposition.
- Konteks: sehari-hari, vokasional, dan akademik.
- Kompleksitas yang dirujuk: A2 dan B1 CEFR; B1 menjadi sasaran kemahiran, namun A2 juga diakomodasi.
- Kompetensi: Pemahaman Tekstual; Pemahaman Inferensial; Evaluasi dan Apresiasi.
- Jangan mengubah label internal `Functional & Multimodal Text`, `Reading Comprehension`, `Vocabulary & Grammar` menjadi elemen resmi tanpa crosswalk. Vocabulary/grammar dapat menjadi aspek pendukung butir membaca, tetapi harus diperiksa konteks dan tuntutan kompetensinya.

### 3.4 SMK/MAK sederajat

Kerangka umum mata pelajaran wajib SMA/SMK meliputi Bahasa Indonesia, Matematika, dan Bahasa Inggris. Namun, SMK/MAK memiliki peraturan kerangka khusus 2026 untuk mata uji Program Keahlian. Karena itu:
- Jangan menyamakan seluruh pemetaan SMA dan SMK hanya berdasarkan label jenjang `SMA/SMK`.
- Butir mata pelajaran wajib dapat memakai kerangka mata pelajaran wajib yang sesuai.
- Butir Program Keahlian/Teori Kompetensi Kejuruan harus memakai kerangka khusus SMK/MAK dan program keahlian yang relevan.
- Data bank saat ini berlabel `SMA/SMK` untuk Bahasa Inggris; label tersebut belum cukup untuk membuktikan kesesuaian khusus SMA atau SMK. Perlu ditelaah dan dipisah secara eksplisit jika bukti kontennya memadai.

## 4. Ringkasan inventaris bank soal saat audit

Pembacaan dilakukan secara read-only pada `public.question_bank`. Tidak ada data yang diubah.

| Jenjang tersimpan | Mata pelajaran | Jumlah | Catatan awal |
|---|---|---:|---|
| SD | Bahasa Indonesia | 89 | Elemen tersimpan: Teks Fiksi, Teks Informasi, Teks Sastra |
| SD | Matematika | 90 | Ada label Aljabar & Perbandingan; Data dan Ketidakpastian |
| SEMUA | Bahasa Indonesia | 4 | Ada setidaknya satu subelemen bertema pecahan/operasi pecahan di bawah mapel Bahasa Indonesia; perlu verifikasi butir |
| SEMUA | Matematika | 35 | Tidak boleh otomatis dialokasikan ke SD/SMP/SMA |
| SMP | Bahasa Indonesia | 67 | Elemen Teks Fiksi dan Teks Informasi; sebagian subelemen berupa label generik |
| SMP | Matematika | 60 | Empat kelompok elemen mendekati kerangka SMP, tetapi label dan pemetaan subelemen perlu dinormalisasi |
| SMA/SMK | Bahasa Inggris | 45 | Disimpan dalam satu label jenjang gabungan; elemen internal bukan hierarki resmi |
| **Total** | | **390** | 385 aktif; 5 nonaktif |

### 4.1 Temuan awal yang perlu ditindaklanjuti

1. **SD Matematika:** 1 butir berada pada elemen `Aljabar & Perbandingan`; periksa konten dan pindahkan hanya jika sesuai dengan Bilangan → Bilangan Rasional atau elemen resmi lain.
2. **SD Matematika:** `Data dan Ketidakpastian` adalah label yang tidak sama dengan nama elemen resmi SD, yaitu `Data`.
3. **SD Bahasa Indonesia:** `Teks Sastra` bukan elemen resmi tersendiri pada kerangka SD yang diperiksa; perlu telaah teks dan kompetensi setiap butir.
4. **SEMUA Bahasa Indonesia:** terdapat butir dengan subelemen `Pecahan senilai dan operasi penjumlahan pecahan`; ini indikasi kuat salah klasifikasi mapel dan wajib ditinjau.
5. **SEMUA:** jangan menetapkan jenjang dari label saja. Telaah materi, konteks, tingkat kompleksitas, dan proses berpikir.
6. **SMA/SMK Bahasa Inggris:** paket 1 dan 2 bukan penanda jenjang resmi. Perlu identifikasi asal/target jenjang dan penilaian kesesuaian A2/B1 serta konteks komunikasi.
7. **SMP Matematika:** `Data dan Ketidakpastian` harus dibandingkan dengan elemen resmi `Data dan Peluang`; `Aljabar & Perbandingan` harus dipecah menurut materi.

## 5. Skema status audit butir

| Status | Makna | Tindakan |
|---|---|---|
| `confirmed` | Isi butir, jenjang, mapel, elemen, subelemen, dan kompetensi selaras dengan sumber | Dapat menjadi kandidat pemakaian V1.1 setelah review mutu |
| `needs_review` | Ada kecocokan awal tetapi bukti/label/jenjang belum cukup | Tahan dari diagnosis indikator spesifik |
| `unmapped` | Tidak ada pemetaan yang dapat dipertanggungjawabkan | Jangan dipakai untuk klaim capaian kompetensi |
| `not_applicable` | Butir tidak relevan untuk kerangka/jenjang yang sedang diperiksa | Pisahkan dari paket jenjang tersebut |

## 6. Aturan crosswalk dari label lama

| Label lama | Perlakuan V1.1 |
|---|---|
| SD Matematika: Aljabar & Perbandingan | Jangan dipertahankan sebagai elemen SD; tinjau isi, kemungkinan Bilangan → Bilangan Rasional |
| SD/SMP: Data dan Ketidakpastian | SD → Data; SMP → Data dan Peluang, setelah isi butir diverifikasi |
| SMP Matematika: Aljabar & Perbandingan | Pisahkan konsep Aljabar dari rasio/perbandingan berdasarkan kompetensi dan materi |
| Bahasa Indonesia: Teks Fiksi | Simpan sebagai jenis teks/kategori konten; hubungkan ke kompetensi membaca resmi |
| Bahasa Indonesia: Teks Informasi | Simpan sebagai jenis teks/kategori konten; hubungkan ke kompetensi membaca resmi |
| SD Bahasa Indonesia: Teks Sastra | Telaah per butir; jangan jadikan elemen resmi |
| SMA/SMK Inggris: Functional & Multimodal Text | Kategori konten internal; crosswalk ke jenis teks, konteks, dan kompetensi membaca |
| SMA/SMK Inggris: Reading Comprehension | Kategori internal; petakan ke kompetensi tekstual/inferensial/evaluasi sesuai tuntutan soal |
| SMA/SMK Inggris: Vocabulary & Grammar | Aspek bahasa pendukung; validasi relevansi terhadap tugas membaca dan kompetensi resmi |

## 7. Batasan level kognitif dan level penguasaan

Jangan menyamakan:
- Level 1/2/3 pada kerangka resmi (proses berpikir mata pelajaran tertentu), dengan
- `intervensi`, `level_0`, `level_1_2`, `cakap`, `mahir` yang merupakan kelompok penguasaan internal PANDU TKA.

Satu indikator dapat diukur oleh butir dengan proses berpikir berbeda. Satu level penguasaan internal harus ditentukan dari bukti respons murid yang cukup, bukan dari label level pada satu butir saja.

## 8. Sumber primer

1. Portal TKA Pusmendik: https://pusmendik.kemendikdasmen.go.id/tka/
2. Kerangka SD: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/
3. Kerangka SMP: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/
4. Kerangka SMA/MA/SMK/MAK: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/
5. Unduhan resmi Pusmendik: https://pusmendik.kemendikdasmen.go.id/tka/unduhan/
6. Peraturan Kepala BKPDM Nomor 1 Tahun 2026 tentang Kerangka Asesmen TKA pada SMK/MAK tersedia pada portal resmi Pusmendik.
7. Kepmendikdasmen Nomor 56 Tahun 2026 tentang Pedoman Penyelenggaraan TKA dan AN tersedia pada portal resmi Pusmendik.

## 9. Pekerjaan lanjutan sebelum implementasi data

- [ ] Ambil redaksi lengkap matriks resmi per mapel dan jenjang dari dokumen primer, termasuk semua subelemen/subkompetensi dan batasan.
- [ ] Buat kamus terstruktur dengan ID stabil dan versi sumber.
- [ ] Telaah seluruh 390 butir satu per satu (konten, kunci, pembahasan, jenjang, mapel, stimulus, indikator, proses berpikir).
- [ ] Susun usulan crosswalk per butir tanpa mengubah metadata produksi.
- [ ] Identifikasi kompetensi prioritas yang belum memiliki butir dan kompetensi yang terlalu banyak/kurang terwakili.
- [ ] Minta persetujuan pemilik produk atas usulan pemetaan sebelum perubahan data atau aktivasi.
- [ ] Rancang uji paket, diagnostik, drill, dan laporan menggunakan salinan data di lingkungan terisolasi.

**Catatan keselamatan:** dokumen ini adalah hasil audit awal dan belum menjadi kamus final. Jangan gunakan dokumen ini untuk mengubah atau mengklaim data resmi pemerintah. Seluruh data bank soal yang diperiksa adalah data internal PANDU TKA.
