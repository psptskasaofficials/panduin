-- Add 2 Intervensi (Prasyarat) and 5 Level 0 questions for Bahasa Indonesia SMP
-- Balances Bahasa Indonesia SMP stratified quota to at least 6 items per cognitive tier
-- Safe & idempotent: checks existing active rows before inserting

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen,
    cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content,
    competency_indicator, question_text, options_json,
    correct_answer, hint_text, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SMP',
    'Bahasa Indonesia',
    'Teks Fiksi',
    'Pemahaman Tekstual - Informasi Tersurat Cerita',
    'prasyarat'::public.question_level_enum,
    'intervensi',
    'intervensi',
    'pg_tunggal'::public.question_type_enum,
    'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Bahasa Indonesia SMP • Prasyarat Literasi Cerita", "body": "Pagi itu, pukul 06.30 WIB, Raka bergegas menuju lapangan basket sekolah bersama teman sebangkunya, Bagas. Mereka datang lebih awal sebelum bel masuk berbunyi untuk berlatih operan bola menjelang pertandingan antarkelas minggu depan. Di pinggir lapangan, Pak Anton selaku pembina ekstrakurikuler sudah menunggu sambil membawa papan strategi dan beberapa kerucut latihan."}'::jsonb,
    'Menemukan informasi tersurat (tujuan tokoh dan latar) dalam kutipan cerita pendek remaja (SMP)',
    'Mengapa Raka dan Bagas datang ke lapangan basket lebih awal pada pagi hari?',
    '["Ingin menonton pertandingan basket antarkelas yang sedang berlangsung.", "Hendak berlatih operan bola untuk persiapan pertandingan antarkelas.", "Diminta Pak Anton untuk membersihkan lapangan sebelum upacara dimulai.", "Menghindari keterlambatan masuk kelas pada jam pelajaran pertama."]'::jsonb,
    '1'::jsonb,
    'Cari kata tanya "mengapa" pada paragraf tersebut dengan memperhatikan kalimat yang menjelaskan alasan Raka dan Bagas datang sebelum bel masuk.',
    'Kunci: (B) Hendak berlatih operan bola untuk persiapan pertandingan antarkelas. Pada kalimat kedua disebutkan secara tersurat bahwa mereka datang lebih awal "untuk berlatih operan bola menjelang pertandingan antarkelas minggu depan".',
    TRUE, TRUE, TRUE, TRUE, NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND LOWER(q.mapel) = LOWER('Bahasa Indonesia')
      AND UPPER(COALESCE(q.jenjang, '')) = 'SMP'
      AND LOWER(TRIM(COALESCE(q.question_text, q.pertanyaan, ''))) = LOWER(TRIM('Mengapa Raka dan Bagas datang ke lapangan basket lebih awal pada pagi hari?'))
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen,
    cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content,
    competency_indicator, question_text, options_json,
    correct_answer, hint_text, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SMP',
    'Bahasa Indonesia',
    'Teks Informasi',
    'Pemahaman Tekstual - Teks Prosedur',
    'prasyarat'::public.question_level_enum,
    'intervensi',
    'intervensi',
    'pg_tunggal'::public.question_type_enum,
    'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Bahasa Indonesia SMP • Teks Prosedur Bank Sampah", "body": "Panduan Memilah Sampah Anorganik di Sekolah:\n1. Kosongkan botol plastik dan kaleng minuman dari sisa cairan agar tidak menimbulkan bau di ruang penyimpanan.\n2. Bilas botol plastik menggunakan sedikit air lalu tiriskan hingga kering.\n3. Lepaskan label plastik dan tutup botol, kemudian kumpulkan secara terpisah karena nilai daur ulangnya berbeda.\n4. Pipihkan botol plastik yang sudah kering untuk menghemat ruang di dalam karung penampungan.\n5. Catat berat sampah pada kartu setoran anggota bank sampah sekolah setiap hari Jumat pukul 09.00 WIB."}'::jsonb,
    'Mengidentifikasi tujuan langkah kerja secara tersurat dalam teks prosedur pengelolaan sampah sekolah',
    'Berdasarkan teks panduan tersebut, apa tujuan memipihkan botol plastik sebelum dimasukkan ke karung penampungan?',
    '["Memisahkan tutup botol dari kemasannya.", "Menghilangkan sisa cairan yang masih tertinggal.", "Menaikkan harga jual botol saat ditimbang hari Jumat.", "Menghemat ruang di dalam karung penampungan."]'::jsonb,
    '3'::jsonb,
    'Periksa langkah nomor 4 secara langsung, lalu cocokkan alasan yang tertulis setelah kata "untuk".',
    'Kunci: (D) Menghemat ruang di dalam karung penampungan. Pada langkah keempat dinyatakan secara tersurat: "Pipihkan botol plastik yang sudah kering untuk menghemat ruang di dalam karung penampungan."',
    TRUE, TRUE, TRUE, TRUE, NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND LOWER(q.mapel) = LOWER('Bahasa Indonesia')
      AND UPPER(COALESCE(q.jenjang, '')) = 'SMP'
      AND LOWER(TRIM(COALESCE(q.question_text, q.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks panduan tersebut, apa tujuan memipihkan botol plastik sebelum dimasukkan ke karung penampungan?'))
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen,
    cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content,
    competency_indicator, question_text, options_json,
    correct_answer, hint_text, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SMP',
    'Bahasa Indonesia',
    'Teks Fiksi',
    'Pemahaman Tekstual - Unsur Intrinsik Cerita',
    'level_0'::public.question_level_enum,
    'level_0',
    'level_0',
    'pg_tunggal'::public.question_type_enum,
    'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Bahasa Indonesia SMP • Cerita Persiapan Pentas Seni", "body": "Tiga hari menjelang pentas seni sekolah, Nadin dan kelompok karawitannya tampak gelisah. Salah satu saron yang biasa mereka gunakan mengalami retak pada bilah kayunya sehingga suaranya sumbang saat dipukul. Padahal, kelompok mereka akan tampil membawakan gending pembuka di hadapan orang tua murid. Untunglah, Pak Hendra menawarkan untuk meminjamkan bilah cadangan dari sanggarnya asalkan mereka mau berlatih menyelaraskan nada pada sore harinya."}'::jsonb,
    'Mengidentifikasi masalah awal (konflik dasar) yang dialami tokoh dalam kutipan cerita pendek',
    'Masalah awal yang dihadapi Nadin dan kelompoknya sebelum pertunjukan pentas seni adalah...',
    '["Jadwal latihan kelompok berbenturan dengan jadwal kedatangan orang tua murid.", "Salah satu bilah kayu saron retak sehingga menghasilkan suara yang sumbang.", "Pak Hendra melarang kelompok Nadin meminjam alat musik di sanggar.", "Gending pembuka yang dipilih terlalu sulit dimainkan dalam tiga hari."]'::jsonb,
    '1'::jsonb,
    'Temukan kalimat yang menjelaskan penyebab Nadin dan kelompoknya merasa gelisah menjelang pentas seni.',
    'Kunci: (B) Salah satu bilah kayu saron retak sehingga menghasilkan suara yang sumbang. Kalimat kedua menjelaskan secara langsung akar masalah yang memicu kegelisahan kelompok Nadin.',
    TRUE, TRUE, TRUE, TRUE, NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND LOWER(q.mapel) = LOWER('Bahasa Indonesia')
      AND UPPER(COALESCE(q.jenjang, '')) = 'SMP'
      AND LOWER(TRIM(COALESCE(q.question_text, q.pertanyaan, ''))) = LOWER(TRIM('Masalah awal yang dihadapi Nadin dan kelompoknya sebelum pertunjukan pentas seni adalah...'))
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen,
    cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content,
    competency_indicator, question_text, options_json,
    correct_answer, hint_text, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SMP',
    'Bahasa Indonesia',
    'Teks Fiksi',
    'Pemahaman Tekstual - Makna Kata dalam Puisi',
    'level_0'::public.question_level_enum,
    'level_0',
    'level_0',
    'pg_tunggal'::public.question_type_enum,
    'teks'::public.stimulus_type_enum,
    '{"title": "Puisi Bahasa Indonesia SMP • Senja di Perpustakaan", "body": "Kertas-kertas tua berbisik pelan\nMenyimpan jejak pemikiran masa silam\nDi sudut jendela senja mulai meredup\nNamun «lentera» pengetahuan tak pernah redup\nSetiap lembar yang kubuka perlahan\nMenghapus kabut keraguan dalam ingatan."}'::jsonb,
    'Menentukan makna kata/ungkapan sederhana berdasarkan konteks larik puisi',
    'Makna kata «lentera» pada larik keempat puisi tersebut adalah...',
    '["Lampu hias dari kertas yang digantung di jendela perpustakaan.", "Cahaya penerang atau petunjuk yang memberi pencerahan ilmu.", "Kumpulan buku bekas yang sudah tidak digunakan lagi.", "Suasana hening menjelang malam di ruang baca sekolah."]'::jsonb,
    '1'::jsonb,
    'Hubungkan kata "lentera pengetahuan" dengan larik terakhir tentang efek membaca yang "menghapus kabut keraguan".',
    'Kunci: (B) Cahaya penerang atau petunjuk yang memberi pencerahan ilmu. Kata "lentera" bermakna alat penerang, sedangkan dalam frasa "lentera pengetahuan" melambangkan ilmu yang menerangi pikiran.',
    TRUE, TRUE, TRUE, TRUE, NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND LOWER(q.mapel) = LOWER('Bahasa Indonesia')
      AND UPPER(COALESCE(q.jenjang, '')) = 'SMP'
      AND LOWER(TRIM(COALESCE(q.question_text, q.pertanyaan, ''))) = LOWER(TRIM('Makna kata «lentera» pada larik keempat puisi tersebut adalah...'))
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen,
    cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content,
    competency_indicator, question_text, options_json,
    correct_answer, hint_text, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SMP',
    'Bahasa Indonesia',
    'Teks Fiksi',
    'Pemahaman Tekstual - Watak dan Peristiwa Tokoh',
    'level_0'::public.question_level_enum,
    'level_0',
    'level_0',
    'pgk_kategori'::public.question_type_enum,
    'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Bahasa Indonesia SMP • Penjaga Pos Hujan", "body": "Setiap pukul 07.00 pagi, Dito selalu mencatat curah hujan dari alat ukur sederhana di kebun sekolah sebagai tugas kelompok IPA. Suatu pagi, hujan gerimis turun dan dua anggota kelompoknya memilih berteduh di kantin. Dito tetap mengambil jas hujan lalu berjalan menuju kebun agar data harian tidak terlewat. Setelah selesai mencatat angka pada gelas ukur, ia segera mengeringkan alat tulisnya dan membagikan foto catatan tersebut ke grup kelas.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Menilai kesesuaian pernyataan faktual dengan tindakan dan sikap tokoh dalam teks cerita',
    'Berdasarkan cerita tersebut, tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai tokoh Dito!',
    '["Dito bertanggung jawab menjalankan tugas pengamatan meskipun kondisi cuaca gerimis.", "Dito menunda pencatatan data curah hujan karena menunggu teman kelompoknya di kantin.", "Dito membagikan hasil catatannya agar anggota lain juga memperoleh data hari itu."]'::jsonb,
    '[true, false, true]'::jsonb,
    'Bandingkan tindakan nyata Dito pada kalimat ketiga dan keempat dengan isi setiap pernyataan.',
    'Kunci: Pernyataan 1: Sesuai (Dito tetap mengukur saat gerimis); Pernyataan 2: Tidak Sesuai (Dito langsung mengukur sendiri tanpa menunda); Pernyataan 3: Sesuai (Dito membagikan foto catatan ke grup kelas).',
    TRUE, TRUE, TRUE, TRUE, NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND LOWER(q.mapel) = LOWER('Bahasa Indonesia')
      AND UPPER(COALESCE(q.jenjang, '')) = 'SMP'
      AND LOWER(TRIM(COALESCE(q.question_text, q.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan cerita tersebut, tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai tokoh Dito!'))
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen,
    cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content,
    competency_indicator, question_text, options_json,
    correct_answer, hint_text, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SMP',
    'Bahasa Indonesia',
    'Teks Informasi',
    'Pemahaman Tekstual - Membaca Data Tabel',
    'level_0'::public.question_level_enum,
    'level_0',
    'level_0',
    'pg_tunggal'::public.question_type_enum,
    'tabel_json'::public.stimulus_type_enum,
    '{"title": "Jadwal Pojok Baca & Klinik Menulis SMP Merdeka", "headers": ["Hari", "Program Literasi", "Ruang", "Kuota Maksimal"], "rows": [["Senin", "Bedah Buku Fiksi Remaja", "Perpustakaan Utama", "24 murid"], ["Rabu", "Klinik Menulis Berita Sekolah", "Lab Bahasa", "18 murid"], ["Kamis", "Diskusi Artikel Sains Populer", "Ruang Multimedia", "20 murid"], ["Sabtu", "Pementasan Membaca Puisi", "Aula Mini", "30 murid"]]}'::jsonb,
    'Menemukan informasi faktual secara akurat berdasarkan tabel jadwal kegiatan sekolah',
    'Berdasarkan tabel jadwal tersebut, program literasi yang dilaksanakan di Ruang Multimedia adalah...',
    '["Bedah Buku Fiksi Remaja dengan kuota 24 murid.", "Klinik Menulis Berita Sekolah dengan kuota 18 murid.", "Diskusi Artikel Sains Populer dengan kuota 20 murid.", "Pementasan Membaca Puisi dengan kuota 30 murid."]'::jsonb,
    '2'::jsonb,
    'Cari baris yang mencantumkan "Ruang Multimedia" pada kolom Ruang, lalu baca nama program dan kuotanya pada baris yang sama.',
    'Kunci: (C) Diskusi Artikel Sains Populer dengan kuota 20 murid. Pada baris ketiga tabel tertulis hari Kamis: Diskusi Artikel Sains Populer bertempat di Ruang Multimedia dengan kuota maksimal 20 murid.',
    TRUE, TRUE, TRUE, TRUE, NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND LOWER(q.mapel) = LOWER('Bahasa Indonesia')
      AND UPPER(COALESCE(q.jenjang, '')) = 'SMP'
      AND LOWER(TRIM(COALESCE(q.question_text, q.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan tabel jadwal tersebut, program literasi yang dilaksanakan di Ruang Multimedia adalah...'))
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen,
    cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content,
    competency_indicator, question_text, options_json,
    correct_answer, hint_text, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SMP',
    'Bahasa Indonesia',
    'Teks Informasi',
    'Pemahaman Tekstual - Gagasan Pokok Paragraf',
    'level_0'::public.question_level_enum,
    'level_0',
    'level_0',
    'pg_tunggal'::public.question_type_enum,
    'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Bahasa Indonesia SMP • Biopori di Halaman Sekolah", "body": "Pembuatan lubang resapan biopori memberikan banyak manfaat bagi lingkungan sekolah. Lubang sedalam sekitar satu meter itu membantu mempercepat penyerapan air hujan ke dalam tanah sehingga halaman tidak mudah tergenang. Selain itu, sampah organik berupa daun kering yang dimasukkan ke dalam lubang akan terurai menjadi kompos alami. Kompos tersebut dapat dimanfaatkan langsung untuk menyuburkan tanaman di taman sekolah."}'::jsonb,
    'Mengidentifikasi kalimat utama dan gagasan pokok dari paragraf teks laporan/eksposisi',
    'Gagasan pokok paragraf tersebut adalah...',
    '["Kedalaman lubang resapan biopori sebaiknya dibuat tepat satu meter.", "Daun kering di taman sekolah harus dibuang agar tidak menumpuk.", "Pembuatan lubang resapan biopori memberi banyak manfaat bagi lingkungan sekolah.", "Taman sekolah membutuhkan pupuk buatan agar tumbuh subur sepanjang tahun."]'::jsonb,
    '2'::jsonb,
    'Perhatikan kalimat pertama yang bersifat umum, lalu cek apakah kalimat kedua hingga keempat menjelaskan rincian manfaatnya.',
    'Kunci: (C) Pembuatan lubang resapan biopori memberi banyak manfaat bagi lingkungan sekolah. Kalimat pertama adalah kalimat utama paragraf deduktif, sedangkan kalimat berikutnya menjabarkan rincian manfaat tersebut.',
    TRUE, TRUE, TRUE, TRUE, NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank q
    WHERE COALESCE(q.is_active, TRUE) = TRUE
      AND LOWER(q.mapel) = LOWER('Bahasa Indonesia')
      AND UPPER(COALESCE(q.jenjang, '')) = 'SMP'
      AND LOWER(TRIM(COALESCE(q.question_text, q.pertanyaan, ''))) = LOWER(TRIM('Gagasan pokok paragraf tersebut adalah...'))
);
