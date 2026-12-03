-- Penambahan Bank Soal SD dari defantri.com (hanya Bahasa Indonesia & Matematika) beserta kunci jawaban, hint spesifik, dan penautan seri

-- Sumber: Defantri Model A & G (Bahasa Indonesia SD: 59 butir) dan Defantri Model A & F (Matematika SD: 60 butir).



INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 1", "body": "Pak Sigit merupakan seorang nelayan. Setiap pagi ia berangkat melaut. Meskipun ombak tinggi dan angin kencang sering menghadang, ia tetap berusaha mencari ikan untuk keluarganya. Kelelahan dan teriknya matahari tidak membuatnya berhenti bekerja."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 1", "body": "Pak Sigit merupakan seorang nelayan. Setiap pagi ia berangkat melaut. Meskipun ombak tinggi dan angin kencang sering menghadang, ia tetap berusaha mencari ikan untuk keluarganya. Kelelahan dan teriknya matahari tidak membuatnya berhenti bekerja."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 1", "body": "Pak Sigit merupakan seorang nelayan. Setiap pagi ia berangkat melaut. Meskipun ombak tinggi dan angin kencang sering menghadang, ia tetap berusaha mencari ikan untuk keluarganya. Kelelahan dan teriknya matahari tidak membuatnya berhenti bekerja."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 1', 'Ungkapan yang sesuai dengan ilustrasi di atas adalah...', 'Ungkapan yang sesuai dengan ilustrasi di atas adalah...',
    '["Berat hati", "Besar kepala", "Banting tulang", "Mandi keringat"]'::jsonb, '2'::jsonb, '{"opsi": ["Berat hati", "Besar kepala", "Banting tulang", "Mandi keringat"], "kunci": 2}'::jsonb,
    'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Kunci: (C) Banting tulang',
    TRUE, TRUE, TRUE, TRUE,
    'a41cd221-b7bc-570e-b0dc-81450342731d'::uuid, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Ungkapan yang sesuai dengan ilustrasi di atas adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Berat hati", "Besar kepala", "Banting tulang", "Mandi keringat"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 2", "body": "Pak Sigit merupakan seorang nelayan. Setiap pagi ia berangkat melaut. Meskipun ombak tinggi dan angin kencang sering menghadang, ia tetap berusaha mencari ikan untuk keluarganya. Kelelahan dan teriknya matahari tidak membuatnya berhenti bekerja.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 2", "body": "Pak Sigit merupakan seorang nelayan. Setiap pagi ia berangkat melaut. Meskipun ombak tinggi dan angin kencang sering menghadang, ia tetap berusaha mencari ikan untuk keluarganya. Kelelahan dan teriknya matahari tidak membuatnya berhenti bekerja.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 2", "body": "Pak Sigit merupakan seorang nelayan. Setiap pagi ia berangkat melaut. Meskipun ombak tinggi dan angin kencang sering menghadang, ia tetap berusaha mencari ikan untuk keluarganya. Kelelahan dan teriknya matahari tidak membuatnya berhenti bekerja.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 2', 'Bagaimana ringkasan yang tepat untuk paragraf di atas?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan yang mewakili ringkasan paragraf tersebut!', 'Bagaimana ringkasan yang tepat untuk paragraf di atas?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan yang mewakili ringkasan paragraf tersebut!',
    '["Pak Sigit tidak pernah lelah bekerja karena cuaca selalu bersahabat.", "Pak Sigit adalah nelayan yang selalu bekerja keras mencari ikan meskipun menghadapi berbagai rintangan.", "Pak Sigit berangkat melaut setiap pagi saat ombak tinggi dan angin kencang."]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Pak Sigit tidak pernah lelah bekerja karena cuaca selalu bersahabat.", "Pak Sigit adalah nelayan yang selalu bekerja keras mencari ikan meskipun menghadapi berbagai rintangan.", "Pak Sigit berangkat melaut setiap pagi saat ombak tinggi dan angin kencang."], "kunci": [false, true, true]}'::jsonb,
    'Ringkasan yang tepat memuat gagasan utama bacaan tanpa menambah atau mengubah fakta dari teks.', 'Ringkasan yang tepat memuat gagasan utama bacaan tanpa menambah atau mengubah fakta dari teks.', 'Kunci: Pernyataan 1: Tidak Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    'a41cd221-b7bc-570e-b0dc-81450342731d'::uuid, 2
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Bagaimana ringkasan yang tepat untuk paragraf di atas?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan yang mewakili ringkasan paragraf tersebut!'))
      AND COALESCE(qb.options_json::text, '') = '["Pak Sigit tidak pernah lelah bekerja karena cuaca selalu bersahabat.", "Pak Sigit adalah nelayan yang selalu bekerja keras mencari ikan meskipun menghadapi berbagai rintangan.", "Pak Sigit berangkat melaut setiap pagi saat ombak tinggi dan angin kencang."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    '{"kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 3', 'Tentukan kalimat berikut manakah yang «Sesuai» atau «Tidak Sesuai» dengan kaidah penulisan yang benar?', 'Tentukan kalimat berikut manakah yang «Sesuai» atau «Tidak Sesuai» dengan kaidah penulisan yang benar?',
    '["Ayah sedang membaca buku diruang tamu.", "Ibu pergi ke pasar untuk membeli sayur.", "Adik sedang memasak bersama ibu didapur."]'::jsonb, '[false, true, false]'::jsonb, '{"opsi": ["Ayah sedang membaca buku diruang tamu.", "Ibu pergi ke pasar untuk membeli sayur.", "Adik sedang memasak bersama ibu didapur."], "kunci": [false, true, false]}'::jsonb,
    'Periksa penulisan kata depan (di-, ke-, dari dipisah jika menunjuk tempat), huruf kapital, dan tanda baca pada setiap kalimat.', 'Periksa penulisan kata depan (di-, ke-, dari dipisah jika menunjuk tempat), huruf kapital, dan tanda baca pada setiap kalimat.', 'Kunci: Pernyataan 1: Tidak Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan kalimat berikut manakah yang «Sesuai» atau «Tidak Sesuai» dengan kaidah penulisan yang benar?'))
      AND COALESCE(qb.options_json::text, '') = '["Ayah sedang membaca buku diruang tamu.", "Ibu pergi ke pasar untuk membeli sayur.", "Adik sedang memasak bersama ibu didapur."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 4", "body": "Cermati kutipan teks pidato berikut ini!\nPada kesempatan ini, atas nama sekolah, saya ingin mengucapkan selamat kepada Ananda Woro yang telah berhasil meraih juara dalam FLS2N Tingkat Nasional. Semoga Ananda Woro selalu rendah hati dan terus bersemangat dalam mengembangkan bakat seni dan kreativitasnya. Prestasi yang diraih ini diharapkan dapat menjadi inspirasi bagi seluruh siswa untuk terus berprestasi dan membanggakan keluarga serta sekolah.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 4", "body": "Cermati kutipan teks pidato berikut ini!\nPada kesempatan ini, atas nama sekolah, saya ingin mengucapkan selamat kepada Ananda Woro yang telah berhasil meraih juara dalam FLS2N Tingkat Nasional. Semoga Ananda Woro selalu rendah hati dan terus bersemangat dalam mengembangkan bakat seni dan kreativitasnya. Prestasi yang diraih ini diharapkan dapat menjadi inspirasi bagi seluruh siswa untuk terus berprestasi dan membanggakan keluarga serta sekolah.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 4", "body": "Cermati kutipan teks pidato berikut ini!\nPada kesempatan ini, atas nama sekolah, saya ingin mengucapkan selamat kepada Ananda Woro yang telah berhasil meraih juara dalam FLS2N Tingkat Nasional. Semoga Ananda Woro selalu rendah hati dan terus bersemangat dalam mengembangkan bakat seni dan kreativitasnya. Prestasi yang diraih ini diharapkan dapat menjadi inspirasi bagi seluruh siswa untuk terus berprestasi dan membanggakan keluarga serta sekolah.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 4', 'Apa saja isi kutipan pidato tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .', 'Apa saja isi kutipan pidato tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .',
    '["Ucapan selamat kepada Ananda Woro atas prestasi juara FLS2N Tingkat Nasional.", "Ajakan kepada siswa lain untuk mengikuti lomba yang sama.", "Harapan agar Ananda Worro tetap rendah hati dan semangat dalam mengembangkan bakatnya."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Ucapan selamat kepada Ananda Woro atas prestasi juara FLS2N Tingkat Nasional.", "Ajakan kepada siswa lain untuk mengikuti lomba yang sama.", "Harapan agar Ananda Worro tetap rendah hati dan semangat dalam mengembangkan bakatnya."], "kunci": [true, false, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa saja isi kutipan pidato tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .'))
      AND COALESCE(qb.options_json::text, '') = '["Ucapan selamat kepada Ananda Woro atas prestasi juara FLS2N Tingkat Nasional.", "Ajakan kepada siswa lain untuk mengikuti lomba yang sama.", "Harapan agar Ananda Worro tetap rendah hati dan semangat dalam mengembangkan bakatnya."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 5", "body": "Cermati kalimat berikut ini!\nDi tepi hutan, Riza melihat pohon besar yang daunnya rimbun. Ia duduk di bawahnya sambil mendengar kicauan burung. Hatinya terasa damai. Ia pun teringat pesan ayahnya untuk selalu menjaga alam.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 5", "body": "Cermati kalimat berikut ini!\nDi tepi hutan, Riza melihat pohon besar yang daunnya rimbun. Ia duduk di bawahnya sambil mendengar kicauan burung. Hatinya terasa damai. Ia pun teringat pesan ayahnya untuk selalu menjaga alam.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 5", "body": "Cermati kalimat berikut ini!\nDi tepi hutan, Riza melihat pohon besar yang daunnya rimbun. Ia duduk di bawahnya sambil mendengar kicauan burung. Hatinya terasa damai. Ia pun teringat pesan ayahnya untuk selalu menjaga alam.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model A No. 5', 'Apa pesan yang ingin disampaikan penulis melalui kalimat tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .', 'Apa pesan yang ingin disampaikan penulis melalui kalimat tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .',
    '["Hutan adalah tempat yang berbahaya.", "Alam dapat memberi ketenangan bagi manusia.", "Kita perlu menjaga kelestarian alam."]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Hutan adalah tempat yang berbahaya.", "Alam dapat memberi ketenangan bagi manusia.", "Kita perlu menjaga kelestarian alam."], "kunci": [false, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa pesan yang ingin disampaikan penulis melalui kalimat tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .'))
      AND COALESCE(qb.options_json::text, '') = '["Hutan adalah tempat yang berbahaya.", "Alam dapat memberi ketenangan bagi manusia.", "Kita perlu menjaga kelestarian alam."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 6", "body": "Sahabat selalu dihati\nEngkau selalu membuatku ceria\nDisaat hari-hariku sunyi\nEngkau selalu ada dan membuatku bahagia\nHanya sahabat yang selalu ada\nDi saat aku susah juga senang\nEngkau selalu memberiku semangat\nKeindahan hari bersamamu akan ku kenang\nSaat ku ingat masa lalu\nKu sedih ku berduka\nKarena sahabatku tak lagi disisiku\nDan tak lagi membuatku bahagia\nSahabat Mengapa meninggalkanku\nDi saat dirimu pergi hidupku hampa\nAku rindu di saat kau slalu di dekat ku\nKini tiada lagi yang membuatku tertawa", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 6", "body": "Sahabat selalu dihati\nEngkau selalu membuatku ceria\nDisaat hari-hariku sunyi\nEngkau selalu ada dan membuatku bahagia\nHanya sahabat yang selalu ada\nDi saat aku susah juga senang\nEngkau selalu memberiku semangat\nKeindahan hari bersamamu akan ku kenang\nSaat ku ingat masa lalu\nKu sedih ku berduka\nKarena sahabatku tak lagi disisiku\nDan tak lagi membuatku bahagia\nSahabat Mengapa meninggalkanku\nDi saat dirimu pergi hidupku hampa\nAku rindu di saat kau slalu di dekat ku\nKini tiada lagi yang membuatku tertawa", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 6", "body": "Sahabat selalu dihati\nEngkau selalu membuatku ceria\nDisaat hari-hariku sunyi\nEngkau selalu ada dan membuatku bahagia\nHanya sahabat yang selalu ada\nDi saat aku susah juga senang\nEngkau selalu memberiku semangat\nKeindahan hari bersamamu akan ku kenang\nSaat ku ingat masa lalu\nKu sedih ku berduka\nKarena sahabatku tak lagi disisiku\nDan tak lagi membuatku bahagia\nSahabat Mengapa meninggalkanku\nDi saat dirimu pergi hidupku hampa\nAku rindu di saat kau slalu di dekat ku\nKini tiada lagi yang membuatku tertawa", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 6', 'Apa maksud syair di atas?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut.', 'Apa maksud syair di atas?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut.',
    '["Persahabatan tidak berdampak pada perasaan.", "Pentingnya persahabatan dalam hidup seseorang.", "Kehadiran sahabat membuat hidup menjadi bahagia."]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Persahabatan tidak berdampak pada perasaan.", "Pentingnya persahabatan dalam hidup seseorang.", "Kehadiran sahabat membuat hidup menjadi bahagia."], "kunci": [false, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Tidak Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    'a65e9775-6952-51d6-a965-eae8ba164373'::uuid, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa maksud syair di atas?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut.'))
      AND COALESCE(qb.options_json::text, '') = '["Persahabatan tidak berdampak pada perasaan.", "Pentingnya persahabatan dalam hidup seseorang.", "Kehadiran sahabat membuat hidup menjadi bahagia."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 7", "body": "Sahabat selalu dihati\nEngkau selalu membuatku ceria\nDisaat hari-hariku sunyi\nEngkau selalu ada dan membuatku bahagia\nHanya sahabat yang selalu ada\nDi saat aku susah juga senang\nEngkau selalu memberiku semangat\nKeindahan hari bersamamu akan ku kenang\nSaat ku ingat masa lalu\nKu sedih ku berduka\nKarena sahabatku tak lagi disisiku\nDan tak lagi membuatku bahagia\nSahabat Mengapa meninggalkanku\nDi saat dirimu pergi hidupku hampa\nAku rindu di saat kau slalu di dekat ku\nKini tiada lagi yang membuatku tertawa", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 7", "body": "Sahabat selalu dihati\nEngkau selalu membuatku ceria\nDisaat hari-hariku sunyi\nEngkau selalu ada dan membuatku bahagia\nHanya sahabat yang selalu ada\nDi saat aku susah juga senang\nEngkau selalu memberiku semangat\nKeindahan hari bersamamu akan ku kenang\nSaat ku ingat masa lalu\nKu sedih ku berduka\nKarena sahabatku tak lagi disisiku\nDan tak lagi membuatku bahagia\nSahabat Mengapa meninggalkanku\nDi saat dirimu pergi hidupku hampa\nAku rindu di saat kau slalu di dekat ku\nKini tiada lagi yang membuatku tertawa", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 7", "body": "Sahabat selalu dihati\nEngkau selalu membuatku ceria\nDisaat hari-hariku sunyi\nEngkau selalu ada dan membuatku bahagia\nHanya sahabat yang selalu ada\nDi saat aku susah juga senang\nEngkau selalu memberiku semangat\nKeindahan hari bersamamu akan ku kenang\nSaat ku ingat masa lalu\nKu sedih ku berduka\nKarena sahabatku tak lagi disisiku\nDan tak lagi membuatku bahagia\nSahabat Mengapa meninggalkanku\nDi saat dirimu pergi hidupku hampa\nAku rindu di saat kau slalu di dekat ku\nKini tiada lagi yang membuatku tertawa", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 7', 'Apa makna dari kata "hampa" pada bait keempat?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut.', 'Apa makna dari kata "hampa" pada bait keempat?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut.',
    '["Perasaan kosong dan kehilangan semangat setelah sahabatnya pergi.", "Kesepian telah kehilangan sahabat.", "Kerinduan masa lalu"]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Perasaan kosong dan kehilangan semangat setelah sahabatnya pergi.", "Kesepian telah kehilangan sahabat.", "Kerinduan masa lalu"], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    'a65e9775-6952-51d6-a965-eae8ba164373'::uuid, 2
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa makna dari kata "hampa" pada bait keempat?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut.'))
      AND COALESCE(qb.options_json::text, '') = '["Perasaan kosong dan kehilangan semangat setelah sahabatnya pergi.", "Kesepian telah kehilangan sahabat.", "Kerinduan masa lalu"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 8", "body": "«Guruku»\nEngkaulah penasihatku\nEngkau sangat indah ditatapan mataku\nEngkau sangat sabar dalam mengajarku\nEngkau mengajariku tiada henti\nEngkau adalah yang kusayangi\nJasamu akan kuukir dalam anganku\nEngkaulah penyejukku dikala matahari menyengat\nJasa-jasamu itu sebagai leluhur\nEngkau tidak dapat kulupakan\n(Karya: Rizal Musthofa)", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 8", "body": "«Guruku»\nEngkaulah penasihatku\nEngkau sangat indah ditatapan mataku\nEngkau sangat sabar dalam mengajarku\nEngkau mengajariku tiada henti\nEngkau adalah yang kusayangi\nJasamu akan kuukir dalam anganku\nEngkaulah penyejukku dikala matahari menyengat\nJasa-jasamu itu sebagai leluhur\nEngkau tidak dapat kulupakan\n(Karya: Rizal Musthofa)", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 8", "body": "«Guruku»\nEngkaulah penasihatku\nEngkau sangat indah ditatapan mataku\nEngkau sangat sabar dalam mengajarku\nEngkau mengajariku tiada henti\nEngkau adalah yang kusayangi\nJasamu akan kuukir dalam anganku\nEngkaulah penyejukku dikala matahari menyengat\nJasa-jasamu itu sebagai leluhur\nEngkau tidak dapat kulupakan\n(Karya: Rizal Musthofa)", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 8', 'Apa saja amanat yang dapat dipetik dari puisi di atas?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .', 'Apa saja amanat yang dapat dipetik dari puisi di atas?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .',
    '["Kita harus belajar tanpa henti setiap hari .", "Kita harus menghargai jasa guru.", "Guru adalah orang yang bijaksana dan sabar."]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Kita harus belajar tanpa henti setiap hari .", "Kita harus menghargai jasa guru.", "Guru adalah orang yang bijaksana dan sabar."], "kunci": [false, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    '4cfa73de-750c-5fc7-b24c-a24d58ee699a'::uuid, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa saja amanat yang dapat dipetik dari puisi di atas?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .'))
      AND COALESCE(qb.options_json::text, '') = '["Kita harus belajar tanpa henti setiap hari .", "Kita harus menghargai jasa guru.", "Guru adalah orang yang bijaksana dan sabar."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 9", "body": "«Guruku»\nEngkaulah penasihatku\nEngkau sangat indah ditatapan mataku\nEngkau sangat sabar dalam mengajarku\nEngkau mengajariku tiada henti\nEngkau adalah yang kusayangi\nJasamu akan kuukir dalam anganku\nEngkaulah penyejukku dikala matahari menyengat\nJasa-jasamu itu sebagai leluhur\nEngkau tidak dapat kulupakan\n(Karya: Rizal Musthofa)\nPerhatikan penggalan puisi berikut!\nEngkaulah penyejukku dikala matahari menyengat", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 9", "body": "«Guruku»\nEngkaulah penasihatku\nEngkau sangat indah ditatapan mataku\nEngkau sangat sabar dalam mengajarku\nEngkau mengajariku tiada henti\nEngkau adalah yang kusayangi\nJasamu akan kuukir dalam anganku\nEngkaulah penyejukku dikala matahari menyengat\nJasa-jasamu itu sebagai leluhur\nEngkau tidak dapat kulupakan\n(Karya: Rizal Musthofa)\nPerhatikan penggalan puisi berikut!\nEngkaulah penyejukku dikala matahari menyengat", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 9", "body": "«Guruku»\nEngkaulah penasihatku\nEngkau sangat indah ditatapan mataku\nEngkau sangat sabar dalam mengajarku\nEngkau mengajariku tiada henti\nEngkau adalah yang kusayangi\nJasamu akan kuukir dalam anganku\nEngkaulah penyejukku dikala matahari menyengat\nJasa-jasamu itu sebagai leluhur\nEngkau tidak dapat kulupakan\n(Karya: Rizal Musthofa)\nPerhatikan penggalan puisi berikut!\nEngkaulah penyejukku dikala matahari menyengat", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 9', 'Apa makna ungkapan yang tepat dari kalimat tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut mengenai makna ungkapan tersebut!', 'Apa makna ungkapan yang tepat dari kalimat tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut mengenai makna ungkapan tersebut!',
    '["Guru membuat suasana hati menjadi tenang.", "Guru selalu mengajarkan tentang cuaca.", "Guru membantu murid ketika mengalami kesulitan."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Guru membuat suasana hati menjadi tenang.", "Guru selalu mengajarkan tentang cuaca.", "Guru membantu murid ketika mengalami kesulitan."], "kunci": [true, false, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Tidak Sesuai; Pernyataan 3: Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    '4cfa73de-750c-5fc7-b24c-a24d58ee699a'::uuid, 2
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa makna ungkapan yang tepat dari kalimat tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut mengenai makna ungkapan tersebut!'))
      AND COALESCE(qb.options_json::text, '') = '["Guru membuat suasana hati menjadi tenang.", "Guru selalu mengajarkan tentang cuaca.", "Guru membantu murid ketika mengalami kesulitan."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 11", "body": "Desi sudah berlatih keras selama berbulan-bulan untuk bisa mengikuti lomba lari tingkat kota. Setiap\nsore, ia berlari mengelilingi lapangan. Tidak peduli cuaca hari itu hujan ataupun panas.\nHari lombapun tiba, dan ia memimpin hampir di sepanjang perlombaan. Namun, beberapa meter sebelum garis akhir, kakinya terkilir dan ia terjatuh. Ia melihat pelari lain melewatinya satu per satu. Saat perlombaan selesai, Desi duduk di pinggir lintasan dengan napas tersengal, sementara pelatihnya menepuk bahunya dengan bangga karena usaha kerasnya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 11", "body": "Desi sudah berlatih keras selama berbulan-bulan untuk bisa mengikuti lomba lari tingkat kota. Setiap\nsore, ia berlari mengelilingi lapangan. Tidak peduli cuaca hari itu hujan ataupun panas.\nHari lombapun tiba, dan ia memimpin hampir di sepanjang perlombaan. Namun, beberapa meter sebelum garis akhir, kakinya terkilir dan ia terjatuh. Ia melihat pelari lain melewatinya satu per satu. Saat perlombaan selesai, Desi duduk di pinggir lintasan dengan napas tersengal, sementara pelatihnya menepuk bahunya dengan bangga karena usaha kerasnya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 11", "body": "Desi sudah berlatih keras selama berbulan-bulan untuk bisa mengikuti lomba lari tingkat kota. Setiap\nsore, ia berlari mengelilingi lapangan. Tidak peduli cuaca hari itu hujan ataupun panas.\nHari lombapun tiba, dan ia memimpin hampir di sepanjang perlombaan. Namun, beberapa meter sebelum garis akhir, kakinya terkilir dan ia terjatuh. Ia melihat pelari lain melewatinya satu per satu. Saat perlombaan selesai, Desi duduk di pinggir lintasan dengan napas tersengal, sementara pelatihnya menepuk bahunya dengan bangga karena usaha kerasnya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model A No. 11', 'Berdasarkan cerita tersebut, bagaimana perasaan Desi setelah perlombaan, dan mengapa ia bisa merasakan hal tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai perasaan Desi berikut!', 'Berdasarkan cerita tersebut, bagaimana perasaan Desi setelah perlombaan, dan mengapa ia bisa merasakan hal tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai perasaan Desi berikut!',
    '["Sangat kecewa karena gagal menang, meski ia telah berusaha dengan keras.", "Sedih, tetapi tetap bangga karena sudah berjuang hingga akhir.", "Malu karena terjatuh di depan penonton."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Sangat kecewa karena gagal menang, meski ia telah berusaha dengan keras.", "Sedih, tetapi tetap bangga karena sudah berjuang hingga akhir.", "Malu karena terjatuh di depan penonton."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan cerita tersebut, bagaimana perasaan Desi setelah perlombaan, dan mengapa ia bisa merasakan hal tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai perasaan Desi berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Sangat kecewa karena gagal menang, meski ia telah berusaha dengan keras.", "Sedih, tetapi tetap bangga karena sudah berjuang hingga akhir.", "Malu karena terjatuh di depan penonton."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 12", "body": "Perhatikan kalimat-kalimat berikut!\n(1) Saat pulang sekolah, aku melewati taman kota.\n(2) Aku sangat senang bisa membantu mereka.\n(3) Di sana, beberapa petugas sedang menanam bunga baru.\n(4) Aku ikut membantu menanam bunga bersama mereka."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 12", "body": "Perhatikan kalimat-kalimat berikut!\n(1) Saat pulang sekolah, aku melewati taman kota.\n(2) Aku sangat senang bisa membantu mereka.\n(3) Di sana, beberapa petugas sedang menanam bunga baru.\n(4) Aku ikut membantu menanam bunga bersama mereka."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 12", "body": "Perhatikan kalimat-kalimat berikut!\n(1) Saat pulang sekolah, aku melewati taman kota.\n(2) Aku sangat senang bisa membantu mereka.\n(3) Di sana, beberapa petugas sedang menanam bunga baru.\n(4) Aku ikut membantu menanam bunga bersama mereka."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 12', 'Urutan kalimat acak tersebut agar menjadi paragraf yang padu adalah....', 'Urutan kalimat acak tersebut agar menjadi paragraf yang padu adalah....',
    '["1 – 3 – 4 – 2", "1 – 4 – 3 – 2", "3 – 1 – 4 – 2", "4 – 1 – 3 – 2"]'::jsonb, '0'::jsonb, '{"opsi": ["1 – 3 – 4 – 2", "1 – 4 – 3 – 2", "3 – 1 – 4 – 2", "4 – 1 – 3 – 2"], "kunci": 0}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (A) 1 – 3 – 4 – 2',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Urutan kalimat acak tersebut agar menjadi paragraf yang padu adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["1 – 3 – 4 – 2", "1 – 4 – 3 – 2", "3 – 1 – 4 – 2", "4 – 1 – 3 – 2"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 13", "body": "Festival Kuliner Kota Wates diadakan selama dua hari yaitu hari Sabtu dan Minggu. Festival ini dilaksanakan di Alun-alun kota Wates. Pada hari pertama, pengunjung sudah memadati area sejak pukul 08.00 pagi, walaupun pembukaan resmi baru dilakukan pukul 09.00 oleh Bupati Kulon Progo. Acara diisi dengan lomba masak, pameran makanan tradisional, dan pertunjukan musik.\nMenurut brosur yang dibagikan, lomba masak dimulai pukul 10.00, tetapi dalam jadwal di panggung tertulis pukul 09.30. Akhirnya, panitia memutuskan memulai lomba pukul 09.45. Hari kedua festival diakhiri dengan pembagian hadiah dan penutupan pada pukul 17.00, meskipun di pengumuman awal disebutkan penutupan dilakukan pukul 18.00.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 13", "body": "Festival Kuliner Kota Wates diadakan selama dua hari yaitu hari Sabtu dan Minggu. Festival ini dilaksanakan di Alun-alun kota Wates. Pada hari pertama, pengunjung sudah memadati area sejak pukul 08.00 pagi, walaupun pembukaan resmi baru dilakukan pukul 09.00 oleh Bupati Kulon Progo. Acara diisi dengan lomba masak, pameran makanan tradisional, dan pertunjukan musik.\nMenurut brosur yang dibagikan, lomba masak dimulai pukul 10.00, tetapi dalam jadwal di panggung tertulis pukul 09.30. Akhirnya, panitia memutuskan memulai lomba pukul 09.45. Hari kedua festival diakhiri dengan pembagian hadiah dan penutupan pada pukul 17.00, meskipun di pengumuman awal disebutkan penutupan dilakukan pukul 18.00.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 13", "body": "Festival Kuliner Kota Wates diadakan selama dua hari yaitu hari Sabtu dan Minggu. Festival ini dilaksanakan di Alun-alun kota Wates. Pada hari pertama, pengunjung sudah memadati area sejak pukul 08.00 pagi, walaupun pembukaan resmi baru dilakukan pukul 09.00 oleh Bupati Kulon Progo. Acara diisi dengan lomba masak, pameran makanan tradisional, dan pertunjukan musik.\nMenurut brosur yang dibagikan, lomba masak dimulai pukul 10.00, tetapi dalam jadwal di panggung tertulis pukul 09.30. Akhirnya, panitia memutuskan memulai lomba pukul 09.45. Hari kedua festival diakhiri dengan pembagian hadiah dan penutupan pada pukul 17.00, meskipun di pengumuman awal disebutkan penutupan dilakukan pukul 18.00.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 13', 'Berdasarkan teks di atas, tentukan «Sesuai» atau «Tidak Sesuai» dengan informasi yang dapat ditemukan dalam teks?', 'Berdasarkan teks di atas, tentukan «Sesuai» atau «Tidak Sesuai» dengan informasi yang dapat ditemukan dalam teks?',
    '["Penutupan festival dilakukan lebih cepat dari rencana awal.", "Lomba masak dimulai tepat pukul 10:00 sesuai brosur.", "Pembukaan resmi festival dilakukan oleh Bupati Kulon Progo."]'::jsonb, '[true, false, false]'::jsonb, '{"opsi": ["Penutupan festival dilakukan lebih cepat dari rencana awal.", "Lomba masak dimulai tepat pukul 10:00 sesuai brosur.", "Pembukaan resmi festival dilakukan oleh Bupati Kulon Progo."], "kunci": [true, false, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Tidak Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks di atas, tentukan «Sesuai» atau «Tidak Sesuai» dengan informasi yang dapat ditemukan dalam teks?'))
      AND COALESCE(qb.options_json::text, '') = '["Penutupan festival dilakukan lebih cepat dari rencana awal.", "Lomba masak dimulai tepat pukul 10:00 sesuai brosur.", "Pembukaan resmi festival dilakukan oleh Bupati Kulon Progo."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 14", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 14", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 14", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 14', 'Apa nilai moral positif yang terkandung di dalam teks tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai nilai moral berikut.', 'Apa nilai moral positif yang terkandung di dalam teks tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai nilai moral berikut.',
    '["Memberi lebih baik daripada menerima.", "Memberikan sebagian dari harta kita, akan membawa kebahagiaan bagi orang yang memerlukannya.", "Memberikan semua harta kekayaan, tidak akan menjadikan seseorang kesulitan keuangan."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Memberi lebih baik daripada menerima.", "Memberikan sebagian dari harta kita, akan membawa kebahagiaan bagi orang yang memerlukannya.", "Memberikan semua harta kekayaan, tidak akan menjadikan seseorang kesulitan keuangan."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    '6e55b992-5637-5870-9117-feaded59d1b3'::uuid, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa nilai moral positif yang terkandung di dalam teks tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai nilai moral berikut.'))
      AND COALESCE(qb.options_json::text, '') = '["Memberi lebih baik daripada menerima.", "Memberikan sebagian dari harta kita, akan membawa kebahagiaan bagi orang yang memerlukannya.", "Memberikan semua harta kekayaan, tidak akan menjadikan seseorang kesulitan keuangan."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 15", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 15", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 15", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 15', 'Apa makna kata "kikir" dalam teks tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .', 'Apa makna kata "kikir" dalam teks tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .',
    '["Suka memberi dan murah hati.", "Sangat pelit.", "Tidak mau memberi atau mengeluarkan hartanya."]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Suka memberi dan murah hati.", "Sangat pelit.", "Tidak mau memberi atau mengeluarkan hartanya."], "kunci": [false, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    '6e55b992-5637-5870-9117-feaded59d1b3'::uuid, 2
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa makna kata "kikir" dalam teks tersebut?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .'))
      AND COALESCE(qb.options_json::text, '') = '["Suka memberi dan murah hati.", "Sangat pelit.", "Tidak mau memberi atau mengeluarkan hartanya."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 16", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 16", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 16", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 16', 'Berdasarkan teks, apa tujuan kepala desa pergi ke Gunung Karang?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai tujuan kepala desa berikut!', 'Berdasarkan teks, apa tujuan kepala desa pergi ke Gunung Karang?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai tujuan kepala desa berikut!',
    '["Menyembuhkan tangannya yang lumpuh.", "Melaksanakan hal-hal yang diberikan oleh pengemis.", "Berendam air panas untuk menyegarkan badannya."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Menyembuhkan tangannya yang lumpuh.", "Melaksanakan hal-hal yang diberikan oleh pengemis.", "Berendam air panas untuk menyegarkan badannya."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    '6e55b992-5637-5870-9117-feaded59d1b3'::uuid, 3
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks, apa tujuan kepala desa pergi ke Gunung Karang?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan mengenai tujuan kepala desa berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Menyembuhkan tangannya yang lumpuh.", "Melaksanakan hal-hal yang diberikan oleh pengemis.", "Berendam air panas untuk menyegarkan badannya."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 17", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 17", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 17", "body": "Seorang pengemis datang ke rumah kepala desa untuk meminta makan dan sedikit uang. Bukannya memberi makan, sang kepala desa justru mengusir pengemis itu. Keesokan harinya, saat bangun tidur, kepala desa yang kikir itu merasakan tangannya lumpuh dan tidak dapat digerakkan. Ia pun membuat sayembara. Siapa pun yang dapat menyembuhkannya, akan diberi setengah dari kekayaannya. Pengemis yang kemarin diusirnya datang, \"Hai, orang kaya! Ini adalah akibat dari sifat sombong dan kikirmu! Hanya ada tiga hal yang dapat menyembuhkanmu! Pertama, kau harus mengubah sifat sombong dan kikirmu. Kedua, bertapalah di sebuah batu cekung di Gunung Karang selama tujuh hari tujuh malam. Ketiga, jika kau sembuh, penuhilah janjimu. Bagikan setengah harta kekayaanmu kepada orang-orang tidak mampu!\"\nKepala desa yang kaya itu pun melakukan hal-hal yang disebutkan oleh pengemis. Ia pergi ke Gunung Karang dan melewati perjalanan yang melelahkan. Ia bertapa dan berdoa selama tujuh hari tujuh malam melewati berbagai cobaan. Pada hari ketujuh, tiba-tiba batu cekung itu menyemburkan sumber mata air panas. Sang kepala desa itu segera mandi. Secara ajaib, ia pun sembuh dari kelumpuhannya.\nIa kembali ke desa dan memenuhi janjinya, mendermakan hartanya kepada orang-orang tidak mampu. Akhirnya, kepala desa yang kaya raya itu dikenal sebagai orang yang dermawan. Warga pun sangat menyayanginya.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model A No. 17', 'Apa perubahan karakter yang terjadi pada tokoh kepala desa?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan perubahan karakter kepala desa berikut!', 'Apa perubahan karakter yang terjadi pada tokoh kepala desa?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan perubahan karakter kepala desa berikut!',
    '["Sombong menjadi dermawan.", "Kikir menjadi rendah hati.", "Peduli sesama menjadi tidak peduli kepada orang miskin."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Sombong menjadi dermawan.", "Kikir menjadi rendah hati.", "Peduli sesama menjadi tidak peduli kepada orang miskin."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    '6e55b992-5637-5870-9117-feaded59d1b3'::uuid, 4
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa perubahan karakter yang terjadi pada tokoh kepala desa?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan perubahan karakter kepala desa berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Sombong menjadi dermawan.", "Kikir menjadi rendah hati.", "Peduli sesama menjadi tidak peduli kepada orang miskin."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 18", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 18", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 18", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model A No. 18', 'Tentukan apakah setiap pertanyaan berikut «Benar» atau «Salah» , jawabannya dapat ditemukan dalam teks.', 'Tentukan apakah setiap pertanyaan berikut «Benar» atau «Salah» , jawabannya dapat ditemukan dalam teks.',
    '["Bagaimana perasaan si Bungsu ketika kakaknya berubah wujud?", "Apa pesan ayah sebelum pergi mencari pekerjaan?", "Siapa yang mengingatkan kakak-kakaknya agar tidak mandi di kolam?"]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Bagaimana perasaan si Bungsu ketika kakaknya berubah wujud?", "Apa pesan ayah sebelum pergi mencari pekerjaan?", "Siapa yang mengingatkan kakak-kakaknya agar tidak mandi di kolam?"], "kunci": [false, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    '05c16b9b-b254-571c-9541-e2cf8088220b'::uuid, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan apakah setiap pertanyaan berikut «Benar» atau «Salah» , jawabannya dapat ditemukan dalam teks.'))
      AND COALESCE(qb.options_json::text, '') = '["Bagaimana perasaan si Bungsu ketika kakaknya berubah wujud?", "Apa pesan ayah sebelum pergi mencari pekerjaan?", "Siapa yang mengingatkan kakak-kakaknya agar tidak mandi di kolam?"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 19", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian\n>Dalam cerita di atas, si bungsu berusaha mengingatkan kakak-kakaknya untuk tidak mandi di kolam.\nMenurutmu, sikap si bungsu ini dapat kita terapkan dalam kehidupan sehari-hari dengan cara?", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 19", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian\n>Dalam cerita di atas, si bungsu berusaha mengingatkan kakak-kakaknya untuk tidak mandi di kolam.\nMenurutmu, sikap si bungsu ini dapat kita terapkan dalam kehidupan sehari-hari dengan cara?", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 19", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian\n>Dalam cerita di atas, si bungsu berusaha mengingatkan kakak-kakaknya untuk tidak mandi di kolam.\nMenurutmu, sikap si bungsu ini dapat kita terapkan dalam kehidupan sehari-hari dengan cara?", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model A No. 19', 'Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!', 'Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!',
    '["Menegur saudara jika melakukan tindakan yang melanggar aturan.", "Mengingatkan teman agar tidak melakukan hal yang berbahaya.", "Menghindari memberi saran agar tidak dimarahi."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Menegur saudara jika melakukan tindakan yang melanggar aturan.", "Mengingatkan teman agar tidak melakukan hal yang berbahaya.", "Menghindari memberi saran agar tidak dimarahi."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    '05c16b9b-b254-571c-9541-e2cf8088220b'::uuid, 2
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Menegur saudara jika melakukan tindakan yang melanggar aturan.", "Mengingatkan teman agar tidak melakukan hal yang berbahaya.", "Menghindari memberi saran agar tidak dimarahi."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 20", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 20", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 20", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model A No. 20', 'Mengapa kerbau meminta api unggun diletakkan di dekat kandangnya?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .', 'Mengapa kerbau meminta api unggun diletakkan di dekat kandangnya?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .',
    '["Untuk menghindari gangguan ular.", "Agar hangat di malam hari.", "Karena ular takut pada api."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Untuk menghindari gangguan ular.", "Agar hangat di malam hari.", "Karena ular takut pada api."], "kunci": [true, false, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    '05c16b9b-b254-571c-9541-e2cf8088220b'::uuid, 3
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Mengapa kerbau meminta api unggun diletakkan di dekat kandangnya?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .'))
      AND COALESCE(qb.options_json::text, '') = '["Untuk menghindari gangguan ular.", "Agar hangat di malam hari.", "Karena ular takut pada api."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 21", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Fakta", "Tidak Fakta"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 21", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Fakta", "Tidak Fakta"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 21", "body": "Dahulu kala, hiduplah seorang ayah dengan tiga anaknya. Istrinya telah meninggal saat melahirkan si bungsu. Kehidupan mereka miskin, sehingga sang ayah memutuskan mencari pekerjaan di negeri jauh. Ia berpesan, jika tiga bulan tidak kembali, anak-anak boleh mencarinya, tetapi apabila nanti diperjalanan mereka menemukan air yang sangat jernih di perjalanan, jangan mandi atau minum di sana.\nTiga bulan berlalu, sang ayah tak kunjung kembali. Ketiga anak pun pergi mencarinya. Setelah berjalan cukup lama, bekal merekapun habis dan mereka sangat haus. Mereka menemukan kolam berair jernih di bawah pohon rindang. Si bungsu mengingatkan pesan ayah kepada kakak-kakaknya, tetapi dua kakaknya tidak menghiraukannya. Kedua kakaknya justru mandi di kolam tersebut. Setelah mandi, secara tiba-tiba kakak pertamanya berubah menjadi kerbau sedangkan kakak keduanya menjadi ular tanah.\nMereka tetap melanjutkan perjalanannya hingga bertemu ayah. Ayah terkejut melihat perubahan anak-anaknya. Saat itu, kakaknya yang berubah menjadi ular sangat lapar sampai mengira kaki ayahnya sebagai katak dan menggigitnya hingga sang ayah meninggal. Mereka menangis menyesal karena melanggar nasihat ayah.\nSetelah kejadian itu, ular berpesan kepada adiknya agar jika bertemu ular tanah di hutan, segera bunuh. Kerbau berjanji membantu membajak sawah dan rela dikurbankan, asalkan diberi rumput dan api unggun di dekat kandang agar aman dari ular. Hingga kini, di dekat kandang kerbau selalu ada api unggun.\nSumber: www.1000dongeng.com dengan penyesuaian", "kategori_labels": ["Fakta", "Tidak Fakta"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model A No. 21', 'Tentukan apakah setiap pernyataan berikut «Fakta» atau «Tidak Fakta» dalam cerita.', 'Tentukan apakah setiap pernyataan berikut «Fakta» atau «Tidak Fakta» dalam cerita.',
    '["Si Bungsu adalah anak yang paling penurut.", "Ayah meninggalkan anak-anaknya karena malas mencari uang.", "Ayah berpesan agar tidak mandi atau minum di air jernih."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Si Bungsu adalah anak yang paling penurut.", "Ayah meninggalkan anak-anaknya karena malas mencari uang.", "Ayah berpesan agar tidak mandi atau minum di air jernih."], "kunci": [true, false, true]}'::jsonb,
    'Bedakan kalimat fakta (berisi peristiwa/data nyata terukur) dari pendapat/ajakan, lalu cocokkan satu per satu.', 'Bedakan kalimat fakta (berisi peristiwa/data nyata terukur) dari pendapat/ajakan, lalu cocokkan satu per satu.', 'Kunci: Pernyataan 1: Fakta; Pernyataan 2: Tidak Fakta; Pernyataan 3: Fakta',
    TRUE, TRUE, TRUE, TRUE,
    '05c16b9b-b254-571c-9541-e2cf8088220b'::uuid, 4
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan apakah setiap pernyataan berikut «Fakta» atau «Tidak Fakta» dalam cerita.'))
      AND COALESCE(qb.options_json::text, '') = '["Si Bungsu adalah anak yang paling penurut.", "Ayah meninggalkan anak-anaknya karena malas mencari uang.", "Ayah berpesan agar tidak mandi atau minum di air jernih."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 22", "body": "Bacalah pantun berikut!\nNaik perahu di tepi muara,\nSambil melihat burung camar terbang.\nSehat itu mahal harganya, saudara,\nJaga sebelum sakit datang menyerang.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 22", "body": "Bacalah pantun berikut!\nNaik perahu di tepi muara,\nSambil melihat burung camar terbang.\nSehat itu mahal harganya, saudara,\nJaga sebelum sakit datang menyerang.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 22", "body": "Bacalah pantun berikut!\nNaik perahu di tepi muara,\nSambil melihat burung camar terbang.\nSehat itu mahal harganya, saudara,\nJaga sebelum sakit datang menyerang.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 22', 'Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» , merupakan pesan yang terkandung dalam pantun.', 'Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» , merupakan pesan yang terkandung dalam pantun.',
    '["Sehat itu mahal sehingga hanya orang kaya yang bisa sehatat itu mahal.", "Kesehatan harus dijaga sebelum sakit datang.", "Mencegah lebih baik daripada mengobati."]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Sehat itu mahal sehingga hanya orang kaya yang bisa sehatat itu mahal.", "Kesehatan harus dijaga sebelum sakit datang.", "Mencegah lebih baik daripada mengobati."], "kunci": [false, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» , merupakan pesan yang terkandung dalam pantun.'))
      AND COALESCE(qb.options_json::text, '') = '["Sehat itu mahal sehingga hanya orang kaya yang bisa sehatat itu mahal.", "Kesehatan harus dijaga sebelum sakit datang.", "Mencegah lebih baik daripada mengobati."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 23", "body": "Perhatikan teks drama berikut ini!\n«Deni:» \"Ibu, hujan deras sekali di luar.\"\n«Ibu:» \"Iya Deni, jangan keluar dulu.\"\n«Deni:» \"............\"", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 23", "body": "Perhatikan teks drama berikut ini!\n«Deni:» \"Ibu, hujan deras sekali di luar.\"\n«Ibu:» \"Iya Deni, jangan keluar dulu.\"\n«Deni:» \"............\"", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 23", "body": "Perhatikan teks drama berikut ini!\n«Deni:» \"Ibu, hujan deras sekali di luar.\"\n«Ibu:» \"Iya Deni, jangan keluar dulu.\"\n«Deni:» \"............\"", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 23', 'Bagaimana kalimat yang tepat untuk melengkapi bagian rumpang pada teks drama tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap kalimat berikut!', 'Bagaimana kalimat yang tepat untuk melengkapi bagian rumpang pada teks drama tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap kalimat berikut!',
    '["\"Aku akan tidur di teras\".", "\"Baik, Ibu. Aku akan main di dalam rumah.\"", "\"Aku mau main bola di lapangan.\""]'::jsonb, '[false, true, false]'::jsonb, '{"opsi": ["\"Aku akan tidur di teras\".", "\"Baik, Ibu. Aku akan main di dalam rumah.\"", "\"Aku mau main bola di lapangan.\""], "kunci": [false, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Tidak Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Bagaimana kalimat yang tepat untuk melengkapi bagian rumpang pada teks drama tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap kalimat berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["\"Aku akan tidur di teras\".", "\"Baik, Ibu. Aku akan main di dalam rumah.\"", "\"Aku mau main bola di lapangan.\""]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 24", "body": "Bacalah paragraf berikut ini dengan cermat!\nGhefira khawatir akan keselamatan kucingnya. Sejak tadi pagi kucingnya tidak kelihatan di rumah. Ghefira sudah mencarinya ke seluruh bagian rumah. Ia mencari ke halaman rumah sambil menyebut nama kucingnya."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 24", "body": "Bacalah paragraf berikut ini dengan cermat!\nGhefira khawatir akan keselamatan kucingnya. Sejak tadi pagi kucingnya tidak kelihatan di rumah. Ghefira sudah mencarinya ke seluruh bagian rumah. Ia mencari ke halaman rumah sambil menyebut nama kucingnya."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 24", "body": "Bacalah paragraf berikut ini dengan cermat!\nGhefira khawatir akan keselamatan kucingnya. Sejak tadi pagi kucingnya tidak kelihatan di rumah. Ghefira sudah mencarinya ke seluruh bagian rumah. Ia mencari ke halaman rumah sambil menyebut nama kucingnya."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 24', 'Kalimat utama dari paragraf di atas adalah ...', 'Kalimat utama dari paragraf di atas adalah ...',
    '["Ghefira khawatir akan keselamatan kucingnya", "Ghefira sudah mencari kucingnya ke seluruh bagian rumah", "Sejak tadi pagi kucingnya tidak kelihatan di rumah", "Ia mencari ke halaman rumah sambil menyebut nama kucingnya"]'::jsonb, '0'::jsonb, '{"opsi": ["Ghefira khawatir akan keselamatan kucingnya", "Ghefira sudah mencari kucingnya ke seluruh bagian rumah", "Sejak tadi pagi kucingnya tidak kelihatan di rumah", "Ia mencari ke halaman rumah sambil menyebut nama kucingnya"], "kunci": 0}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (A) Ghefira khawatir akan keselamatan kucingnya',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Kalimat utama dari paragraf di atas adalah ...'))
      AND COALESCE(qb.options_json::text, '') = '["Ghefira khawatir akan keselamatan kucingnya", "Ghefira sudah mencari kucingnya ke seluruh bagian rumah", "Sejak tadi pagi kucingnya tidak kelihatan di rumah", "Ia mencari ke halaman rumah sambil menyebut nama kucingnya"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 25", "body": "Cermati cuplikan percakapan berikut ini!\n«Diana :» \"Bu, mengapa kita harus menjaga kebersihan sungai?\"\n«Ibu Guru :» \"Kalau sungai bersih, airnya dapat kita gunakan untuk kebutuhan sehari-hari, Din.\nDan juga tidak menimbulkan penyakit\".\n«Diana :» \"Mengapa bisa menimbulkan penyakit kalau kotor, Bu?\"\n«Ibu Guru :» \"Karena air kotor banyak mengandung kuman yang bisa membuat orang sakit, Din\".", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 25", "body": "Cermati cuplikan percakapan berikut ini!\n«Diana :» \"Bu, mengapa kita harus menjaga kebersihan sungai?\"\n«Ibu Guru :» \"Kalau sungai bersih, airnya dapat kita gunakan untuk kebutuhan sehari-hari, Din.\nDan juga tidak menimbulkan penyakit\".\n«Diana :» \"Mengapa bisa menimbulkan penyakit kalau kotor, Bu?\"\n«Ibu Guru :» \"Karena air kotor banyak mengandung kuman yang bisa membuat orang sakit, Din\".", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 25", "body": "Cermati cuplikan percakapan berikut ini!\n«Diana :» \"Bu, mengapa kita harus menjaga kebersihan sungai?\"\n«Ibu Guru :» \"Kalau sungai bersih, airnya dapat kita gunakan untuk kebutuhan sehari-hari, Din.\nDan juga tidak menimbulkan penyakit\".\n«Diana :» \"Mengapa bisa menimbulkan penyakit kalau kotor, Bu?\"\n«Ibu Guru :» \"Karena air kotor banyak mengandung kuman yang bisa membuat orang sakit, Din\".", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 25', 'Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» , merupakan simpulan isi percakapan di atas.', 'Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» , merupakan simpulan isi percakapan di atas.',
    '["Sungai yang kotor dapat menyebabkan penyakit.", "Sungai yang bersih membuat ikan lebih banyak.", "Kita harus menjaga kebersihan sungai agar air tetap sehat digunakan."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Sungai yang kotor dapat menyebabkan penyakit.", "Sungai yang bersih membuat ikan lebih banyak.", "Kita harus menjaga kebersihan sungai agar air tetap sehat digunakan."], "kunci": [true, false, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» , merupakan simpulan isi percakapan di atas.'))
      AND COALESCE(qb.options_json::text, '') = '["Sungai yang kotor dapat menyebabkan penyakit.", "Sungai yang bersih membuat ikan lebih banyak.", "Kita harus menjaga kebersihan sungai agar air tetap sehat digunakan."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 26", "body": "Cermati kedua teks berikut ini!\n«Teks 1»\nBuku adalah jendela dunia. Ungkapan itu sungguh tepat, karena melalui buku kita dapat memperoleh\nsegala informasi. Berbagai macam informasi ada di buku, misalnya mengenai hobi, sains, penemuan\npenemuan hebat, dan sejarah dunia.\n«Teks 2»\nBelakangan ini produksi buku bacaan mulai beragam bentuk dan isinya. Tampilan yang menarik dan antraktif turut menunjang keistimewaan buku. Namun lebih dari itu, bagaimanapun bentuk sebuah buku tetap yang paling penting adalah banyaknya ilmu yang dapat kita serap.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 26", "body": "Cermati kedua teks berikut ini!\n«Teks 1»\nBuku adalah jendela dunia. Ungkapan itu sungguh tepat, karena melalui buku kita dapat memperoleh\nsegala informasi. Berbagai macam informasi ada di buku, misalnya mengenai hobi, sains, penemuan\npenemuan hebat, dan sejarah dunia.\n«Teks 2»\nBelakangan ini produksi buku bacaan mulai beragam bentuk dan isinya. Tampilan yang menarik dan antraktif turut menunjang keistimewaan buku. Namun lebih dari itu, bagaimanapun bentuk sebuah buku tetap yang paling penting adalah banyaknya ilmu yang dapat kita serap.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 26", "body": "Cermati kedua teks berikut ini!\n«Teks 1»\nBuku adalah jendela dunia. Ungkapan itu sungguh tepat, karena melalui buku kita dapat memperoleh\nsegala informasi. Berbagai macam informasi ada di buku, misalnya mengenai hobi, sains, penemuan\npenemuan hebat, dan sejarah dunia.\n«Teks 2»\nBelakangan ini produksi buku bacaan mulai beragam bentuk dan isinya. Tampilan yang menarik dan antraktif turut menunjang keistimewaan buku. Namun lebih dari itu, bagaimanapun bentuk sebuah buku tetap yang paling penting adalah banyaknya ilmu yang dapat kita serap.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model A No. 26', 'Apa persamaan kedua teks tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan persamaan berikut!', 'Apa persamaan kedua teks tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan persamaan berikut!',
    '["Buku dapat memberikan banyak ilmu pengetahuan.", "Buku merupakan sumber berbagai informasi.", "Buku sebagai penunjang bagi peserta didik."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Buku dapat memberikan banyak ilmu pengetahuan.", "Buku merupakan sumber berbagai informasi.", "Buku sebagai penunjang bagi peserta didik."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa persamaan kedua teks tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan persamaan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Buku dapat memberikan banyak ilmu pengetahuan.", "Buku merupakan sumber berbagai informasi.", "Buku sebagai penunjang bagi peserta didik."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 27", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 27", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 27", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 27', 'Berdasarkan cuplikan drama di atas, tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .', 'Berdasarkan cuplikan drama di atas, tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .',
    '["Seorang ibu membantu mengambilkan topi", "Susi mengabaikan topi yang terbang", "Hani berterima kasih kepada ibu yang membantu"]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Seorang ibu membantu mengambilkan topi", "Susi mengabaikan topi yang terbang", "Hani berterima kasih kepada ibu yang membantu"], "kunci": [true, false, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    'd373a902-7b7a-5270-a306-a15c620962d5'::uuid, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan cuplikan drama di atas, tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .'))
      AND COALESCE(qb.options_json::text, '') = '["Seorang ibu membantu mengambilkan topi", "Susi mengabaikan topi yang terbang", "Hani berterima kasih kepada ibu yang membantu"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 28", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\""}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 28", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\""}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 28", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\""}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 28', 'Latar tempat drama tersebut adalah...', 'Latar tempat drama tersebut adalah...',
    '["Taman kota", "Bangku kota", "Kolam", "Jalan"]'::jsonb, '0'::jsonb, '{"opsi": ["Taman kota", "Bangku kota", "Kolam", "Jalan"], "kunci": 0}'::jsonb,
    'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Kunci: (A) Taman kota',
    TRUE, TRUE, TRUE, TRUE,
    'd373a902-7b7a-5270-a306-a15c620962d5'::uuid, 2
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Latar tempat drama tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Taman kota", "Bangku kota", "Kolam", "Jalan"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 29", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 29", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 29", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 29', 'Apa watak tokoh Susi dari drama di atas?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .', 'Apa watak tokoh Susi dari drama di atas?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .',
    '["Peduli.", "Tanggap.", "Acuh."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Peduli.", "Tanggap.", "Acuh."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Benar; Pernyataan 3: Salah',
    TRUE, TRUE, TRUE, TRUE,
    'd373a902-7b7a-5270-a306-a15c620962d5'::uuid, 3
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa watak tokoh Susi dari drama di atas?
Tentukan apakah setiap pernyataan berikut «Benar» atau «Salah» .'))
      AND COALESCE(qb.options_json::text, '') = '["Peduli.", "Tanggap.", "Acuh."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 30", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 30", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model A • No. 30", "body": "Di sebuah taman kota, Hani dan Susi sedang duduk di bangku sambil menikmati es krim. Matahari bersinar dengan cerah. Tiba-tiba, angin kencang bertiup dan topi Hani terbang.\n«Hani :» \"Waduh! Topiku terbawa angin!\"\n«Susi :» \"Ayo kita kejar sebelum jatuh ke kolam!\"\n(Mereka berlari mengejar topi. Seorang ibu yang sedang jalan-jalan membantu mengambilkan topi tersebut).\n«Ibu :» \"Ini topimu, Nak.\"\n«Hani :» \"Terima kasih banyak, Bu.\"", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model A No. 30', 'Amanat apa yang dapat diambil dari drama tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap amanat berikut!', 'Amanat apa yang dapat diambil dari drama tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap amanat berikut!',
    '["Jangan bermain di taman saat angin kencang.", "Kita harus saling menolong sesama.", "Mengucapkan terima kasih sebagai bentuk menghargai bantuan orang lain."]'::jsonb, '[true, true, true]'::jsonb, '{"opsi": ["Jangan bermain di taman saat angin kencang.", "Kita harus saling menolong sesama.", "Mengucapkan terima kasih sebagai bentuk menghargai bantuan orang lain."], "kunci": [true, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    'd373a902-7b7a-5270-a306-a15c620962d5'::uuid, 4
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Amanat apa yang dapat diambil dari drama tersebut?
Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap amanat berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Jangan bermain di taman saat angin kencang.", "Kita harus saling menolong sesama.", "Mengucapkan terima kasih sebagai bentuk menghargai bantuan orang lain."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 1", "body": "Bacalah teks berikut dengan cermat!\nAngin berembus lirih, lembaran ombak bergulung-gulung menerpa penyanggadermaga Pembatas besi dermaga sudah berwarna kuning lusuh, sebagianberkarat. Tempat ini menjadi saksi atas bahtera yang berlayar, laluberlabuhkembali dengan membawa beberapa ekor ikan. Tempat ini juga menjadi saksi bisu kedatangan dan kepergian orang-orang perantau dari pulau seberang, begitu sebaliknya."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 1", "body": "Bacalah teks berikut dengan cermat!\nAngin berembus lirih, lembaran ombak bergulung-gulung menerpa penyanggadermaga Pembatas besi dermaga sudah berwarna kuning lusuh, sebagianberkarat. Tempat ini menjadi saksi atas bahtera yang berlayar, laluberlabuhkembali dengan membawa beberapa ekor ikan. Tempat ini juga menjadi saksi bisu kedatangan dan kepergian orang-orang perantau dari pulau seberang, begitu sebaliknya."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 1", "body": "Bacalah teks berikut dengan cermat!\nAngin berembus lirih, lembaran ombak bergulung-gulung menerpa penyanggadermaga Pembatas besi dermaga sudah berwarna kuning lusuh, sebagianberkarat. Tempat ini menjadi saksi atas bahtera yang berlayar, laluberlabuhkembali dengan membawa beberapa ekor ikan. Tempat ini juga menjadi saksi bisu kedatangan dan kepergian orang-orang perantau dari pulau seberang, begitu sebaliknya."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 1', 'Objek yang tepat sesuai dengan teks tersebut adalah...', 'Objek yang tepat sesuai dengan teks tersebut adalah...',
    '["kapal", "pantai", "nelayan", "pelabuhan"]'::jsonb, '3'::jsonb, '{"opsi": ["kapal", "pantai", "nelayan", "pelabuhan"], "kunci": 3}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (D) pelabuhan',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Objek yang tepat sesuai dengan teks tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["kapal", "pantai", "nelayan", "pelabuhan"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 2", "body": "Para petani dengan caping bambu menelusuri pematang, menanam benih padi\ndengan telaten. Tanah yang basah mengkilap, lumpur membasahi kaki mereka, namun wajah mereka berseri penuh harapan. Di sudut lain, bapak-bapak membajak dengan traktor, menciptakan garis-garis tanah yang gembur. Gunung di atasnya menjadi saksi bisu kerja keras mereka. Ini adalah simfoni kehidupan pedesaan, di mana kesabaran dan kerja keras berpadu di setiap jengkal tanah."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 2", "body": "Para petani dengan caping bambu menelusuri pematang, menanam benih padi\ndengan telaten. Tanah yang basah mengkilap, lumpur membasahi kaki mereka, namun wajah mereka berseri penuh harapan. Di sudut lain, bapak-bapak membajak dengan traktor, menciptakan garis-garis tanah yang gembur. Gunung di atasnya menjadi saksi bisu kerja keras mereka. Ini adalah simfoni kehidupan pedesaan, di mana kesabaran dan kerja keras berpadu di setiap jengkal tanah."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 2", "body": "Para petani dengan caping bambu menelusuri pematang, menanam benih padi\ndengan telaten. Tanah yang basah mengkilap, lumpur membasahi kaki mereka, namun wajah mereka berseri penuh harapan. Di sudut lain, bapak-bapak membajak dengan traktor, menciptakan garis-garis tanah yang gembur. Gunung di atasnya menjadi saksi bisu kerja keras mereka. Ini adalah simfoni kehidupan pedesaan, di mana kesabaran dan kerja keras berpadu di setiap jengkal tanah."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 2', 'Tempat yang dimaksud dalam teks tersebut adalah...', 'Tempat yang dimaksud dalam teks tersebut adalah...',
    '["desa", "sawah", "ladang", "gunung"]'::jsonb, '1'::jsonb, '{"opsi": ["desa", "sawah", "ladang", "gunung"], "kunci": 1}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (B) sawah',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tempat yang dimaksud dalam teks tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["desa", "sawah", "ladang", "gunung"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 3", "body": "Apakah kamu tahu? Sayuran hijau memiliki beragam manfaat bagi kesehatan. Kandungan zat gizinya seperti vitamin, zat besi, dan serat sangat diperlukantubuh kita. Vitamin bermanfaat untuk menjaga daya tahan tubuh agar tetapsehat. Zat besi bermanfaat membantu proses pembentukan sel darah merah pencegah anemia. Sementara itu, serat sayuran berguna untuk melancarkan pencernaan. Zat-zat gizi tersebut diantaranya terdapat pada bayam, kangkung, brokoli, dan daun singkong.\nPerhatikan pernyataan-pernyataan berikut!\n(1) Agar tubuh tetap sehat, kita hanya perlu mengonsumsi sayuran hijau.\n(2) Sayuran hijau mengandung semua zat gizi yang diperlukan tubuh.\n(3) Sayuran hijau bisa bermanfaat untuk melancarkan pencernaan.\n(4) Kita bisa mengonsumsi sayuran hijau agar tidak anemia."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 3", "body": "Apakah kamu tahu? Sayuran hijau memiliki beragam manfaat bagi kesehatan. Kandungan zat gizinya seperti vitamin, zat besi, dan serat sangat diperlukantubuh kita. Vitamin bermanfaat untuk menjaga daya tahan tubuh agar tetapsehat. Zat besi bermanfaat membantu proses pembentukan sel darah merah pencegah anemia. Sementara itu, serat sayuran berguna untuk melancarkan pencernaan. Zat-zat gizi tersebut diantaranya terdapat pada bayam, kangkung, brokoli, dan daun singkong.\nPerhatikan pernyataan-pernyataan berikut!\n(1) Agar tubuh tetap sehat, kita hanya perlu mengonsumsi sayuran hijau.\n(2) Sayuran hijau mengandung semua zat gizi yang diperlukan tubuh.\n(3) Sayuran hijau bisa bermanfaat untuk melancarkan pencernaan.\n(4) Kita bisa mengonsumsi sayuran hijau agar tidak anemia."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 3", "body": "Apakah kamu tahu? Sayuran hijau memiliki beragam manfaat bagi kesehatan. Kandungan zat gizinya seperti vitamin, zat besi, dan serat sangat diperlukantubuh kita. Vitamin bermanfaat untuk menjaga daya tahan tubuh agar tetapsehat. Zat besi bermanfaat membantu proses pembentukan sel darah merah pencegah anemia. Sementara itu, serat sayuran berguna untuk melancarkan pencernaan. Zat-zat gizi tersebut diantaranya terdapat pada bayam, kangkung, brokoli, dan daun singkong.\nPerhatikan pernyataan-pernyataan berikut!\n(1) Agar tubuh tetap sehat, kita hanya perlu mengonsumsi sayuran hijau.\n(2) Sayuran hijau mengandung semua zat gizi yang diperlukan tubuh.\n(3) Sayuran hijau bisa bermanfaat untuk melancarkan pencernaan.\n(4) Kita bisa mengonsumsi sayuran hijau agar tidak anemia."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 3', 'Pernyataan yang sesuai dengan paragraf di atas adalah pernyataan nomor...', 'Pernyataan yang sesuai dengan paragraf di atas adalah pernyataan nomor...',
    '["(1) dan (2)", "(1) dan (3)", "(2) dan (3)", "(3) dan 4)"]'::jsonb, '3'::jsonb, '{"opsi": ["(1) dan (2)", "(1) dan (3)", "(2) dan (3)", "(3) dan 4)"], "kunci": 3}'::jsonb,
    'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Kunci: (D) (3) dan 4)',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pernyataan yang sesuai dengan paragraf di atas adalah pernyataan nomor...'))
      AND COALESCE(qb.options_json::text, '') = '["(1) dan (2)", "(1) dan (3)", "(2) dan (3)", "(3) dan 4)"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 4", "body": "Pedagang menjual berbagai jenis sayuran segar di pasar tradisional. Ada wortel yang berwarna oranye, bayam yang berdaun hijau, dan cabai yang biasa digunakan sebagai bumbu masakan.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 4", "body": "Pedagang menjual berbagai jenis sayuran segar di pasar tradisional. Ada wortel yang berwarna oranye, bayam yang berdaun hijau, dan cabai yang biasa digunakan sebagai bumbu masakan.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 4", "body": "Pedagang menjual berbagai jenis sayuran segar di pasar tradisional. Ada wortel yang berwarna oranye, bayam yang berdaun hijau, dan cabai yang biasa digunakan sebagai bumbu masakan.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 4', 'Berdasarkan teks tersebut, tentukan «Benar» atau «Salah» untuk setiap penggunaan kosakata umum.', 'Berdasarkan teks tersebut, tentukan «Benar» atau «Salah» untuk setiap penggunaan kosakata umum.',
    '["sayuran", "wortel", "bumbu masakan"]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["sayuran", "wortel", "bumbu masakan"], "kunci": [true, false, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks tersebut, tentukan «Benar» atau «Salah» untuk setiap penggunaan kosakata umum.'))
      AND COALESCE(qb.options_json::text, '') = '["sayuran", "wortel", "bumbu masakan"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 5", "body": "Perhatikan teks berikut!\nDino berasal dari keluarga kaya raya. Dia anak tunggal. Meskipun demikian, diabersekolah di sekolah kecil dekat rumahnya. Di sekolah, dia bisa berbaur denganteman-temannya. Dia tidak «tinggi hati» . Jika ada teman yang mengalami kesulitan, dia pasti dengan suka rela membantunya. Teman-teman Dino menyukainya.\nPerhatikan kata-kata berikut ini!\n(1) baik\n(2) angkuh\n(3) sombong\n(4) suka membantu"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 5", "body": "Perhatikan teks berikut!\nDino berasal dari keluarga kaya raya. Dia anak tunggal. Meskipun demikian, diabersekolah di sekolah kecil dekat rumahnya. Di sekolah, dia bisa berbaur denganteman-temannya. Dia tidak «tinggi hati» . Jika ada teman yang mengalami kesulitan, dia pasti dengan suka rela membantunya. Teman-teman Dino menyukainya.\nPerhatikan kata-kata berikut ini!\n(1) baik\n(2) angkuh\n(3) sombong\n(4) suka membantu"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 5", "body": "Perhatikan teks berikut!\nDino berasal dari keluarga kaya raya. Dia anak tunggal. Meskipun demikian, diabersekolah di sekolah kecil dekat rumahnya. Di sekolah, dia bisa berbaur denganteman-temannya. Dia tidak «tinggi hati» . Jika ada teman yang mengalami kesulitan, dia pasti dengan suka rela membantunya. Teman-teman Dino menyukainya.\nPerhatikan kata-kata berikut ini!\n(1) baik\n(2) angkuh\n(3) sombong\n(4) suka membantu"}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 5', 'Makna kata yang sesuai dengan kata yang bercetak tebal pada teks di atas adalah nomor...', 'Makna kata yang sesuai dengan kata yang bercetak tebal pada teks di atas adalah nomor...',
    '["(1) dan (2)", "(1) dan (4)", "(2) dan (3)", "(3) dan (4)"]'::jsonb, '2'::jsonb, '{"opsi": ["(1) dan (2)", "(1) dan (4)", "(2) dan (3)", "(3) dan (4)"], "kunci": 2}'::jsonb,
    'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Kunci: (C) (2) dan (3)',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Makna kata yang sesuai dengan kata yang bercetak tebal pada teks di atas adalah nomor...'))
      AND COALESCE(qb.options_json::text, '') = '["(1) dan (2)", "(1) dan (4)", "(2) dan (3)", "(3) dan (4)"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 6", "body": "Perhatikan ilustrasi berikut!\nDian selalu datang paling awal ke sekolah. Dia membereskan meja guru dan membersihkan papan tulis. Saat pembelajaran berlangsung, dia selalu mengikutinya dengan sungguh-sungguh. Dia selalu berusaha untuk menguasai\nmateri pelajaran meskipun itu materi yang sulit. Dia tidak malu untuk bertanya kepada guru maupun kepada teman-temannya....", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 6", "body": "Perhatikan ilustrasi berikut!\nDian selalu datang paling awal ke sekolah. Dia membereskan meja guru dan membersihkan papan tulis. Saat pembelajaran berlangsung, dia selalu mengikutinya dengan sungguh-sungguh. Dia selalu berusaha untuk menguasai\nmateri pelajaran meskipun itu materi yang sulit. Dia tidak malu untuk bertanya kepada guru maupun kepada teman-temannya....", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 6", "body": "Perhatikan ilustrasi berikut!\nDian selalu datang paling awal ke sekolah. Dia membereskan meja guru dan membersihkan papan tulis. Saat pembelajaran berlangsung, dia selalu mengikutinya dengan sungguh-sungguh. Dia selalu berusaha untuk menguasai\nmateri pelajaran meskipun itu materi yang sulit. Dia tidak malu untuk bertanya kepada guru maupun kepada teman-temannya....", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 6', 'Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!', 'Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!',
    '["rajin", "tekun", "pemalu"]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["rajin", "tekun", "pemalu"], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["rajin", "tekun", "pemalu"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 7", "body": "Perhatikan cuplikan surat berikut!\nHai, Thata, bagaimana kabarmu? Semoga kamu sehat selalu, ya, Tha! Bagaimana rencana liburan akhir Desember ini? Apakah kamu jadi berkunjung ke rumahku? Jika jadi, besok kabari aku, ya! Kamu bisa naik kereta, besok aku jemput. Sambil menikmati liburan, kita bisa belajar bersama Bahasa Indonesia dan Matematika, ya. Semoga kita bisa memperoleh nilai tinggi di TKA nanti. Kita bisa bersekolah di sekolah yang kita impikan. Sukses selalu buat kamu dan sampaikan salam buat keluargamu!"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 7", "body": "Perhatikan cuplikan surat berikut!\nHai, Thata, bagaimana kabarmu? Semoga kamu sehat selalu, ya, Tha! Bagaimana rencana liburan akhir Desember ini? Apakah kamu jadi berkunjung ke rumahku? Jika jadi, besok kabari aku, ya! Kamu bisa naik kereta, besok aku jemput. Sambil menikmati liburan, kita bisa belajar bersama Bahasa Indonesia dan Matematika, ya. Semoga kita bisa memperoleh nilai tinggi di TKA nanti. Kita bisa bersekolah di sekolah yang kita impikan. Sukses selalu buat kamu dan sampaikan salam buat keluargamu!"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 7", "body": "Perhatikan cuplikan surat berikut!\nHai, Thata, bagaimana kabarmu? Semoga kamu sehat selalu, ya, Tha! Bagaimana rencana liburan akhir Desember ini? Apakah kamu jadi berkunjung ke rumahku? Jika jadi, besok kabari aku, ya! Kamu bisa naik kereta, besok aku jemput. Sambil menikmati liburan, kita bisa belajar bersama Bahasa Indonesia dan Matematika, ya. Semoga kita bisa memperoleh nilai tinggi di TKA nanti. Kita bisa bersekolah di sekolah yang kita impikan. Sukses selalu buat kamu dan sampaikan salam buat keluargamu!"}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 7', 'Berdasarkan cuplikan surat di atas, kalimat yang menggunakan kosakataumumadalah...', 'Berdasarkan cuplikan surat di atas, kalimat yang menggunakan kosakataumumadalah...',
    '["Kamu bisa naik kereta, besok aku jemput.", "Bagaimana rencana liburan akhir Desember ini?", "Kita bisa bersekolah di sekolah yang kita impikan.", "Semoga kita bisa memperoleh nilai tinggi di TKA nanti."]'::jsonb, '2'::jsonb, '{"opsi": ["Kamu bisa naik kereta, besok aku jemput.", "Bagaimana rencana liburan akhir Desember ini?", "Kita bisa bersekolah di sekolah yang kita impikan.", "Semoga kita bisa memperoleh nilai tinggi di TKA nanti."], "kunci": 2}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (C) Kita bisa bersekolah di sekolah yang kita impikan.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan cuplikan surat di atas, kalimat yang menggunakan kosakataumumadalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Kamu bisa naik kereta, besok aku jemput.", "Bagaimana rencana liburan akhir Desember ini?", "Kita bisa bersekolah di sekolah yang kita impikan.", "Semoga kita bisa memperoleh nilai tinggi di TKA nanti."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 8", "body": "Perhatikan teks berikut!\nPada hari Minggu kemarin, Afnan dan keluarganya berwisata ke Pantai Drini di Gunungkidul. Mereka mengendarai mobil. Sepanjang perjalanan, Afnan «bermuka masam». Dia mengira pantainya kotor dan tidak bisa bermain air. Ternyata dia salah. Sampai di sana, dia takjub. Pantainya bersih dan airnya tenang. Dia bisa bermain air sepuasnya. Di sana juga banyak warung yang menyediakan olahan laut. Saat pulang, tidak lupa ibunya membeli udang krispi untuk «buah tangan» tantenya.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 8", "body": "Perhatikan teks berikut!\nPada hari Minggu kemarin, Afnan dan keluarganya berwisata ke Pantai Drini di Gunungkidul. Mereka mengendarai mobil. Sepanjang perjalanan, Afnan «bermuka masam». Dia mengira pantainya kotor dan tidak bisa bermain air. Ternyata dia salah. Sampai di sana, dia takjub. Pantainya bersih dan airnya tenang. Dia bisa bermain air sepuasnya. Di sana juga banyak warung yang menyediakan olahan laut. Saat pulang, tidak lupa ibunya membeli udang krispi untuk «buah tangan» tantenya.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 8", "body": "Perhatikan teks berikut!\nPada hari Minggu kemarin, Afnan dan keluarganya berwisata ke Pantai Drini di Gunungkidul. Mereka mengendarai mobil. Sepanjang perjalanan, Afnan «bermuka masam». Dia mengira pantainya kotor dan tidak bisa bermain air. Ternyata dia salah. Sampai di sana, dia takjub. Pantainya bersih dan airnya tenang. Dia bisa bermain air sepuasnya. Di sana juga banyak warung yang menyediakan olahan laut. Saat pulang, tidak lupa ibunya membeli udang krispi untuk «buah tangan» tantenya.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 8', 'Berdasarkan teks tersebut, tentukan Benar atau Salah untuk makna ungkapan yang dicetak tebal!', 'Berdasarkan teks tersebut, tentukan Benar atau Salah untuk makna ungkapan yang dicetak tebal!',
    '["cemberut", "oleh-oleh", "gembira"]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["cemberut", "oleh-oleh", "gembira"], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Benar; Pernyataan 3: Salah',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks tersebut, tentukan Benar atau Salah untuk makna ungkapan yang dicetak tebal!'))
      AND COALESCE(qb.options_json::text, '') = '["cemberut", "oleh-oleh", "gembira"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 9", "body": "Bacalah teks berikut!\nHari itu, matahari sudah mulai condong ke barat. Faeyza bergegas membereskan perlengkapan mancingnya, takut kemalaman. Dia memancing dari tadi siang. Ayah biasanya pulang jam lima, dan dia tidak ingin ketinggalan menyambutnya. Ayahnya juga berjanji bahwa nanti malam akan mengajaknya ke pasar malam di alun-alun."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 9", "body": "Bacalah teks berikut!\nHari itu, matahari sudah mulai condong ke barat. Faeyza bergegas membereskan perlengkapan mancingnya, takut kemalaman. Dia memancing dari tadi siang. Ayah biasanya pulang jam lima, dan dia tidak ingin ketinggalan menyambutnya. Ayahnya juga berjanji bahwa nanti malam akan mengajaknya ke pasar malam di alun-alun."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 9", "body": "Bacalah teks berikut!\nHari itu, matahari sudah mulai condong ke barat. Faeyza bergegas membereskan perlengkapan mancingnya, takut kemalaman. Dia memancing dari tadi siang. Ayah biasanya pulang jam lima, dan dia tidak ingin ketinggalan menyambutnya. Ayahnya juga berjanji bahwa nanti malam akan mengajaknya ke pasar malam di alun-alun."}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model G No. 9', 'Berdasarkan teks tersebut, latar waktu yang sesuai adalah...', 'Berdasarkan teks tersebut, latar waktu yang sesuai adalah...',
    '["sore hari", "siang hari", "petang hari", "malam hari"]'::jsonb, '0'::jsonb, '{"opsi": ["sore hari", "siang hari", "petang hari", "malam hari"], "kunci": 0}'::jsonb,
    'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (A) sore hari',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks tersebut, latar waktu yang sesuai adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["sore hari", "siang hari", "petang hari", "malam hari"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 10", "body": "Perhatikan cuplikan pidato berikut!\nSaudara-saudara sekalian, mari kita renungkan sejenak tumpukan sampah di sekitar kita. Sampah bukan hanya masalah estetika, tapi ancaman serius bagi kesehatan. Dari plastik yang sulit terurai hingga limbah organik yang membusuk, semuanya mencemari tanah dan air kita. Dampaknya? Banjir, penyakit seperti diare dan tifus, serta hilangnya keindahan alam. Solusinya?\nMulai dari diri sendiri! Pilah sampah organik dan anorganik, manfaatkan bank sampah, dan kurangi penggunaan plastik sekali pakai. Mari kita jadikan lingkungan kita bersih, sehat, dan lestari!"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 10", "body": "Perhatikan cuplikan pidato berikut!\nSaudara-saudara sekalian, mari kita renungkan sejenak tumpukan sampah di sekitar kita. Sampah bukan hanya masalah estetika, tapi ancaman serius bagi kesehatan. Dari plastik yang sulit terurai hingga limbah organik yang membusuk, semuanya mencemari tanah dan air kita. Dampaknya? Banjir, penyakit seperti diare dan tifus, serta hilangnya keindahan alam. Solusinya?\nMulai dari diri sendiri! Pilah sampah organik dan anorganik, manfaatkan bank sampah, dan kurangi penggunaan plastik sekali pakai. Mari kita jadikan lingkungan kita bersih, sehat, dan lestari!"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 10", "body": "Perhatikan cuplikan pidato berikut!\nSaudara-saudara sekalian, mari kita renungkan sejenak tumpukan sampah di sekitar kita. Sampah bukan hanya masalah estetika, tapi ancaman serius bagi kesehatan. Dari plastik yang sulit terurai hingga limbah organik yang membusuk, semuanya mencemari tanah dan air kita. Dampaknya? Banjir, penyakit seperti diare dan tifus, serta hilangnya keindahan alam. Solusinya?\nMulai dari diri sendiri! Pilah sampah organik dan anorganik, manfaatkan bank sampah, dan kurangi penggunaan plastik sekali pakai. Mari kita jadikan lingkungan kita bersih, sehat, dan lestari!"}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 10', 'Pernyataan yang sesuai dengan teks pidato tersebut adalah...', 'Pernyataan yang sesuai dengan teks pidato tersebut adalah...',
    '["Sampah hanyalah masalah estetika.", "Sampah bisa diatasi mulai dari memilahnya.", "Bank sampah perlu disediakan di setiap rumah.", "Kita tidak boleh menggunakan plastik sekali pakai."]'::jsonb, '1'::jsonb, '{"opsi": ["Sampah hanyalah masalah estetika.", "Sampah bisa diatasi mulai dari memilahnya.", "Bank sampah perlu disediakan di setiap rumah.", "Kita tidak boleh menggunakan plastik sekali pakai."], "kunci": 1}'::jsonb,
    'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Kunci: (B) Sampah bisa diatasi mulai dari memilahnya.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pernyataan yang sesuai dengan teks pidato tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Sampah hanyalah masalah estetika.", "Sampah bisa diatasi mulai dari memilahnya.", "Bank sampah perlu disediakan di setiap rumah.", "Kita tidak boleh menggunakan plastik sekali pakai."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 11", "body": "Bacalah cerita berikut!\nPagi itu Dandi berjalan terburu-buru menuju kelas hingga tanpa sengaja menabrak Galuh. Buku-buku Galuh jatuh berserakan. Dandi panik, namun ia langsung berlari tanpa berkata apa pun.\nSaat di kelas, Dandi melihat Galuh merapikan bukunya dengan wajah kecewa. Saat itu ia mulai menyesal. Ia berpikir seharusnya ia berhenti dan membantu Galuh.\nSaat istirahat, Dandi menghampiri Galuh dan berkata, “Galuh, maaf ya, tadi aku menabrakmu dan tidak membantu. Aku benar-benar terburu-buru.”\nGaluh menghela napas lalu tersenyum kecil. “Tidak apa-apa, Dandi. Lain kali jangan terlalu terburu-buru, ya!” Dandi pun merasa lega dan berjanji akan lebih hati-hati.\n(1) Banu meminta maaf kepada Hasna karena telah merusak hasil karyanya.\n(2) Sari membantu Bu Diyah membereskan buku yang berserakan di mejaguru.\n(3) Fajar marah besar kepada Gading karena telah menumpahkan minumannyadi kantin.\n(4) Kak Inara menyesal karena telah membuat adiknya menangis, ia berjanji tidak menulanginya lagi."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 11", "body": "Bacalah cerita berikut!\nPagi itu Dandi berjalan terburu-buru menuju kelas hingga tanpa sengaja menabrak Galuh. Buku-buku Galuh jatuh berserakan. Dandi panik, namun ia langsung berlari tanpa berkata apa pun.\nSaat di kelas, Dandi melihat Galuh merapikan bukunya dengan wajah kecewa. Saat itu ia mulai menyesal. Ia berpikir seharusnya ia berhenti dan membantu Galuh.\nSaat istirahat, Dandi menghampiri Galuh dan berkata, “Galuh, maaf ya, tadi aku menabrakmu dan tidak membantu. Aku benar-benar terburu-buru.”\nGaluh menghela napas lalu tersenyum kecil. “Tidak apa-apa, Dandi. Lain kali jangan terlalu terburu-buru, ya!” Dandi pun merasa lega dan berjanji akan lebih hati-hati.\n(1) Banu meminta maaf kepada Hasna karena telah merusak hasil karyanya.\n(2) Sari membantu Bu Diyah membereskan buku yang berserakan di mejaguru.\n(3) Fajar marah besar kepada Gading karena telah menumpahkan minumannyadi kantin.\n(4) Kak Inara menyesal karena telah membuat adiknya menangis, ia berjanji tidak menulanginya lagi."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 11", "body": "Bacalah cerita berikut!\nPagi itu Dandi berjalan terburu-buru menuju kelas hingga tanpa sengaja menabrak Galuh. Buku-buku Galuh jatuh berserakan. Dandi panik, namun ia langsung berlari tanpa berkata apa pun.\nSaat di kelas, Dandi melihat Galuh merapikan bukunya dengan wajah kecewa. Saat itu ia mulai menyesal. Ia berpikir seharusnya ia berhenti dan membantu Galuh.\nSaat istirahat, Dandi menghampiri Galuh dan berkata, “Galuh, maaf ya, tadi aku menabrakmu dan tidak membantu. Aku benar-benar terburu-buru.”\nGaluh menghela napas lalu tersenyum kecil. “Tidak apa-apa, Dandi. Lain kali jangan terlalu terburu-buru, ya!” Dandi pun merasa lega dan berjanji akan lebih hati-hati.\n(1) Banu meminta maaf kepada Hasna karena telah merusak hasil karyanya.\n(2) Sari membantu Bu Diyah membereskan buku yang berserakan di mejaguru.\n(3) Fajar marah besar kepada Gading karena telah menumpahkan minumannyadi kantin.\n(4) Kak Inara menyesal karena telah membuat adiknya menangis, ia berjanji tidak menulanginya lagi."}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model G No. 11', 'Peristiwa dalam kehidupan sehari-hari yang relevan dengan cerita tersebut adalah nomor...', 'Peristiwa dalam kehidupan sehari-hari yang relevan dengan cerita tersebut adalah nomor...',
    '["(1) dan (3)", "(1) dan (4)", "(2) dan (3)", "(2) dan (4)"]'::jsonb, '1'::jsonb, '{"opsi": ["(1) dan (3)", "(1) dan (4)", "(2) dan (3)", "(2) dan (4)"], "kunci": 1}'::jsonb,
    'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Kunci: (B) (1) dan (4)',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Peristiwa dalam kehidupan sehari-hari yang relevan dengan cerita tersebut adalah nomor...'))
      AND COALESCE(qb.options_json::text, '') = '["(1) dan (3)", "(1) dan (4)", "(2) dan (3)", "(2) dan (4)"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 12", "body": "Perhatikan laporan pengamatan berikut!\nPagi hari di Pasar Sidomulyo, terlihat banyak pedagang yang menata dagangannya. Ada yang berjualan sayur-sayuran, buah-buahan, ikan, daging ayam, dan berbagai kebutuhan rumah tangga.\nBeberapa pembeli terlihat aktif menawar harga. Percakapan tawar-menawar terjadi hampir di setiap sudut pasar. Suara pedagang yang menawarkan dagangannya membuat suasana semakin riuh.\nKondisi kebersihan pasar bervariasi. Di bagian sayur dan buah, lantai terlihat cukup bersih. Namun pada bagian ikan dan daging, lantai sedikit basah akibat air dari tempat ikan. Meskipun begitu, petugas kebersihan pasar terlihat rutin mengumpulkan sampah dan membersihkan jalur utama pasar. Selain itu, terdapat juga pedagang makanan seperti gorengan, nasi pecel, dan jajanan tradisional. Aroma makanan yang khas menarik perhatian banyak pembeli.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 12", "body": "Perhatikan laporan pengamatan berikut!\nPagi hari di Pasar Sidomulyo, terlihat banyak pedagang yang menata dagangannya. Ada yang berjualan sayur-sayuran, buah-buahan, ikan, daging ayam, dan berbagai kebutuhan rumah tangga.\nBeberapa pembeli terlihat aktif menawar harga. Percakapan tawar-menawar terjadi hampir di setiap sudut pasar. Suara pedagang yang menawarkan dagangannya membuat suasana semakin riuh.\nKondisi kebersihan pasar bervariasi. Di bagian sayur dan buah, lantai terlihat cukup bersih. Namun pada bagian ikan dan daging, lantai sedikit basah akibat air dari tempat ikan. Meskipun begitu, petugas kebersihan pasar terlihat rutin mengumpulkan sampah dan membersihkan jalur utama pasar. Selain itu, terdapat juga pedagang makanan seperti gorengan, nasi pecel, dan jajanan tradisional. Aroma makanan yang khas menarik perhatian banyak pembeli.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 12", "body": "Perhatikan laporan pengamatan berikut!\nPagi hari di Pasar Sidomulyo, terlihat banyak pedagang yang menata dagangannya. Ada yang berjualan sayur-sayuran, buah-buahan, ikan, daging ayam, dan berbagai kebutuhan rumah tangga.\nBeberapa pembeli terlihat aktif menawar harga. Percakapan tawar-menawar terjadi hampir di setiap sudut pasar. Suara pedagang yang menawarkan dagangannya membuat suasana semakin riuh.\nKondisi kebersihan pasar bervariasi. Di bagian sayur dan buah, lantai terlihat cukup bersih. Namun pada bagian ikan dan daging, lantai sedikit basah akibat air dari tempat ikan. Meskipun begitu, petugas kebersihan pasar terlihat rutin mengumpulkan sampah dan membersihkan jalur utama pasar. Selain itu, terdapat juga pedagang makanan seperti gorengan, nasi pecel, dan jajanan tradisional. Aroma makanan yang khas menarik perhatian banyak pembeli.", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 12', 'Berdasarkan teks tersebut tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!', 'Berdasarkan teks tersebut tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!',
    '["Seluruh bagian di Pasar Sidomulyo terlihat bersih dan rapi.", "Suasana Pasar Sidomulyo ramai dan penuh aktivitas penjual dan pembeli.", "Petugas kebersihan berusaha menjaga kondisi pasar tetap bersih."]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Seluruh bagian di Pasar Sidomulyo terlihat bersih dan rapi.", "Suasana Pasar Sidomulyo ramai dan penuh aktivitas penjual dan pembeli.", "Petugas kebersihan berusaha menjaga kondisi pasar tetap bersih."], "kunci": [false, true, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Tidak Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks tersebut tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Seluruh bagian di Pasar Sidomulyo terlihat bersih dan rapi.", "Suasana Pasar Sidomulyo ramai dan penuh aktivitas penjual dan pembeli.", "Petugas kebersihan berusaha menjaga kondisi pasar tetap bersih."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 13", "body": "Siklus air adalah proses pergerakan air yang terjadi secara terus-menerus di bumi. Siklus air dimulai dari «evaporasi» ketika air menguap akibat panas matahari. Uap air kemudian mengalami «kondensasi» dan membentuk awan. Saat awan penuh, terjadi «presipitasi» berupa hujan. Air hujan turun ke permukaan dan mengalami «infiltrasi» ke dalam tanah."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 13", "body": "Siklus air adalah proses pergerakan air yang terjadi secara terus-menerus di bumi. Siklus air dimulai dari «evaporasi» ketika air menguap akibat panas matahari. Uap air kemudian mengalami «kondensasi» dan membentuk awan. Saat awan penuh, terjadi «presipitasi» berupa hujan. Air hujan turun ke permukaan dan mengalami «infiltrasi» ke dalam tanah."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 13", "body": "Siklus air adalah proses pergerakan air yang terjadi secara terus-menerus di bumi. Siklus air dimulai dari «evaporasi» ketika air menguap akibat panas matahari. Uap air kemudian mengalami «kondensasi» dan membentuk awan. Saat awan penuh, terjadi «presipitasi» berupa hujan. Air hujan turun ke permukaan dan mengalami «infiltrasi» ke dalam tanah."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 13', 'Bagan yang sesuai untuk menggambarkan informasi pada teks tersebut adalah...', 'Bagan yang sesuai untuk menggambarkan informasi pada teks tersebut adalah...',
    '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiC3b1PgbybvSIBz2tOl34CXBkz7zKcpTFOKJP214vAm9_xAFcVDTtyKpvXE-VGa_HEJpLwJeYlCaeLGYhasPwGSKtlihK8xxpucIgekkcCM8S_cVRX0mivvdrABTV-bf7P5Lk6tVeh8VsSNsyWJI2qQkyu0DBiV7dG7sM4YCIcqhIRx4BL-2D2BWR0waip/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjjNppq2Vid2E1NBH975DfCtmWUYJUZVuVwuWxMbeZMjHdjg27QHWo7f0BC0ZcuocxykNKKEDVO14IydYRbeNz_vBQho7VIbulEIVSNrqbZECeoy2HYQKQHrGEOT9vwn57GUbP2mJJ0I9hSCbAFstt2JkRajchg3E01vqt3jK7PKD6TdP9B6HDl9xVZ0JoB/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh6_lhExvSXAtJH8mx1a1iuMpbILb4YBePqnU_EftuQDtC7dw4KLvunENso-_FBV72LX_YPZDKnBK9XWt36DTzhH8ODXNPejJb6gAVJ5DnL-ixm9aj5hmzV8bnBKVavuaMy9dkxLVv93Xu1xQtou04DH7YoenJCByYjyYV6Gp6I4e7E_xS0_qxM7CarH-yh/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhv0t_Y294V4DhT_-QBR2afGho-mRpQMuC9NLWLDuf1nmsY5ZzLiFVbGVc65nZbG9AztYR7J14k76XuuEL1y_IRpWCnpjyBQdB4gsj-0IHd7sMTFbvCuAkhD8zJt0fB3TWU68CjI8t2Bkz6RlycVmuZmBWcPpF2OT-cn9B_z_UBAjeacO-FeyKfkduAS5uy/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]"]'::jsonb, '1'::jsonb, '{"opsi": ["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiC3b1PgbybvSIBz2tOl34CXBkz7zKcpTFOKJP214vAm9_xAFcVDTtyKpvXE-VGa_HEJpLwJeYlCaeLGYhasPwGSKtlihK8xxpucIgekkcCM8S_cVRX0mivvdrABTV-bf7P5Lk6tVeh8VsSNsyWJI2qQkyu0DBiV7dG7sM4YCIcqhIRx4BL-2D2BWR0waip/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjjNppq2Vid2E1NBH975DfCtmWUYJUZVuVwuWxMbeZMjHdjg27QHWo7f0BC0ZcuocxykNKKEDVO14IydYRbeNz_vBQho7VIbulEIVSNrqbZECeoy2HYQKQHrGEOT9vwn57GUbP2mJJ0I9hSCbAFstt2JkRajchg3E01vqt3jK7PKD6TdP9B6HDl9xVZ0JoB/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh6_lhExvSXAtJH8mx1a1iuMpbILb4YBePqnU_EftuQDtC7dw4KLvunENso-_FBV72LX_YPZDKnBK9XWt36DTzhH8ODXNPejJb6gAVJ5DnL-ixm9aj5hmzV8bnBKVavuaMy9dkxLVv93Xu1xQtou04DH7YoenJCByYjyYV6Gp6I4e7E_xS0_qxM7CarH-yh/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhv0t_Y294V4DhT_-QBR2afGho-mRpQMuC9NLWLDuf1nmsY5ZzLiFVbGVc65nZbG9AztYR7J14k76XuuEL1y_IRpWCnpjyBQdB4gsj-0IHd7sMTFbvCuAkhD8zJt0fB3TWU68CjI8t2Bkz6RlycVmuZmBWcPpF2OT-cn9B_z_UBAjeacO-FeyKfkduAS5uy/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]"], "kunci": 1}'::jsonb,
    'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Kunci: (B) [Gambar]',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Bagan yang sesuai untuk menggambarkan informasi pada teks tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiC3b1PgbybvSIBz2tOl34CXBkz7zKcpTFOKJP214vAm9_xAFcVDTtyKpvXE-VGa_HEJpLwJeYlCaeLGYhasPwGSKtlihK8xxpucIgekkcCM8S_cVRX0mivvdrABTV-bf7P5Lk6tVeh8VsSNsyWJI2qQkyu0DBiV7dG7sM4YCIcqhIRx4BL-2D2BWR0waip/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjjNppq2Vid2E1NBH975DfCtmWUYJUZVuVwuWxMbeZMjHdjg27QHWo7f0BC0ZcuocxykNKKEDVO14IydYRbeNz_vBQho7VIbulEIVSNrqbZECeoy2HYQKQHrGEOT9vwn57GUbP2mJJ0I9hSCbAFstt2JkRajchg3E01vqt3jK7PKD6TdP9B6HDl9xVZ0JoB/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh6_lhExvSXAtJH8mx1a1iuMpbILb4YBePqnU_EftuQDtC7dw4KLvunENso-_FBV72LX_YPZDKnBK9XWt36DTzhH8ODXNPejJb6gAVJ5DnL-ixm9aj5hmzV8bnBKVavuaMy9dkxLVv93Xu1xQtou04DH7YoenJCByYjyYV6Gp6I4e7E_xS0_qxM7CarH-yh/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhv0t_Y294V4DhT_-QBR2afGho-mRpQMuC9NLWLDuf1nmsY5ZzLiFVbGVc65nZbG9AztYR7J14k76XuuEL1y_IRpWCnpjyBQdB4gsj-0IHd7sMTFbvCuAkhD8zJt0fB3TWU68CjI8t2Bkz6RlycVmuZmBWcPpF2OT-cn9B_z_UBAjeacO-FeyKfkduAS5uy/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 14", "body": "Bacalah teks berikut!\nTanah longsor adalah peristiwa bergeraknya massa tanah dan batuan dari tempat yang lebih tinggi ke tempat yang lebih rendah. Bencana ini biasanya terjadi di daerah perbukitan. Peristiwa ini bisa terjadi terutama ketika hujan deras. Derasnya air hujan dapat membuat tanah menjadi penuh air. Penebangan pohon secara berlebihan juga dapat memicu longsor. Hal itu terjadi karena akar pohon yang berfungsi menahan tanah menjadi berkurang. Tanah longsor dapat merusak permukiman, menutup jalan, dan membahayakan keselamatan penduduk.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 14", "body": "Bacalah teks berikut!\nTanah longsor adalah peristiwa bergeraknya massa tanah dan batuan dari tempat yang lebih tinggi ke tempat yang lebih rendah. Bencana ini biasanya terjadi di daerah perbukitan. Peristiwa ini bisa terjadi terutama ketika hujan deras. Derasnya air hujan dapat membuat tanah menjadi penuh air. Penebangan pohon secara berlebihan juga dapat memicu longsor. Hal itu terjadi karena akar pohon yang berfungsi menahan tanah menjadi berkurang. Tanah longsor dapat merusak permukiman, menutup jalan, dan membahayakan keselamatan penduduk.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 14", "body": "Bacalah teks berikut!\nTanah longsor adalah peristiwa bergeraknya massa tanah dan batuan dari tempat yang lebih tinggi ke tempat yang lebih rendah. Bencana ini biasanya terjadi di daerah perbukitan. Peristiwa ini bisa terjadi terutama ketika hujan deras. Derasnya air hujan dapat membuat tanah menjadi penuh air. Penebangan pohon secara berlebihan juga dapat memicu longsor. Hal itu terjadi karena akar pohon yang berfungsi menahan tanah menjadi berkurang. Tanah longsor dapat merusak permukiman, menutup jalan, dan membahayakan keselamatan penduduk.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model G No. 14', 'Apa amanat yang kamu dapatkan berdasarkan teks tersebut?
Berdasarkan teks tersebut tentukan «Benar» atau «Salah» untuk setiap amanat cerita berikut!', 'Apa amanat yang kamu dapatkan berdasarkan teks tersebut?
Berdasarkan teks tersebut tentukan «Benar» atau «Salah» untuk setiap amanat cerita berikut!',
    '["Kita perlu menjaga kelestarian hutan dengan melakukan penanaman pohon kembali.", "Kita sebaiknya memanfaatkan hutan dengan menebang banyak pohon untuk mendapatkan keuntungan.", "Kita sebaiknya membangun permukiman di lokasi yang aman tidak terlalu dekat dengan perbukitan."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Kita perlu menjaga kelestarian hutan dengan melakukan penanaman pohon kembali.", "Kita sebaiknya memanfaatkan hutan dengan menebang banyak pohon untuk mendapatkan keuntungan.", "Kita sebaiknya membangun permukiman di lokasi yang aman tidak terlalu dekat dengan perbukitan."], "kunci": [true, false, true]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Apa amanat yang kamu dapatkan berdasarkan teks tersebut?
Berdasarkan teks tersebut tentukan «Benar» atau «Salah» untuk setiap amanat cerita berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Kita perlu menjaga kelestarian hutan dengan melakukan penanaman pohon kembali.", "Kita sebaiknya memanfaatkan hutan dengan menebang banyak pohon untuk mendapatkan keuntungan.", "Kita sebaiknya membangun permukiman di lokasi yang aman tidak terlalu dekat dengan perbukitan."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 15", "body": "Bacalah teks berikut!\nDita bangun lebih awal karena ingin memasak nasi goreng untuk sarapan. Ia menyiapkan wajan, nasi, bumbu, dan sepotong mentega. Setelah kompor menyala, Dita meletakkan mentega padat itu ke dalam wajan. Perlahan-lahan mentega mulai meleleh dan berubah menjadi cair karena panas. Dita menumis bawang hingga harum, lalu memasukkan semua bahan. Tak lama kemudian, nasi goreng buatan Dita matang dan dapat dinikmati."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 15", "body": "Bacalah teks berikut!\nDita bangun lebih awal karena ingin memasak nasi goreng untuk sarapan. Ia menyiapkan wajan, nasi, bumbu, dan sepotong mentega. Setelah kompor menyala, Dita meletakkan mentega padat itu ke dalam wajan. Perlahan-lahan mentega mulai meleleh dan berubah menjadi cair karena panas. Dita menumis bawang hingga harum, lalu memasukkan semua bahan. Tak lama kemudian, nasi goreng buatan Dita matang dan dapat dinikmati."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 15", "body": "Bacalah teks berikut!\nDita bangun lebih awal karena ingin memasak nasi goreng untuk sarapan. Ia menyiapkan wajan, nasi, bumbu, dan sepotong mentega. Setelah kompor menyala, Dita meletakkan mentega padat itu ke dalam wajan. Perlahan-lahan mentega mulai meleleh dan berubah menjadi cair karena panas. Dita menumis bawang hingga harum, lalu memasukkan semua bahan. Tak lama kemudian, nasi goreng buatan Dita matang dan dapat dinikmati."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 15', 'Peristiwa dalam kehidupan sehari-hari yang relevan dengan bacaan tersebut adalah...', 'Peristiwa dalam kehidupan sehari-hari yang relevan dengan bacaan tersebut adalah...',
    '["Zana memasukkan gula ke dalam gelas yang berisi teh panas.", "Rumi membantu ibu memasak soto ayam untuk makan malam.", "Mira melelehkan coklat batang diatas air mendidih untuk membuat kue.", "Jena menuangkan air ke dalam cetakan lalu memasukkannya ke freezer."]'::jsonb, '2'::jsonb, '{"opsi": ["Zana memasukkan gula ke dalam gelas yang berisi teh panas.", "Rumi membantu ibu memasak soto ayam untuk makan malam.", "Mira melelehkan coklat batang diatas air mendidih untuk membuat kue.", "Jena menuangkan air ke dalam cetakan lalu memasukkannya ke freezer."], "kunci": 2}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (C) Mira melelehkan coklat batang diatas air mendidih untuk membuat kue.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Peristiwa dalam kehidupan sehari-hari yang relevan dengan bacaan tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Zana memasukkan gula ke dalam gelas yang berisi teh panas.", "Rumi membantu ibu memasak soto ayam untuk makan malam.", "Mira melelehkan coklat batang diatas air mendidih untuk membuat kue.", "Jena menuangkan air ke dalam cetakan lalu memasukkannya ke freezer."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model G',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 16", "body": "Bacalah puisi berikut!\n«Menjaga Alam»\nPagi tersenyum di bawah mentari\nDaun menari ditiup angin sepoi\nBumi hijau teman sejati\nMemberi hidup tanpa henti\nMari kita jaga bersama\nHutan, sungai, dan udara\nAgar bumi tetap ceria\nUntuk anak cucu selamanya"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 16", "body": "Bacalah puisi berikut!\n«Menjaga Alam»\nPagi tersenyum di bawah mentari\nDaun menari ditiup angin sepoi\nBumi hijau teman sejati\nMemberi hidup tanpa henti\nMari kita jaga bersama\nHutan, sungai, dan udara\nAgar bumi tetap ceria\nUntuk anak cucu selamanya"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 16", "body": "Bacalah puisi berikut!\n«Menjaga Alam»\nPagi tersenyum di bawah mentari\nDaun menari ditiup angin sepoi\nBumi hijau teman sejati\nMemberi hidup tanpa henti\nMari kita jaga bersama\nHutan, sungai, dan udara\nAgar bumi tetap ceria\nUntuk anak cucu selamanya"}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model G No. 16', 'Makna puisi tersebut adalah...', 'Makna puisi tersebut adalah...',
    '["Alam terasa indah jika dinikmati di pagi hari.", "Alam harus dijaga agar tetap lestari untuk masa depan.", "Manusia sebaiknya bebas menggunakan alam dengan sesuka hati.", "Merawat alam adalah kewajiban bagi masyarakat yang dekat hutan."]'::jsonb, '1'::jsonb, '{"opsi": ["Alam terasa indah jika dinikmati di pagi hari.", "Alam harus dijaga agar tetap lestari untuk masa depan.", "Manusia sebaiknya bebas menggunakan alam dengan sesuka hati.", "Merawat alam adalah kewajiban bagi masyarakat yang dekat hutan."], "kunci": 1}'::jsonb,
    'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Kunci: (B) Alam harus dijaga agar tetap lestari untuk masa depan.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Makna puisi tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Alam terasa indah jika dinikmati di pagi hari.", "Alam harus dijaga agar tetap lestari untuk masa depan.", "Manusia sebaiknya bebas menggunakan alam dengan sesuka hati.", "Merawat alam adalah kewajiban bagi masyarakat yang dekat hutan."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 17", "body": "Bacalah teks berikut!\nIndonesia memiliki banyak buah khas yang tumbuh subur di berbagai daerah. Salah satunya adalah salak, buah berkulit cokelat bersisik dengan rasa manis dan sedikit asam. Ada juga duku, buah kecil berkulit tipis dengan daging yang manis dan segar. Manggis dikenal sebagai ratu buah karena rasanya yang lezat dan kaya vitamin. Rambutan juga menjadi buah favorit masyarakat. Selain rasanya yang manis, bentuknya unik dengan rambut-rambut di kulitnya. Semua buah khas Indonesia ini tidak hanya enak, tetapi juga bergizi dan banyak digemari masyarakat."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 17", "body": "Bacalah teks berikut!\nIndonesia memiliki banyak buah khas yang tumbuh subur di berbagai daerah. Salah satunya adalah salak, buah berkulit cokelat bersisik dengan rasa manis dan sedikit asam. Ada juga duku, buah kecil berkulit tipis dengan daging yang manis dan segar. Manggis dikenal sebagai ratu buah karena rasanya yang lezat dan kaya vitamin. Rambutan juga menjadi buah favorit masyarakat. Selain rasanya yang manis, bentuknya unik dengan rambut-rambut di kulitnya. Semua buah khas Indonesia ini tidak hanya enak, tetapi juga bergizi dan banyak digemari masyarakat."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 17", "body": "Bacalah teks berikut!\nIndonesia memiliki banyak buah khas yang tumbuh subur di berbagai daerah. Salah satunya adalah salak, buah berkulit cokelat bersisik dengan rasa manis dan sedikit asam. Ada juga duku, buah kecil berkulit tipis dengan daging yang manis dan segar. Manggis dikenal sebagai ratu buah karena rasanya yang lezat dan kaya vitamin. Rambutan juga menjadi buah favorit masyarakat. Selain rasanya yang manis, bentuknya unik dengan rambut-rambut di kulitnya. Semua buah khas Indonesia ini tidak hanya enak, tetapi juga bergizi dan banyak digemari masyarakat."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 17', 'Informasi yang sesuai berdasarkan teks tersebut adalah...', 'Informasi yang sesuai berdasarkan teks tersebut adalah...',
    '["Semua buah yang tumbuh di Indonesia mempunyai rasa yang manis.", "Berbagai buah di Indonesia tumbuh subur karena tumbuh di iklim tropis.", "Buah khas Indonesia digemari masyarakat karena rasanya enak dan bergizi.", "Buah manggis disebut ratu buah karena memiliki tangkai berbentuk seperti mahkota."]'::jsonb, '2'::jsonb, '{"opsi": ["Semua buah yang tumbuh di Indonesia mempunyai rasa yang manis.", "Berbagai buah di Indonesia tumbuh subur karena tumbuh di iklim tropis.", "Buah khas Indonesia digemari masyarakat karena rasanya enak dan bergizi.", "Buah manggis disebut ratu buah karena memiliki tangkai berbentuk seperti mahkota."], "kunci": 2}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (C) Buah khas Indonesia digemari masyarakat karena rasanya enak dan bergizi.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Informasi yang sesuai berdasarkan teks tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Semua buah yang tumbuh di Indonesia mempunyai rasa yang manis.", "Berbagai buah di Indonesia tumbuh subur karena tumbuh di iklim tropis.", "Buah khas Indonesia digemari masyarakat karena rasanya enak dan bergizi.", "Buah manggis disebut ratu buah karena memiliki tangkai berbentuk seperti mahkota."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model G',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 18", "body": "Bacalah cerita berikut!\nDi tepi danau, ada seekor Kura-kura yang pemalu. Ia selalu berjalan perlahan dan sering merasa tidak berguna. Suatu hari, Bebek datang menghampirinya.\n“Kura-kura, jangan terlalu sedih. Setiap hewan punya kelebihan” kata Bebek lembut.\nNamun Kura-kura menggeleng. “Aku lambat dan tidak bisa terbang. Apa kelebihanku?”\nTiba-tiba, seekor anak Bebek terjatuh ke dalam air yang berarus deras. Bebek panik karena tidak bisa menyelam terlalu dalam. Tanpa pikir panjang, Kura-kura segera turun ke air dan berenang kuat mengikuti arus. Dengan tempurungnya yang kokoh, ia menahan tubuh anak Bebek agar tidak terseret lebih jauh.\nAnak Bebek berhasil diselamatkan. Bebek sangat berterima kasih, “Kamu hebat, Kura-kura! Kamu kuat dan bisa berenang lebih baik dariku.” Kura-kura tersenyum bangga. Ia baru menyadari bahwa setiap hewan, termasuk dirinya, memiliki kelebihan masing-masing."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 18", "body": "Bacalah cerita berikut!\nDi tepi danau, ada seekor Kura-kura yang pemalu. Ia selalu berjalan perlahan dan sering merasa tidak berguna. Suatu hari, Bebek datang menghampirinya.\n“Kura-kura, jangan terlalu sedih. Setiap hewan punya kelebihan” kata Bebek lembut.\nNamun Kura-kura menggeleng. “Aku lambat dan tidak bisa terbang. Apa kelebihanku?”\nTiba-tiba, seekor anak Bebek terjatuh ke dalam air yang berarus deras. Bebek panik karena tidak bisa menyelam terlalu dalam. Tanpa pikir panjang, Kura-kura segera turun ke air dan berenang kuat mengikuti arus. Dengan tempurungnya yang kokoh, ia menahan tubuh anak Bebek agar tidak terseret lebih jauh.\nAnak Bebek berhasil diselamatkan. Bebek sangat berterima kasih, “Kamu hebat, Kura-kura! Kamu kuat dan bisa berenang lebih baik dariku.” Kura-kura tersenyum bangga. Ia baru menyadari bahwa setiap hewan, termasuk dirinya, memiliki kelebihan masing-masing."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 18", "body": "Bacalah cerita berikut!\nDi tepi danau, ada seekor Kura-kura yang pemalu. Ia selalu berjalan perlahan dan sering merasa tidak berguna. Suatu hari, Bebek datang menghampirinya.\n“Kura-kura, jangan terlalu sedih. Setiap hewan punya kelebihan” kata Bebek lembut.\nNamun Kura-kura menggeleng. “Aku lambat dan tidak bisa terbang. Apa kelebihanku?”\nTiba-tiba, seekor anak Bebek terjatuh ke dalam air yang berarus deras. Bebek panik karena tidak bisa menyelam terlalu dalam. Tanpa pikir panjang, Kura-kura segera turun ke air dan berenang kuat mengikuti arus. Dengan tempurungnya yang kokoh, ia menahan tubuh anak Bebek agar tidak terseret lebih jauh.\nAnak Bebek berhasil diselamatkan. Bebek sangat berterima kasih, “Kamu hebat, Kura-kura! Kamu kuat dan bisa berenang lebih baik dariku.” Kura-kura tersenyum bangga. Ia baru menyadari bahwa setiap hewan, termasuk dirinya, memiliki kelebihan masing-masing."}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model G No. 18', 'Nilai moral positif tokoh Kura-kura berdasarkan cerita tersebut adalah...', 'Nilai moral positif tokoh Kura-kura berdasarkan cerita tersebut adalah...',
    '["Berterima kasih atas pertolongan teman.", "Menunjukkan kelebihannya agar mendapatkan pujian.", "Menyadari kekurangannya agar dikasihani oleh teman.", "Menggunakan kelebihannya untuk menolong semua makhluk."]'::jsonb, '3'::jsonb, '{"opsi": ["Berterima kasih atas pertolongan teman.", "Menunjukkan kelebihannya agar mendapatkan pujian.", "Menyadari kekurangannya agar dikasihani oleh teman.", "Menggunakan kelebihannya untuk menolong semua makhluk."], "kunci": 3}'::jsonb,
    'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Kunci: (D) Menggunakan kelebihannya untuk menolong semua makhluk.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Nilai moral positif tokoh Kura-kura berdasarkan cerita tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Berterima kasih atas pertolongan teman.", "Menunjukkan kelebihannya agar mendapatkan pujian.", "Menyadari kekurangannya agar dikasihani oleh teman.", "Menggunakan kelebihannya untuk menolong semua makhluk."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 19", "body": "Bacalah cerita berikut!\nAlya sangat suka kue cokelat. Suatu sore ibunya membuat satu loyang kue untuk dimakan bersama saat ayah pulang kerja. Ibu berpesan, “Alya, jangan makan dulu ya, kita tunggu ayah.”\nNamun saat ibu sedang keluar membeli sayuran, Alya mencium aroma kue yang baru matang. Ia tergoda dan akhirnya mengambil sepotong kecil. Setelah itu ia mengambil lagi hingga separuh kue habis.\nKetika ibu pulang, wajahnya tampak kecewa melihat kue yang tinggal setengah. “Alya, Ibu sudah bilang untuk menunggu. Ini kan untuk kita makan bersama” ucap ibu pelan. «Mendengar itu, Alya menunduk. Hatinya terasa sangat berat. Ia merasa bersalah karena tidak menahan diri dan mengecewakan ibunya.»\nMalam itu, Alya mendekati ibunya. “Maaf ya Bu, Alya janji tidak akan mengulanginya lagi” Ucap Alya. Ibu pun tersenyum lembut dan memeluknya.\nKeesokan harinya, Alya membantu membuat kue baru untuk dimakan bersama sekeluarga."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 19", "body": "Bacalah cerita berikut!\nAlya sangat suka kue cokelat. Suatu sore ibunya membuat satu loyang kue untuk dimakan bersama saat ayah pulang kerja. Ibu berpesan, “Alya, jangan makan dulu ya, kita tunggu ayah.”\nNamun saat ibu sedang keluar membeli sayuran, Alya mencium aroma kue yang baru matang. Ia tergoda dan akhirnya mengambil sepotong kecil. Setelah itu ia mengambil lagi hingga separuh kue habis.\nKetika ibu pulang, wajahnya tampak kecewa melihat kue yang tinggal setengah. “Alya, Ibu sudah bilang untuk menunggu. Ini kan untuk kita makan bersama” ucap ibu pelan. «Mendengar itu, Alya menunduk. Hatinya terasa sangat berat. Ia merasa bersalah karena tidak menahan diri dan mengecewakan ibunya.»\nMalam itu, Alya mendekati ibunya. “Maaf ya Bu, Alya janji tidak akan mengulanginya lagi” Ucap Alya. Ibu pun tersenyum lembut dan memeluknya.\nKeesokan harinya, Alya membantu membuat kue baru untuk dimakan bersama sekeluarga."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 19", "body": "Bacalah cerita berikut!\nAlya sangat suka kue cokelat. Suatu sore ibunya membuat satu loyang kue untuk dimakan bersama saat ayah pulang kerja. Ibu berpesan, “Alya, jangan makan dulu ya, kita tunggu ayah.”\nNamun saat ibu sedang keluar membeli sayuran, Alya mencium aroma kue yang baru matang. Ia tergoda dan akhirnya mengambil sepotong kecil. Setelah itu ia mengambil lagi hingga separuh kue habis.\nKetika ibu pulang, wajahnya tampak kecewa melihat kue yang tinggal setengah. “Alya, Ibu sudah bilang untuk menunggu. Ini kan untuk kita makan bersama” ucap ibu pelan. «Mendengar itu, Alya menunduk. Hatinya terasa sangat berat. Ia merasa bersalah karena tidak menahan diri dan mengecewakan ibunya.»\nMalam itu, Alya mendekati ibunya. “Maaf ya Bu, Alya janji tidak akan mengulanginya lagi” Ucap Alya. Ibu pun tersenyum lembut dan memeluknya.\nKeesokan harinya, Alya membantu membuat kue baru untuk dimakan bersama sekeluarga."}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model G No. 19', 'Bagian teks yang bercetak tebal, menunjukkan perasaan...', 'Bagian teks yang bercetak tebal, menunjukkan perasaan...',
    '["Marah", "Kecewa", "Menyesal", "Putus asa"]'::jsonb, '2'::jsonb, '{"opsi": ["Marah", "Kecewa", "Menyesal", "Putus asa"], "kunci": 2}'::jsonb,
    'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Baca kembali kalimat yang memuat kata/ungkapan bertanda «...», lalu pahami artinya berdasarkan konteks kalimatnya.', 'Kunci: (C) Menyesal',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Bagian teks yang bercetak tebal, menunjukkan perasaan...'))
      AND COALESCE(qb.options_json::text, '') = '["Marah", "Kecewa", "Menyesal", "Putus asa"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 20", "body": "Bacalah teks prosedur berikut ini!\n(1) Kupas nanas dan cuci hingga bersih.\n(2) Parut atau blender nanas hingga halus.\n(3) Masak dengan api sedang sambil diaduk.\n(4) Tambahkan gula pasir dan sedikit garam.\n(5) Aduk terus hingga selai mengental dan airnya menyusut.\n(6) Setelah kental, angkat dan biarkan selai dingin.\n(7) Masukkan selai ke dalam wadah bersih dan tutup rapat."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 20", "body": "Bacalah teks prosedur berikut ini!\n(1) Kupas nanas dan cuci hingga bersih.\n(2) Parut atau blender nanas hingga halus.\n(3) Masak dengan api sedang sambil diaduk.\n(4) Tambahkan gula pasir dan sedikit garam.\n(5) Aduk terus hingga selai mengental dan airnya menyusut.\n(6) Setelah kental, angkat dan biarkan selai dingin.\n(7) Masukkan selai ke dalam wadah bersih dan tutup rapat."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 20", "body": "Bacalah teks prosedur berikut ini!\n(1) Kupas nanas dan cuci hingga bersih.\n(2) Parut atau blender nanas hingga halus.\n(3) Masak dengan api sedang sambil diaduk.\n(4) Tambahkan gula pasir dan sedikit garam.\n(5) Aduk terus hingga selai mengental dan airnya menyusut.\n(6) Setelah kental, angkat dan biarkan selai dingin.\n(7) Masukkan selai ke dalam wadah bersih dan tutup rapat."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 20', 'Dalam proses membuat selai nanas, apabila langkah ke 7 yaitu memasak nanas dengan api sedang sambil diaduk, tidak dilakukan. Dampak yang akan terjadi adalah...', 'Dalam proses membuat selai nanas, apabila langkah ke 7 yaitu memasak nanas dengan api sedang sambil diaduk, tidak dilakukan. Dampak yang akan terjadi adalah...',
    '["Selai menjadi cepat matang dan aroma harum lebih kuat.", "Selai tetap aman dimakan meskipun teksturnya sedikit berubah.", "selai akan menjadi lebih harum karena tidak diaduk terlalu lama.", "Selai berpotensi gosong di bagian bawah dan memengaruhi rasa keseluruhan."]'::jsonb, '3'::jsonb, '{"opsi": ["Selai menjadi cepat matang dan aroma harum lebih kuat.", "Selai tetap aman dimakan meskipun teksturnya sedikit berubah.", "selai akan menjadi lebih harum karena tidak diaduk terlalu lama.", "Selai berpotensi gosong di bagian bawah dan memengaruhi rasa keseluruhan."], "kunci": 3}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (D) Selai berpotensi gosong di bagian bawah dan memengaruhi rasa keseluruhan.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Dalam proses membuat selai nanas, apabila langkah ke 7 yaitu memasak nanas dengan api sedang sambil diaduk, tidak dilakukan. Dampak yang akan terjadi adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Selai menjadi cepat matang dan aroma harum lebih kuat.", "Selai tetap aman dimakan meskipun teksturnya sedikit berubah.", "selai akan menjadi lebih harum karena tidak diaduk terlalu lama.", "Selai berpotensi gosong di bagian bawah dan memengaruhi rasa keseluruhan."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 21", "body": "Perhatikan teks berikut!\nSiswa kelas VI mengamati aktivitas pengunjung di Taman Kota Bumi Asri. Mereka melihat area lapangan utama dipenuhi anak-anak bermain bola dan layangan. Sementara di jogging track banyak pengunjung berolahraga. Bahkan ada mahasiswa yang memanfaatkan area rindang untuk diskusi akademis. Aktivitas ini didukung oleh kehadiran pedagang kaki lima yang menjual makanan ringan."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 21", "body": "Perhatikan teks berikut!\nSiswa kelas VI mengamati aktivitas pengunjung di Taman Kota Bumi Asri. Mereka melihat area lapangan utama dipenuhi anak-anak bermain bola dan layangan. Sementara di jogging track banyak pengunjung berolahraga. Bahkan ada mahasiswa yang memanfaatkan area rindang untuk diskusi akademis. Aktivitas ini didukung oleh kehadiran pedagang kaki lima yang menjual makanan ringan."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 21", "body": "Perhatikan teks berikut!\nSiswa kelas VI mengamati aktivitas pengunjung di Taman Kota Bumi Asri. Mereka melihat area lapangan utama dipenuhi anak-anak bermain bola dan layangan. Sementara di jogging track banyak pengunjung berolahraga. Bahkan ada mahasiswa yang memanfaatkan area rindang untuk diskusi akademis. Aktivitas ini didukung oleh kehadiran pedagang kaki lima yang menjual makanan ringan."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 21', 'Ringkasan yang sesuai berdasarkan teks tersebut adalah...', 'Ringkasan yang sesuai berdasarkan teks tersebut adalah...',
    '["Taman Kota Bumi Asri ramai digunakan anak-anak untuk bermainboladanmenjadi tempat berjualan makanan ringan bagi pedagang kaki lima.", "Taman Kota Bumi Asri menjadi tempat berolahraga bagi banyak pengunjungdan tempat berdiskusi mahasiswa di area rindang.", "Taman Kota Bumi Asri menjadi pusat kegiatan seperti tempat bermain, berolahraga, belajar kelompok, dan tempat berjualan.", "Taman Kota Bumi Asri adalah tempat bermain dan berolahraga, sedangkan kegiatan lainnya seperti diskusi mahasiswa dan berjualan, hanya merupakan kegiatan pendukung."]'::jsonb, '2'::jsonb, '{"opsi": ["Taman Kota Bumi Asri ramai digunakan anak-anak untuk bermainboladanmenjadi tempat berjualan makanan ringan bagi pedagang kaki lima.", "Taman Kota Bumi Asri menjadi tempat berolahraga bagi banyak pengunjungdan tempat berdiskusi mahasiswa di area rindang.", "Taman Kota Bumi Asri menjadi pusat kegiatan seperti tempat bermain, berolahraga, belajar kelompok, dan tempat berjualan.", "Taman Kota Bumi Asri adalah tempat bermain dan berolahraga, sedangkan kegiatan lainnya seperti diskusi mahasiswa dan berjualan, hanya merupakan kegiatan pendukung."], "kunci": 2}'::jsonb,
    'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks informasi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (C) Taman Kota Bumi Asri menjadi pusat kegiatan seperti tempat bermain, berolahraga, belajar kelompok, dan tempat berjualan.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Ringkasan yang sesuai berdasarkan teks tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Taman Kota Bumi Asri ramai digunakan anak-anak untuk bermainboladanmenjadi tempat berjualan makanan ringan bagi pedagang kaki lima.", "Taman Kota Bumi Asri menjadi tempat berolahraga bagi banyak pengunjungdan tempat berdiskusi mahasiswa di area rindang.", "Taman Kota Bumi Asri menjadi pusat kegiatan seperti tempat bermain, berolahraga, belajar kelompok, dan tempat berjualan.", "Taman Kota Bumi Asri adalah tempat bermain dan berolahraga, sedangkan kegiatan lainnya seperti diskusi mahasiswa dan berjualan, hanya merupakan kegiatan pendukung."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 22", "body": "Bacalah teks berikut!\nDemam berdarah dengue (DBD) sering muncul dan kasusnya meningkat tajam saat musim penghujan tiba. Penyakit ini disebabkan oleh gigitan nyamuk Aedes aegypti. Nyamuk Aedes Aegypti berkembang biak di genangan air bersih, seperti\nbak mandi, ember, atau wadah yang tidak ditutup. Penderita yang terkena gigitan nyamuk ini akan mengalami fase demam, fase kritis, dan fase pemulihan.\nPeristiwa manakah yang berkaitan dengan kehidupan sehari-hari agar tidak mengalami kejadian seperti teks tersebut?", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 22", "body": "Bacalah teks berikut!\nDemam berdarah dengue (DBD) sering muncul dan kasusnya meningkat tajam saat musim penghujan tiba. Penyakit ini disebabkan oleh gigitan nyamuk Aedes aegypti. Nyamuk Aedes Aegypti berkembang biak di genangan air bersih, seperti\nbak mandi, ember, atau wadah yang tidak ditutup. Penderita yang terkena gigitan nyamuk ini akan mengalami fase demam, fase kritis, dan fase pemulihan.\nPeristiwa manakah yang berkaitan dengan kehidupan sehari-hari agar tidak mengalami kejadian seperti teks tersebut?", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 22", "body": "Bacalah teks berikut!\nDemam berdarah dengue (DBD) sering muncul dan kasusnya meningkat tajam saat musim penghujan tiba. Penyakit ini disebabkan oleh gigitan nyamuk Aedes aegypti. Nyamuk Aedes Aegypti berkembang biak di genangan air bersih, seperti\nbak mandi, ember, atau wadah yang tidak ditutup. Penderita yang terkena gigitan nyamuk ini akan mengalami fase demam, fase kritis, dan fase pemulihan.\nPeristiwa manakah yang berkaitan dengan kehidupan sehari-hari agar tidak mengalami kejadian seperti teks tersebut?", "kategori_labels": ["Sesuai", "Tidak Sesuai"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 22', 'Berdasarkan teks tersebut, tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!', 'Berdasarkan teks tersebut, tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!',
    '["Warga desa Suka Mulya secara serentak menggiatkan gerakan 3M (menguras, menutup, dan mendaur ulang).", "Murid sekolah dasar di Kapanewon Wates aktif dilatih sebagai juru pemantau jentik sekolah.", "Maulana mengubur beberapa kaleng bekas setelah beberapa hari teronggok di sudut rumahnya."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Warga desa Suka Mulya secara serentak menggiatkan gerakan 3M (menguras, menutup, dan mendaur ulang).", "Murid sekolah dasar di Kapanewon Wates aktif dilatih sebagai juru pemantau jentik sekolah.", "Maulana mengubur beberapa kaleng bekas setelah beberapa hari teronggok di sudut rumahnya."], "kunci": [true, true, false]}'::jsonb,
    'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Cocokkan setiap pernyataan satu per satu dengan fakta tersurat atau makna kata pada bacaan di sebelah kiri.', 'Kunci: Pernyataan 1: Sesuai; Pernyataan 2: Sesuai; Pernyataan 3: Tidak Sesuai',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan teks tersebut, tentukan «Sesuai» atau «Tidak Sesuai» untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Warga desa Suka Mulya secara serentak menggiatkan gerakan 3M (menguras, menutup, dan mendaur ulang).", "Murid sekolah dasar di Kapanewon Wates aktif dilatih sebagai juru pemantau jentik sekolah.", "Maulana mengubur beberapa kaleng bekas setelah beberapa hari teronggok di sudut rumahnya."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 23", "body": "Perhatikan penggalan teks pidato berikut!\nHari ini kita memperingati Hari Pahlawan untuk mengenang jasa-jasa para pejuang yang telah berkorban demi Indonesia. Mereka adalah pahlawan sejati yang berjuang dengan senjata, keberanian, dan semangat persatuan yang membara. Namun, perjuangan kita sebagai generasi muda tidak berhenti di situ. Di masa sekarang, arti kepahlawanan telah bergeser. Kita tidak lagi melawan penjajah dengan bambu runcing. Kita wajib berjuang melawan kemalasan, melawan kebodohan, dan melawan perpecahan. Mari kita jadikan semangat 10 November sebagai energi untuk membangun masa depan bangsa yang lebih baik!"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 23", "body": "Perhatikan penggalan teks pidato berikut!\nHari ini kita memperingati Hari Pahlawan untuk mengenang jasa-jasa para pejuang yang telah berkorban demi Indonesia. Mereka adalah pahlawan sejati yang berjuang dengan senjata, keberanian, dan semangat persatuan yang membara. Namun, perjuangan kita sebagai generasi muda tidak berhenti di situ. Di masa sekarang, arti kepahlawanan telah bergeser. Kita tidak lagi melawan penjajah dengan bambu runcing. Kita wajib berjuang melawan kemalasan, melawan kebodohan, dan melawan perpecahan. Mari kita jadikan semangat 10 November sebagai energi untuk membangun masa depan bangsa yang lebih baik!"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 23", "body": "Perhatikan penggalan teks pidato berikut!\nHari ini kita memperingati Hari Pahlawan untuk mengenang jasa-jasa para pejuang yang telah berkorban demi Indonesia. Mereka adalah pahlawan sejati yang berjuang dengan senjata, keberanian, dan semangat persatuan yang membara. Namun, perjuangan kita sebagai generasi muda tidak berhenti di situ. Di masa sekarang, arti kepahlawanan telah bergeser. Kita tidak lagi melawan penjajah dengan bambu runcing. Kita wajib berjuang melawan kemalasan, melawan kebodohan, dan melawan perpecahan. Mari kita jadikan semangat 10 November sebagai energi untuk membangun masa depan bangsa yang lebih baik!"}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 23', 'Pernyataan yang sesuai dengan isi teks tersebut adalah...', 'Pernyataan yang sesuai dengan isi teks tersebut adalah...',
    '["Menjadi pahlawan masa kini cukup dilakukan dengan belajar giat tanpa harus menjunjung nilai persatuan.", "Generasi muda masa kini wajib melanjutkan semangat kepahlawanan dengan belajar giat dan menjaga persatuan.", "Generasi muda cukup mengenang jasa pahlawan, sebab fokus perjuangansaat ini adalah tanggung jawab negara.", "Perjuangan kepahlawanan hanya terjadi pada masa penjajahan dengan menggunakan senjata dan semangat persatuan yang membara."]'::jsonb, '1'::jsonb, '{"opsi": ["Menjadi pahlawan masa kini cukup dilakukan dengan belajar giat tanpa harus menjunjung nilai persatuan.", "Generasi muda masa kini wajib melanjutkan semangat kepahlawanan dengan belajar giat dan menjaga persatuan.", "Generasi muda cukup mengenang jasa pahlawan, sebab fokus perjuangansaat ini adalah tanggung jawab negara.", "Perjuangan kepahlawanan hanya terjadi pada masa penjajahan dengan menggunakan senjata dan semangat persatuan yang membara."], "kunci": 1}'::jsonb,
    'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Kunci: (B) Generasi muda masa kini wajib melanjutkan semangat kepahlawanan dengan belajar giat dan menjaga persatuan.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pernyataan yang sesuai dengan isi teks tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Menjadi pahlawan masa kini cukup dilakukan dengan belajar giat tanpa harus menjunjung nilai persatuan.", "Generasi muda masa kini wajib melanjutkan semangat kepahlawanan dengan belajar giat dan menjaga persatuan.", "Generasi muda cukup mengenang jasa pahlawan, sebab fokus perjuangansaat ini adalah tanggung jawab negara.", "Perjuangan kepahlawanan hanya terjadi pada masa penjajahan dengan menggunakan senjata dan semangat persatuan yang membara."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 24", "body": "Perhatikan teks hasil pengamatan berikut!\nPada tanggal 11 Agustus 2025, murid kelas VI melakukan pengamatan. Objek yang diamati yaitu pohon sukun di kebun sekolah. Tujuan pengamatan adalah mengetahui ciri-ciri pohon sukun.\nBerdasarkan pengamatan, pohon sukun memiliki batang berkayu berwarna abu-abu kecokelatan. Ketika kulit batang dilukai akan mengeluarkan getah berwarna putih yang lengket. Pohon sukun memiliki daun berukuran besar dan berbentuk menjari. Permukaan atas daun berwarna hijau tua dan mengkilap sedangkan permukaan bawahnya lebih terang.\nPohon sukun memiliki bentuk bunga yang khas. Terdapat dua jenis bunga (jantan dan betina) yang berbeda dalam satu pohon. Selain itu, pohon ini memiliki buah berbentuk bulat atau lonjong besar mirip bola. Permukaan kulit buah kasar dan berbuku-buku. Buahnya berwarna hijau saat muda hingga matang, berubah kekuningan atau cokelat saat terlalu matang. Daging buahnya berwarna krem hingga putih. Buah sukun tidak memiliki biji."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 24", "body": "Perhatikan teks hasil pengamatan berikut!\nPada tanggal 11 Agustus 2025, murid kelas VI melakukan pengamatan. Objek yang diamati yaitu pohon sukun di kebun sekolah. Tujuan pengamatan adalah mengetahui ciri-ciri pohon sukun.\nBerdasarkan pengamatan, pohon sukun memiliki batang berkayu berwarna abu-abu kecokelatan. Ketika kulit batang dilukai akan mengeluarkan getah berwarna putih yang lengket. Pohon sukun memiliki daun berukuran besar dan berbentuk menjari. Permukaan atas daun berwarna hijau tua dan mengkilap sedangkan permukaan bawahnya lebih terang.\nPohon sukun memiliki bentuk bunga yang khas. Terdapat dua jenis bunga (jantan dan betina) yang berbeda dalam satu pohon. Selain itu, pohon ini memiliki buah berbentuk bulat atau lonjong besar mirip bola. Permukaan kulit buah kasar dan berbuku-buku. Buahnya berwarna hijau saat muda hingga matang, berubah kekuningan atau cokelat saat terlalu matang. Daging buahnya berwarna krem hingga putih. Buah sukun tidak memiliki biji."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 24", "body": "Perhatikan teks hasil pengamatan berikut!\nPada tanggal 11 Agustus 2025, murid kelas VI melakukan pengamatan. Objek yang diamati yaitu pohon sukun di kebun sekolah. Tujuan pengamatan adalah mengetahui ciri-ciri pohon sukun.\nBerdasarkan pengamatan, pohon sukun memiliki batang berkayu berwarna abu-abu kecokelatan. Ketika kulit batang dilukai akan mengeluarkan getah berwarna putih yang lengket. Pohon sukun memiliki daun berukuran besar dan berbentuk menjari. Permukaan atas daun berwarna hijau tua dan mengkilap sedangkan permukaan bawahnya lebih terang.\nPohon sukun memiliki bentuk bunga yang khas. Terdapat dua jenis bunga (jantan dan betina) yang berbeda dalam satu pohon. Selain itu, pohon ini memiliki buah berbentuk bulat atau lonjong besar mirip bola. Permukaan kulit buah kasar dan berbuku-buku. Buahnya berwarna hijau saat muda hingga matang, berubah kekuningan atau cokelat saat terlalu matang. Daging buahnya berwarna krem hingga putih. Buah sukun tidak memiliki biji."}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 24', 'Bagan yang sesuai teks tersebut adalah...', 'Bagan yang sesuai teks tersebut adalah...',
    '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjlW8dy17flZvxTvWHrkJaUtUkIXpcF2Ua1xyc2Ef3ICbf3cDv147ZlmdI1EtOaerpcsT794vTUddTTyOQjJPhTLAXve0qcymwotyE3xu7ELSfTPqy-mbApbYGRTXATirveZylIfcceDE1jUYYjtZA_LLtZIhuMpiE3Vwgz0p1tu6TrZGsp9y1l8u111nLA/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh5zu9l59TPvQ_Q7L5ucy6IelqGusig4ZFbr94E5cyKZz9jquL4bhvSfH_iEyvIKXoY-FD3pqrCT2VssFwvsrMBYudxEaTm-54PkaHsuDQ4RobK7HSK6GbiKeif0hydRm-FZe7KKS3VPL-HRsYXHuaOqnvcfNhD0h8gLpTR_1iJH-xBY80dHPlt-x_2oVXR/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjrEQcIZ5yXXmUsz20jIF9DVG6E7Ba-6MAioNwFpBC5G4wSLuzjRRpTCYfDO1rX4ReML5Tbs0JDonnJ8uRxylH9kXiR6spGbngkNs7DAExTdOghd24YKHMgv6MmHXe8bxgybfd0pO9KUL7lnywK1gQ2JbtzuhtHJMDO6gDzoOLQ1ij_1SC4Sx-yk_V5BJZq/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi7ZyYiUpvFKuIxkStLPW3p6d4t28nMW3ff7I_GyU73ZApL8Ovbbiu5gdRb8Cye47k9LTdR5mHWgchHBEYOwKVqqrGPL6N5ccXqh7HAj7i6NPhfrmqaiMQlkh3r67gbj9nHVk5i8YFBXylGCFIG9TtME7GIVHFcYdOmnl8Bl2H_U9FxcFlawze1sRTEVmge/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]"]'::jsonb, '1'::jsonb, '{"opsi": ["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjlW8dy17flZvxTvWHrkJaUtUkIXpcF2Ua1xyc2Ef3ICbf3cDv147ZlmdI1EtOaerpcsT794vTUddTTyOQjJPhTLAXve0qcymwotyE3xu7ELSfTPqy-mbApbYGRTXATirveZylIfcceDE1jUYYjtZA_LLtZIhuMpiE3Vwgz0p1tu6TrZGsp9y1l8u111nLA/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh5zu9l59TPvQ_Q7L5ucy6IelqGusig4ZFbr94E5cyKZz9jquL4bhvSfH_iEyvIKXoY-FD3pqrCT2VssFwvsrMBYudxEaTm-54PkaHsuDQ4RobK7HSK6GbiKeif0hydRm-FZe7KKS3VPL-HRsYXHuaOqnvcfNhD0h8gLpTR_1iJH-xBY80dHPlt-x_2oVXR/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjrEQcIZ5yXXmUsz20jIF9DVG6E7Ba-6MAioNwFpBC5G4wSLuzjRRpTCYfDO1rX4ReML5Tbs0JDonnJ8uRxylH9kXiR6spGbngkNs7DAExTdOghd24YKHMgv6MmHXe8bxgybfd0pO9KUL7lnywK1gQ2JbtzuhtHJMDO6gDzoOLQ1ij_1SC4Sx-yk_V5BJZq/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi7ZyYiUpvFKuIxkStLPW3p6d4t28nMW3ff7I_GyU73ZApL8Ovbbiu5gdRb8Cye47k9LTdR5mHWgchHBEYOwKVqqrGPL6N5ccXqh7HAj7i6NPhfrmqaiMQlkh3r67gbj9nHVk5i8YFBXylGCFIG9TtME7GIVHFcYdOmnl8Bl2H_U9FxcFlawze1sRTEVmge/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]"], "kunci": 1}'::jsonb,
    'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Uji kebenaran tiap pernyataan bernomor (1)–(4) terhadap isi bacaan; eliminasi nomor yang bertentangan dengan teks.', 'Kunci: (B) [Gambar]',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Bagan yang sesuai teks tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjlW8dy17flZvxTvWHrkJaUtUkIXpcF2Ua1xyc2Ef3ICbf3cDv147ZlmdI1EtOaerpcsT794vTUddTTyOQjJPhTLAXve0qcymwotyE3xu7ELSfTPqy-mbApbYGRTXATirveZylIfcceDE1jUYYjtZA_LLtZIhuMpiE3Vwgz0p1tu6TrZGsp9y1l8u111nLA/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh5zu9l59TPvQ_Q7L5ucy6IelqGusig4ZFbr94E5cyKZz9jquL4bhvSfH_iEyvIKXoY-FD3pqrCT2VssFwvsrMBYudxEaTm-54PkaHsuDQ4RobK7HSK6GbiKeif0hydRm-FZe7KKS3VPL-HRsYXHuaOqnvcfNhD0h8gLpTR_1iJH-xBY80dHPlt-x_2oVXR/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjrEQcIZ5yXXmUsz20jIF9DVG6E7Ba-6MAioNwFpBC5G4wSLuzjRRpTCYfDO1rX4ReML5Tbs0JDonnJ8uRxylH9kXiR6spGbngkNs7DAExTdOghd24YKHMgv6MmHXe8bxgybfd0pO9KUL7lnywK1gQ2JbtzuhtHJMDO6gDzoOLQ1ij_1SC4Sx-yk_V5BJZq/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi7ZyYiUpvFKuIxkStLPW3p6d4t28nMW3ff7I_GyU73ZApL8Ovbbiu5gdRb8Cye47k9LTdR5mHWgchHBEYOwKVqqrGPL6N5ccXqh7HAj7i6NPhfrmqaiMQlkh3r67gbj9nHVk5i8YFBXylGCFIG9TtME7GIVHFcYdOmnl8Bl2H_U9FxcFlawze1sRTEVmge/s1600/contoh-soal-tka-sd-bahasa-indonesia-kelas-6-sd-pdf.jpg]"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 25", "body": "Bacalah cerita berikut!\nPada suatu musim hujan, sungai di dekat desa mulai meluap. Arusnyamenggerus tepi tanah dan membuat jembatan kayu licin serta rapuh. Soreitu, Mala baru saja selesai mengikuti latihan paduan suara di sekolah. Ia melihat dari\nkejauhan beberapa anak kecil termasuk adiknya berlari sambil membawaperahukertas menuju jembatan. Mereka tak menyadari bahwa satu bilah kayu sudah mulai patah. Mala menuruni jalan becek dengan cepat, lalu menahan napassaatmendengar suara “krek” dari jembatan. Ia memanggil anak-anak itu, kemudianmenunjukkan sebuah genangan besar di dekat lapangan. Genangan tersebut bisa dijadikan tempat menguji perahu kertas tanpa harus mendekati sungai. Anak-anak pun mengikuti dengan riang. Sementara Mala diam-diam memeriksa jembatan dan menemukan celah besar yang nyaris terlepas. Malam harinya, ia melaporkan temuannya kepada ketua RT yang segera menutup akses jembatan hingga diperbaiki. Tindakan ini berhasil membuat seluruh warga terhindar dari bahaya yang tak mereka sadari."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 25", "body": "Bacalah cerita berikut!\nPada suatu musim hujan, sungai di dekat desa mulai meluap. Arusnyamenggerus tepi tanah dan membuat jembatan kayu licin serta rapuh. Soreitu, Mala baru saja selesai mengikuti latihan paduan suara di sekolah. Ia melihat dari\nkejauhan beberapa anak kecil termasuk adiknya berlari sambil membawaperahukertas menuju jembatan. Mereka tak menyadari bahwa satu bilah kayu sudah mulai patah. Mala menuruni jalan becek dengan cepat, lalu menahan napassaatmendengar suara “krek” dari jembatan. Ia memanggil anak-anak itu, kemudianmenunjukkan sebuah genangan besar di dekat lapangan. Genangan tersebut bisa dijadikan tempat menguji perahu kertas tanpa harus mendekati sungai. Anak-anak pun mengikuti dengan riang. Sementara Mala diam-diam memeriksa jembatan dan menemukan celah besar yang nyaris terlepas. Malam harinya, ia melaporkan temuannya kepada ketua RT yang segera menutup akses jembatan hingga diperbaiki. Tindakan ini berhasil membuat seluruh warga terhindar dari bahaya yang tak mereka sadari."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 25", "body": "Bacalah cerita berikut!\nPada suatu musim hujan, sungai di dekat desa mulai meluap. Arusnyamenggerus tepi tanah dan membuat jembatan kayu licin serta rapuh. Soreitu, Mala baru saja selesai mengikuti latihan paduan suara di sekolah. Ia melihat dari\nkejauhan beberapa anak kecil termasuk adiknya berlari sambil membawaperahukertas menuju jembatan. Mereka tak menyadari bahwa satu bilah kayu sudah mulai patah. Mala menuruni jalan becek dengan cepat, lalu menahan napassaatmendengar suara “krek” dari jembatan. Ia memanggil anak-anak itu, kemudianmenunjukkan sebuah genangan besar di dekat lapangan. Genangan tersebut bisa dijadikan tempat menguji perahu kertas tanpa harus mendekati sungai. Anak-anak pun mengikuti dengan riang. Sementara Mala diam-diam memeriksa jembatan dan menemukan celah besar yang nyaris terlepas. Malam harinya, ia melaporkan temuannya kepada ketua RT yang segera menutup akses jembatan hingga diperbaiki. Tindakan ini berhasil membuat seluruh warga terhindar dari bahaya yang tak mereka sadari."}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model G No. 25', 'Nilai keteladanan tokoh Mala dalam cerita tersebut adalah...', 'Nilai keteladanan tokoh Mala dalam cerita tersebut adalah...',
    '["rela berkorban", "pantang menyerah", "peduli terhadap sekitar", "bertindak cepat tanpa ragu"]'::jsonb, '2'::jsonb, '{"opsi": ["rela berkorban", "pantang menyerah", "peduli terhadap sekitar", "bertindak cepat tanpa ragu"], "kunci": 2}'::jsonb,
    'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (C) peduli terhadap sekitar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Nilai keteladanan tokoh Mala dalam cerita tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["rela berkorban", "pantang menyerah", "peduli terhadap sekitar", "bertindak cepat tanpa ragu"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model G',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 26", "body": "Perhatikan kutipan teks pidato berikut!\nBapak/Ibu wali murid kelas VI ,\nKami ucapkan terima kasih atas kerja sama Bapak/Ibu menjadi Guru Hebat di rumah. Kita telah membuktikan bahwa sinergi antara rumah dan sekolah adalah kekuatan tak terkalahkan dalam mendidik generasi penerus. Dukungan Bapak/Ibu memastikan anak tidak hanya menyerap materi pelajaran. Lebih jauh, dukungan ini berperan krusial dalam membentuk karakter mereka menjadi pribadi yang tangguh."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 26", "body": "Perhatikan kutipan teks pidato berikut!\nBapak/Ibu wali murid kelas VI ,\nKami ucapkan terima kasih atas kerja sama Bapak/Ibu menjadi Guru Hebat di rumah. Kita telah membuktikan bahwa sinergi antara rumah dan sekolah adalah kekuatan tak terkalahkan dalam mendidik generasi penerus. Dukungan Bapak/Ibu memastikan anak tidak hanya menyerap materi pelajaran. Lebih jauh, dukungan ini berperan krusial dalam membentuk karakter mereka menjadi pribadi yang tangguh."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 26", "body": "Perhatikan kutipan teks pidato berikut!\nBapak/Ibu wali murid kelas VI ,\nKami ucapkan terima kasih atas kerja sama Bapak/Ibu menjadi Guru Hebat di rumah. Kita telah membuktikan bahwa sinergi antara rumah dan sekolah adalah kekuatan tak terkalahkan dalam mendidik generasi penerus. Dukungan Bapak/Ibu memastikan anak tidak hanya menyerap materi pelajaran. Lebih jauh, dukungan ini berperan krusial dalam membentuk karakter mereka menjadi pribadi yang tangguh."}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model G No. 26', 'Kalimat penutup pidato yang tepat adalah...', 'Kalimat penutup pidato yang tepat adalah...',
    '["Untuk itu, mari kita mengorbankan jiwa dan raga untuk tujuan pendidikan!", "Maka dari itu, marilah kita wujudkan tujuan pendidikan secara mati-matian!", "Untuk itu, mari kita tingkatkan kerja sama ini demi terwujudnya tujuan pendidikan!", "Mari kita terus fokus pada hasil belajar anak-anak demi mencapai target kurikulum nasional!"]'::jsonb, '2'::jsonb, '{"opsi": ["Untuk itu, mari kita mengorbankan jiwa dan raga untuk tujuan pendidikan!", "Maka dari itu, marilah kita wujudkan tujuan pendidikan secara mati-matian!", "Untuk itu, mari kita tingkatkan kerja sama ini demi terwujudnya tujuan pendidikan!", "Mari kita terus fokus pada hasil belajar anak-anak demi mencapai target kurikulum nasional!"], "kunci": 2}'::jsonb,
    'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Kunci: (C) Untuk itu, mari kita tingkatkan kerja sama ini demi terwujudnya tujuan pendidikan!',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Kalimat penutup pidato yang tepat adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Untuk itu, mari kita mengorbankan jiwa dan raga untuk tujuan pendidikan!", "Maka dari itu, marilah kita wujudkan tujuan pendidikan secara mati-matian!", "Untuk itu, mari kita tingkatkan kerja sama ini demi terwujudnya tujuan pendidikan!", "Mari kita terus fokus pada hasil belajar anak-anak demi mencapai target kurikulum nasional!"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model G',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 27", "body": "Bacalah penggalan pidato berikut!\nNegeri kita dihuni oleh ribuan suku, ratusan bahasa, dan kekayaan budaya yang tak terhingga. Budaya inilah jati diri kita, yang membedakan kita dari negara-negara lain di dunia. Di tengah gempuran era globalisasi, budaya kita menghadapi tantangan besar. Arus informasi yang cepat membuat kita lebih tertarik pada tren asing. Jika kita tidak menjaganya, budaya ini akan hilang. Bukan dicuri bangsa lain, melainkan hilang karena kita sendiri yang melupakannya. Oleh karena itu, para generasi muda, terletak tugas mulia untuk menjaga dan melestarikan budaya ini. Mulailah dari hal kecil. Pelajari satu tarian daerah, satu lagu daerah, atau coba kenakan batik dengan bangga!\nPerhatikan tanggapan tokoh Dido dan Andre berikut!\n«Dido :» “Saya setuju dengan pidato itu. Menjaga kekayaan budaya adalah harga mati karena budaya merupakan warisan tak ternilai dari para leluhur.”\n«Andre :» “Menurut saya, kita tidak perlu mempelajari budaya bangsa kita karena sudah ketinggalan zaman.”"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 27", "body": "Bacalah penggalan pidato berikut!\nNegeri kita dihuni oleh ribuan suku, ratusan bahasa, dan kekayaan budaya yang tak terhingga. Budaya inilah jati diri kita, yang membedakan kita dari negara-negara lain di dunia. Di tengah gempuran era globalisasi, budaya kita menghadapi tantangan besar. Arus informasi yang cepat membuat kita lebih tertarik pada tren asing. Jika kita tidak menjaganya, budaya ini akan hilang. Bukan dicuri bangsa lain, melainkan hilang karena kita sendiri yang melupakannya. Oleh karena itu, para generasi muda, terletak tugas mulia untuk menjaga dan melestarikan budaya ini. Mulailah dari hal kecil. Pelajari satu tarian daerah, satu lagu daerah, atau coba kenakan batik dengan bangga!\nPerhatikan tanggapan tokoh Dido dan Andre berikut!\n«Dido :» “Saya setuju dengan pidato itu. Menjaga kekayaan budaya adalah harga mati karena budaya merupakan warisan tak ternilai dari para leluhur.”\n«Andre :» “Menurut saya, kita tidak perlu mempelajari budaya bangsa kita karena sudah ketinggalan zaman.”"}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 27", "body": "Bacalah penggalan pidato berikut!\nNegeri kita dihuni oleh ribuan suku, ratusan bahasa, dan kekayaan budaya yang tak terhingga. Budaya inilah jati diri kita, yang membedakan kita dari negara-negara lain di dunia. Di tengah gempuran era globalisasi, budaya kita menghadapi tantangan besar. Arus informasi yang cepat membuat kita lebih tertarik pada tren asing. Jika kita tidak menjaganya, budaya ini akan hilang. Bukan dicuri bangsa lain, melainkan hilang karena kita sendiri yang melupakannya. Oleh karena itu, para generasi muda, terletak tugas mulia untuk menjaga dan melestarikan budaya ini. Mulailah dari hal kecil. Pelajari satu tarian daerah, satu lagu daerah, atau coba kenakan batik dengan bangga!\nPerhatikan tanggapan tokoh Dido dan Andre berikut!\n«Dido :» “Saya setuju dengan pidato itu. Menjaga kekayaan budaya adalah harga mati karena budaya merupakan warisan tak ternilai dari para leluhur.”\n«Andre :» “Menurut saya, kita tidak perlu mempelajari budaya bangsa kita karena sudah ketinggalan zaman.”"}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model G No. 27', 'Mengapa tanggapan Dido lebih sesuai berdasarkan isi pidato tersebut daripada Andre?', 'Mengapa tanggapan Dido lebih sesuai berdasarkan isi pidato tersebut daripada Andre?',
    '["Dido berpendapat bahwa pelestarian budaya adalah kewajiban mendesak untuk mencegah budaya hilang akibat globalisasi.", "Dido berpendapat bahwa tujuan pelestarian budaya adalah mengangkatderajat batik agar dikenal oleh bangsa lain.", "Andre berpendapat bahwa melestarikan budaya bangsa seharusnya dilakukanoleh generasi pendahulu.", "Andre berpendapat bahwa budaya Indonesia sebagai sesuatu yang kuno."]'::jsonb, '0'::jsonb, '{"opsi": ["Dido berpendapat bahwa pelestarian budaya adalah kewajiban mendesak untuk mencegah budaya hilang akibat globalisasi.", "Dido berpendapat bahwa tujuan pelestarian budaya adalah mengangkatderajat batik agar dikenal oleh bangsa lain.", "Andre berpendapat bahwa melestarikan budaya bangsa seharusnya dilakukanoleh generasi pendahulu.", "Andre berpendapat bahwa budaya Indonesia sebagai sesuatu yang kuno."], "kunci": 0}'::jsonb,
    'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (A) Dido berpendapat bahwa pelestarian budaya adalah kewajiban mendesak untuk mencegah budaya hilang akibat globalisasi.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Mengapa tanggapan Dido lebih sesuai berdasarkan isi pidato tersebut daripada Andre?'))
      AND COALESCE(qb.options_json::text, '') = '["Dido berpendapat bahwa pelestarian budaya adalah kewajiban mendesak untuk mencegah budaya hilang akibat globalisasi.", "Dido berpendapat bahwa tujuan pelestarian budaya adalah mengangkatderajat batik agar dikenal oleh bangsa lain.", "Andre berpendapat bahwa melestarikan budaya bangsa seharusnya dilakukanoleh generasi pendahulu.", "Andre berpendapat bahwa budaya Indonesia sebagai sesuatu yang kuno."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Sastra', 'Defantri SD Bahasa Indonesia Model G',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 28", "body": "Cermatilah cerita berikut ini!\nSeekor Kuda sedang berjalan dari sebuah ladang gandum menuju hutan lebat. Kuda merasa puas setelah memakan gandum di ladang karena tidak ada petani yang menjaga ladangnya. Di tengah perjalanan, Kuda melihat kulit Harimau yang ditinggalkan pemburu. Kuda memutuskan untuk memakainya dan berpikir bahwa kulit itu sangat pas di tubuhnya. Kuda segera bersembunyi di semak-semak gelap dan sering dilewati binatang dengan menggunakan kulit Harimau.\nTak lama kemudian, beberapa Domba gunung berjalan melewati semak itu. Kuda meloncat, sehingga Domba-domba ketakutan dan lari pontang-panting karena mengira ada Harimau. Merasa senang, Kuda mencoba mengagetkan Kucing Hutan yang sedang berlari sambil membawa Tikus di mulutnya. Kuda keluar dari semak dan berjalan hati-hati mendekati Kucing Hutan. Kuda mencoba mengaum seperti Harimau, tetapi suaranya ternyata meringkik. Kucing Hutan tertawa dan sadar bahwa yang ia lihat hanyalah Kuda yang memakai kulit Harimau.\n(1) Penyamaran Kuda gagal ketika ia mencoba mengagetkan Kucing Hutan.\n(2) Kuda merasa senang setelah memakan gandum di ladang yang tidak dijaga.\n(3) Domba-domba ketakutan setelah mendengar Kuda yang mencoba mengaum.\n(4) Kulit Harimau ditemukan oleh Kuda saat ia sudah berada di dalam hutan lebat."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 28", "body": "Cermatilah cerita berikut ini!\nSeekor Kuda sedang berjalan dari sebuah ladang gandum menuju hutan lebat. Kuda merasa puas setelah memakan gandum di ladang karena tidak ada petani yang menjaga ladangnya. Di tengah perjalanan, Kuda melihat kulit Harimau yang ditinggalkan pemburu. Kuda memutuskan untuk memakainya dan berpikir bahwa kulit itu sangat pas di tubuhnya. Kuda segera bersembunyi di semak-semak gelap dan sering dilewati binatang dengan menggunakan kulit Harimau.\nTak lama kemudian, beberapa Domba gunung berjalan melewati semak itu. Kuda meloncat, sehingga Domba-domba ketakutan dan lari pontang-panting karena mengira ada Harimau. Merasa senang, Kuda mencoba mengagetkan Kucing Hutan yang sedang berlari sambil membawa Tikus di mulutnya. Kuda keluar dari semak dan berjalan hati-hati mendekati Kucing Hutan. Kuda mencoba mengaum seperti Harimau, tetapi suaranya ternyata meringkik. Kucing Hutan tertawa dan sadar bahwa yang ia lihat hanyalah Kuda yang memakai kulit Harimau.\n(1) Penyamaran Kuda gagal ketika ia mencoba mengagetkan Kucing Hutan.\n(2) Kuda merasa senang setelah memakan gandum di ladang yang tidak dijaga.\n(3) Domba-domba ketakutan setelah mendengar Kuda yang mencoba mengaum.\n(4) Kulit Harimau ditemukan oleh Kuda saat ia sudah berada di dalam hutan lebat."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 28", "body": "Cermatilah cerita berikut ini!\nSeekor Kuda sedang berjalan dari sebuah ladang gandum menuju hutan lebat. Kuda merasa puas setelah memakan gandum di ladang karena tidak ada petani yang menjaga ladangnya. Di tengah perjalanan, Kuda melihat kulit Harimau yang ditinggalkan pemburu. Kuda memutuskan untuk memakainya dan berpikir bahwa kulit itu sangat pas di tubuhnya. Kuda segera bersembunyi di semak-semak gelap dan sering dilewati binatang dengan menggunakan kulit Harimau.\nTak lama kemudian, beberapa Domba gunung berjalan melewati semak itu. Kuda meloncat, sehingga Domba-domba ketakutan dan lari pontang-panting karena mengira ada Harimau. Merasa senang, Kuda mencoba mengagetkan Kucing Hutan yang sedang berlari sambil membawa Tikus di mulutnya. Kuda keluar dari semak dan berjalan hati-hati mendekati Kucing Hutan. Kuda mencoba mengaum seperti Harimau, tetapi suaranya ternyata meringkik. Kucing Hutan tertawa dan sadar bahwa yang ia lihat hanyalah Kuda yang memakai kulit Harimau.\n(1) Penyamaran Kuda gagal ketika ia mencoba mengagetkan Kucing Hutan.\n(2) Kuda merasa senang setelah memakan gandum di ladang yang tidak dijaga.\n(3) Domba-domba ketakutan setelah mendengar Kuda yang mencoba mengaum.\n(4) Kulit Harimau ditemukan oleh Kuda saat ia sudah berada di dalam hutan lebat."}'::jsonb,
    'Teks Sastra — Defantri SD Bahasa Indonesia Model G No. 28', 'Pernyataan yang sesuai dengan paragraf di atas adalah pernyataan nomor...', 'Pernyataan yang sesuai dengan paragraf di atas adalah pernyataan nomor...',
    '["(1) dan (2)", "(1) dan (4)", "(2) dan (3)", "(3) dan (4)"]'::jsonb, '0'::jsonb, '{"opsi": ["(1) dan (2)", "(1) dan (4)", "(2) dan (3)", "(3) dan (4)"], "kunci": 0}'::jsonb,
    'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Perhatikan larik sampiran & isi (rima a-b-a-b pada pantun) serta pesan utama yang ingin disampaikan penyair.', 'Kunci: (A) (1) dan (2)',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pernyataan yang sesuai dengan paragraf di atas adalah pernyataan nomor...'))
      AND COALESCE(qb.options_json::text, '') = '["(1) dan (2)", "(1) dan (4)", "(2) dan (3)", "(3) dan (4)"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Informasi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 29", "body": "(1) Siapkan singkong dan kupas kulitnya!\n(2) Cucilah singkong berulang-ulang dengan air bersih!\n(3) Rebus singkong hingga matang!\n(4) Pindahkan singkong matang ke wadah dan dinginkan!\n(5) Taburi ragi dan tutup rapat-rapat hingga beberapa hari!\n(6) Masukkan tapai ke dalam keranjang yang dilapisi dengan daun pisang!.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 29", "body": "(1) Siapkan singkong dan kupas kulitnya!\n(2) Cucilah singkong berulang-ulang dengan air bersih!\n(3) Rebus singkong hingga matang!\n(4) Pindahkan singkong matang ke wadah dan dinginkan!\n(5) Taburi ragi dan tutup rapat-rapat hingga beberapa hari!\n(6) Masukkan tapai ke dalam keranjang yang dilapisi dengan daun pisang!.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 29", "body": "(1) Siapkan singkong dan kupas kulitnya!\n(2) Cucilah singkong berulang-ulang dengan air bersih!\n(3) Rebus singkong hingga matang!\n(4) Pindahkan singkong matang ke wadah dan dinginkan!\n(5) Taburi ragi dan tutup rapat-rapat hingga beberapa hari!\n(6) Masukkan tapai ke dalam keranjang yang dilapisi dengan daun pisang!.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Teks Informasi — Defantri SD Bahasa Indonesia Model G No. 29', 'Manakah ringkasan yang tepat berdasarkan teks tersebut?
Tentukan «Benar» atau «Salah» untuk setiap pernyataan berikut!', 'Manakah ringkasan yang tepat berdasarkan teks tersebut?
Tentukan «Benar» atau «Salah» untuk setiap pernyataan berikut!',
    '["Tapai singkong dibuat dengan menyiapkan singkong, merebus singkong, dan menaburinya dengan ragi setelah singkong dingin.", "Tapai singkong dibuat dengan merebus singkong hingga matang kemudian menaburinya dengan ragi.", "Tapai singkong dibuat dari singkong matang yang telah dingin lalu ditaburi ragi untuk proses fermentasi."]'::jsonb, '[false, false, true]'::jsonb, '{"opsi": ["Tapai singkong dibuat dengan menyiapkan singkong, merebus singkong, dan menaburinya dengan ragi setelah singkong dingin.", "Tapai singkong dibuat dengan merebus singkong hingga matang kemudian menaburinya dengan ragi.", "Tapai singkong dibuat dari singkong matang yang telah dingin lalu ditaburi ragi untuk proses fermentasi."], "kunci": [false, false, true]}'::jsonb,
    'Ringkasan yang tepat memuat gagasan utama bacaan tanpa menambah atau mengubah fakta dari teks.', 'Ringkasan yang tepat memuat gagasan utama bacaan tanpa menambah atau mengubah fakta dari teks.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Manakah ringkasan yang tepat berdasarkan teks tersebut?
Tentukan «Benar» atau «Salah» untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Tapai singkong dibuat dengan menyiapkan singkong, merebus singkong, dan menaburinya dengan ragi setelah singkong dingin.", "Tapai singkong dibuat dengan merebus singkong hingga matang kemudian menaburinya dengan ragi.", "Tapai singkong dibuat dari singkong matang yang telah dingin lalu ditaburi ragi untuk proses fermentasi."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Bahasa Indonesia', 'Teks Fiksi', 'Defantri SD Bahasa Indonesia Model G',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 30", "body": "Bacalah cerita berikut!\nSuatu pagi, Tino membawa mobil mainan barunya ke sekolah. Ia meletakkan mobil itu di atas mejanya sebelum pelajaran dimulai. Ketika bel istirahat berbunyi, Tino segera berlari ke kelas untuk mengambil mainannya. Namun, ia terkejut karena mobil mainannya tidak ada di tempat semula. Tino mulai panik dan mencari ke seluruh sudut kelas. Saat itu, Tino melihat Bono sedang memegang sebuah mobil mainan yang mirip dengan miliknya. Bono tampak gugup ketika Tino mendekat. Tino bertanya dengan hati-hati mengenai mainan tersebut. Bono akhirnya mengaku bahwa ia meminjamnya tanpa izin karena hanya ingin mencoba bermain sebentar. Tino menatap mobil mainan di tangan Bono, kemudian menatap wajah temannya yang tampak menyesal."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 30", "body": "Bacalah cerita berikut!\nSuatu pagi, Tino membawa mobil mainan barunya ke sekolah. Ia meletakkan mobil itu di atas mejanya sebelum pelajaran dimulai. Ketika bel istirahat berbunyi, Tino segera berlari ke kelas untuk mengambil mainannya. Namun, ia terkejut karena mobil mainannya tidak ada di tempat semula. Tino mulai panik dan mencari ke seluruh sudut kelas. Saat itu, Tino melihat Bono sedang memegang sebuah mobil mainan yang mirip dengan miliknya. Bono tampak gugup ketika Tino mendekat. Tino bertanya dengan hati-hati mengenai mainan tersebut. Bono akhirnya mengaku bahwa ia meminjamnya tanpa izin karena hanya ingin mencoba bermain sebentar. Tino menatap mobil mainan di tangan Bono, kemudian menatap wajah temannya yang tampak menyesal."}'::jsonb, '{"title": "Bacaan Defantri SD Bahasa Indonesia Model G • No. 30", "body": "Bacalah cerita berikut!\nSuatu pagi, Tino membawa mobil mainan barunya ke sekolah. Ia meletakkan mobil itu di atas mejanya sebelum pelajaran dimulai. Ketika bel istirahat berbunyi, Tino segera berlari ke kelas untuk mengambil mainannya. Namun, ia terkejut karena mobil mainannya tidak ada di tempat semula. Tino mulai panik dan mencari ke seluruh sudut kelas. Saat itu, Tino melihat Bono sedang memegang sebuah mobil mainan yang mirip dengan miliknya. Bono tampak gugup ketika Tino mendekat. Tino bertanya dengan hati-hati mengenai mainan tersebut. Bono akhirnya mengaku bahwa ia meminjamnya tanpa izin karena hanya ingin mencoba bermain sebentar. Tino menatap mobil mainan di tangan Bono, kemudian menatap wajah temannya yang tampak menyesal."}'::jsonb,
    'Teks Fiksi — Defantri SD Bahasa Indonesia Model G No. 30', 'Peristiwa yang menjadi awal terjadinya konflik dalam cerita tersebut adalah...', 'Peristiwa yang menjadi awal terjadinya konflik dalam cerita tersebut adalah...',
    '["Tino tidak sabar ingin menunjukkan mobil mainan barunya kepada Bono.", "Tino menyadari mobil mainannya yang diletakkan di atas meja telah hilang.", "Tino melihat Bono memegang mobil mainan yang mirip miliknya saat istirahat.", "Bono mengaku meminjam mobil mainan itu tanpa izin karena ingin mencobanya."]'::jsonb, '1'::jsonb, '{"opsi": ["Tino tidak sabar ingin menunjukkan mobil mainan barunya kepada Bono.", "Tino menyadari mobil mainannya yang diletakkan di atas meja telah hilang.", "Tino melihat Bono memegang mobil mainan yang mirip miliknya saat istirahat.", "Bono mengaku meminjam mobil mainan itu tanpa izin karena ingin mencobanya."], "kunci": 1}'::jsonb,
    'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Identifikasi informasi kunci pada teks fiksi di panel bacaan terlebih dahulu sebelum memilih jawaban yang paling tepat.', 'Kunci: (B) Tino menyadari mobil mainannya yang diletakkan di atas meja telah hilang.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Bahasa Indonesia')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Peristiwa yang menjadi awal terjadinya konflik dalam cerita tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["Tino tidak sabar ingin menunjukkan mobil mainan barunya kepada Bono.", "Tino menyadari mobil mainannya yang diletakkan di atas meja telah hilang.", "Tino melihat Bono memegang mobil mainan yang mirip miliknya saat istirahat.", "Bono mengaku meminjam mobil mainan itu tanpa izin karena ingin mencobanya."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'tabel_json'::public.stimulus_type_enum,
    '{"title": "Data Defantri SD Matematika Model A • No. 1", "headers": ["Nama Murid", "Kartu Bilangan"], "rows": [["Amsyar", "$\\frac{12}{8}$"], ["Alfian", "$1 \\frac{5}{10}$"], ["Arkaan", "1,2"], ["Aisyah", "$\\frac{20}{12}$"], ["Aya", "$\\frac{6}{5}$"]]}'::jsonb, '{"title": "Data Defantri SD Matematika Model A • No. 1", "headers": ["Nama Murid", "Kartu Bilangan"], "rows": [["Amsyar", "$\\frac{12}{8}$"], ["Alfian", "$1 \\frac{5}{10}$"], ["Arkaan", "1,2"], ["Aisyah", "$\\frac{20}{12}$"], ["Aya", "$\\frac{6}{5}$"]]}'::jsonb, '{"title": "Data Defantri SD Matematika Model A • No. 1", "headers": ["Nama Murid", "Kartu Bilangan"], "rows": [["Amsyar", "$\\frac{12}{8}$"], ["Alfian", "$1 \\frac{5}{10}$"], ["Arkaan", "1,2"], ["Aisyah", "$\\frac{20}{12}$"], ["Aya", "$\\frac{6}{5}$"]]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model A No. 1', 'Bu Guru menyediakan beberapa kartu bilangan pecahan di dalam kardus. Beberapa murid diminta Bu Guru untuk mengambil kartu tersebut, setiap murid hanya boleh mengambil satu kartu. Nama murid dan kartu yang diambil tampak pada tabel berikut!
Pecahan senilai ditunjukkan oleh kartu bilangan yang diambil oleh...', 'Bu Guru menyediakan beberapa kartu bilangan pecahan di dalam kardus. Beberapa murid diminta Bu Guru untuk mengambil kartu tersebut, setiap murid hanya boleh mengambil satu kartu. Nama murid dan kartu yang diambil tampak pada tabel berikut!
Pecahan senilai ditunjukkan oleh kartu bilangan yang diambil oleh...',
    '["Amsyar, Alfian, dan Aisyah", "Arkaan, Aisyah, dan Aya", "Amsyar dan Alfian", "Aya dan Aisyah"]'::jsonb, '2'::jsonb, '{"opsi": ["Amsyar, Alfian, dan Aisyah", "Arkaan, Aisyah, dan Aya", "Amsyar dan Alfian", "Aya dan Aisyah"], "kunci": 2}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (C) Amsyar dan Alfian. Pembahasan: Dari informasi yang diberikan pada soal, untuk mengerjakan soal pecahan ini kita coba dengan menyederhanakan bentuk pecahan yang diambil oleh setiap murid. Amsyar: $\frac{12}{8}=\frac{12 \div 4}{8\div 4} = \frac{3}{2}$ Alfian: $1\frac{5}{10}=\frac{1 \times 10 + 5}{10} = \frac{15}{10}= \frac{3}{2}$ Arkaan: $1,2=\frac{12}{10} = \frac{6}{5}$ Aisyah: $\frac{20}{12}=\frac{20 \div 4}{12 \div 4} = \frac{5}{3}$ Aya: $\frac{6}{5}$ Pecahan senilai bilangan yang diambil oleh Amsyar dan Alfian atau Arkaan dan Aya. $\therefore$ Pilihan yang sesuai adalah $(C)$ Amsyar dan Alfian',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Bu Guru menyediakan beberapa kartu bilangan pecahan di dalam kardus. Beberapa murid diminta Bu Guru untuk mengambil kartu tersebut, setiap murid hanya boleh mengambil satu kartu. Nama murid dan kartu yang diambil tampak pada tabel berikut!
Pecahan senilai ditunjukkan oleh kartu bilangan yang diambil oleh...'))
      AND COALESCE(qb.options_json::text, '') = '["Amsyar, Alfian, dan Aisyah", "Arkaan, Aisyah, dan Aya", "Amsyar dan Alfian", "Aya dan Aisyah"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Bilangan — Defantri SD Matematika Model A No. 2', 'Urutan pecahan berikut dari besar ke kecil ditunjukkan oleh...', 'Urutan pecahan berikut dari besar ke kecil ditunjukkan oleh...',
    '["$\\frac{11}{8}$; $150\\%$; $1\\frac{1}{3}$; $1,4$; $\\frac{27}{20}$", "$150\\%$; $1,4$; $\\frac{11}{8}$; $\\frac{27}{20}$; $1\\frac{1}{3}$", "$1\\frac{1}{3}$; $\\frac{27}{20}$; $\\frac{11}{8}$; $1,4$; $150\\%$", "$150\\%$; $1,4$; $\\frac{27}{20}$; $\\frac{11}{8}$; $1\\frac{1}{3}$"]'::jsonb, '1'::jsonb, '{"opsi": ["$\\frac{11}{8}$; $150\\%$; $1\\frac{1}{3}$; $1,4$; $\\frac{27}{20}$", "$150\\%$; $1,4$; $\\frac{11}{8}$; $\\frac{27}{20}$; $1\\frac{1}{3}$", "$1\\frac{1}{3}$; $\\frac{27}{20}$; $\\frac{11}{8}$; $1,4$; $150\\%$", "$150\\%$; $1,4$; $\\frac{27}{20}$; $\\frac{11}{8}$; $1\\frac{1}{3}$"], "kunci": 1}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (B) $150\%$; $1,4$; $\frac{11}{8}$; $\frac{27}{20}$; $1\frac{1}{3}$. Pembahasan: Dari informasi yang diberikan pada soal, kita coba mengerjakan soal pecahan ini dengan mengubah bentuk pecahan tanpa merubah nilainya, sehingga pada dua pecahan ada nilai yang sama, bisa pembilang atau penyebut. \begin{array} {|c|c|} \hline \color{red}{\dfrac{11}{8}} & \color{blue}{150\%} & \color{brown}{1\frac{1}{3}} & \color{green}{1,4} & \dfrac{27}{20} \\ \hline \color{red}{\dfrac{11}{8}} & \color{blue}{\dfrac{150}{100}} & \color{brown}{\dfrac{4}{3}} & \color{green}{\dfrac{14}{10}} & \dfrac{27}{20} \\ \hline \color{red}{\dfrac{11}{8}} & \color{blue}{\dfrac{30}{20}} & \color{brown}{\dfrac{4}{3}} & \color{green}{\dfrac{28}{20}} & \dfrac{27}{',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Urutan pecahan berikut dari besar ke kecil ditunjukkan oleh...'))
      AND COALESCE(qb.options_json::text, '') = '["$\\frac{11}{8}$; $150\\%$; $1\\frac{1}{3}$; $1,4$; $\\frac{27}{20}$", "$150\\%$; $1,4$; $\\frac{11}{8}$; $\\frac{27}{20}$; $1\\frac{1}{3}$", "$1\\frac{1}{3}$; $\\frac{27}{20}$; $\\frac{11}{8}$; $1,4$; $150\\%$", "$150\\%$; $1,4$; $\\frac{27}{20}$; $\\frac{11}{8}$; $1\\frac{1}{3}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Aljabar & Perbandingan', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Aljabar & Perbandingan — Defantri SD Matematika Model A No. 3', 'Saat Idul Adha SDIT Luqman Al Hakim menyalurkan tida ekor kambing ke mushala Al Ikhlas di Desa Karangnonko Kecamatan Karangmojo Gunungkidul. Perbandingan banyak daging dari kambing $A$, $B$, dan $C$ adalah $9\ :\ 8\ :\ 7$. Dari kambing $A$ diperoleh daging sebanyak $20,25\ \text{kg}$. Dari kambing $B$ dan $C$ masing-masing diperoleh daging sebanyak....', 'Saat Idul Adha SDIT Luqman Al Hakim menyalurkan tida ekor kambing ke mushala Al Ikhlas di Desa Karangnonko Kecamatan Karangmojo Gunungkidul. Perbandingan banyak daging dari kambing $A$, $B$, dan $C$ adalah $9\ :\ 8\ :\ 7$. Dari kambing $A$ diperoleh daging sebanyak $20,25\ \text{kg}$. Dari kambing $B$ dan $C$ masing-masing diperoleh daging sebanyak....',
    '["$18\\ \\text{kg}$ dan $15,25\\ \\text{kg}$", "$18\\ \\text{kg}$ dan $15,75\\ \\text{kg}$", "$18,25\\ \\text{kg}$ dan $15\\ \\text{kg}$", "$18,5\\ \\text{kg}$ dan $15,5\\ \\text{kg}$"]'::jsonb, '1'::jsonb, '{"opsi": ["$18\\ \\text{kg}$ dan $15,25\\ \\text{kg}$", "$18\\ \\text{kg}$ dan $15,75\\ \\text{kg}$", "$18,25\\ \\text{kg}$ dan $15\\ \\text{kg}$", "$18,5\\ \\text{kg}$ dan $15,5\\ \\text{kg}$"], "kunci": 1}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (B) $18\ \text{kg}$ dan $15,75\ \text{kg}$. Pembahasan: Dari informasi yang diberikan pada soal, perbandingan banyak daging dari kambing $A$, $B$, dan $C$ adalah $9\ :\ 8\ :\ 7$ dapat kita tuliskan dalam bentuk $9x\ :\ 8x\ :\ 7x$. Dari kambing $A=9x$ diperoleh daging sebanyak $20,25\ \text{kg}$, sehingga kita peroleh: $ \begin{align} 9x &= 20,25\ \text{kg} \\ x &= \frac{20,25\ \text{kg}}{9} \\ x &= 2,25\ \text{kg} \\ \hline B &= 8x \\ &= 8 \times 2,25\ \text{kg} \\ &= 18\ \text{kg} \\ \hline C &= 7x \\ &= 7 \times 2,25\ \text{kg} \\ &= 15,75\ \text{kg} \end{align}$ $\therefore$ Pilihan yang sesuai adalah $(B)$ $18\ \text{kg}$ dan $15,75\ \text{kg}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Saat Idul Adha SDIT Luqman Al Hakim menyalurkan tida ekor kambing ke mushala Al Ikhlas di Desa Karangnonko Kecamatan Karangmojo Gunungkidul. Perbandingan banyak daging dari kambing $A$, $B$, dan $C$ adalah $9\ :\ 8\ :\ 7$. Dari kambing $A$ diperoleh daging sebanyak $20,25\ \text{kg}$. Dari kambing $B$ dan $C$ masing-masing diperoleh daging sebanyak....'))
      AND COALESCE(qb.options_json::text, '') = '["$18\\ \\text{kg}$ dan $15,25\\ \\text{kg}$", "$18\\ \\text{kg}$ dan $15,75\\ \\text{kg}$", "$18,25\\ \\text{kg}$ dan $15\\ \\text{kg}$", "$18,5\\ \\text{kg}$ dan $15,5\\ \\text{kg}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Aljabar & Perbandingan', 'Defantri SD Matematika Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 4", "body": "Berikut adalah tampilan google map saat keluarga Pak Arsyad bepergian dari Yogyakarta ke Semarang.\n\nRute yang ditempuh Adalah Yogyakarta – Klaten – Boyolali – Bawen – Ungaran – Semarang melalui jalan tol. Panjang rute yang dilewati Pak Arsyad ditandai dengan warna biru. Saat diukur menggunakan benang jarak Yogyakarta – Boyolali $4,6\\ \\text{cm}$ dan Boyolali – Semarang $4,4\\ \\text{cm}$. Setelah sampai di Semarang speedometer pada mobil Pak Arsyad menunjukkan ada penambahan $135\\ \\text{km}$. Sultan putra Pak Arsyad menggambar map tersebut dengan memperbesar skala menjadi $3$ kali lipat.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg-BGQPmRwXjdYhh2Q011JBuhwDf2CUCZ49pZ1PmCxDtAF9hOfU_F-AUwx5FIyZGcgZQj26HDlTKv_I0FORXGleG7KrPXkw0vecz8T81N3RCSBtJRICvhDgHOEb69MRVwT4Ibr6TIZHzgmCEvi1szDLNUqB3HVETYbjDL7vZVdP9g8JMXiiHMAAIB2jYBB9/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 4", "body": "Berikut adalah tampilan google map saat keluarga Pak Arsyad bepergian dari Yogyakarta ke Semarang.\n\nRute yang ditempuh Adalah Yogyakarta – Klaten – Boyolali – Bawen – Ungaran – Semarang melalui jalan tol. Panjang rute yang dilewati Pak Arsyad ditandai dengan warna biru. Saat diukur menggunakan benang jarak Yogyakarta – Boyolali $4,6\\ \\text{cm}$ dan Boyolali – Semarang $4,4\\ \\text{cm}$. Setelah sampai di Semarang speedometer pada mobil Pak Arsyad menunjukkan ada penambahan $135\\ \\text{km}$. Sultan putra Pak Arsyad menggambar map tersebut dengan memperbesar skala menjadi $3$ kali lipat.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg-BGQPmRwXjdYhh2Q011JBuhwDf2CUCZ49pZ1PmCxDtAF9hOfU_F-AUwx5FIyZGcgZQj26HDlTKv_I0FORXGleG7KrPXkw0vecz8T81N3RCSBtJRICvhDgHOEb69MRVwT4Ibr6TIZHzgmCEvi1szDLNUqB3HVETYbjDL7vZVdP9g8JMXiiHMAAIB2jYBB9/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 4", "body": "Berikut adalah tampilan google map saat keluarga Pak Arsyad bepergian dari Yogyakarta ke Semarang.\n\nRute yang ditempuh Adalah Yogyakarta – Klaten – Boyolali – Bawen – Ungaran – Semarang melalui jalan tol. Panjang rute yang dilewati Pak Arsyad ditandai dengan warna biru. Saat diukur menggunakan benang jarak Yogyakarta – Boyolali $4,6\\ \\text{cm}$ dan Boyolali – Semarang $4,4\\ \\text{cm}$. Setelah sampai di Semarang speedometer pada mobil Pak Arsyad menunjukkan ada penambahan $135\\ \\text{km}$. Sultan putra Pak Arsyad menggambar map tersebut dengan memperbesar skala menjadi $3$ kali lipat.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg-BGQPmRwXjdYhh2Q011JBuhwDf2CUCZ49pZ1PmCxDtAF9hOfU_F-AUwx5FIyZGcgZQj26HDlTKv_I0FORXGleG7KrPXkw0vecz8T81N3RCSBtJRICvhDgHOEb69MRVwT4Ibr6TIZHzgmCEvi1szDLNUqB3HVETYbjDL7vZVdP9g8JMXiiHMAAIB2jYBB9/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Aljabar & Perbandingan — Defantri SD Matematika Model A No. 4', 'Berdasarkan ilustrasi tersebut, Tentukan Benar atau Salah untuk setiap pernyataan berikut?', 'Berdasarkan ilustrasi tersebut, Tentukan Benar atau Salah untuk setiap pernyataan berikut?',
    '["Skala peta pada gambar adalah $1 : 1.500.000$", "Jarak Yogyakarta – Boyolali adalah $69\\ \\text{km}$", "Skala peta pada gambar tersebut $1 : 150.000$", "Skala yang digunakan Sultan adalah $1 : 3.000.000$", "Skala yang digunakan Sultan adalah $1 : 300.000$"]'::jsonb, '[true, true, false, false, false]'::jsonb, '{"opsi": ["Skala peta pada gambar adalah $1 : 1.500.000$", "Jarak Yogyakarta – Boyolali adalah $69\\ \\text{km}$", "Skala peta pada gambar tersebut $1 : 150.000$", "Skala yang digunakan Sultan adalah $1 : 3.000.000$", "Skala yang digunakan Sultan adalah $1 : 300.000$"], "kunci": [true, true, false, false, false]}'::jsonb,
    'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Benar; Pernyataan 3: Salah; Pernyataan 4: Salah; Pernyataan 5: Salah. Pembahasan: Dari informasi yang diberikan pada soal, jarak Yogyakarta – Boyolali $4,6\ \text{cm}$ dan Boyolali – Semarang $4,4\ \text{cm}$ sehingga jarak Yogyakarta – Semarang adalah $9\ \text{cm}$. Speedometer pada mobil Pak Arsyad menunjukkan ada penambahan $135\ \text{km}$ sehingga untuk $1\ \text{cm}$ sama dengan $135\ \text{km} \div 9 = 15\ \text{km}$. Kita peroleh skala pada peta $1\ \text{cm} : 15\ \text{km}$ atau $1:1.500.000$. Skala peta pada gambar adalah $1 : 1.500.000$✅ Benar Jarak Yogyakarta – Boyolali adalah $69\ \text{km}$✅ Benar $4,6 \times 15\ \text{km}=69\ \text{km}$ Skala peta pada gambar tersebut $1 : 150.000$❌ Salah Skala yang diguna',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan ilustrasi tersebut, Tentukan Benar atau Salah untuk setiap pernyataan berikut?'))
      AND COALESCE(qb.options_json::text, '') = '["Skala peta pada gambar adalah $1 : 1.500.000$", "Jarak Yogyakarta – Boyolali adalah $69\\ \\text{km}$", "Skala peta pada gambar tersebut $1 : 150.000$", "Skala yang digunakan Sultan adalah $1 : 3.000.000$", "Skala yang digunakan Sultan adalah $1 : 300.000$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Bilangan — Defantri SD Matematika Model A No. 5', 'Hasil dari $\frac{5}{4} +1,28 \div 40\%= \cdots$', 'Hasil dari $\frac{5}{4} +1,28 \div 40\%= \cdots$',
    '["$1,76$", "$3,83$", "$4,45$", "$5,54$"]'::jsonb, '2'::jsonb, '{"opsi": ["$1,76$", "$3,83$", "$4,45$", "$5,54$"], "kunci": 2}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (C) $4,45$. Pembahasan: Untuk menyelesaikan soal pecahan di atas kita kerjakan dengan memperhatikan urutan perhitungan yang berlaku yaitu: tanda kurung, pangkat (eksponen), perkalian dan pembagian (dari kiri ke kanan), lalu penjumlahan dan pengurangan (dari kiri ke kanan). Urutan perhitungan ini secara umum sering disebut "PEMDAS", tetapi masih sebutan atau singkatan ini diambil dari Bahasa Inggris yaitu Parentheses (kurung), Exponents (pangkat), Multiplication and Division (perkalian dan pembagian), serta Addition and Subtraction (penjumlahan dan pengurangan). Dari informasi pada soal, pecahan yang pertama kita sederhanakan adalah $120\%$, pembahasannya dapat kita ',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Hasil dari $\frac{5}{4} +1,28 \div 40\%= \cdots$'))
      AND COALESCE(qb.options_json::text, '') = '["$1,76$", "$3,83$", "$4,45$", "$5,54$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Bilangan — Defantri SD Matematika Model A No. 6', 'Sebuah truk memuat beras sebanyak $80$ karung. Setiap karung beras berisi $\frac{3}{4}$ kuintal. Beras tersebut akan disetorkan ke tiga distributor. Distributor pertama menerima $40\%$, sisanya disetorkan ke distributor kedua dan ketiga sama banyak. Banyak beras yang diterima oleh distributor kedua adalah....', 'Sebuah truk memuat beras sebanyak $80$ karung. Setiap karung beras berisi $\frac{3}{4}$ kuintal. Beras tersebut akan disetorkan ke tiga distributor. Distributor pertama menerima $40\%$, sisanya disetorkan ke distributor kedua dan ketiga sama banyak. Banyak beras yang diterima oleh distributor kedua adalah....',
    '["$18\\ \\text{kuintal}$", "$20\\ \\text{kuintal}$", "$24\\ \\text{kuintal}$", "$36\\ \\text{kuintal}$"]'::jsonb, '0'::jsonb, '{"opsi": ["$18\\ \\text{kuintal}$", "$20\\ \\text{kuintal}$", "$24\\ \\text{kuintal}$", "$36\\ \\text{kuintal}$"], "kunci": 0}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (A) $18\ \text{kuintal}$. Pembahasan: Dari informasi pada soal, untuk mengerjakan soal ini setidaknya kita harus sudah bisa operasi dasar pecahan . Mauatan Total truk adalah $80$ karung dan distributor pertama menerima $40\%$ $ \begin{align} D_{1}& = \frac{40}{100} \times 80\ \text{karung} \\ & = 32\ \text{karung} \end{align}$ Distributor kedua dan ketiga sama banyak, yaitu $30\%$ $ \begin{align} D_{2}& = \frac{30}{100} \times 80\ \text{karung} \\ & = 24\ \text{karung} \\ & = 24 \times \frac{3}{4}\ \text{kuintal} \\ & = 18\ \text{kuintal} \end{align}$ $\therefore$ Pilihan yang sesuai adalah $(A)$ $18\ \text{kuintal}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Sebuah truk memuat beras sebanyak $80$ karung. Setiap karung beras berisi $\frac{3}{4}$ kuintal. Beras tersebut akan disetorkan ke tiga distributor. Distributor pertama menerima $40\%$, sisanya disetorkan ke distributor kedua dan ketiga sama banyak. Banyak beras yang diterima oleh distributor kedua adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$18\\ \\text{kuintal}$", "$20\\ \\text{kuintal}$", "$24\\ \\text{kuintal}$", "$36\\ \\text{kuintal}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Bilangan — Defantri SD Matematika Model A No. 7', 'Hasil dari $100.000 – 8.484 \div 42 \times 11 = \cdots $', 'Hasil dari $100.000 – 8.484 \div 42 \times 11 = \cdots $',
    '["$99.758$", "$99.242$", "$98.222$", "$97.778$"]'::jsonb, '3'::jsonb, '{"opsi": ["$99.758$", "$99.242$", "$98.222$", "$97.778$"], "kunci": 3}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (D) $97.778$. Pembahasan: Untuk menyelesaikan soal pecahan di atas kita kerjakan dengan memperhatikan urutan perhitungan yang berlaku yaitu: tanda kurung, pangkat (eksponen), perkalian dan pembagian (dari kiri ke kanan), lalu penjumlahan dan pengurangan (dari kiri ke kanan). Urutan perhitungan ini secara umum sering disebut "PEMDAS", tetapi masih sebutan atau singkatan ini diambil dari Bahasa Inggris yaitu Parentheses (kurung), Exponents (pangkat), Multiplication and Division (perkalian dan pembagian), serta Addition and Subtraction (penjumlahan dan pengurangan). Dari informasi pada soal, pembahasannya dapat kita kerjakan seperti berikut ini: $ \begin{align} & 100.000',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Hasil dari $100.000 – 8.484 \div 42 \times 11 = \cdots $'))
      AND COALESCE(qb.options_json::text, '') = '["$99.758$", "$99.242$", "$98.222$", "$97.778$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model A • No. 8", "body": "Pemerintah Kota Yogyakarta memberikan bantuan berupa bibit ikan nila kepada tiga kelompok budi daya ikan. Kelompok Mina Sejahtera mendapat bantuan $18.785$ ekor, kelompok Mina Mulia menerima $7.962$ ekor lebih banyak dari kelompok Mina Sejahtera. Sedangkan kelompok Mina Makmur menerima $6.098$ ekor kurang dari kelompok Mina Mulia."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 8", "body": "Pemerintah Kota Yogyakarta memberikan bantuan berupa bibit ikan nila kepada tiga kelompok budi daya ikan. Kelompok Mina Sejahtera mendapat bantuan $18.785$ ekor, kelompok Mina Mulia menerima $7.962$ ekor lebih banyak dari kelompok Mina Sejahtera. Sedangkan kelompok Mina Makmur menerima $6.098$ ekor kurang dari kelompok Mina Mulia."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 8", "body": "Pemerintah Kota Yogyakarta memberikan bantuan berupa bibit ikan nila kepada tiga kelompok budi daya ikan. Kelompok Mina Sejahtera mendapat bantuan $18.785$ ekor, kelompok Mina Mulia menerima $7.962$ ekor lebih banyak dari kelompok Mina Sejahtera. Sedangkan kelompok Mina Makmur menerima $6.098$ ekor kurang dari kelompok Mina Mulia."}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 8', 'Banyak bibit ikan yang diberikan Pemerintah Kota Yogyakarta kepada tiga kelompok budi daya ikan tersebut ada .... ekor.', 'Banyak bibit ikan yang diberikan Pemerintah Kota Yogyakarta kepada tiga kelompok budi daya ikan tersebut ada .... ekor.',
    '["$32.845$", "$51.630$", "$66.181$", "$69.181$"]'::jsonb, '2'::jsonb, '{"opsi": ["$32.845$", "$51.630$", "$66.181$", "$69.181$"], "kunci": 2}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (C) $66.181$. Pembahasan: Dari informasi pada soal, pembahasannya dapat kita kerjakan seperti berikut ini: Kelompok Mina Sejahtera mendapat $18.785$ ekor Kelompok Mina Mulia mendapat $7.962$ ekor lebih banyak dari kelompok Mina Sejahtera, sehingga mereka mendapatkan $7.962+18.785$ yaitu $26.747$ Kelompok Mina Makmur menerima $6.098$ ekor kurang dari kelompok Mina Mulia, sehingga mereka mendapatkan $26.747-6.098$ yaitu $20.649$ Banyak bibit ikan yang diberikan Pemerintah adalah: $ \begin{align} 18.785 & \\ 26.747 & \\ 20.649 &\ (+) \\ \hline 66.181 & \end{align}$ $\therefore$ Pilihan yang sesuai adalah $(C)\ 66.181$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Banyak bibit ikan yang diberikan Pemerintah Kota Yogyakarta kepada tiga kelompok budi daya ikan tersebut ada .... ekor.'))
      AND COALESCE(qb.options_json::text, '') = '["$32.845$", "$51.630$", "$66.181$", "$69.181$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 9", "body": "Gendis belanja peralatan rumah sakit di Toko Pintar. Gendis membeli $6$ pak buku tulis, $5$ pcs pensil, dan $8$ pcs bolpoin. Ia membayar dengan uang tiga lembar $\\text{Rp}100.000,00$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgo5z01R5PZ2HHY9RhShEc4JlJxcht7lEhs2W-8u0CpCgIQU4mcZ5yZbE6szRCl9OVeb2_ZH3iwCqvqNbmu1byQ6NZ8pdZnYqK-Yow31Yc6yFF1NVpQxLKDhKJEaWs3ZsD4csSM9jzu7hU_OVd6ivZtn3BfcQL0do9qMYbisOw8cUijrXaCBxKI4od1iS2B/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 9", "body": "Gendis belanja peralatan rumah sakit di Toko Pintar. Gendis membeli $6$ pak buku tulis, $5$ pcs pensil, dan $8$ pcs bolpoin. Ia membayar dengan uang tiga lembar $\\text{Rp}100.000,00$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgo5z01R5PZ2HHY9RhShEc4JlJxcht7lEhs2W-8u0CpCgIQU4mcZ5yZbE6szRCl9OVeb2_ZH3iwCqvqNbmu1byQ6NZ8pdZnYqK-Yow31Yc6yFF1NVpQxLKDhKJEaWs3ZsD4csSM9jzu7hU_OVd6ivZtn3BfcQL0do9qMYbisOw8cUijrXaCBxKI4od1iS2B/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 9", "body": "Gendis belanja peralatan rumah sakit di Toko Pintar. Gendis membeli $6$ pak buku tulis, $5$ pcs pensil, dan $8$ pcs bolpoin. Ia membayar dengan uang tiga lembar $\\text{Rp}100.000,00$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgo5z01R5PZ2HHY9RhShEc4JlJxcht7lEhs2W-8u0CpCgIQU4mcZ5yZbE6szRCl9OVeb2_ZH3iwCqvqNbmu1byQ6NZ8pdZnYqK-Yow31Yc6yFF1NVpQxLKDhKJEaWs3ZsD4csSM9jzu7hU_OVd6ivZtn3BfcQL0do9qMYbisOw8cUijrXaCBxKI4od1iS2B/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model A No. 9', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .',
    '["Uang yang dibayarkan Gendis kurang $\\text{Rp}7.500,00$.", "Uang kembalian yang diterima Gendis adalah $\\text{Rp}7.500,00$.", "Harga yang harus dibayar Gendis adalah $\\text{Rp}307.500,00$.", "Harga yang harus dibayar Gendis adalah $\\text{Rp}292.500,00$."]'::jsonb, '[false, true, false, true]'::jsonb, '{"opsi": ["Uang yang dibayarkan Gendis kurang $\\text{Rp}7.500,00$.", "Uang kembalian yang diterima Gendis adalah $\\text{Rp}7.500,00$.", "Harga yang harus dibayar Gendis adalah $\\text{Rp}307.500,00$.", "Harga yang harus dibayar Gendis adalah $\\text{Rp}292.500,00$."], "kunci": [false, true, false, true]}'::jsonb,
    'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Salah; Pernyataan 4: Benar. Pembahasan: Dari informasi pada soal, pembahasannya dapat kita kerjakan seperti berikut ini: Gendis membeli $6$ pak buku tulis, harganya adalah $6 \times \text{Rp}45.000,00$ yaitu $\text{Rp}270.000,00$. Gendis membeli $5$ pcs pensil, harganya adalah $5 \times \text{Rp}3.500,00$ yaitu $\text{Rp}17.500,00$. Gendis membeli $8$ pcs bolpoin, harganya adalah $8 \times \text{Rp}2.500,00$ yaitu $\text{Rp}20.000,00$. Total belanjan Gendis adalah: $ \begin{align} 270.000 & \\ 17.500 & \\ 20.000 &\ (+) \\ \hline 307.500 & \end{align}$ Gendis mendapat potongan $\text{Rp}15.000,00$, sehingga total yang dibayar adalah: $ \begin{align} 307.500 & \\ 15.000 &\ (-) \\ \hl',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .'))
      AND COALESCE(qb.options_json::text, '') = '["Uang yang dibayarkan Gendis kurang $\\text{Rp}7.500,00$.", "Uang kembalian yang diterima Gendis adalah $\\text{Rp}7.500,00$.", "Harga yang harus dibayar Gendis adalah $\\text{Rp}307.500,00$.", "Harga yang harus dibayar Gendis adalah $\\text{Rp}292.500,00$."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 10", "body": "Nugi memiliki kotak kayu berbentuk kubus dan digunakannya untuk menyimpan rubik, kotak tersebut memiliki ketebalan dan panjang sisi seperti gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgHSuxXU-BoWBhK7bp7YRmi7kBlsBWU25I4CNQ6e8Ibt5M_20mEwXuvh0ioUTuIKIjnQqxytYt00kaqu17hxjwwkaNtG54vYGp31g_lHGE7BtvMSZ5swmIFl0gpkiN07Nirgd9Xm_m-bsxGGCXbhTOtUUtY7bCpvpLxq4UNs2JZUgbsc5ly5Xer4e1nDCtr/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 10", "body": "Nugi memiliki kotak kayu berbentuk kubus dan digunakannya untuk menyimpan rubik, kotak tersebut memiliki ketebalan dan panjang sisi seperti gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgHSuxXU-BoWBhK7bp7YRmi7kBlsBWU25I4CNQ6e8Ibt5M_20mEwXuvh0ioUTuIKIjnQqxytYt00kaqu17hxjwwkaNtG54vYGp31g_lHGE7BtvMSZ5swmIFl0gpkiN07Nirgd9Xm_m-bsxGGCXbhTOtUUtY7bCpvpLxq4UNs2JZUgbsc5ly5Xer4e1nDCtr/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 10", "body": "Nugi memiliki kotak kayu berbentuk kubus dan digunakannya untuk menyimpan rubik, kotak tersebut memiliki ketebalan dan panjang sisi seperti gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgHSuxXU-BoWBhK7bp7YRmi7kBlsBWU25I4CNQ6e8Ibt5M_20mEwXuvh0ioUTuIKIjnQqxytYt00kaqu17hxjwwkaNtG54vYGp31g_lHGE7BtvMSZ5swmIFl0gpkiN07Nirgd9Xm_m-bsxGGCXbhTOtUUtY7bCpvpLxq4UNs2JZUgbsc5ly5Xer4e1nDCtr/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 10', 'Berdasarkan ilustrasi tersebut, tentukan Benar atau Salah untuk setiap pernyataan berikut?', 'Berdasarkan ilustrasi tersebut, tentukan Benar atau Salah untuk setiap pernyataan berikut?',
    '["Luas sisi bagian dalam kotak kayu tersebut $4.056\\ \\text{cm}^{2}$", "Luas alas sisi bagian luar kotak kayu tersebut $676\\ \\text{cm}^{2}$", "Volume kotak tersebut adalah $13.824\\ \\text{cm}^{2}$", "Volume rubik adalah $27\\ \\text{cm}^{3}$"]'::jsonb, '[false, true, false, true]'::jsonb, '{"opsi": ["Luas sisi bagian dalam kotak kayu tersebut $4.056\\ \\text{cm}^{2}$", "Luas alas sisi bagian luar kotak kayu tersebut $676\\ \\text{cm}^{2}$", "Volume kotak tersebut adalah $13.824\\ \\text{cm}^{2}$", "Volume rubik adalah $27\\ \\text{cm}^{3}$"], "kunci": [false, true, false, true]}'::jsonb,
    'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Salah; Pernyataan 4: Benar. Pembahasan: Dari informasi pada soal, dengan menggunakan beberapa aturan pada bangun datar atau bangun ruang pembahasannya dapat kita kerjakan seperti berikut ini: Luas sisi bagian dalam kotak kayu tersebut $4.056\ \text{cm}^{2}$❌ Salah Kotak terbuat dari kayu yang tebalnya $1\ \text{cm}$, dengan ukuran persegi bagian luar adalah $26 \times 26$ sehingga persegi bagian dalam yaitu alas kotak ukurannya $24 \times 24$ dan dindingnya ada empat ukurannya $24 \times 25$. Luas sisi bagian dalam kotak kayu adalah: $ \begin{align} & 24 \times 24 + 4 \times \left( 24 \times 25 \right) \\ & = 576 + 4 \times 600 \\ & = 576 + 2.400 \\ & = 2.976 \end{align}$ Luas alas',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan ilustrasi tersebut, tentukan Benar atau Salah untuk setiap pernyataan berikut?'))
      AND COALESCE(qb.options_json::text, '') = '["Luas sisi bagian dalam kotak kayu tersebut $4.056\\ \\text{cm}^{2}$", "Luas alas sisi bagian luar kotak kayu tersebut $676\\ \\text{cm}^{2}$", "Volume kotak tersebut adalah $13.824\\ \\text{cm}^{2}$", "Volume rubik adalah $27\\ \\text{cm}^{3}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 11", "body": "Perhatikan resep kue berikut!\n\nUntuk membuat kue So Happy tersebut Ustadzah Fera menghabiskan $2\\frac{1}{4}\\ \\text{kg}$ selai nanas. Persediaan bahan yang dimiliki Ustadzah Fera adalah tepung terigu $0,5\\ \\text{kg}$ dan gula pasir $2,5\\ \\text{kg}$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhWYC4dXkatg67Q4UbGjLNnDE1WtYYWCbGtGCsVRAUcOEfCu0K4WWdRJKpGY3IZ9nGhfpllxExqBImtqkNXtkYAEfrG_g7guzkg3m-hxuZljg_m8SocW9Dlidj62maFke2Mhw7pxO3bydv29l7dqtMa66yuSQ-uqcxqKMTq5prnTA2aWTVK8ZdcLvhELv1F/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 11", "body": "Perhatikan resep kue berikut!\n\nUntuk membuat kue So Happy tersebut Ustadzah Fera menghabiskan $2\\frac{1}{4}\\ \\text{kg}$ selai nanas. Persediaan bahan yang dimiliki Ustadzah Fera adalah tepung terigu $0,5\\ \\text{kg}$ dan gula pasir $2,5\\ \\text{kg}$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhWYC4dXkatg67Q4UbGjLNnDE1WtYYWCbGtGCsVRAUcOEfCu0K4WWdRJKpGY3IZ9nGhfpllxExqBImtqkNXtkYAEfrG_g7guzkg3m-hxuZljg_m8SocW9Dlidj62maFke2Mhw7pxO3bydv29l7dqtMa66yuSQ-uqcxqKMTq5prnTA2aWTVK8ZdcLvhELv1F/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 11", "body": "Perhatikan resep kue berikut!\n\nUntuk membuat kue So Happy tersebut Ustadzah Fera menghabiskan $2\\frac{1}{4}\\ \\text{kg}$ selai nanas. Persediaan bahan yang dimiliki Ustadzah Fera adalah tepung terigu $0,5\\ \\text{kg}$ dan gula pasir $2,5\\ \\text{kg}$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhWYC4dXkatg67Q4UbGjLNnDE1WtYYWCbGtGCsVRAUcOEfCu0K4WWdRJKpGY3IZ9nGhfpllxExqBImtqkNXtkYAEfrG_g7guzkg3m-hxuZljg_m8SocW9Dlidj62maFke2Mhw7pxO3bydv29l7dqtMa66yuSQ-uqcxqKMTq5prnTA2aWTVK8ZdcLvhELv1F/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 11', 'Pernyataan berikut yang sesuai dengan ilustrasi adalah....', 'Pernyataan berikut yang sesuai dengan ilustrasi adalah....',
    '["Tepung terigu yang harus dibeli Ustadzah Fera ada $0,07\\ \\text{kg}$", "Banyak mentega yang dibutuhkan ada $1\\frac{7}{8}\\ \\text{kg}$ dan keju Cheddar $1\\frac{1}{6}\\ \\text{kg}$", "Selisih selai nanas dan gula pasir yang digunakan\nadalah $1,5\\ \\text{kg}$", "Jumlah mentega dan gula pasir yang digunakan pada setiap resep adalah $558\\ \\text{kg}$"]'::jsonb, '2'::jsonb, '{"opsi": ["Tepung terigu yang harus dibeli Ustadzah Fera ada $0,07\\ \\text{kg}$", "Banyak mentega yang dibutuhkan ada $1\\frac{7}{8}\\ \\text{kg}$ dan keju Cheddar $1\\frac{1}{6}\\ \\text{kg}$", "Selisih selai nanas dan gula pasir yang digunakan\nadalah $1,5\\ \\text{kg}$", "Jumlah mentega dan gula pasir yang digunakan pada setiap resep adalah $558\\ \\text{kg}$"], "kunci": 2}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (C) Selisih selai nanas dan gula pasir yang digunakan
adalah $1,5\ \text{kg}$. Pembahasan: Berdasarkan informasi pada gambar untuk membuat kue So Happy kita peroleh: Tepung terigu: $\frac{2}{5}\ \text{kg}$ Selai Nanas: $0,75\ \text{kg}$ Mentega: $\frac{5}{8}\ \text{kg}$ Keju Cheddar: $\frac{2}{5}\ \text{kg}$ Gula Pasir: $1\frac{1}{4}\ \text{kg}$ Jika ingin membuat kue So Happy lebih banyak dengan menambah bahan-bahan di atas, dengan perbandingan penambahan yang sama untuk bahan yang lainnya. Jika Ustadzah Fera menghabiskan $2\frac{1}{4}\ \text{kg}$ selai nanas, itu sama dengan $3 \times 0,75\ \text{kg}$. Bahan-bahan yang lainnya juga harus tiga kali bahan semula. Tepung terigu: $3 \times \frac{2}{5}= \frac{6}{5}=1,2\ \text{kg}$ Sel',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pernyataan berikut yang sesuai dengan ilustrasi adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["Tepung terigu yang harus dibeli Ustadzah Fera ada $0,07\\ \\text{kg}$", "Banyak mentega yang dibutuhkan ada $1\\frac{7}{8}\\ \\text{kg}$ dan keju Cheddar $1\\frac{1}{6}\\ \\text{kg}$", "Selisih selai nanas dan gula pasir yang digunakan\nadalah $1,5\\ \\text{kg}$", "Jumlah mentega dan gula pasir yang digunakan pada setiap resep adalah $558\\ \\text{kg}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model A • No. 12", "body": "SD IT Luqman Al Hakim mengadakan penggalangan donasi korban banjir. Hasil penggalangan dana tersebut dibelanjakan alat mandi, diantaranya $60$ botol shampoo, $84$ sabun batang, dan $48$ pasta gigi. Alat mandi tersebut dikemas ke dalam bingkisan. Setiap bingkisan berisi alat mandi dengan jumlah dan jenis yang sama.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 12", "body": "SD IT Luqman Al Hakim mengadakan penggalangan donasi korban banjir. Hasil penggalangan dana tersebut dibelanjakan alat mandi, diantaranya $60$ botol shampoo, $84$ sabun batang, dan $48$ pasta gigi. Alat mandi tersebut dikemas ke dalam bingkisan. Setiap bingkisan berisi alat mandi dengan jumlah dan jenis yang sama.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 12", "body": "SD IT Luqman Al Hakim mengadakan penggalangan donasi korban banjir. Hasil penggalangan dana tersebut dibelanjakan alat mandi, diantaranya $60$ botol shampoo, $84$ sabun batang, dan $48$ pasta gigi. Alat mandi tersebut dikemas ke dalam bingkisan. Setiap bingkisan berisi alat mandi dengan jumlah dan jenis yang sama.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model A No. 12', 'Tentukan Benar atau Salah untuk setiap pernyataan berikut.', 'Tentukan Benar atau Salah untuk setiap pernyataan berikut.',
    '["Terdapat $12$ korban banjir yang menerima pemberian donasi.", "Setiap bingkisan terdapat $7$ sabun batang.", "Banyak pasta gigi dalam setiap bingkisan lebih banyak daripada sampo."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Terdapat $12$ korban banjir yang menerima pemberian donasi.", "Setiap bingkisan terdapat $7$ sabun batang.", "Banyak pasta gigi dalam setiap bingkisan lebih banyak daripada sampo."], "kunci": [true, true, false]}'::jsonb,
    'Gunakan FPB jika soal membagi benda sama banyak ke beberapa wadah, atau KPK jika mencari waktu pertemuan/kejadian berulang bersamaan.', 'Gunakan FPB jika soal membagi benda sama banyak ke beberapa wadah, atau KPK jika mencari waktu pertemuan/kejadian berulang bersamaan.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Benar; Pernyataan 3: Salah. Pembahasan: Dari informasi pada soal, kita akan membagi tiga jenis barang menjadi bebrapa bagian dimana banyak barang sama pada tiap bagian. Untuk menyeleaikan soal ini kita coba gunakan KPK, pembahasannya dapat kita kerjakan seperti berikut ini: Shampoo: $60= 2^{2} \times 3 \times 5$ Sabun batang: $84= 2^{2} \times 3 \times 7$ Pasta gigi: $48= 2^{2} \times 3 \times 4$ Dari hasil di atas KPK ketiga bilangan itu adalah $2^{2} \times 3$, sehingga kita bisa membagi ketiga jenis bahan mandi tersebut menjadi $12$ bungkus agar isi setiap bungkusan sama banyak yaitu $5$ shampoo, $7$ sabun batang, dan $4$ pasta gigi. Kita analisa pilihan-pilihan yang diberikan p',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tentukan Benar atau Salah untuk setiap pernyataan berikut.'))
      AND COALESCE(qb.options_json::text, '') = '["Terdapat $12$ korban banjir yang menerima pemberian donasi.", "Setiap bingkisan terdapat $7$ sabun batang.", "Banyak pasta gigi dalam setiap bingkisan lebih banyak daripada sampo."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 13", "body": "Nabil, Abi, dan Zio mengikuti bimbingan music untuk anak-anak. Nabil mengambil bimbingan\n\npaket B, Ali paket A, dan Zio paket C. Jadwal bimbingan music terlihat pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjTc0DSoiX0oEi_ZGP6pc4qQ3lYNKCQ66FeOJomQLRmemQoNmX0cQqYJUe-oJ0YGWqryKzgwInUWv8Abfw7AldiJH_hZK9LtVv8owa70_cbjU0iORac9fJ8weVTnM3ziockV0Hb7pW1UzQTHGiq96mHQ7uBOdKhHFWt5_aW1uzYkIAJOxGngMfcdWVaZh89/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 13", "body": "Nabil, Abi, dan Zio mengikuti bimbingan music untuk anak-anak. Nabil mengambil bimbingan\n\npaket B, Ali paket A, dan Zio paket C. Jadwal bimbingan music terlihat pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjTc0DSoiX0oEi_ZGP6pc4qQ3lYNKCQ66FeOJomQLRmemQoNmX0cQqYJUe-oJ0YGWqryKzgwInUWv8Abfw7AldiJH_hZK9LtVv8owa70_cbjU0iORac9fJ8weVTnM3ziockV0Hb7pW1UzQTHGiq96mHQ7uBOdKhHFWt5_aW1uzYkIAJOxGngMfcdWVaZh89/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 13", "body": "Nabil, Abi, dan Zio mengikuti bimbingan music untuk anak-anak. Nabil mengambil bimbingan\n\npaket B, Ali paket A, dan Zio paket C. Jadwal bimbingan music terlihat pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjTc0DSoiX0oEi_ZGP6pc4qQ3lYNKCQ66FeOJomQLRmemQoNmX0cQqYJUe-oJ0YGWqryKzgwInUWv8Abfw7AldiJH_hZK9LtVv8owa70_cbjU0iORac9fJ8weVTnM3ziockV0Hb7pW1UzQTHGiq96mHQ7uBOdKhHFWt5_aW1uzYkIAJOxGngMfcdWVaZh89/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model A No. 13', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .',
    '["Nabil dan Zio masuk kursus bersama-sama untuk ketiga kalinya pada tanggal 30 Januari 2025.", "Nabil, Ali, dan Zio masuk kursus bersama-sama pertama kalinya pada tanggal 12 Januari 2025.", "Selama bulan Januari, Ali bimbingan musik lebih banyak daripada Zio.", "Pada tanggal 24 Januari 2025 Nabil, Ali, dan Zio bimbingan musik bersama-sama untuk ketiga kalinya."]'::jsonb, '[false, true, true, false]'::jsonb, '{"opsi": ["Nabil dan Zio masuk kursus bersama-sama untuk ketiga kalinya pada tanggal 30 Januari 2025.", "Nabil, Ali, dan Zio masuk kursus bersama-sama pertama kalinya pada tanggal 12 Januari 2025.", "Selama bulan Januari, Ali bimbingan musik lebih banyak daripada Zio.", "Pada tanggal 24 Januari 2025 Nabil, Ali, dan Zio bimbingan musik bersama-sama untuk ketiga kalinya."], "kunci": [false, true, true, false]}'::jsonb,
    'Lakukan perhitungan untuk setiap pernyataan secara terpisah, lalu cocokkan hasilnya dengan status Benar atau Salah.', 'Lakukan perhitungan untuk setiap pernyataan secara terpisah, lalu cocokkan hasilnya dengan status Benar atau Salah.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Benar; Pernyataan 4: Salah. Pembahasan: Dari informasi pada soal, kita peroleh beberapa kesimpulan: Ali paket A (setiap $4$ hari, mulai $8$ januari) Jadwal latihan $8$, $12$, $16$, $20$, $24$, $28$ januari dan seterusnya Nabil paket B (setiap $3$ hari, mulai $6$ januari) Jadwal latihan $6$, $9$, $12$, $15$, $18$, $21$, $24$ januari dan seterusnya Zio paket C (setiap $6$ hari, mulai $12$ januari) Jadwal latihan $12$, $18$, $24$, $30$ januari dan seterusnya Kita akan periksa kebenaran dari pernyataan yang diberikan Nabil dan Zio masuk kursus bersama-sama untuk ketiga kalinya pada tanggal 30 Januari 2025.❌ Salah mereka kursus bersama tanggal $12$, $18$, dan $24$ Januari Nabil, Ali, da',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .'))
      AND COALESCE(qb.options_json::text, '') = '["Nabil dan Zio masuk kursus bersama-sama untuk ketiga kalinya pada tanggal 30 Januari 2025.", "Nabil, Ali, dan Zio masuk kursus bersama-sama pertama kalinya pada tanggal 12 Januari 2025.", "Selama bulan Januari, Ali bimbingan musik lebih banyak daripada Zio.", "Pada tanggal 24 Januari 2025 Nabil, Ali, dan Zio bimbingan musik bersama-sama untuk ketiga kalinya."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model A • No. 14", "body": "Berikut adalah sifat-sifat bangun datar:\n(1) Memiliki sepasang sudut sama besar\n(2) Memiliki dua pasang sudut sama besar\n(3) Semua sudutnya sama besar\n(4) Diagonal-diagonalnya sama panjang dan perpotongannya tidak tegak lurus\n(5) Diagonal-diagonalnya tidak sama panjang dan perpotongannya tidak tegak lurus\n(6) Memiliki sepasang sisi sejajar tidak sama panjang"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 14", "body": "Berikut adalah sifat-sifat bangun datar:\n(1) Memiliki sepasang sudut sama besar\n(2) Memiliki dua pasang sudut sama besar\n(3) Semua sudutnya sama besar\n(4) Diagonal-diagonalnya sama panjang dan perpotongannya tidak tegak lurus\n(5) Diagonal-diagonalnya tidak sama panjang dan perpotongannya tidak tegak lurus\n(6) Memiliki sepasang sisi sejajar tidak sama panjang"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 14", "body": "Berikut adalah sifat-sifat bangun datar:\n(1) Memiliki sepasang sudut sama besar\n(2) Memiliki dua pasang sudut sama besar\n(3) Semua sudutnya sama besar\n(4) Diagonal-diagonalnya sama panjang dan perpotongannya tidak tegak lurus\n(5) Diagonal-diagonalnya tidak sama panjang dan perpotongannya tidak tegak lurus\n(6) Memiliki sepasang sisi sejajar tidak sama panjang"}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model A No. 14', 'Sifat-sifatnya trapezium sama kaki ditunjukkan oleh nomor....', 'Sifat-sifatnya trapezium sama kaki ditunjukkan oleh nomor....',
    '["(1), (3), dan (5)", "(1), (4), dan (6)", "(2), (4), dan (6)", "(2), (5), dan (6)"]'::jsonb, '2'::jsonb, '{"opsi": ["(1), (3), dan (5)", "(1), (4), dan (6)", "(2), (4), dan (6)", "(2), (5), dan (6)"], "kunci": 2}'::jsonb,
    'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Kunci: (C) (2), (4), dan (6). Pembahasan: Dari informasi pada soal, kita akan periksa pernyataan yang diberikan apakah merupakan sifat-sifatnya trapezium sama kaki. [IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh4HLG3o5_1amTEmeaI5l_QfrBe9uz0g_e2i3wiMmJUH0CDQAj6NF5f26Dn3UH2UMpDJFXBoU3C50xofVVFbLig5IlDzU_DnbR8sNj6UIvCdON_oiEAFFoopvS_r5yCGiKdrDvDuTsrOe6wZi4bSlWayGV2fc2ho0_722JdA5Orvmov2U-Bbb8SgTb0jPin/s1600/contoh-soal-tka-matematika-6-sd-mi+pembahasan-kunci-jawaban.jpg] Memiliki sepasang sudut sama besar ❌ Salah Memiliki dua pasang sudut sama besar ✅ Benar Semua sudutnya sama besar ❌ Salah Diagonal-diagonalnya sama panjang dan perpotongannya tidak tegak lurus ✅ Benar ',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Sifat-sifatnya trapezium sama kaki ditunjukkan oleh nomor....'))
      AND COALESCE(qb.options_json::text, '') = '["(1), (3), dan (5)", "(1), (4), dan (6)", "(2), (4), dan (6)", "(2), (5), dan (6)"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 15", "body": "Tono membuat mainan dadu dari kertas karton seperti gambar. Mata dadu yang saling berhadapan jumlahnya sama, yaitu $7$. Sebelumnya Tono membuat desain atau pola berupa jaring-jaring kubus.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgpbYyG1omMIMjuoAaRN3OZBgkLiag2QGoxoIXvbay6NYHjgPoBup6RXgB6LY6lK04ZAYVk2lhY0fq6tHIhdLkuvO707rJ47gnVBysK8DqmagRnRYJl2lkIXybwwviZx3BAlKRfjwLc3pXrah6WdOlnLe_-UsxHCtJDWMRKY3DAEmBtV375SkP9SzsE7aym/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 15", "body": "Tono membuat mainan dadu dari kertas karton seperti gambar. Mata dadu yang saling berhadapan jumlahnya sama, yaitu $7$. Sebelumnya Tono membuat desain atau pola berupa jaring-jaring kubus.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgpbYyG1omMIMjuoAaRN3OZBgkLiag2QGoxoIXvbay6NYHjgPoBup6RXgB6LY6lK04ZAYVk2lhY0fq6tHIhdLkuvO707rJ47gnVBysK8DqmagRnRYJl2lkIXybwwviZx3BAlKRfjwLc3pXrah6WdOlnLe_-UsxHCtJDWMRKY3DAEmBtV375SkP9SzsE7aym/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 15", "body": "Tono membuat mainan dadu dari kertas karton seperti gambar. Mata dadu yang saling berhadapan jumlahnya sama, yaitu $7$. Sebelumnya Tono membuat desain atau pola berupa jaring-jaring kubus.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgpbYyG1omMIMjuoAaRN3OZBgkLiag2QGoxoIXvbay6NYHjgPoBup6RXgB6LY6lK04ZAYVk2lhY0fq6tHIhdLkuvO707rJ47gnVBysK8DqmagRnRYJl2lkIXybwwviZx3BAlKRfjwLc3pXrah6WdOlnLe_-UsxHCtJDWMRKY3DAEmBtV375SkP9SzsE7aym/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 15', 'Pola yang dibuat Tono adalah...', 'Pola yang dibuat Tono adalah...',
    '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhggbMbo4ZpXrtRTdaEtvAHZTzNw-FETz0IM92GUL0XD8EFGQaoSNvH-2EPCA_WtY7pEWDdk4VBYObLtMRjd5aVALMi3eXKpsvwq5UiOZwUsxgdhR3PwL2CcOyN77FvMRyzE32Su-b7jnaaKPP4Q5WsLEnkzQuIGVjpdYpfHrRRAbKFdwTaYIpztSyKF1Sd/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgyKsuyzjZjbfxnP5C7Re2HTPpwiHRma9N5isBdhD8x3EWI1_yR0ZrpxMsm_gDTSeWPzyydeYI6mNyHd9OP4-4YszXMOBR93t-2LeiYQUTYQ81EcoCFaJ9QcV81KgI3ZG8OgXPMh7k_mTJS3EcDa_NO-uOhUiCwp0i0VCAw9TQycBExHUF34VW3oVSIbtpc/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhf-M5XzSdW9Djz9EFcQIpbib53hx4govdUhKsx7fPDYQ78cE2MTjO2OycwbnzgWMwiBiADaTfDl3_ds_5CSai5-Vf3sjZdkEW4G5m4s8EGzpLaJpzxbDbU4MiP7-_JxUmxgDO7JKsSblcYa28m1HMEOo6BMLJnQ-ipQJLX5DPfOsl8W4aoudMMqtMrkFHg/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh_PXYlq9cpLp0haYsMUWIlywgF_AVMqzAOG_703bTuQ520eTFcBs9IBf4rAb0q0eH3teEf-tlG1t5O-CalOR_XQFKvXblBr-nS9HLNyRA-VNcrSOqbPEAH0cRk85f3H9QFJP-KTTDr0HMFnjwWls0sDLOx7bLH7i3t-_t1TA5N8yTZ9VSZKTP7IpioG7OD/s1600/pembahasan-soal-tka-sd-matematika.jpg]"]'::jsonb, '1'::jsonb, '{"opsi": ["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhggbMbo4ZpXrtRTdaEtvAHZTzNw-FETz0IM92GUL0XD8EFGQaoSNvH-2EPCA_WtY7pEWDdk4VBYObLtMRjd5aVALMi3eXKpsvwq5UiOZwUsxgdhR3PwL2CcOyN77FvMRyzE32Su-b7jnaaKPP4Q5WsLEnkzQuIGVjpdYpfHrRRAbKFdwTaYIpztSyKF1Sd/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgyKsuyzjZjbfxnP5C7Re2HTPpwiHRma9N5isBdhD8x3EWI1_yR0ZrpxMsm_gDTSeWPzyydeYI6mNyHd9OP4-4YszXMOBR93t-2LeiYQUTYQ81EcoCFaJ9QcV81KgI3ZG8OgXPMh7k_mTJS3EcDa_NO-uOhUiCwp0i0VCAw9TQycBExHUF34VW3oVSIbtpc/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhf-M5XzSdW9Djz9EFcQIpbib53hx4govdUhKsx7fPDYQ78cE2MTjO2OycwbnzgWMwiBiADaTfDl3_ds_5CSai5-Vf3sjZdkEW4G5m4s8EGzpLaJpzxbDbU4MiP7-_JxUmxgDO7JKsSblcYa28m1HMEOo6BMLJnQ-ipQJLX5DPfOsl8W4aoudMMqtMrkFHg/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh_PXYlq9cpLp0haYsMUWIlywgF_AVMqzAOG_703bTuQ520eTFcBs9IBf4rAb0q0eH3teEf-tlG1t5O-CalOR_XQFKvXblBr-nS9HLNyRA-VNcrSOqbPEAH0cRk85f3H9QFJP-KTTDr0HMFnjwWls0sDLOx7bLH7i3t-_t1TA5N8yTZ9VSZKTP7IpioG7OD/s1600/pembahasan-soal-tka-sd-matematika.jpg]"], "kunci": 1}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (B) [Gambar]. Pembahasan: Dari informasi pada soal, Tono membuat mainan dadu dari kertas karton seperti gambar. Aturan dalam sebuah dadu adalah jumlah dua sisi yang berlawanan adalah $7$. Untuk memeriksa jaring-jaring kubus dengan bentuk yang diberikan, bisa kita lihat dari jumlah dua kotak yang diantaranya ada satu kotak harus $7$. (A): $1+5=6$, $2+6=8$ dan $3+4=7$ ❌ Salah (B): $1+6=7$, $2+5=7$ dan $3+4=7$ ✅ Benar (C): $2+6=8$, $4+5=9$ dan $3+1=4$ ❌ Salah (D): $3+5=8$, $2+4=6$ dan $1+6=7$ ❌ Salah $\therefore$ Pilihan yang sesuai adalah $(B)$ [IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgyKsuyzjZjbfxnP5C7Re2HTPpwiHRma9N5isBdhD8x3EWI1_yR0ZrpxMsm_gDTS',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pola yang dibuat Tono adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhggbMbo4ZpXrtRTdaEtvAHZTzNw-FETz0IM92GUL0XD8EFGQaoSNvH-2EPCA_WtY7pEWDdk4VBYObLtMRjd5aVALMi3eXKpsvwq5UiOZwUsxgdhR3PwL2CcOyN77FvMRyzE32Su-b7jnaaKPP4Q5WsLEnkzQuIGVjpdYpfHrRRAbKFdwTaYIpztSyKF1Sd/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgyKsuyzjZjbfxnP5C7Re2HTPpwiHRma9N5isBdhD8x3EWI1_yR0ZrpxMsm_gDTSeWPzyydeYI6mNyHd9OP4-4YszXMOBR93t-2LeiYQUTYQ81EcoCFaJ9QcV81KgI3ZG8OgXPMh7k_mTJS3EcDa_NO-uOhUiCwp0i0VCAw9TQycBExHUF34VW3oVSIbtpc/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhf-M5XzSdW9Djz9EFcQIpbib53hx4govdUhKsx7fPDYQ78cE2MTjO2OycwbnzgWMwiBiADaTfDl3_ds_5CSai5-Vf3sjZdkEW4G5m4s8EGzpLaJpzxbDbU4MiP7-_JxUmxgDO7JKsSblcYa28m1HMEOo6BMLJnQ-ipQJLX5DPfOsl8W4aoudMMqtMrkFHg/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh_PXYlq9cpLp0haYsMUWIlywgF_AVMqzAOG_703bTuQ520eTFcBs9IBf4rAb0q0eH3teEf-tlG1t5O-CalOR_XQFKvXblBr-nS9HLNyRA-VNcrSOqbPEAH0cRk85f3H9QFJP-KTTDr0HMFnjwWls0sDLOx7bLH7i3t-_t1TA5N8yTZ9VSZKTP7IpioG7OD/s1600/pembahasan-soal-tka-sd-matematika.jpg]"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 16", "body": "Hafuza menyusun puzzle tiga dimensi berupa kubus warna-warni dengan susunan seperti pada gambar. Selanjutnya Hafuza menggambar puzzle yang terbentuk tampak dari atas, depan, dan samping.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEioVABbQrD1N1upOfwPYb-MM6ZZmIghUlLcX0CTbimv21i4g6A4IO7ye_6ASK1Vi5uLNlM_uwrlSGnfHuuVGb8DobTTY8vPIk6XoPVUklZq4Gc61LgngZcaxv1tvEX8bOlODEXkDHEZYHiOlqjiA5JJZlnbY7hRpv0M5lvKGF1fq7GAWmmRy-KW5ytPdgz8/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 16", "body": "Hafuza menyusun puzzle tiga dimensi berupa kubus warna-warni dengan susunan seperti pada gambar. Selanjutnya Hafuza menggambar puzzle yang terbentuk tampak dari atas, depan, dan samping.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEioVABbQrD1N1upOfwPYb-MM6ZZmIghUlLcX0CTbimv21i4g6A4IO7ye_6ASK1Vi5uLNlM_uwrlSGnfHuuVGb8DobTTY8vPIk6XoPVUklZq4Gc61LgngZcaxv1tvEX8bOlODEXkDHEZYHiOlqjiA5JJZlnbY7hRpv0M5lvKGF1fq7GAWmmRy-KW5ytPdgz8/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 16", "body": "Hafuza menyusun puzzle tiga dimensi berupa kubus warna-warni dengan susunan seperti pada gambar. Selanjutnya Hafuza menggambar puzzle yang terbentuk tampak dari atas, depan, dan samping.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEioVABbQrD1N1upOfwPYb-MM6ZZmIghUlLcX0CTbimv21i4g6A4IO7ye_6ASK1Vi5uLNlM_uwrlSGnfHuuVGb8DobTTY8vPIk6XoPVUklZq4Gc61LgngZcaxv1tvEX8bOlODEXkDHEZYHiOlqjiA5JJZlnbY7hRpv0M5lvKGF1fq7GAWmmRy-KW5ytPdgz8/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 16', 'Gambar yang benar ditunjukkan oleh nomor...', 'Gambar yang benar ditunjukkan oleh nomor...',
    '["I, II, dan III", "I, III, dan IV", "I dan II saja", "II dan III saja"]'::jsonb, '0'::jsonb, '{"opsi": ["I, II, dan III", "I, III, dan IV", "I dan II saja", "II dan III saja"], "kunci": 0}'::jsonb,
    'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Kunci: (A) I, II, dan III. Pembahasan: Dari informasi pada soal, bentuk yang diberikan adalah bentuk tangga. Dimana tangga ini jika kita lihat dari depan akan berbentuk seperti dinding dengan ukuran persegi panjang dengan ukuran $5 \times 4$. Jika kita lihat dari atas, tangga ini akan seperti lantai dengan ukuran persegi panjang dengan ukuran $5 \times 4$. Jika kita lihat dari samping, maka kita akan lihat bentuk tangga seperti gambar. $\therefore$ Pilihan yang sesuai adalah $(A)$ I, II, dan III',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Gambar yang benar ditunjukkan oleh nomor...'))
      AND COALESCE(qb.options_json::text, '') = '["I, II, dan III", "I, III, dan IV", "I dan II saja", "II dan III saja"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 17", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjPnu1G_I5WkKQrhkjrwZVaZnY8B_i9oiAGuulWPceMNuLV4JDwsmwcfcWmW9W1gHMKo6ntMxUwoL5tpwz4QdrV2C_9mmbecz54WcSw4n8Dqg1mdp82plkXjDLkbWSvRig2gj6vCIuEqX6lYVUvLXURt4dVW5IqAYBvX4ocVq3HPiotP-TjJ3g5ilWfwE3N/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 17", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjPnu1G_I5WkKQrhkjrwZVaZnY8B_i9oiAGuulWPceMNuLV4JDwsmwcfcWmW9W1gHMKo6ntMxUwoL5tpwz4QdrV2C_9mmbecz54WcSw4n8Dqg1mdp82plkXjDLkbWSvRig2gj6vCIuEqX6lYVUvLXURt4dVW5IqAYBvX4ocVq3HPiotP-TjJ3g5ilWfwE3N/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 17", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjPnu1G_I5WkKQrhkjrwZVaZnY8B_i9oiAGuulWPceMNuLV4JDwsmwcfcWmW9W1gHMKo6ntMxUwoL5tpwz4QdrV2C_9mmbecz54WcSw4n8Dqg1mdp82plkXjDLkbWSvRig2gj6vCIuEqX6lYVUvLXURt4dVW5IqAYBvX4ocVq3HPiotP-TjJ3g5ilWfwE3N/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 17', 'Abidzar membuat layang-layang meggunakan kertas minyak. Layang-layang membentuk rangka seperti pada gambar. Panjang $AC= 64\ \text{cm}$ dan panjang $OD=14\ \text{cm}$. Luas kertas minyak minimal yang terbentuk adalah....', 'Abidzar membuat layang-layang meggunakan kertas minyak. Layang-layang membentuk rangka seperti pada gambar. Panjang $AC= 64\ \text{cm}$ dan panjang $OD=14\ \text{cm}$. Luas kertas minyak minimal yang terbentuk adalah....',
    '["$156\\ \\text{cm}^{2}$", "$378\\ \\text{cm}^{2}$", "$448\\ \\text{cm}^{2}$", "$896\\ \\text{cm}^{2}$"]'::jsonb, '3'::jsonb, '{"opsi": ["$156\\ \\text{cm}^{2}$", "$378\\ \\text{cm}^{2}$", "$448\\ \\text{cm}^{2}$", "$896\\ \\text{cm}^{2}$"], "kunci": 3}'::jsonb,
    'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Kunci: (D) $896\ \text{cm}^{2}$. Pembahasan: Dari informasi pada soal, Abidzar akan membuat sebuah layang-layang meggunakan kertas minyak. Sudah diketahui panjang diagonal layang-layang yaitu $AC=64\ \text{cm}$ dan $BD=2 \times OD=28\ \text{cm}$, sehingga luas layang-layang dapat kita hitung seperti berikut: $\begin{align} [ANCD] &= \dfrac{1}{2} \times BD \times AC \\ &= \dfrac{1}{2} \times 28 \times 64 \\ &= 14 \times 64 \\ &= 896 \end{align}$ $\therefore$ Pilihan yang sesuai adalah $(D)$ $896\ \text{cm}^{2}$',
    TRUE, TRUE, TRUE, TRUE,
    '4cec3ee3-89a4-55b4-ab33-500b033b4dd8'::uuid, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Abidzar membuat layang-layang meggunakan kertas minyak. Layang-layang membentuk rangka seperti pada gambar. Panjang $AC= 64\ \text{cm}$ dan panjang $OD=14\ \text{cm}$. Luas kertas minyak minimal yang terbentuk adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$156\\ \\text{cm}^{2}$", "$378\\ \\text{cm}^{2}$", "$448\\ \\text{cm}^{2}$", "$896\\ \\text{cm}^{2}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 18", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhJsOmhss1hXzLDIafEF8HKG2AxtDlHMPA8UAak5n-U1OXwwxPlYtasEoYrEY3iYTbJA6miQU7z4GIiatmLS3aJNegS9gDHW4Be-A0-pThvNLW2DPD391EVNAADq1SCD5BFMgF04Ly-CEhibD083OFkBZISGX7BVyQtfNqz-LVenRaT2t-FH8kYZfwylNx8/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 18", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhJsOmhss1hXzLDIafEF8HKG2AxtDlHMPA8UAak5n-U1OXwwxPlYtasEoYrEY3iYTbJA6miQU7z4GIiatmLS3aJNegS9gDHW4Be-A0-pThvNLW2DPD391EVNAADq1SCD5BFMgF04Ly-CEhibD083OFkBZISGX7BVyQtfNqz-LVenRaT2t-FH8kYZfwylNx8/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 18", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhJsOmhss1hXzLDIafEF8HKG2AxtDlHMPA8UAak5n-U1OXwwxPlYtasEoYrEY3iYTbJA6miQU7z4GIiatmLS3aJNegS9gDHW4Be-A0-pThvNLW2DPD391EVNAADq1SCD5BFMgF04Ly-CEhibD083OFkBZISGX7BVyQtfNqz-LVenRaT2t-FH8kYZfwylNx8/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model A No. 18', 'Berdasarkan ilustrasi gambar bangun datar gabungan tersebut, tentukan apakah setiap pernyataan berikut Benar atau Salah .', 'Berdasarkan ilustrasi gambar bangun datar gabungan tersebut, tentukan apakah setiap pernyataan berikut Benar atau Salah .',
    '["Luas belah ketupat adalah $96\\ \\text{cm}^{2}$.", "Luas gabungan bangun datar di atas adalah $736\\ \\text{cm}^{2}$.", "Bangun datar trapesium lebih luas daripada bangun datar belah ketupat.", "Selisih luas bangun datar belah ketupat dengan trapesium adalah $32\\ \\text{cm}^{2}$."]'::jsonb, '[false, true, false, false]'::jsonb, '{"opsi": ["Luas belah ketupat adalah $96\\ \\text{cm}^{2}$.", "Luas gabungan bangun datar di atas adalah $736\\ \\text{cm}^{2}$.", "Bangun datar trapesium lebih luas daripada bangun datar belah ketupat.", "Selisih luas bangun datar belah ketupat dengan trapesium adalah $32\\ \\text{cm}^{2}$."], "kunci": [false, true, false, false]}'::jsonb,
    'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Salah; Pernyataan 4: Salah. Pembahasan: Dari informasi pada soal, bangun datar gabungan tersebut tampak seperti belah ketupat dan trapesium, atau tiga segitiga dan persegi panjang. Belah ketupat dengan diagonal $12+12=24$ dan $16+16=32$, luasnya adalah: $\begin{align} [\text{Belah ketupat}] &= \dfrac{1}{2} \times 24 \times 32 \\ &= 12 \times 32 \\ &= 384 \end{align}$ Trapesium dengan garis sejajar $12+16=28$, $16$ dan tingginya $16$, luasnya adalah $\begin{align} [\text{Trapesium}] &= \dfrac{1}{2} \times (28+16) \times 16 \\ &= 22 \times 16 \\ &= 352 \end{align}$ Luas belah ketupat adalah $96\ \text{cm}^{2}$. ❌ Salah Luas belah ketupat adalah $384\ \text{cm}^{2}$ Luas gabungan bang',
    TRUE, TRUE, TRUE, TRUE,
    '4cec3ee3-89a4-55b4-ab33-500b033b4dd8'::uuid, 2
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan ilustrasi gambar bangun datar gabungan tersebut, tentukan apakah setiap pernyataan berikut Benar atau Salah .'))
      AND COALESCE(qb.options_json::text, '') = '["Luas belah ketupat adalah $96\\ \\text{cm}^{2}$.", "Luas gabungan bangun datar di atas adalah $736\\ \\text{cm}^{2}$.", "Bangun datar trapesium lebih luas daripada bangun datar belah ketupat.", "Selisih luas bangun datar belah ketupat dengan trapesium adalah $32\\ \\text{cm}^{2}$."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 19", "body": "Pak Zahid memiliki tanah di daerah yang udaranya sejuk, air pegunungan jernih mengalir sepanjang waktu sehingga cocok untuk tempat tinggal sekaligus untuk berkebun dan memelihara ikan. Denah tanah dan peruntukannya tampak seperti gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiosEsksZ_LEXtodlGGExah5rStgv0qBuOPJz-r5Fdtf3xDiLwSB4s-6nkOMo4iSnr3B7m_jg0otggw-cCWUVq-Ypo7z-AH2jvvgYp2-zWw1PCCCwT6qsx3ojYBYw7Hqw_UY7UFg2fkG_rcTFgoBZgb4T3MppA-kR71q_4jiw7OLpRCKaoQ3sKzhOo3hGuH/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 19", "body": "Pak Zahid memiliki tanah di daerah yang udaranya sejuk, air pegunungan jernih mengalir sepanjang waktu sehingga cocok untuk tempat tinggal sekaligus untuk berkebun dan memelihara ikan. Denah tanah dan peruntukannya tampak seperti gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiosEsksZ_LEXtodlGGExah5rStgv0qBuOPJz-r5Fdtf3xDiLwSB4s-6nkOMo4iSnr3B7m_jg0otggw-cCWUVq-Ypo7z-AH2jvvgYp2-zWw1PCCCwT6qsx3ojYBYw7Hqw_UY7UFg2fkG_rcTFgoBZgb4T3MppA-kR71q_4jiw7OLpRCKaoQ3sKzhOo3hGuH/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 19", "body": "Pak Zahid memiliki tanah di daerah yang udaranya sejuk, air pegunungan jernih mengalir sepanjang waktu sehingga cocok untuk tempat tinggal sekaligus untuk berkebun dan memelihara ikan. Denah tanah dan peruntukannya tampak seperti gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiosEsksZ_LEXtodlGGExah5rStgv0qBuOPJz-r5Fdtf3xDiLwSB4s-6nkOMo4iSnr3B7m_jg0otggw-cCWUVq-Ypo7z-AH2jvvgYp2-zWw1PCCCwT6qsx3ojYBYw7Hqw_UY7UFg2fkG_rcTFgoBZgb4T3MppA-kR71q_4jiw7OLpRCKaoQ3sKzhOo3hGuH/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 19', 'Keliling tanah miliki Pak Zahid adalah....', 'Keliling tanah miliki Pak Zahid adalah....',
    '["$242\\ \\text{m}$", "$142\\ \\text{m}$", "$66\\ \\text{m}$", "$33\\ \\text{m}$"]'::jsonb, '2'::jsonb, '{"opsi": ["$242\\ \\text{m}$", "$142\\ \\text{m}$", "$66\\ \\text{m}$", "$33\\ \\text{m}$"], "kunci": 2}'::jsonb,
    'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Kunci: (C) $66\ \text{m}$. Pembahasan: Dari informasi pada soal, tanah Pak Zahid terdiri dari beberapa persegi dan persegi panjang yang ukurannya hanya dua jenis, yaitu "garis dua" dan "garis satu", Jika kita misalkan ukuran "garis dua" adalah $a$ dan ukuran "garis satu" adalah $b$, maka dari ukuran pada gambar dapat kita tentukan nilai $a$ dan $b$. Kolam berbentuk persegi, dengan luas $49\ \text{cm}^{2}$, dapat kita peroleh: $\begin{align} [\text{Kolam}] &= a \times a \\ 49 &= a^{2} \\ a &= 7 \end{align}$ Kebun berbentuk persegi panjang, dengan luas $28\ \text{cm}^{2}$, dapat kita peroleh: $\begin{align} [\text{Kebun}] &= a \times b \\ 28 &= 7 \times b \\ b &= 4 \end{align}$ Deng',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Keliling tanah miliki Pak Zahid adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$242\\ \\text{m}$", "$142\\ \\text{m}$", "$66\\ \\text{m}$", "$33\\ \\text{m}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 20", "body": "Nasywa memiliki akuarium berbentuk kubus dengan panjang sisi bagian dalam $30\\ \\text{cm}$. Akuarium berisi air sebanyak $\\frac{1}{2}$ bagian.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhDu2gqycJ4qvNwHcw54-ELohvIxsgeHdJyg488JzUtMlj6xHPFpzXYiJ_md3fdtcYV22SguCYkysMz7wn3EkVbmCmD-1DAEAKmtCDAlfXaMLIFXXy9itlm5gukSGbchVavaJAlOwiYVWQEFBo6uZtkwHES6ifliibReGE946gh_zijR0kPpp0PrzSa_REz/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 20", "body": "Nasywa memiliki akuarium berbentuk kubus dengan panjang sisi bagian dalam $30\\ \\text{cm}$. Akuarium berisi air sebanyak $\\frac{1}{2}$ bagian.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhDu2gqycJ4qvNwHcw54-ELohvIxsgeHdJyg488JzUtMlj6xHPFpzXYiJ_md3fdtcYV22SguCYkysMz7wn3EkVbmCmD-1DAEAKmtCDAlfXaMLIFXXy9itlm5gukSGbchVavaJAlOwiYVWQEFBo6uZtkwHES6ifliibReGE946gh_zijR0kPpp0PrzSa_REz/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 20", "body": "Nasywa memiliki akuarium berbentuk kubus dengan panjang sisi bagian dalam $30\\ \\text{cm}$. Akuarium berisi air sebanyak $\\frac{1}{2}$ bagian.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhDu2gqycJ4qvNwHcw54-ELohvIxsgeHdJyg488JzUtMlj6xHPFpzXYiJ_md3fdtcYV22SguCYkysMz7wn3EkVbmCmD-1DAEAKmtCDAlfXaMLIFXXy9itlm5gukSGbchVavaJAlOwiYVWQEFBo6uZtkwHES6ifliibReGE946gh_zijR0kPpp0PrzSa_REz/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 20', 'Kemudian Nasywa menambahkan air ke dalam akuarium hingga volumenya menjadi $24.750\ \text{cm}^{3}$. Volume air yang ditambahkan Nasywa adalah....', 'Kemudian Nasywa menambahkan air ke dalam akuarium hingga volumenya menjadi $24.750\ \text{cm}^{3}$. Volume air yang ditambahkan Nasywa adalah....',
    '["$2.250\\ \\text{cm}^{3}$", "$3.750\\ \\text{cm}^{3}$", "$11.250\\ \\text{cm}^{3}$", "$11.750\\ \\text{cm}^{3}$"]'::jsonb, '2'::jsonb, '{"opsi": ["$2.250\\ \\text{cm}^{3}$", "$3.750\\ \\text{cm}^{3}$", "$11.250\\ \\text{cm}^{3}$", "$11.750\\ \\text{cm}^{3}$"], "kunci": 2}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (C) $11.250\ \text{cm}^{3}$. Pembahasan: Dari informasi pada soal, akuarium berbentuk kubus dengan panjang sisi $30\ \text{cm}$, maka dapat kita hitung volumenya, yaitu: $\begin{align} [\text{Volume}] &= a \times a \times a \\ &= 30 \times 30 \times 30 \\ &= 27.000\ \text{cm}^{3} \end{align}$ Akuarium berisi air sebanyak $\frac{1}{2}$ bagian, sehingga air yang terisi adalah: $\begin{align} [\text{Air}] &= \frac{1}{2} \times 27.000\ \text{cm}^{3} \\ &= 13.500\ \text{cm}^{3} \end{align}$ Air yang ditambahkan adalah sebanyak $\text{V}$, sehingga akuarium berisi air atau volumenya menjadi $24.750\ \text{cm}^{3}$. Banyak air yang ditambahkan adalah: $\begin{align} [\text{V}] &= 24.750\ \',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Kemudian Nasywa menambahkan air ke dalam akuarium hingga volumenya menjadi $24.750\ \text{cm}^{3}$. Volume air yang ditambahkan Nasywa adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$2.250\\ \\text{cm}^{3}$", "$3.750\\ \\text{cm}^{3}$", "$11.250\\ \\text{cm}^{3}$", "$11.750\\ \\text{cm}^{3}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model A • No. 21", "body": "Perhatikan ilustrasi berikut!\nSaat pelajaran matematika Ustadzah Fera menunjukkan sebuah kubus dan dua buah balok terbuat dari kayu jati. Volume sebuah kubus tersebut sama dengan volume dua buah balok. Panjang sisi kubus yang ditunjukkan oleh Ustadzah Fera adalah $24\\ \\text{cm}$. Sedangkan ukuran setiap balok kayu panjangnya $18\\ \\text{cm}$ dan lebar $24\\ \\text{cm}$.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 21", "body": "Perhatikan ilustrasi berikut!\nSaat pelajaran matematika Ustadzah Fera menunjukkan sebuah kubus dan dua buah balok terbuat dari kayu jati. Volume sebuah kubus tersebut sama dengan volume dua buah balok. Panjang sisi kubus yang ditunjukkan oleh Ustadzah Fera adalah $24\\ \\text{cm}$. Sedangkan ukuran setiap balok kayu panjangnya $18\\ \\text{cm}$ dan lebar $24\\ \\text{cm}$.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 21", "body": "Perhatikan ilustrasi berikut!\nSaat pelajaran matematika Ustadzah Fera menunjukkan sebuah kubus dan dua buah balok terbuat dari kayu jati. Volume sebuah kubus tersebut sama dengan volume dua buah balok. Panjang sisi kubus yang ditunjukkan oleh Ustadzah Fera adalah $24\\ \\text{cm}$. Sedangkan ukuran setiap balok kayu panjangnya $18\\ \\text{cm}$ dan lebar $24\\ \\text{cm}$.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 21', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .',
    '["Volume sebuah balok $6.912\\ \\text{cm}^{3}$.", "Volume kubus $6.912\\ \\text{cm}^{3}$.", "Tinggi setiap balok $16\\ \\text{cm}$.", "Tinggi setiap balok $32\\ \\text{cm}^{3}$."]'::jsonb, '[true, false, true, false]'::jsonb, '{"opsi": ["Volume sebuah balok $6.912\\ \\text{cm}^{3}$.", "Volume kubus $6.912\\ \\text{cm}^{3}$.", "Tinggi setiap balok $16\\ \\text{cm}$.", "Tinggi setiap balok $32\\ \\text{cm}^{3}$."], "kunci": [true, false, true, false]}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar; Pernyataan 4: Salah. Pembahasan: Dari informasi pada soal, volume sebuah kubus dengan panjang sisi $24\ \text{cm}$ sama dengan volume dua buah balok dengan panjangnya $18\ \text{cm}$ dan lebar $24\ \text{cm}$. Volume kubus: $\begin{align} \text{V}_\text{Kubus} &= a \times a \times a \\ &= 24 \times 24 \times 24 \\ &= 13.824\ \text{cm}^{3} \\ \hline \text{V}_\text{Balok} &= \frac{1}{2} \times \text{V}_\text{Kubus} \\ &= \frac{1}{2} \times 24 \times 24 \times 24 \\\\ &= 6.912\ \text{cm}^{3} \\ \end{align}$ Balok dengan panjangnya $18\ \text{cm}$ dan lebar $24\ \text{cm}$, dan volumenya dapat kita hitung dari volume kubus, sehingga dapat kita peroleh: $\begin{align} \text{V}_\t',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .'))
      AND COALESCE(qb.options_json::text, '') = '["Volume sebuah balok $6.912\\ \\text{cm}^{3}$.", "Volume kubus $6.912\\ \\text{cm}^{3}$.", "Tinggi setiap balok $16\\ \\text{cm}$.", "Tinggi setiap balok $32\\ \\text{cm}^{3}$."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 22", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhAyPVkWDEukx1Rs8HLiFjPs0gOw04_Gf5sOt89-q_tcG4Uj5mB6nYEsxa9qm_4aVZ109cqED-6lmSR9vMX-NHvwXED89pnlScsReEhvlOiRjefmm7UGVCQB5ureZ5RDsEjmF3849W82bWmjQsoBgVi0qtb1tGvJ_f-v5QyxgZURtp1AiWHKMMqCUhIaBI3/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 22", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhAyPVkWDEukx1Rs8HLiFjPs0gOw04_Gf5sOt89-q_tcG4Uj5mB6nYEsxa9qm_4aVZ109cqED-6lmSR9vMX-NHvwXED89pnlScsReEhvlOiRjefmm7UGVCQB5ureZ5RDsEjmF3849W82bWmjQsoBgVi0qtb1tGvJ_f-v5QyxgZURtp1AiWHKMMqCUhIaBI3/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 22", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhAyPVkWDEukx1Rs8HLiFjPs0gOw04_Gf5sOt89-q_tcG4Uj5mB6nYEsxa9qm_4aVZ109cqED-6lmSR9vMX-NHvwXED89pnlScsReEhvlOiRjefmm7UGVCQB5ureZ5RDsEjmF3849W82bWmjQsoBgVi0qtb1tGvJ_f-v5QyxgZURtp1AiWHKMMqCUhIaBI3/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 22', 'Berdasarkan gambar di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!', 'Berdasarkan gambar di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    '["Sudut $A$ merupakan sudut lancip.", "Besar sudut $x$ adalah $65^{\\circ}$.", "Jumlah ketiga sudut dalam segitiga adalah $360^{\\circ}$."]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Sudut $A$ merupakan sudut lancip.", "Besar sudut $x$ adalah $65^{\\circ}$.", "Jumlah ketiga sudut dalam segitiga adalah $360^{\\circ}$."], "kunci": [true, true, false]}'::jsonb,
    'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Benar; Pernyataan 3: Salah. Pembahasan: Dari informasi pada soal, dari gambar yang diberikan kita akan periksa kebenaran dari pernyataan yang diberikan. Sudut $A$ merupakan sudut lancip.✅ Benar Benar karena $\angle A=68^{\circ}$ dan sudut lancip adalah sudut yang besarnya kurang dari $90^{\circ}$. Besar sudut $x$ adalah $65^{\circ}$.✅ Benar Jumlah sudut dalam segitiga adalah $180^{\circ}$, dengan $\angle A=68^{\circ}$, $\angle C=47^{\circ}$, maka $\angle x=65^{\circ}$ Jumlah ketiga sudut dalam segitiga adalah $360^{\circ}$❌ Salah $\therefore$ Pilihan yang sesuai adalah $\text{Benar}$, $\text{Benar}$, $\text{Salah}$.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan gambar di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Sudut $A$ merupakan sudut lancip.", "Besar sudut $x$ adalah $65^{\\circ}$.", "Jumlah ketiga sudut dalam segitiga adalah $360^{\\circ}$."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 23", "body": "Mirza dan teman-temannya menyambung tongkat untuk tiang bendera. Ukuran tongkat dan hasil sambungan seperti pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiRRt2i4WdQAUulSAhpk8rpiIw9H8tMZxHSa04z1aZiCUbb9FTlnKNwYuNwQs0hb4WpdAlayf2FOwlCZ318WHbdZxvVeG2vt5FsnKm3OlXGkaFdCgaQ4-Uqk5jWNlg4YR6QTVsY1dTXG8tfntiokkcXHkH4jCNQ53n3Nyno9S07Ra1unyxzlKqXp9G6k96L/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 23", "body": "Mirza dan teman-temannya menyambung tongkat untuk tiang bendera. Ukuran tongkat dan hasil sambungan seperti pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiRRt2i4WdQAUulSAhpk8rpiIw9H8tMZxHSa04z1aZiCUbb9FTlnKNwYuNwQs0hb4WpdAlayf2FOwlCZ318WHbdZxvVeG2vt5FsnKm3OlXGkaFdCgaQ4-Uqk5jWNlg4YR6QTVsY1dTXG8tfntiokkcXHkH4jCNQ53n3Nyno9S07Ra1unyxzlKqXp9G6k96L/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 23", "body": "Mirza dan teman-temannya menyambung tongkat untuk tiang bendera. Ukuran tongkat dan hasil sambungan seperti pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiRRt2i4WdQAUulSAhpk8rpiIw9H8tMZxHSa04z1aZiCUbb9FTlnKNwYuNwQs0hb4WpdAlayf2FOwlCZ318WHbdZxvVeG2vt5FsnKm3OlXGkaFdCgaQ4-Uqk5jWNlg4YR6QTVsY1dTXG8tfntiokkcXHkH4jCNQ53n3Nyno9S07Ra1unyxzlKqXp9G6k96L/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 23', 'Hasil penyambungan tiang bendera yang dibuat Mirza dan teman-temannya adalah....', 'Hasil penyambungan tiang bendera yang dibuat Mirza dan teman-temannya adalah....',
    '["$330\\ \\text{cm}$", "$370\\ \\text{cm}$", "$410\\ \\text{cm}$", "$450\\ \\text{cm}$"]'::jsonb, '1'::jsonb, '{"opsi": ["$330\\ \\text{cm}$", "$370\\ \\text{cm}$", "$410\\ \\text{cm}$", "$450\\ \\text{cm}$"], "kunci": 1}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (B) $370\ \text{cm}$. Pembahasan: Dari informasi pada soal, Mirza dan teman-temannya menyambung tongkat untuk tiang bendera seperti gambar. Ukuran tongkat diketahui pada gambar adalah $1{,}5\ \text{m}=150\ \text{cm}$, $14\ \text{dm}=140\ \text{cm}$, dan $160\ \text{cm}$. Ukuran tiang bendera adalah: $\begin{align} \text{p}_\text{tiang} &= (150\ \text{cm}-40\ \text{cm}) + (140\ \text{cm}) + (160\ \text{cm}-40\ \text{cm}) \\ &= 110\ \text{cm} + 140\ \text{cm} + 120\ \text{cm} \\ &= 370\ \text{cm}^{3} \end{align}$ $\therefore$ Pilihan yang sesuai adalah $(B)$ $370\ \text{cm}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Hasil penyambungan tiang bendera yang dibuat Mirza dan teman-temannya adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$330\\ \\text{cm}$", "$370\\ \\text{cm}$", "$410\\ \\text{cm}$", "$450\\ \\text{cm}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model A • No. 24", "body": "Bu Mia seorang penjual nira. Ia membeli nira dari tetangganya yang memiliki pohon kelapa. Bu Mia membeli $4$ jerigen nira, setiap jerigen berisi $5$ liter. Bu Mia mengemas nira tersebut ke dalam $30$ botol kecil masing-masing berisi $450\\ \\text{ml}$ nira."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 24", "body": "Bu Mia seorang penjual nira. Ia membeli nira dari tetangganya yang memiliki pohon kelapa. Bu Mia membeli $4$ jerigen nira, setiap jerigen berisi $5$ liter. Bu Mia mengemas nira tersebut ke dalam $30$ botol kecil masing-masing berisi $450\\ \\text{ml}$ nira."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 24", "body": "Bu Mia seorang penjual nira. Ia membeli nira dari tetangganya yang memiliki pohon kelapa. Bu Mia membeli $4$ jerigen nira, setiap jerigen berisi $5$ liter. Bu Mia mengemas nira tersebut ke dalam $30$ botol kecil masing-masing berisi $450\\ \\text{ml}$ nira."}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 24', 'Sisa nira yang tidak dikemas adalah....', 'Sisa nira yang tidak dikemas adalah....',
    '["$1$ jerigen $500\\ \\text{ml}$", "$1$ jerigen $1$ liter $500\\ \\text{ml}$", "$6$ jerigen $500\\ \\text{ml}$", "$6$ jerigen $1$ liter $500\\ \\text{ml}$"]'::jsonb, '1'::jsonb, '{"opsi": ["$1$ jerigen $500\\ \\text{ml}$", "$1$ jerigen $1$ liter $500\\ \\text{ml}$", "$6$ jerigen $500\\ \\text{ml}$", "$6$ jerigen $1$ liter $500\\ \\text{ml}$"], "kunci": 1}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (B) $1$ jerigen $1$ liter $500\ \text{ml}$. Pembahasan: Dari informasi pada soal, Bu Mia membeli nira $4$ jerigen nira, setiap jerigen berisi $5$ liter. Sehingga banyak nira bu Mia adalah $4 \times 5=20$ liter, jika dalam satuan $\text{ml}$, ini setara dengan $20.000\ \text{ml}$. Bu Mia mengemas nira tersebut ke dalam $30$ botol kecil masing-masing berisi $450\ \text{ml}$ nira. Banyak nira yang dikemas adalah $\begin{align} \text{B}_\text{n} &= 450\ \text{ml} \times 30 \\ &= 13.500\ \text{ml} \\ \hline \text{sisa}_\text{n} &= 20.000\ \text{ml}-13.500\ \text{ml} \\ &= 6.500\ \text{ml} \\ \end{align}$ $6.500\ \text{ml}$ setara dengan $1$ jerigen yaitu $5.000\ \text{ml}$ ditambah $1$ liter $500\ \tex',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Sisa nira yang tidak dikemas adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$1$ jerigen $500\\ \\text{ml}$", "$1$ jerigen $1$ liter $500\\ \\text{ml}$", "$6$ jerigen $500\\ \\text{ml}$", "$6$ jerigen $1$ liter $500\\ \\text{ml}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Geometri dan Pengukuran — Defantri SD Matematika Model A No. 25', 'Dalam sebuah tasmi'' Asha menyetorkan hafalan Qur''an juz $1$, $2$, $3$, dan $4$ sekali duduk dalam waktu $3$ jam $12$ menit $40$ detik. Pada saat yang sama Alea juga menyetorkan hafalannya, ia menyetorkan juz $29$ dan $28$. Alea mulai setoran pukul $07.28 – 08.50$. Selisih waktu tasmi'' dari Asha dan Alea adalah .... detik.', 'Dalam sebuah tasmi'' Asha menyetorkan hafalan Qur''an juz $1$, $2$, $3$, dan $4$ sekali duduk dalam waktu $3$ jam $12$ menit $40$ detik. Pada saat yang sama Alea juga menyetorkan hafalannya, ia menyetorkan juz $29$ dan $28$. Alea mulai setoran pukul $07.28 – 08.50$. Selisih waktu tasmi'' dari Asha dan Alea adalah .... detik.',
    '["$8.440$", "$7.840$", "$6.640$", "$6.460$"]'::jsonb, '2'::jsonb, '{"opsi": ["$8.440$", "$7.840$", "$6.640$", "$6.460$"], "kunci": 2}'::jsonb,
    'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Kunci: (C) $6.640$. Pembahasan: Dari informasi pada soal, informasi yang lengkap adalah Asha, jadi mari kita coba analisa data-data yang dimiliki Asha. Menghitung Waktu Tasmi'' Asha Asha menyetorkan hafalan selama $3$ jam $12$ menit $40$ detik. $3$ jam $= 3 \times 3.600 = 10.800$ detik $12$ menit $= 12 \times 60 = 720$ detik $40$ detik $= 40$ detik Total Waktu Asha $= 10.800 + 720 + 40 = \mathbf{11.560 \text{ detik}}$ Menghitung Waktu Tasmi'' Alea Alea mulai pukul $07.28$ dan selesai pukul $08.50$. Durasi waktu $= 08.50 - 07.28 = 1$ jam $22$ menit. 1 jam $= 1 \times 3.600 = 3.600$ detik 22 menit $= 22 \times 60 = 1.320$ detik Total Waktu Alea $= 3.600 + 1.320 = \mathbf{4.920 ',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Dalam sebuah tasmi'' Asha menyetorkan hafalan Qur''an juz $1$, $2$, $3$, dan $4$ sekali duduk dalam waktu $3$ jam $12$ menit $40$ detik. Pada saat yang sama Alea juga menyetorkan hafalannya, ia menyetorkan juz $29$ dan $28$. Alea mulai setoran pukul $07.28 – 08.50$. Selisih waktu tasmi'' dari Asha dan Alea adalah .... detik.'))
      AND COALESCE(qb.options_json::text, '') = '["$8.440$", "$7.840$", "$6.640$", "$6.460$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 26", "body": "Perhatikan gambar berikut!\n\nNaila dan Jasmin pada hari Ahad menengok temannya yang sedang di rawat di rumah sakit. Naila berangkat ke rumah sakit diantar ayahnya mengendarai motor dengan kecepatan rata-rata $18\\ \\text{km/jam}$. Naila berangkat ke rumah sakit pukul $10.48$. Jasmin berangkat ke rumah sakit dengan mengendarai sepeda dengan kecepatan rata-rata $9\\ \\text{km/jam}$. Mereka tiba di rumah sakit bersamaan. Jarak rumah mereka dari rumah sakit sebagaimana gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgQx5asg0GahZyx8e4sjvPCs_LIIDvQv39mIZL7OY3YaGOiYUeRhVWORIGbY1wYAIPuqzoNJx_W7S1AjqQNr7Z6bffhus3eYObHgUrUCw91NMV_4OvAtFzYRjI7qxu5D1MAxUTzO7SRSBtQEBmlBsCDHkwzUUJvfteHGH0cmE8fD23Sg8OZ3glT1vLrU9oc/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 26", "body": "Perhatikan gambar berikut!\n\nNaila dan Jasmin pada hari Ahad menengok temannya yang sedang di rawat di rumah sakit. Naila berangkat ke rumah sakit diantar ayahnya mengendarai motor dengan kecepatan rata-rata $18\\ \\text{km/jam}$. Naila berangkat ke rumah sakit pukul $10.48$. Jasmin berangkat ke rumah sakit dengan mengendarai sepeda dengan kecepatan rata-rata $9\\ \\text{km/jam}$. Mereka tiba di rumah sakit bersamaan. Jarak rumah mereka dari rumah sakit sebagaimana gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgQx5asg0GahZyx8e4sjvPCs_LIIDvQv39mIZL7OY3YaGOiYUeRhVWORIGbY1wYAIPuqzoNJx_W7S1AjqQNr7Z6bffhus3eYObHgUrUCw91NMV_4OvAtFzYRjI7qxu5D1MAxUTzO7SRSBtQEBmlBsCDHkwzUUJvfteHGH0cmE8fD23Sg8OZ3glT1vLrU9oc/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 26", "body": "Perhatikan gambar berikut!\n\nNaila dan Jasmin pada hari Ahad menengok temannya yang sedang di rawat di rumah sakit. Naila berangkat ke rumah sakit diantar ayahnya mengendarai motor dengan kecepatan rata-rata $18\\ \\text{km/jam}$. Naila berangkat ke rumah sakit pukul $10.48$. Jasmin berangkat ke rumah sakit dengan mengendarai sepeda dengan kecepatan rata-rata $9\\ \\text{km/jam}$. Mereka tiba di rumah sakit bersamaan. Jarak rumah mereka dari rumah sakit sebagaimana gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgQx5asg0GahZyx8e4sjvPCs_LIIDvQv39mIZL7OY3YaGOiYUeRhVWORIGbY1wYAIPuqzoNJx_W7S1AjqQNr7Z6bffhus3eYObHgUrUCw91NMV_4OvAtFzYRjI7qxu5D1MAxUTzO7SRSBtQEBmlBsCDHkwzUUJvfteHGH0cmE8fD23Sg8OZ3glT1vLrU9oc/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model A No. 26', 'Jasmin berangkat ke rumah sakit pada pukul....', 'Jasmin berangkat ke rumah sakit pada pukul....',
    '["$11.00$", "$10.53$", "$10.51$", "$10.41$"]'::jsonb, '3'::jsonb, '{"opsi": ["$11.00$", "$10.53$", "$10.51$", "$10.41$"], "kunci": 3}'::jsonb,
    'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Kunci: (D) $10.41$. Pembahasan: Dari informasi pada soal, informasi yang lengkap adalah Naila, jadi mari kita coba analisa data-data yang dimiliki Naila. Naila Kecepatan rata-rata $18\ \text{km/jam}$ Berangkat ke rumah sakit pukul $10.48$ Jarak rumah ke rumah sakit $700\ \text{m}+800\ \text{m}=1.500\ \text{m}=1{,}5\ \text{km}$. Lama perjalanan adalah: $\begin{align} \text{kecepatan} &= \frac{\text{jarak}}{\text{waktu}} \\ 18\ \text{km/jam}&= \frac{1{,}5\ \text{km}}{\text{waktu}} \\ \text{waktu} &= \frac{1{,}5}{ 18}\ \text{jam}\\ \text{waktu} &= \frac{1{,}5}{ 18}\ \times 60 \text{menit} \\ \text{waktu} &= 5 \text{menit} \\ \end{align}$ Naila dan Jasmin tiba di rumah sakit pu',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Jasmin berangkat ke rumah sakit pada pukul....'))
      AND COALESCE(qb.options_json::text, '') = '["$11.00$", "$10.53$", "$10.51$", "$10.41$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model A',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model A • No. 27", "body": "Tim peleton inti SD Karangsari mengikuti lomba baris-berbaris. Sekolah menyediakan sepatu yang sama jenisnya. Siswa didata ukuran sepatunya Diperoleh data ukuran sepatu siswa sebagai berikut.\n$37$, $39$, $38$, $40$, $37$, $39$, $39$, $38$, $40$, $41$,"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 27", "body": "Tim peleton inti SD Karangsari mengikuti lomba baris-berbaris. Sekolah menyediakan sepatu yang sama jenisnya. Siswa didata ukuran sepatunya Diperoleh data ukuran sepatu siswa sebagai berikut.\n$37$, $39$, $38$, $40$, $37$, $39$, $39$, $38$, $40$, $41$,"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model A • No. 27", "body": "Tim peleton inti SD Karangsari mengikuti lomba baris-berbaris. Sekolah menyediakan sepatu yang sama jenisnya. Siswa didata ukuran sepatunya Diperoleh data ukuran sepatu siswa sebagai berikut.\n$37$, $39$, $38$, $40$, $37$, $39$, $39$, $38$, $40$, $41$,"}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model A No. 27', '$38$, $40$, $39$, $40$, $38$, $41$, $40$, $39$, $41$, dan $39$.', '$38$, $40$, $39$, $40$, $38$, $41$, $40$, $39$, $41$, dan $39$.',
    '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgmwSxSNsPe-ZQMS8Kblddl6TtU2l-OG3BqnVh10IyaKHn7a6Kn85Iy-8cLbzLqkWmGQ_JRht25kKu2Qo-LLJOhR2sRD7JCpsFt-KYe0-cRXKHsIT5Fsdsrzcdi6hAz9wkwwapPrczXwDDjZg6PSC2QzKnUTNvwSn1RLCaNfXQz7hcayLKQSEtJZJhbsPAR/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgGKHqUlnJLxycMLN38QCskr6A2F6QyVHKfy00OmzWWbI6niayFYziHh9XgoDeDvepbiVhuZpg1t5XkCxPB-OaY3I4tr1Vyy3oEeSIRpB3FOVlnRVyh-LynxnfbHh_-D-nIOyBAFowQHzbRfJ5RDRMXCLxXnNysfGFPYgOXzWWH16iXplHn3kNxdkRCuetw/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiV2FSp3yqwoXQuaHyZlIkKWeUM48KlUTFExvIn2gBBcF2Eu1NNuBfIu6U1JcbBzss-xUkd2nZNoOZX-HpT3voTKXNUfA8-180IMX1-uaTHr1NL7IkohrtZMfAU8aSa6LZzQGKj5u9YqxZmF0OuI0AsbuST9KkrlMNrZCV2NbnKvQe7Iw4Omt1DIl4-Y1u7/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgny_sGTe8Mqh5HrMRv8VQ7g_el2LBM_8IqUB0iwwAEep2l-1DU7Ggpk_1Uqq-TX4B3S_-4xm07x5-VXsRYz7yUKyv7UceD2bZHS1NjzC9oC30Fwj1-sD_UU871fFGbef6DiW5b-bFvfYqWS9t_XB61t8NWZ-eGRdbqp7baxUw2ZPHF9Zdy1ErVVDbOfz6T/s1600/pembahasan-soal-tka-sd-matematika.jpg]"]'::jsonb, '1'::jsonb, '{"opsi": ["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgmwSxSNsPe-ZQMS8Kblddl6TtU2l-OG3BqnVh10IyaKHn7a6Kn85Iy-8cLbzLqkWmGQ_JRht25kKu2Qo-LLJOhR2sRD7JCpsFt-KYe0-cRXKHsIT5Fsdsrzcdi6hAz9wkwwapPrczXwDDjZg6PSC2QzKnUTNvwSn1RLCaNfXQz7hcayLKQSEtJZJhbsPAR/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgGKHqUlnJLxycMLN38QCskr6A2F6QyVHKfy00OmzWWbI6niayFYziHh9XgoDeDvepbiVhuZpg1t5XkCxPB-OaY3I4tr1Vyy3oEeSIRpB3FOVlnRVyh-LynxnfbHh_-D-nIOyBAFowQHzbRfJ5RDRMXCLxXnNysfGFPYgOXzWWH16iXplHn3kNxdkRCuetw/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiV2FSp3yqwoXQuaHyZlIkKWeUM48KlUTFExvIn2gBBcF2Eu1NNuBfIu6U1JcbBzss-xUkd2nZNoOZX-HpT3voTKXNUfA8-180IMX1-uaTHr1NL7IkohrtZMfAU8aSa6LZzQGKj5u9YqxZmF0OuI0AsbuST9KkrlMNrZCV2NbnKvQe7Iw4Omt1DIl4-Y1u7/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgny_sGTe8Mqh5HrMRv8VQ7g_el2LBM_8IqUB0iwwAEep2l-1DU7Ggpk_1Uqq-TX4B3S_-4xm07x5-VXsRYz7yUKyv7UceD2bZHS1NjzC9oC30Fwj1-sD_UU871fFGbef6DiW5b-bFvfYqWS9t_XB61t8NWZ-eGRdbqp7baxUw2ZPHF9Zdy1ErVVDbOfz6T/s1600/pembahasan-soal-tka-sd-matematika.jpg]"], "kunci": 1}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (B) [Gambar]. Pembahasan: Dari informasi pada soal, kita peroleh data nomor sepatu $37$, $39$, $38$, $40$, $37$, $39$, $39$, $38$, $40$, $41$, $38$, $40$, $39$, $40$, $38$, $41$, $40$, $39$, $41$, dan $39$. Untuk mempermudah memriksa tabel yang ada di pilihan, data kita coba urutkan seperti berikut ini. $37$, $37$, $38$, $38$, $38$, $38$, $39$, $39$, $39$, $39$, $39$, $39$, $40$, $40$, $40$, $40$, $40$, $41$, $41$, $41$. $37 \times 2$, $38 \times 4$, $39 \times 6$, $40 \times 5$, $41 \times 3$. $\therefore$ Pilihan yang sesuai adalah $(B)$ [IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgGKHqUlnJLxycMLN38QCskr6A2F6QyVHKfy00OmzWWbI6niayFYziHh9XgoDeDvepb',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('$38$, $40$, $39$, $40$, $38$, $41$, $40$, $39$, $41$, dan $39$.'))
      AND COALESCE(qb.options_json::text, '') = '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgmwSxSNsPe-ZQMS8Kblddl6TtU2l-OG3BqnVh10IyaKHn7a6Kn85Iy-8cLbzLqkWmGQ_JRht25kKu2Qo-LLJOhR2sRD7JCpsFt-KYe0-cRXKHsIT5Fsdsrzcdi6hAz9wkwwapPrczXwDDjZg6PSC2QzKnUTNvwSn1RLCaNfXQz7hcayLKQSEtJZJhbsPAR/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgGKHqUlnJLxycMLN38QCskr6A2F6QyVHKfy00OmzWWbI6niayFYziHh9XgoDeDvepbiVhuZpg1t5XkCxPB-OaY3I4tr1Vyy3oEeSIRpB3FOVlnRVyh-LynxnfbHh_-D-nIOyBAFowQHzbRfJ5RDRMXCLxXnNysfGFPYgOXzWWH16iXplHn3kNxdkRCuetw/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiV2FSp3yqwoXQuaHyZlIkKWeUM48KlUTFExvIn2gBBcF2Eu1NNuBfIu6U1JcbBzss-xUkd2nZNoOZX-HpT3voTKXNUfA8-180IMX1-uaTHr1NL7IkohrtZMfAU8aSa6LZzQGKj5u9YqxZmF0OuI0AsbuST9KkrlMNrZCV2NbnKvQe7Iw4Omt1DIl4-Y1u7/s1600/pembahasan-soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgny_sGTe8Mqh5HrMRv8VQ7g_el2LBM_8IqUB0iwwAEep2l-1DU7Ggpk_1Uqq-TX4B3S_-4xm07x5-VXsRYz7yUKyv7UceD2bZHS1NjzC9oC30Fwj1-sD_UU871fFGbef6DiW5b-bFvfYqWS9t_XB61t8NWZ-eGRdbqp7baxUw2ZPHF9Zdy1ErVVDbOfz6T/s1600/pembahasan-soal-tka-sd-matematika.jpg]"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model A',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 28", "body": "SD Islam Terpadu Luqman Al Hakim Yogyakarta melakukan penghijauan. Salah satu program dalam kegiatan tersebut yaitu menanam tanaman obat untuk memanfaakan lahan kosong. Bu Lastri yang ditunjuk sebagai ketua kegiatan penghijauan mengelompokkan tanaman obat sesuai jenisnya.\n\nBerikut adalah tanaman obat yang akan dikelompokkan Bu Lastri.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjwtxsezPF4S1-O1BFLKdlX6zEaHNslOUu4BqAOG-nuy0pmZxOUjkPmRYyC8oJukUzJ3h9Tm0VWqe83pftMeIRLZ8oNdqyCm7qnGwI6KQsJ5Ads1LnMg575F-Ij9uBN2La0WkDl1N7FF6uf6kvKRO3CNLRgTcxICWCjWYznKzRBLqoYibPFud5kmfio_GvN/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 28", "body": "SD Islam Terpadu Luqman Al Hakim Yogyakarta melakukan penghijauan. Salah satu program dalam kegiatan tersebut yaitu menanam tanaman obat untuk memanfaakan lahan kosong. Bu Lastri yang ditunjuk sebagai ketua kegiatan penghijauan mengelompokkan tanaman obat sesuai jenisnya.\n\nBerikut adalah tanaman obat yang akan dikelompokkan Bu Lastri.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjwtxsezPF4S1-O1BFLKdlX6zEaHNslOUu4BqAOG-nuy0pmZxOUjkPmRYyC8oJukUzJ3h9Tm0VWqe83pftMeIRLZ8oNdqyCm7qnGwI6KQsJ5Ads1LnMg575F-Ij9uBN2La0WkDl1N7FF6uf6kvKRO3CNLRgTcxICWCjWYznKzRBLqoYibPFud5kmfio_GvN/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 28", "body": "SD Islam Terpadu Luqman Al Hakim Yogyakarta melakukan penghijauan. Salah satu program dalam kegiatan tersebut yaitu menanam tanaman obat untuk memanfaakan lahan kosong. Bu Lastri yang ditunjuk sebagai ketua kegiatan penghijauan mengelompokkan tanaman obat sesuai jenisnya.\n\nBerikut adalah tanaman obat yang akan dikelompokkan Bu Lastri.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjwtxsezPF4S1-O1BFLKdlX6zEaHNslOUu4BqAOG-nuy0pmZxOUjkPmRYyC8oJukUzJ3h9Tm0VWqe83pftMeIRLZ8oNdqyCm7qnGwI6KQsJ5Ads1LnMg575F-Ij9uBN2La0WkDl1N7FF6uf6kvKRO3CNLRgTcxICWCjWYznKzRBLqoYibPFud5kmfio_GvN/s1600/pembahasan-soal-tka-sd-matematika.jpg"}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model A No. 28', 'Berdasarkan data tanaman di atas, tanaman yang paling banyak ditanam adalah....', 'Berdasarkan data tanaman di atas, tanaman yang paling banyak ditanam adalah....',
    '["Kunyit", "Kencur", "Jahe", "Lengkuas"]'::jsonb, '0'::jsonb, '{"opsi": ["Kunyit", "Kencur", "Jahe", "Lengkuas"], "kunci": 0}'::jsonb,
    'Gunakan FPB jika soal membagi benda sama banyak ke beberapa wadah, atau KPK jika mencari waktu pertemuan/kejadian berulang bersamaan.', 'Gunakan FPB jika soal membagi benda sama banyak ke beberapa wadah, atau KPK jika mencari waktu pertemuan/kejadian berulang bersamaan.', 'Kunci: (A) Kunyit. Pembahasan: Dari informasi pada soal, tanaman yang ditanam dapat kita hitung secara manual yaitu: Kunyit: $9$ Kencur: $4$ Jahe: $7$ Lengkuas: $8$ $\therefore$ Pilihan yang sesuai adalah $(A)$ Kunyit',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan data tanaman di atas, tanaman yang paling banyak ditanam adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["Kunyit", "Kencur", "Jahe", "Lengkuas"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 29", "body": "Bu Ani memanen strawberry. Hasil panen Bu Ani seperti pada gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEggC4sQKOnCJ1u-2VW6jYeZzYPmI9-20nTCfEGzCDehmc4MtV-uKDz-Jsx6yv5pBmwf5uWUfwTj1PureH5Ic6J439-PnhZtJsZuIU2oKqS_wWlSuKVHSgN3TO9yek0IXS78ntxP_Z2lwXczGQczrr5w9nfDLgvsBKH5UUgcUzjA0nROXdwdSxuObbfrV84M/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 29", "body": "Bu Ani memanen strawberry. Hasil panen Bu Ani seperti pada gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEggC4sQKOnCJ1u-2VW6jYeZzYPmI9-20nTCfEGzCDehmc4MtV-uKDz-Jsx6yv5pBmwf5uWUfwTj1PureH5Ic6J439-PnhZtJsZuIU2oKqS_wWlSuKVHSgN3TO9yek0IXS78ntxP_Z2lwXczGQczrr5w9nfDLgvsBKH5UUgcUzjA0nROXdwdSxuObbfrV84M/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 29", "body": "Bu Ani memanen strawberry. Hasil panen Bu Ani seperti pada gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEggC4sQKOnCJ1u-2VW6jYeZzYPmI9-20nTCfEGzCDehmc4MtV-uKDz-Jsx6yv5pBmwf5uWUfwTj1PureH5Ic6J439-PnhZtJsZuIU2oKqS_wWlSuKVHSgN3TO9yek0IXS78ntxP_Z2lwXczGQczrr5w9nfDLgvsBKH5UUgcUzjA0nROXdwdSxuObbfrV84M/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model A No. 29', 'Berdasarkan hasil panen Bu Ani. Perhatikan pernyataan berikut, tentukan Benar atau Salah untuk setiap pernyataan.', 'Berdasarkan hasil panen Bu Ani. Perhatikan pernyataan berikut, tentukan Benar atau Salah untuk setiap pernyataan.',
    '["Pohon $1$ merupakan pohon yang paling banyak berbuah.", "Pohon $3$ menghasilkan $60$ buah strawberry.", "Selisih hasil panen pohon $1$ dengan pohon $4$ yaitu $45$ buah strawberry."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Pohon $1$ merupakan pohon yang paling banyak berbuah.", "Pohon $3$ menghasilkan $60$ buah strawberry.", "Selisih hasil panen pohon $1$ dengan pohon $4$ yaitu $45$ buah strawberry."], "kunci": [true, false, true]}'::jsonb,
    'Gunakan FPB jika soal membagi benda sama banyak ke beberapa wadah, atau KPK jika mencari waktu pertemuan/kejadian berulang bersamaan.', 'Gunakan FPB jika soal membagi benda sama banyak ke beberapa wadah, atau KPK jika mencari waktu pertemuan/kejadian berulang bersamaan.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar. Pembahasan: Dari informasi pada soal, dari gambar yang diberikan kita akan periksa kebenaran dari pernyataan yang diberikan. Pohon $1$ merupakan pohon yang paling banyak berbuah.✅ Benar Pohon $1$ menghasilakan $4 \times 15=60$ strawberry, sedangkan yang lain lebih sedikit. Pohon $3$ menghasilkan $60$ buah strawberry.❌ Salah Pohon $3$ menghasilakan $3 \times 15=45$ strawberry. Selisih hasil panen pohon $1$ dengan pohon $4$ yaitu $45$ buah strawberry.✅ Benar Pohon $1$ menghsilakan $60$ strawberry, Pohon $4$ menghasilakan $15$ strawberry $\therefore$ Pilihan yang sesuai adalah $\text{Benar}$, $\text{Salah}$, $\text{Benar}$.',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan hasil panen Bu Ani. Perhatikan pernyataan berikut, tentukan Benar atau Salah untuk setiap pernyataan.'))
      AND COALESCE(qb.options_json::text, '') = '["Pohon $1$ merupakan pohon yang paling banyak berbuah.", "Pohon $3$ menghasilkan $60$ buah strawberry.", "Selisih hasil panen pohon $1$ dengan pohon $4$ yaitu $45$ buah strawberry."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model A',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model A • No. 30", "body": "Siswa kelas VI SD Tunas Mulia telah selesai melaksanakan Sumatif Matematika Kelas VI. Siswa yang mendapat nilai kurang dari $75$ mengikuti perbaikan. Siswa yang mendapat nilai $75$ ke atas mengikuti pengayaan. Hasil sumatif ditampilkan dalam diagram batang berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjUrUgkIwahCyGPNHlzYT0rNXvdfRLsTcOrRjqXRBZkz2X7IFW1KHZEg8nykDPri-k29oHGxjMRxGEvT26SAGD139jGtd-OZbiEf938zDnyvrLAdo2ESkIjO0j4amtWyU6SXBuBS3AR0jUNbaIi2zaSibPqb5CfiIHEMKaZgAyDw-Oj8Fi7C1u6XGdLIkqU/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 30", "body": "Siswa kelas VI SD Tunas Mulia telah selesai melaksanakan Sumatif Matematika Kelas VI. Siswa yang mendapat nilai kurang dari $75$ mengikuti perbaikan. Siswa yang mendapat nilai $75$ ke atas mengikuti pengayaan. Hasil sumatif ditampilkan dalam diagram batang berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjUrUgkIwahCyGPNHlzYT0rNXvdfRLsTcOrRjqXRBZkz2X7IFW1KHZEg8nykDPri-k29oHGxjMRxGEvT26SAGD139jGtd-OZbiEf938zDnyvrLAdo2ESkIjO0j4amtWyU6SXBuBS3AR0jUNbaIi2zaSibPqb5CfiIHEMKaZgAyDw-Oj8Fi7C1u6XGdLIkqU/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model A • No. 30", "body": "Siswa kelas VI SD Tunas Mulia telah selesai melaksanakan Sumatif Matematika Kelas VI. Siswa yang mendapat nilai kurang dari $75$ mengikuti perbaikan. Siswa yang mendapat nilai $75$ ke atas mengikuti pengayaan. Hasil sumatif ditampilkan dalam diagram batang berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjUrUgkIwahCyGPNHlzYT0rNXvdfRLsTcOrRjqXRBZkz2X7IFW1KHZEg8nykDPri-k29oHGxjMRxGEvT26SAGD139jGtd-OZbiEf938zDnyvrLAdo2ESkIjO0j4amtWyU6SXBuBS3AR0jUNbaIi2zaSibPqb5CfiIHEMKaZgAyDw-Oj8Fi7C1u6XGdLIkqU/s1600/pembahasan-soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model A No. 30', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .', 'Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .',
    '["Siswa yang mengikuti pengayaan lebih banyak daripada yang mengikuti perbaikan.", "Banyak siswa yang mendapat nilai terendah ada $3$ siswa.", "Banyak siswa yang mendapat nilai diatas rata-rata ada $19$ siswa.", "Jumlah siswa kelas VI SD Tunas Mulia adalah $20$ siswa."]'::jsonb, '[true, false, true, false]'::jsonb, '{"opsi": ["Siswa yang mengikuti pengayaan lebih banyak daripada yang mengikuti perbaikan.", "Banyak siswa yang mendapat nilai terendah ada $3$ siswa.", "Banyak siswa yang mendapat nilai diatas rata-rata ada $19$ siswa.", "Jumlah siswa kelas VI SD Tunas Mulia adalah $20$ siswa."], "kunci": [true, false, true, false]}'::jsonb,
    'Untuk rata-rata, jumlahkan seluruh nilai lalu bagi dengan banyak data; untuk modus/frekuensi, hitung kemunculan tiap nilai secara teliti.', 'Untuk rata-rata, jumlahkan seluruh nilai lalu bagi dengan banyak data; untuk modus/frekuensi, hitung kemunculan tiap nilai secara teliti.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar; Pernyataan 4: Salah. Pembahasan: Dari informasi pada soal, siswa yang mendapat nilai kurang dari $75$ mengikuti perbaikan. Siswa yang mendapat nilai $75$ ke atas mengikuti pengayaan. Dari gambar yang diberikan kita akan periksa kebenaran dari pernyataan yang diberikan. Siswa yang mengikuti pengayaan lebih banyak daripada yang mengikuti pengayaan.✅ Benar perbaikan $2+4=6$ siswa dan pengayaan $5+5+9+3+2=24$ siswa. Banyak siswa yang mendapat nilai terendah ada $3$ siswa. ❌ Salah siswa yang mendapat nilai terendah ada $2$ siswa Banyak siswa yang mendapat nilai diatas rata-rata ada $19$ siswa. ✅ Benar $\begin{align} \bar{x} &= \dfrac{2 \times 70+4 \times 75+5 \times 80+5 \times 8',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan ilustrasi di atas, tentukan apakah setiap pernyataan berikut Benar atau Salah .'))
      AND COALESCE(qb.options_json::text, '') = '["Siswa yang mengikuti pengayaan lebih banyak daripada yang mengikuti perbaikan.", "Banyak siswa yang mendapat nilai terendah ada $3$ siswa.", "Banyak siswa yang mendapat nilai diatas rata-rata ada $19$ siswa.", "Jumlah siswa kelas VI SD Tunas Mulia adalah $20$ siswa."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Bilangan — Defantri SD Matematika Model F No. 1', 'Hasil dari $280 \times 45+9.660 \div 12= \ldots$', 'Hasil dari $280 \times 45+9.660 \div 12= \ldots$',
    '["$2.065$", "$12.405$", "$12.685$", "$13.405$"]'::jsonb, '3'::jsonb, '{"opsi": ["$2.065$", "$12.405$", "$12.685$", "$13.405$"], "kunci": 3}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (D) $13.405$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Hasil dari $280 \times 45+9.660 \div 12= \ldots$'))
      AND COALESCE(qb.options_json::text, '') = '["$2.065$", "$12.405$", "$12.685$", "$13.405$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 2", "body": "Bu Dina berbelanja kebutuhan dapur di Toko Sembako Murah. Ia membeli $3$ botol\n\nminyak goreng kemasan $2$ Liter dan $7\\ \\text{kg}$ beras. Dina membayar dengan uang dua lembar seratus ribuan dan satu lembar lima puluh ribuan.\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Harga seluruh beras yang dibeli Bu Dina adalah $\\text{Rp}115.500{,}00$.\n\n(2) Harga yang harus dibayar Bu Dina adalah $\\text{Rp}238.500{,}00$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh7LXDqb1ozSxcVDQ4Enq-ADnJbnJmbc1DYmvmixmxOaX_evfH9ME6SK__aE4X0IAZ6gPkoAmD5fgvQNyFQMJ1M4_nm_lJGg5tTHLWGFDCueqo-qofM6zD0YBIVxamio4elfskUxIIMxbCcxgyR52ekXHC8N03wsjqNVfG68m9o_x6mCFhS6sY6NCM5Uj3b/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 2", "body": "Bu Dina berbelanja kebutuhan dapur di Toko Sembako Murah. Ia membeli $3$ botol\n\nminyak goreng kemasan $2$ Liter dan $7\\ \\text{kg}$ beras. Dina membayar dengan uang dua lembar seratus ribuan dan satu lembar lima puluh ribuan.\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Harga seluruh beras yang dibeli Bu Dina adalah $\\text{Rp}115.500{,}00$.\n\n(2) Harga yang harus dibayar Bu Dina adalah $\\text{Rp}238.500{,}00$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh7LXDqb1ozSxcVDQ4Enq-ADnJbnJmbc1DYmvmixmxOaX_evfH9ME6SK__aE4X0IAZ6gPkoAmD5fgvQNyFQMJ1M4_nm_lJGg5tTHLWGFDCueqo-qofM6zD0YBIVxamio4elfskUxIIMxbCcxgyR52ekXHC8N03wsjqNVfG68m9o_x6mCFhS6sY6NCM5Uj3b/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 2", "body": "Bu Dina berbelanja kebutuhan dapur di Toko Sembako Murah. Ia membeli $3$ botol\n\nminyak goreng kemasan $2$ Liter dan $7\\ \\text{kg}$ beras. Dina membayar dengan uang dua lembar seratus ribuan dan satu lembar lima puluh ribuan.\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Harga seluruh beras yang dibeli Bu Dina adalah $\\text{Rp}115.500{,}00$.\n\n(2) Harga yang harus dibayar Bu Dina adalah $\\text{Rp}238.500{,}00$.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh7LXDqb1ozSxcVDQ4Enq-ADnJbnJmbc1DYmvmixmxOaX_evfH9ME6SK__aE4X0IAZ6gPkoAmD5fgvQNyFQMJ1M4_nm_lJGg5tTHLWGFDCueqo-qofM6zD0YBIVxamio4elfskUxIIMxbCcxgyR52ekXHC8N03wsjqNVfG68m9o_x6mCFhS6sY6NCM5Uj3b/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 2', '(3) Uang kembalian yang diterima Bu Dina adalah $\text{Rp}21.500{,}00$.', '(3) Uang kembalian yang diterima Bu Dina adalah $\text{Rp}21.500{,}00$.',
    '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'::jsonb, '1'::jsonb, '{"opsi": ["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"], "kunci": 1}'::jsonb,
    'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Kunci: (B) Pernyataan $1$ dan $3$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('(3) Uang kembalian yang diterima Bu Dina adalah $\text{Rp}21.500{,}00$.'))
      AND COALESCE(qb.options_json::text, '') = '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 3", "body": "Pak Burhan adalah seorang pengrajin batik tulis. Dalam sebulan, Pak Burhan\n\ndapat memproduksi berbagai motif batik. Persediaan batik Pak Burhan sebagai berikut\n\nKain batik tersebut didistribusikan ke sebanyak\n\nbanyaknya toko batik. Setiap toko menerima kain batik dengan motif dan jumlah sama banyak.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEivvy8aDnxRLBHIbGQfcg4ldVhAfyaIvL-pHaGmyMwNi8MAZx-BQbo_fS2JNk3Be7W07UV9RxvrAQep2CPtQdm5UUQDuYjoZ7eLM014pcnO5fgJKCiEX2JEU_tc70OiU5GebOCZwchfiRkFjO1wXczvZ1smyxVeVSq98tsA5Gv6llam8R5dtUEqnEvm6jAk/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 3", "body": "Pak Burhan adalah seorang pengrajin batik tulis. Dalam sebulan, Pak Burhan\n\ndapat memproduksi berbagai motif batik. Persediaan batik Pak Burhan sebagai berikut\n\nKain batik tersebut didistribusikan ke sebanyak\n\nbanyaknya toko batik. Setiap toko menerima kain batik dengan motif dan jumlah sama banyak.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEivvy8aDnxRLBHIbGQfcg4ldVhAfyaIvL-pHaGmyMwNi8MAZx-BQbo_fS2JNk3Be7W07UV9RxvrAQep2CPtQdm5UUQDuYjoZ7eLM014pcnO5fgJKCiEX2JEU_tc70OiU5GebOCZwchfiRkFjO1wXczvZ1smyxVeVSq98tsA5Gv6llam8R5dtUEqnEvm6jAk/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 3", "body": "Pak Burhan adalah seorang pengrajin batik tulis. Dalam sebulan, Pak Burhan\n\ndapat memproduksi berbagai motif batik. Persediaan batik Pak Burhan sebagai berikut\n\nKain batik tersebut didistribusikan ke sebanyak\n\nbanyaknya toko batik. Setiap toko menerima kain batik dengan motif dan jumlah sama banyak.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEivvy8aDnxRLBHIbGQfcg4ldVhAfyaIvL-pHaGmyMwNi8MAZx-BQbo_fS2JNk3Be7W07UV9RxvrAQep2CPtQdm5UUQDuYjoZ7eLM014pcnO5fgJKCiEX2JEU_tc70OiU5GebOCZwchfiRkFjO1wXczvZ1smyxVeVSq98tsA5Gv6llam8R5dtUEqnEvm6jAk/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model F No. 3', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    '["Terdapat $6$ toko batik yang menerima kiriman kain batik.", "Jumlah kain batik yang diterima setiap toko adalah $23$ potong.", "Setiap toko menerima kain batik motif Sido Mukti $2$ potong lebih banyak dari motif Nitik."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Terdapat $6$ toko batik yang menerima kiriman kain batik.", "Jumlah kain batik yang diterima setiap toko adalah $23$ potong.", "Setiap toko menerima kain batik motif Sido Mukti $2$ potong lebih banyak dari motif Nitik."], "kunci": [true, false, true]}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Terdapat $6$ toko batik yang menerima kiriman kain batik.", "Jumlah kain batik yang diterima setiap toko adalah $23$ potong.", "Setiap toko menerima kain batik motif Sido Mukti $2$ potong lebih banyak dari motif Nitik."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 4", "body": "Candra, Galang, dan Riko mengikuti kursus renang di tempat yang sama.\n\nInformasi mengenai jadwal kursus renang sesuai gambar Candra mengambil\n\nPaket $\\text{A}$, Galang mengambil Paket $\\text{B}$, dan Riko mengambil Paket $\\text{C}$.\n\nKapan mereka bertiga kursus renang bersama?\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Mereka bertiga kursus renang\n\nbersama pertama kali pada tanggal\n\n$6$ September $2025$.\n\n(2) Mereka bertiga kursus renang\n\nbersama setiap $21$ hari sekali.\n\n(3) Mereka bertiga kursus renang", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhKqiDRruFZoeX_u-smUmz5y6PaBqIFXDzMSTbVZ2UPiBWnB9vsCZarrsYeYB502WLItyCI_pgokuY1IjVlgFPUJXb_HK6poOrSv3gtmkmp00u50q6kY_UTT_kIimPRxLZyN2_ivXOmXm3ZM2TqEcX2rswV9JCyrf801E10r1zOM1fWvBrHAXhz9XjmYcBH/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 4", "body": "Candra, Galang, dan Riko mengikuti kursus renang di tempat yang sama.\n\nInformasi mengenai jadwal kursus renang sesuai gambar Candra mengambil\n\nPaket $\\text{A}$, Galang mengambil Paket $\\text{B}$, dan Riko mengambil Paket $\\text{C}$.\n\nKapan mereka bertiga kursus renang bersama?\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Mereka bertiga kursus renang\n\nbersama pertama kali pada tanggal\n\n$6$ September $2025$.\n\n(2) Mereka bertiga kursus renang\n\nbersama setiap $21$ hari sekali.\n\n(3) Mereka bertiga kursus renang", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhKqiDRruFZoeX_u-smUmz5y6PaBqIFXDzMSTbVZ2UPiBWnB9vsCZarrsYeYB502WLItyCI_pgokuY1IjVlgFPUJXb_HK6poOrSv3gtmkmp00u50q6kY_UTT_kIimPRxLZyN2_ivXOmXm3ZM2TqEcX2rswV9JCyrf801E10r1zOM1fWvBrHAXhz9XjmYcBH/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 4", "body": "Candra, Galang, dan Riko mengikuti kursus renang di tempat yang sama.\n\nInformasi mengenai jadwal kursus renang sesuai gambar Candra mengambil\n\nPaket $\\text{A}$, Galang mengambil Paket $\\text{B}$, dan Riko mengambil Paket $\\text{C}$.\n\nKapan mereka bertiga kursus renang bersama?\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Mereka bertiga kursus renang\n\nbersama pertama kali pada tanggal\n\n$6$ September $2025$.\n\n(2) Mereka bertiga kursus renang\n\nbersama setiap $21$ hari sekali.\n\n(3) Mereka bertiga kursus renang", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhKqiDRruFZoeX_u-smUmz5y6PaBqIFXDzMSTbVZ2UPiBWnB9vsCZarrsYeYB502WLItyCI_pgokuY1IjVlgFPUJXb_HK6poOrSv3gtmkmp00u50q6kY_UTT_kIimPRxLZyN2_ivXOmXm3ZM2TqEcX2rswV9JCyrf801E10r1zOM1fWvBrHAXhz9XjmYcBH/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 4', 'bersama kedua kali pada tanggal $18$ Oktober $2025$.', 'bersama kedua kali pada tanggal $18$ Oktober $2025$.',
    '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'::jsonb, '1'::jsonb, '{"opsi": ["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"], "kunci": 1}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (B) Pernyataan $1$ dan $3$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('bersama kedua kali pada tanggal $18$ Oktober $2025$.'))
      AND COALESCE(qb.options_json::text, '') = '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 5", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhsZLcp-eFmVPLQ_DCKfIAKXIw-C080jpq5zLEcnd59KF8nnQWDzixKML2iXvZSXGjvnwQxutdDQcakE6KJGUfmFmEZXNbzTNTM9GgFQiGV7I7exdjSEDq3D-N8QCv2BOUM-klgCqlNx8N_uvpTHU5M_arJPWThAiZQsxDwP0jRJYFzExpSEXeUmy_jjvrp/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 5", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhsZLcp-eFmVPLQ_DCKfIAKXIw-C080jpq5zLEcnd59KF8nnQWDzixKML2iXvZSXGjvnwQxutdDQcakE6KJGUfmFmEZXNbzTNTM9GgFQiGV7I7exdjSEDq3D-N8QCv2BOUM-klgCqlNx8N_uvpTHU5M_arJPWThAiZQsxDwP0jRJYFzExpSEXeUmy_jjvrp/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 5", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhsZLcp-eFmVPLQ_DCKfIAKXIw-C080jpq5zLEcnd59KF8nnQWDzixKML2iXvZSXGjvnwQxutdDQcakE6KJGUfmFmEZXNbzTNTM9GgFQiGV7I7exdjSEDq3D-N8QCv2BOUM-klgCqlNx8N_uvpTHU5M_arJPWThAiZQsxDwP0jRJYFzExpSEXeUmy_jjvrp/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 5', 'Pecahan yang senilai dengan gambar tersebut adalah...', 'Pecahan yang senilai dengan gambar tersebut adalah...',
    '["$\\frac{24}{45}$", "$\\frac{15}{36}$", "$\\frac{12}{27}$", "$\\frac{12}{18}$"]'::jsonb, '2'::jsonb, '{"opsi": ["$\\frac{24}{45}$", "$\\frac{15}{36}$", "$\\frac{12}{27}$", "$\\frac{12}{18}$"], "kunci": 2}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (C) $\frac{12}{27}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pecahan yang senilai dengan gambar tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["$\\frac{24}{45}$", "$\\frac{15}{36}$", "$\\frac{12}{27}$", "$\\frac{12}{18}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 6", "body": "Pak Andre memiliki hewan ternak yang terdiri dari ayam dan bebek. Banyak ayam\n$\\frac{3}{5}$ bebek. Jumlah ayam milik Andre adalah $60$ ekor. Selisih ayam dan bebek yang"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 6", "body": "Pak Andre memiliki hewan ternak yang terdiri dari ayam dan bebek. Banyak ayam\n$\\frac{3}{5}$ bebek. Jumlah ayam milik Andre adalah $60$ ekor. Selisih ayam dan bebek yang"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 6", "body": "Pak Andre memiliki hewan ternak yang terdiri dari ayam dan bebek. Banyak ayam\n$\\frac{3}{5}$ bebek. Jumlah ayam milik Andre adalah $60$ ekor. Selisih ayam dan bebek yang"}'::jsonb,
    'Bilangan — Defantri SD Matematika Model F No. 6', 'dimiliki Pak Andre ada ... ekor', 'dimiliki Pak Andre ada ... ekor',
    '["$100$", "$40$", "$36$", "$24$"]'::jsonb, '1'::jsonb, '{"opsi": ["$100$", "$40$", "$36$", "$24$"], "kunci": 1}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (B) $40$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('dimiliki Pak Andre ada ... ekor'))
      AND COALESCE(qb.options_json::text, '') = '["$100$", "$40$", "$36$", "$24$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Bilangan — Defantri SD Matematika Model F No. 7', 'Urutan pecahan dari pecahan terbesar adalah...', 'Urutan pecahan dari pecahan terbesar adalah...',
    '["$1\\frac{2}{5}$; $95\\%$; $0{,}63$ ; $\\frac{25}{40}$; $\\frac{25}{50}$", "$1\\frac{2}{5}$; $95\\%$; $0{,}63$ ; $\\frac{25}{50}$; $\\frac{25}{40}$", "$\\frac{25}{40}$; $\\frac{25}{50}$; $0{,}63$; $95\\%$; $1\\frac{2}{5}$", "$\\frac{25}{50}$; $\\frac{25}{40}$; $0{,}63$; $95\\%$; $1\\frac{2}{5}$"]'::jsonb, '0'::jsonb, '{"opsi": ["$1\\frac{2}{5}$; $95\\%$; $0{,}63$ ; $\\frac{25}{40}$; $\\frac{25}{50}$", "$1\\frac{2}{5}$; $95\\%$; $0{,}63$ ; $\\frac{25}{50}$; $\\frac{25}{40}$", "$\\frac{25}{40}$; $\\frac{25}{50}$; $0{,}63$; $95\\%$; $1\\frac{2}{5}$", "$\\frac{25}{50}$; $\\frac{25}{40}$; $0{,}63$; $95\\%$; $1\\frac{2}{5}$"], "kunci": 0}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (A) $1\frac{2}{5}$; $95\%$; $0{,}63$ ; $\frac{25}{40}$; $\frac{25}{50}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Urutan pecahan dari pecahan terbesar adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["$1\\frac{2}{5}$; $95\\%$; $0{,}63$ ; $\\frac{25}{40}$; $\\frac{25}{50}$", "$1\\frac{2}{5}$; $95\\%$; $0{,}63$ ; $\\frac{25}{50}$; $\\frac{25}{40}$", "$\\frac{25}{40}$; $\\frac{25}{50}$; $0{,}63$; $95\\%$; $1\\frac{2}{5}$", "$\\frac{25}{50}$; $\\frac{25}{40}$; $0{,}63$; $95\\%$; $1\\frac{2}{5}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'none'::public.stimulus_type_enum,
    NULL, NULL, NULL,
    'Bilangan — Defantri SD Matematika Model F No. 8', 'Hasil dari $\frac{7}{8} + 2\frac{1}{5} \times 50\% - 1{,}2$ adalah...', 'Hasil dari $\frac{7}{8} + 2\frac{1}{5} \times 50\% - 1{,}2$ adalah...',
    '["$\\frac{31}{40}$", "$\\frac{27}{80}$", "$1\\frac{39}{40}$", "$1\\frac{1}{40}$"]'::jsonb, '0'::jsonb, '{"opsi": ["$\\frac{31}{40}$", "$\\frac{27}{80}$", "$1\\frac{39}{40}$", "$1\\frac{1}{40}$"], "kunci": 0}'::jsonb,
    'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Samakan bentuk bilangan (misalnya ubah semua ke desimal, persen, atau pecahan berpenyebut sama) sebelum membandingkan atau mengoperasikannya.', 'Kunci: (A) $\frac{31}{40}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Hasil dari $\frac{7}{8} + 2\frac{1}{5} \times 50\% - 1{,}2$ adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["$\\frac{31}{40}$", "$\\frac{27}{80}$", "$1\\frac{39}{40}$", "$1\\frac{1}{40}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 9", "body": "Rina mempunyai pita sepanjang $24\\ \\text{m}$. Pita tersebut digunakan untuk menghias\ntiga kotak kado masing masing membutuhkan $212\\ \\text{m}$. Pita tersebut juga digunakan\nuntuk menghias vas bunga sepanjang $3{,}2\\ \\text{m}$. Selebihnya pita digunakan untuk"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 9", "body": "Rina mempunyai pita sepanjang $24\\ \\text{m}$. Pita tersebut digunakan untuk menghias\ntiga kotak kado masing masing membutuhkan $212\\ \\text{m}$. Pita tersebut juga digunakan\nuntuk menghias vas bunga sepanjang $3{,}2\\ \\text{m}$. Selebihnya pita digunakan untuk"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 9", "body": "Rina mempunyai pita sepanjang $24\\ \\text{m}$. Pita tersebut digunakan untuk menghias\ntiga kotak kado masing masing membutuhkan $212\\ \\text{m}$. Pita tersebut juga digunakan\nuntuk menghias vas bunga sepanjang $3{,}2\\ \\text{m}$. Selebihnya pita digunakan untuk"}'::jsonb,
    'Bilangan — Defantri SD Matematika Model F No. 9', 'membuat tujuh hiasan rambut sama panjang. Masing masing hiasan rambut membutuhkan pita sepanjang....', 'membuat tujuh hiasan rambut sama panjang. Masing masing hiasan rambut membutuhkan pita sepanjang....',
    '["$1{,}90\\ \\text{m}$", "$2{,}00\\ \\text{m}$", "$2{,}04\\ \\text{m}$", "$2{,}10\\ \\text{m}$"]'::jsonb, '0'::jsonb, '{"opsi": ["$1{,}90\\ \\text{m}$", "$2{,}00\\ \\text{m}$", "$2{,}04\\ \\text{m}$", "$2{,}10\\ \\text{m}$"], "kunci": 0}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (A) $1{,}90\ \text{m}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('membuat tujuh hiasan rambut sama panjang. Masing masing hiasan rambut membutuhkan pita sepanjang....'))
      AND COALESCE(qb.options_json::text, '') = '["$1{,}90\\ \\text{m}$", "$2{,}00\\ \\text{m}$", "$2{,}04\\ \\text{m}$", "$2{,}10\\ \\text{m}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 10", "body": "Dias mendapat tugas menyalin peta seperti pada gambar. Jarak sebenarnya\n\nSleman dan Gunungkidul adalah $50\\ \\text{km}$. Dias menggambar peta tersebut menjadi\n\ndua kali lebih besar dari ukuran semula .", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvOkV7nvK6FGgqmRgiV0oyjG5eEvpJoNZrjNSaxKdxTGLVC2GYfnbxJ4FXM-F4mwHuoYeiUFp-FuwDmeyLJWHOQAMHqn5JMcHSaw5Ht7aYZS2EVizV9TZbDcbYpeZZhoGUUOsGjmWzhdri4PCCISa4E-8JeGXV09AXtZSbDOv5smnXhmqfGEgECUElnCr0/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 10", "body": "Dias mendapat tugas menyalin peta seperti pada gambar. Jarak sebenarnya\n\nSleman dan Gunungkidul adalah $50\\ \\text{km}$. Dias menggambar peta tersebut menjadi\n\ndua kali lebih besar dari ukuran semula .", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvOkV7nvK6FGgqmRgiV0oyjG5eEvpJoNZrjNSaxKdxTGLVC2GYfnbxJ4FXM-F4mwHuoYeiUFp-FuwDmeyLJWHOQAMHqn5JMcHSaw5Ht7aYZS2EVizV9TZbDcbYpeZZhoGUUOsGjmWzhdri4PCCISa4E-8JeGXV09AXtZSbDOv5smnXhmqfGEgECUElnCr0/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 10", "body": "Dias mendapat tugas menyalin peta seperti pada gambar. Jarak sebenarnya\n\nSleman dan Gunungkidul adalah $50\\ \\text{km}$. Dias menggambar peta tersebut menjadi\n\ndua kali lebih besar dari ukuran semula .", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvOkV7nvK6FGgqmRgiV0oyjG5eEvpJoNZrjNSaxKdxTGLVC2GYfnbxJ4FXM-F4mwHuoYeiUFp-FuwDmeyLJWHOQAMHqn5JMcHSaw5Ht7aYZS2EVizV9TZbDcbYpeZZhoGUUOsGjmWzhdri4PCCISa4E-8JeGXV09AXtZSbDOv5smnXhmqfGEgECUElnCr0/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 10', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    '["Skala peta sebelum digambar ulang adalah $1 : 5.000.000$", "Jarak pada peta Sleman dan Gunung Kidul setelah digambar ulang adalah $20\\ \\text{cm}$.", "Skala peta setelah digambar ulang adalah $1 : 250.000$"]'::jsonb, '[false, true, true]'::jsonb, '{"opsi": ["Skala peta sebelum digambar ulang adalah $1 : 5.000.000$", "Jarak pada peta Sleman dan Gunung Kidul setelah digambar ulang adalah $20\\ \\text{cm}$.", "Skala peta setelah digambar ulang adalah $1 : 250.000$"], "kunci": [false, true, true]}'::jsonb,
    'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Kunci: Pernyataan 1: Salah; Pernyataan 2: Benar; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Skala peta sebelum digambar ulang adalah $1 : 5.000.000$", "Jarak pada peta Sleman dan Gunung Kidul setelah digambar ulang adalah $20\\ \\text{cm}$.", "Skala peta setelah digambar ulang adalah $1 : 250.000$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 11", "body": "Di sebuah jalan terdapat $25$ lampu penerangan pada salah satu sisi jalan. Jarak\ntanam antar tiang lampu penerangan $50$ meter. Tiang lampu penerangan pertama\ndan terakhir ditanam dengan jarak $30$ meter dari ujung jalan. Panjang jalan"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 11", "body": "Di sebuah jalan terdapat $25$ lampu penerangan pada salah satu sisi jalan. Jarak\ntanam antar tiang lampu penerangan $50$ meter. Tiang lampu penerangan pertama\ndan terakhir ditanam dengan jarak $30$ meter dari ujung jalan. Panjang jalan"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 11", "body": "Di sebuah jalan terdapat $25$ lampu penerangan pada salah satu sisi jalan. Jarak\ntanam antar tiang lampu penerangan $50$ meter. Tiang lampu penerangan pertama\ndan terakhir ditanam dengan jarak $30$ meter dari ujung jalan. Panjang jalan"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 11', 'tersebut adalah....', 'tersebut adalah....',
    '["$1{,}28\\ \\text{km}$", "$1{,}26\\ \\text{km}$", "$1{,}25\\ \\text{km}$", "$1{,}23\\ \\text{km}$"]'::jsonb, '1'::jsonb, '{"opsi": ["$1{,}28\\ \\text{km}$", "$1{,}26\\ \\text{km}$", "$1{,}25\\ \\text{km}$", "$1{,}23\\ \\text{km}$"], "kunci": 1}'::jsonb,
    'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Kunci: (B) $1{,}26\ \text{km}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('tersebut adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$1{,}28\\ \\text{km}$", "$1{,}26\\ \\text{km}$", "$1{,}25\\ \\text{km}$", "$1{,}23\\ \\text{km}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 12", "body": "Seorang pedagang memiliki persediaan minyak goreng $180$ liter. Minyak goreng\ntersebut dikemas ulang ke dalam $20$ jeriken berkapasitas $5.000\\ \\text{ml}$ dan selebihnya"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 12", "body": "Seorang pedagang memiliki persediaan minyak goreng $180$ liter. Minyak goreng\ntersebut dikemas ulang ke dalam $20$ jeriken berkapasitas $5.000\\ \\text{ml}$ dan selebihnya"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 12", "body": "Seorang pedagang memiliki persediaan minyak goreng $180$ liter. Minyak goreng\ntersebut dikemas ulang ke dalam $20$ jeriken berkapasitas $5.000\\ \\text{ml}$ dan selebihnya"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 12', 'jeriken berkapasitas $2\ \text{dm}^{3}$. Banyaknya jeriken yang dibutuhkan adalah....', 'jeriken berkapasitas $2\ \text{dm}^{3}$. Banyaknya jeriken yang dibutuhkan adalah....',
    '["$18\\ \\text{buah}$", "$25\\ \\text{buah}$", "$40\\ \\text{buah}$", "$60\\ \\text{buah}$"]'::jsonb, '3'::jsonb, '{"opsi": ["$18\\ \\text{buah}$", "$25\\ \\text{buah}$", "$40\\ \\text{buah}$", "$60\\ \\text{buah}$"], "kunci": 3}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (D) $60\ \text{buah}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('jeriken berkapasitas $2\ \text{dm}^{3}$. Banyaknya jeriken yang dibutuhkan adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$18\\ \\text{buah}$", "$25\\ \\text{buah}$", "$40\\ \\text{buah}$", "$60\\ \\text{buah}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 13", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhObJKjir8AbqxLZoMjFQhyphenhyphen8TskWfizBx5oHE4ExjfsKMR5V9odMIpdB9B_AJ3dNOqZakiaHQCy18jt7rGYRIyZUU7wvtePjOvjrCNUrzFazm-U4HA_cJsY_RhVip9ehQUXuHMEYmANVj2-Dz5mpW-_7f7VP8aKsLYXBK_TvVgLGx7JO7z-twUrqEfjmueD/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 13", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhObJKjir8AbqxLZoMjFQhyphenhyphen8TskWfizBx5oHE4ExjfsKMR5V9odMIpdB9B_AJ3dNOqZakiaHQCy18jt7rGYRIyZUU7wvtePjOvjrCNUrzFazm-U4HA_cJsY_RhVip9ehQUXuHMEYmANVj2-Dz5mpW-_7f7VP8aKsLYXBK_TvVgLGx7JO7z-twUrqEfjmueD/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 13", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhObJKjir8AbqxLZoMjFQhyphenhyphen8TskWfizBx5oHE4ExjfsKMR5V9odMIpdB9B_AJ3dNOqZakiaHQCy18jt7rGYRIyZUU7wvtePjOvjrCNUrzFazm-U4HA_cJsY_RhVip9ehQUXuHMEYmANVj2-Dz5mpW-_7f7VP8aKsLYXBK_TvVgLGx7JO7z-twUrqEfjmueD/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 13', 'Berat mangga berdasarkan gambar tersebut adalah....', 'Berat mangga berdasarkan gambar tersebut adalah....',
    '["$752\\ \\text{gr}$", "$950\\ \\text{gr}$", "$2.700\\ \\text{gr}$", "$2.750\\ \\text{gr}$"]'::jsonb, '3'::jsonb, '{"opsi": ["$752\\ \\text{gr}$", "$950\\ \\text{gr}$", "$2.700\\ \\text{gr}$", "$2.750\\ \\text{gr}$"], "kunci": 3}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (D) $2.750\ \text{gr}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berat mangga berdasarkan gambar tersebut adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$752\\ \\text{gr}$", "$950\\ \\text{gr}$", "$2.700\\ \\text{gr}$", "$2.750\\ \\text{gr}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 14", "body": "Satya dan Adit mengikuti lomba lari. Catatan waktu yang ditorehkan Satya adalah"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 14", "body": "Satya dan Adit mengikuti lomba lari. Catatan waktu yang ditorehkan Satya adalah"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 14", "body": "Satya dan Adit mengikuti lomba lari. Catatan waktu yang ditorehkan Satya adalah"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 14', '$1$ jam $9$ menit $30$ detik. Adit berlari mencapai garis finis $192$ detik lebih lambat daripada Satya. Catatan waktu yang ditorehkan Adit adalah....', '$1$ jam $9$ menit $30$ detik. Adit berlari mencapai garis finis $192$ detik lebih lambat daripada Satya. Catatan waktu yang ditorehkan Adit adalah....',
    '["$1$ jam $6$ menit $18$ detik", "$1$ jam $6$ menit $32$ detik", "$1$ jam $12$ menit $42$ detik", "$1$ jam $12$ menit $52$ detik"]'::jsonb, '2'::jsonb, '{"opsi": ["$1$ jam $6$ menit $18$ detik", "$1$ jam $6$ menit $32$ detik", "$1$ jam $12$ menit $42$ detik", "$1$ jam $12$ menit $52$ detik"], "kunci": 2}'::jsonb,
    'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Kunci: (C) $1$ jam $12$ menit $42$ detik',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('$1$ jam $9$ menit $30$ detik. Adit berlari mencapai garis finis $192$ detik lebih lambat daripada Satya. Catatan waktu yang ditorehkan Adit adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$1$ jam $6$ menit $18$ detik", "$1$ jam $6$ menit $32$ detik", "$1$ jam $12$ menit $42$ detik", "$1$ jam $12$ menit $52$ detik"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model F',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 15", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjiT54zf5I8RaXs9OsoYvCUeZMzbs9wAX_nST2UFf_8iV3N33d4J9kehTN7UwLNfNraDklZk3L6d8xYIUTnzl_SLwP-fw2aX8-rOIbsb9N_6yYj1sOW8y_Zg5KXmny3TbNcCCmwZ6mKcc2lrv6wd1tqa5e7yVmJV91cP3X5SbK0wagmCqTwA3z1NTOr266a/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 15", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjiT54zf5I8RaXs9OsoYvCUeZMzbs9wAX_nST2UFf_8iV3N33d4J9kehTN7UwLNfNraDklZk3L6d8xYIUTnzl_SLwP-fw2aX8-rOIbsb9N_6yYj1sOW8y_Zg5KXmny3TbNcCCmwZ6mKcc2lrv6wd1tqa5e7yVmJV91cP3X5SbK0wagmCqTwA3z1NTOr266a/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 15", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjiT54zf5I8RaXs9OsoYvCUeZMzbs9wAX_nST2UFf_8iV3N33d4J9kehTN7UwLNfNraDklZk3L6d8xYIUTnzl_SLwP-fw2aX8-rOIbsb9N_6yYj1sOW8y_Zg5KXmny3TbNcCCmwZ6mKcc2lrv6wd1tqa5e7yVmJV91cP3X5SbK0wagmCqTwA3z1NTOr266a/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model F No. 15', 'Beni dan Rudi sepakat pergi ke lapangan. Rudi dan Beni berangkat dari rumah masing-masing mengendarai sepeda. Rudi berangkat pukul $06.00$ dari rumah bersepeda dengan kecepatan rata-rata $9\ \text{km/jam}$. Beni berangkat $4$ menit setelah Rudi. Agar sampai di lapangan bersamaan waktunya dengan Rudi, kecepatan rata-rata Beni bersepeda adalah....', 'Beni dan Rudi sepakat pergi ke lapangan. Rudi dan Beni berangkat dari rumah masing-masing mengendarai sepeda. Rudi berangkat pukul $06.00$ dari rumah bersepeda dengan kecepatan rata-rata $9\ \text{km/jam}$. Beni berangkat $4$ menit setelah Rudi. Agar sampai di lapangan bersamaan waktunya dengan Rudi, kecepatan rata-rata Beni bersepeda adalah....',
    '["$4{,}5\\ \\text{km/jam}$", "$6\\ \\text{km/jam}$", "$8\\ \\text{km/jam}$", "$9\\ \\text{km/jam}$"]'::jsonb, '3'::jsonb, '{"opsi": ["$4{,}5\\ \\text{km/jam}$", "$6\\ \\text{km/jam}$", "$8\\ \\text{km/jam}$", "$9\\ \\text{km/jam}$"], "kunci": 3}'::jsonb,
    'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Kunci: (D) $9\ \text{km/jam}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Beni dan Rudi sepakat pergi ke lapangan. Rudi dan Beni berangkat dari rumah masing-masing mengendarai sepeda. Rudi berangkat pukul $06.00$ dari rumah bersepeda dengan kecepatan rata-rata $9\ \text{km/jam}$. Beni berangkat $4$ menit setelah Rudi. Agar sampai di lapangan bersamaan waktunya dengan Rudi, kecepatan rata-rata Beni bersepeda adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$4{,}5\\ \\text{km/jam}$", "$6\\ \\text{km/jam}$", "$8\\ \\text{km/jam}$", "$9\\ \\text{km/jam}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 16", "body": "Saskia mendapat tugas dari guru untuk mengukur sudut pada bangun layang-layang . Hasil pengukuran Saskia seperti gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg8ZCNrt0KaMyzsus0Pi3kCWh__ttFDydSpuQgLGb2TP5hs3mJaMp_JAhTkB6JTYmbV9B76CjruOkvpnfYs_qn7atVtAqhmmyS0OY31Rac7oo6YY2yvHJ3l6kzKlHE_QGu5YFgg3S9mHeAaHL6mukFUoDCTbuaFA-p5x5uSn1pUFxF-pFPTZ0LbmqACFZF1/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 16", "body": "Saskia mendapat tugas dari guru untuk mengukur sudut pada bangun layang-layang . Hasil pengukuran Saskia seperti gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg8ZCNrt0KaMyzsus0Pi3kCWh__ttFDydSpuQgLGb2TP5hs3mJaMp_JAhTkB6JTYmbV9B76CjruOkvpnfYs_qn7atVtAqhmmyS0OY31Rac7oo6YY2yvHJ3l6kzKlHE_QGu5YFgg3S9mHeAaHL6mukFUoDCTbuaFA-p5x5uSn1pUFxF-pFPTZ0LbmqACFZF1/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 16", "body": "Saskia mendapat tugas dari guru untuk mengukur sudut pada bangun layang-layang . Hasil pengukuran Saskia seperti gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg8ZCNrt0KaMyzsus0Pi3kCWh__ttFDydSpuQgLGb2TP5hs3mJaMp_JAhTkB6JTYmbV9B76CjruOkvpnfYs_qn7atVtAqhmmyS0OY31Rac7oo6YY2yvHJ3l6kzKlHE_QGu5YFgg3S9mHeAaHL6mukFUoDCTbuaFA-p5x5uSn1pUFxF-pFPTZ0LbmqACFZF1/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 16', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    '["Besar sudut $PSR$ adalah $95^{\\circ}$", "Besar sudut $SPQ$ adalah $70^{\\circ}$", "Jumlah sudut $PQR$ dan sudut $QRS$ adalah $165^{\\circ}$"]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Besar sudut $PSR$ adalah $95^{\\circ}$", "Besar sudut $SPQ$ adalah $70^{\\circ}$", "Jumlah sudut $PQR$ dan sudut $QRS$ adalah $165^{\\circ}$"], "kunci": [true, false, true]}'::jsonb,
    'Ingat sifat jumlah sudut (garis lurus = 180°, segitiga = 180°, sudut siku-siku = 90°, atau sudut pada jam = 30° per angka).', 'Ingat sifat jumlah sudut (garis lurus = 180°, segitiga = 180°, sudut siku-siku = 90°, atau sudut pada jam = 30° per angka).', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Besar sudut $PSR$ adalah $95^{\\circ}$", "Besar sudut $SPQ$ adalah $70^{\\circ}$", "Jumlah sudut $PQR$ dan sudut $QRS$ adalah $165^{\\circ}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 17", "body": "Reza mendata ciri-ciri bangun datar sebagai berikut:\n(1) Memiliki empat buah sisi sama panjang.\n(2) Memiliki dua pasang sisi sama panjang.\n(3) Memiliki sepasang sudut berhadapan sama besar.\n(4) Kedua diagonal berpotongan tidak tegak lurus.\n(5) Salah satu diagonal membagi diagonal lainnya menjadi dua bagian sama panjang"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 17", "body": "Reza mendata ciri-ciri bangun datar sebagai berikut:\n(1) Memiliki empat buah sisi sama panjang.\n(2) Memiliki dua pasang sisi sama panjang.\n(3) Memiliki sepasang sudut berhadapan sama besar.\n(4) Kedua diagonal berpotongan tidak tegak lurus.\n(5) Salah satu diagonal membagi diagonal lainnya menjadi dua bagian sama panjang"}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 17", "body": "Reza mendata ciri-ciri bangun datar sebagai berikut:\n(1) Memiliki empat buah sisi sama panjang.\n(2) Memiliki dua pasang sisi sama panjang.\n(3) Memiliki sepasang sudut berhadapan sama besar.\n(4) Kedua diagonal berpotongan tidak tegak lurus.\n(5) Salah satu diagonal membagi diagonal lainnya menjadi dua bagian sama panjang"}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model F No. 17', 'Dari pernyataan tersebut yang merupakan ciri-ciri layang-layang adalah....', 'Dari pernyataan tersebut yang merupakan ciri-ciri layang-layang adalah....',
    '["$1$, $2$, dan $3$", "$1$, $2$, dan $4$", "$2$, $3$, dan $4$", "$2$, $3$, dan $5$"]'::jsonb, '3'::jsonb, '{"opsi": ["$1$, $2$, dan $3$", "$1$, $2$, dan $4$", "$2$, $3$, dan $4$", "$2$, $3$, dan $5$"], "kunci": 3}'::jsonb,
    'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Hitung harga setelah diskon/total belanja tiap jenis barang terlebih dahulu, lalu kurangkan dari jumlah uang yang dibayarkan.', 'Kunci: (D) $2$, $3$, dan $5$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Dari pernyataan tersebut yang merupakan ciri-ciri layang-layang adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$1$, $2$, dan $3$", "$1$, $2$, dan $4$", "$2$, $3$, dan $4$", "$2$, $3$, dan $5$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 18", "body": "Pak Hadi memiliki kebun seperti gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh7Gs1jijFTUFg0k-pIYSmVRTbT0YLPo3F-iP9YY5paQfPec8Vbf3cwXVWOXgg3r1mglepbI4OryojMCssViLB__fXctl8qcMtMEov_aH2dmcnObq5-3NC8qZ2ll8wApJQ__Bh48osch107wnhC090cFS2PTXgYD86jnUdQ3pbWEO47Wwnf6IV5ik2C8FgP/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 18", "body": "Pak Hadi memiliki kebun seperti gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh7Gs1jijFTUFg0k-pIYSmVRTbT0YLPo3F-iP9YY5paQfPec8Vbf3cwXVWOXgg3r1mglepbI4OryojMCssViLB__fXctl8qcMtMEov_aH2dmcnObq5-3NC8qZ2ll8wApJQ__Bh48osch107wnhC090cFS2PTXgYD86jnUdQ3pbWEO47Wwnf6IV5ik2C8FgP/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 18", "body": "Pak Hadi memiliki kebun seperti gambar berikut.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh7Gs1jijFTUFg0k-pIYSmVRTbT0YLPo3F-iP9YY5paQfPec8Vbf3cwXVWOXgg3r1mglepbI4OryojMCssViLB__fXctl8qcMtMEov_aH2dmcnObq5-3NC8qZ2ll8wApJQ__Bh48osch107wnhC090cFS2PTXgYD86jnUdQ3pbWEO47Wwnf6IV5ik2C8FgP/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 18', 'Pak Hadi mempunyai sebidang kebun seperti gambar. Di sekeliling kebun diberi pagar baja ringan dengan tiang pancang. Jarak antar tiang adalah $2$ meter. Banyak tiang ada sebanyak....', 'Pak Hadi mempunyai sebidang kebun seperti gambar. Di sekeliling kebun diberi pagar baja ringan dengan tiang pancang. Jarak antar tiang adalah $2$ meter. Banyak tiang ada sebanyak....',
    '["$40\\ \\text{buah}$", "$41\\ \\text{buah}$", "$50\\ \\text{buah}$", "$51\\ \\text{buah}$"]'::jsonb, '3'::jsonb, '{"opsi": ["$40\\ \\text{buah}$", "$41\\ \\text{buah}$", "$50\\ \\text{buah}$", "$51\\ \\text{buah}$"], "kunci": 3}'::jsonb,
    'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Kunci: (D) $51\ \text{buah}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Pak Hadi mempunyai sebidang kebun seperti gambar. Di sekeliling kebun diberi pagar baja ringan dengan tiang pancang. Jarak antar tiang adalah $2$ meter. Banyak tiang ada sebanyak....'))
      AND COALESCE(qb.options_json::text, '') = '["$40\\ \\text{buah}$", "$41\\ \\text{buah}$", "$50\\ \\text{buah}$", "$51\\ \\text{buah}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 19", "body": "Nadia mendapatkan tugas membuat bingkai foto dari kertas karton. Ukuran foto\nyang ditempel adalah $30\\ \\text{cm} \\times 25\\ \\text{cm}$. Nadia memberi jarak $5\\ \\text{cm}$ di setiap sisi\nantara foto dan tepi bingkai. Bagian tepi luar bingkai dihias dengan pita.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 19", "body": "Nadia mendapatkan tugas membuat bingkai foto dari kertas karton. Ukuran foto\nyang ditempel adalah $30\\ \\text{cm} \\times 25\\ \\text{cm}$. Nadia memberi jarak $5\\ \\text{cm}$ di setiap sisi\nantara foto dan tepi bingkai. Bagian tepi luar bingkai dihias dengan pita.", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 19", "body": "Nadia mendapatkan tugas membuat bingkai foto dari kertas karton. Ukuran foto\nyang ditempel adalah $30\\ \\text{cm} \\times 25\\ \\text{cm}$. Nadia memberi jarak $5\\ \\text{cm}$ di setiap sisi\nantara foto dan tepi bingkai. Bagian tepi luar bingkai dihias dengan pita.", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 19', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    '["Luas kertas karton paling sedikit yang diperlukan Nadia adalah $1.400\\ \\text{cm}^{2}$.", "Pita yang dibutuhkan Nadia untuk menghias tepi luar bingkai sepanjang $75\\ \\text{cm}$.", "Selisih luas bingkai dan luas foto adalah $650\\ \\text{cm}^{2}$."]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Luas kertas karton paling sedikit yang diperlukan Nadia adalah $1.400\\ \\text{cm}^{2}$.", "Pita yang dibutuhkan Nadia untuk menghias tepi luar bingkai sepanjang $75\\ \\text{cm}$.", "Selisih luas bingkai dan luas foto adalah $650\\ \\text{cm}^{2}$."], "kunci": [true, false, true]}'::jsonb,
    'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Ingat rumus Skala = Jarak Peta ÷ Jarak Sebenarnya, dan pastikan menyamakan satuan (1 km = 100.000 cm).', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Luas kertas karton paling sedikit yang diperlukan Nadia adalah $1.400\\ \\text{cm}^{2}$.", "Pita yang dibutuhkan Nadia untuk menghias tepi luar bingkai sepanjang $75\\ \\text{cm}$.", "Selisih luas bingkai dan luas foto adalah $650\\ \\text{cm}^{2}$."]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 20", "body": "Pak Jukri mempunyai sebidang tanah. Tanah tersebut digunakan untuk menanam\n\njagung. Ukuran dan bentuk tanah Pak Jukri seperti pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjsZ5HP-rYUhUeK7tSh6sMVokDz8mtKSqe7Rv0JfJACnUcTHMwNWG95pCcLhz4UfoTS-jeWeXzryGuOKfG8tlnoGjk_wKJFaPM7pPzDuopzgRKxoZ8GY9O4DeclphKgzAbqEUim5pMsNjm0Gb6yO2Jeg8_0Oe-uOYN4lC3uZb6X5kc-vmiuN4lpdBeyRXuV/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 20", "body": "Pak Jukri mempunyai sebidang tanah. Tanah tersebut digunakan untuk menanam\n\njagung. Ukuran dan bentuk tanah Pak Jukri seperti pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjsZ5HP-rYUhUeK7tSh6sMVokDz8mtKSqe7Rv0JfJACnUcTHMwNWG95pCcLhz4UfoTS-jeWeXzryGuOKfG8tlnoGjk_wKJFaPM7pPzDuopzgRKxoZ8GY9O4DeclphKgzAbqEUim5pMsNjm0Gb6yO2Jeg8_0Oe-uOYN4lC3uZb6X5kc-vmiuN4lpdBeyRXuV/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 20", "body": "Pak Jukri mempunyai sebidang tanah. Tanah tersebut digunakan untuk menanam\n\njagung. Ukuran dan bentuk tanah Pak Jukri seperti pada gambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjsZ5HP-rYUhUeK7tSh6sMVokDz8mtKSqe7Rv0JfJACnUcTHMwNWG95pCcLhz4UfoTS-jeWeXzryGuOKfG8tlnoGjk_wKJFaPM7pPzDuopzgRKxoZ8GY9O4DeclphKgzAbqEUim5pMsNjm0Gb6yO2Jeg8_0Oe-uOYN4lC3uZb6X5kc-vmiuN4lpdBeyRXuV/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 20', 'Luas tanah Pak Jukri adalah....', 'Luas tanah Pak Jukri adalah....',
    '["$432\\ \\text{m}^{2}$", "$624\\ \\text{m}^{2}$", "$864\\ \\text{m}^{2}$", "$936\\ \\text{m}^{2}$"]'::jsonb, '2'::jsonb, '{"opsi": ["$432\\ \\text{m}^{2}$", "$624\\ \\text{m}^{2}$", "$864\\ \\text{m}^{2}$", "$936\\ \\text{m}^{2}$"], "kunci": 2}'::jsonb,
    'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Kunci: (C) $864\ \text{m}^{2}$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Luas tanah Pak Jukri adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["$432\\ \\text{m}^{2}$", "$624\\ \\text{m}^{2}$", "$864\\ \\text{m}^{2}$", "$936\\ \\text{m}^{2}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 21", "body": "Pak Harun memiliki sebidang tanah pekarangan Ia merancang pekarangannya\n\ndengan ukuran dan bentuk seperti pada gambar.\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Luas kolam dan halaman adalah $126\\ \\text{m}^{2}$\n\n(2) Luas taman setengah dari luas halaman.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjt9lOxCvYU-S4po-Ii5dvDFsaMxlPJWow8RwpgSkp7Ci2Zoj1ZDuquh5q38Z8nq7dpxt_pUsJNQtPkH6Yo3WNJJU4tj6Po3_8FQnRjgY2_dVcDAsLt36HrmeJ9ZnGIB46327mG3G5PzpKdgIheD8_hVgTJh5j7JumjIzJIztFTBp40OcbkB_xfp_15du_J/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 21", "body": "Pak Harun memiliki sebidang tanah pekarangan Ia merancang pekarangannya\n\ndengan ukuran dan bentuk seperti pada gambar.\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Luas kolam dan halaman adalah $126\\ \\text{m}^{2}$\n\n(2) Luas taman setengah dari luas halaman.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjt9lOxCvYU-S4po-Ii5dvDFsaMxlPJWow8RwpgSkp7Ci2Zoj1ZDuquh5q38Z8nq7dpxt_pUsJNQtPkH6Yo3WNJJU4tj6Po3_8FQnRjgY2_dVcDAsLt36HrmeJ9ZnGIB46327mG3G5PzpKdgIheD8_hVgTJh5j7JumjIzJIztFTBp40OcbkB_xfp_15du_J/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 21", "body": "Pak Harun memiliki sebidang tanah pekarangan Ia merancang pekarangannya\n\ndengan ukuran dan bentuk seperti pada gambar.\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Luas kolam dan halaman adalah $126\\ \\text{m}^{2}$\n\n(2) Luas taman setengah dari luas halaman.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjt9lOxCvYU-S4po-Ii5dvDFsaMxlPJWow8RwpgSkp7Ci2Zoj1ZDuquh5q38Z8nq7dpxt_pUsJNQtPkH6Yo3WNJJU4tj6Po3_8FQnRjgY2_dVcDAsLt36HrmeJ9ZnGIB46327mG3G5PzpKdgIheD8_hVgTJh5j7JumjIzJIztFTBp40OcbkB_xfp_15du_J/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 21', '(3) Luas tanah pekarangan Pak Harun adalah $361\ \text{m}^{2}$', '(3) Luas tanah pekarangan Pak Harun adalah $361\ \text{m}^{2}$',
    '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'::jsonb, '1'::jsonb, '{"opsi": ["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"], "kunci": 1}'::jsonb,
    'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Identifikasi bentuk bangun datar (atau pecah bangun gabungan menjadi bangun sederhana), lalu terapkan rumus keliling/luas yang sesuai.', 'Kunci: (B) Pernyataan $1$ dan $3$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('(3) Luas tanah pekarangan Pak Harun adalah $361\ \text{m}^{2}$'))
      AND COALESCE(qb.options_json::text, '') = '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 22", "body": "Perhatikan jaring jaring berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEih6f3sgKEbCG4RUO1iWnikzR8f8CkFrufOUOyPaJI1Qpg49w-dteuvnV3YAc4B6dLvCq4xPVPvR_YQyIDL8UvnbmkQBIraVRr3b0fabC3rAsdq8YzZGd4FfeHvGaJtwkCdBlGQAZja_x-7Z6h6-e0f5n3eNxdpeu90-glXwcih3nnCyzl9q-ZAKBc6OLpn/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 22", "body": "Perhatikan jaring jaring berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEih6f3sgKEbCG4RUO1iWnikzR8f8CkFrufOUOyPaJI1Qpg49w-dteuvnV3YAc4B6dLvCq4xPVPvR_YQyIDL8UvnbmkQBIraVRr3b0fabC3rAsdq8YzZGd4FfeHvGaJtwkCdBlGQAZja_x-7Z6h6-e0f5n3eNxdpeu90-glXwcih3nnCyzl9q-ZAKBc6OLpn/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 22", "body": "Perhatikan jaring jaring berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEih6f3sgKEbCG4RUO1iWnikzR8f8CkFrufOUOyPaJI1Qpg49w-dteuvnV3YAc4B6dLvCq4xPVPvR_YQyIDL8UvnbmkQBIraVRr3b0fabC3rAsdq8YzZGd4FfeHvGaJtwkCdBlGQAZja_x-7Z6h6-e0f5n3eNxdpeu90-glXwcih3nnCyzl9q-ZAKBc6OLpn/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 22', 'Kubus yang terbentuk berdasarkan jaring-jaring tersebut adalah...', 'Kubus yang terbentuk berdasarkan jaring-jaring tersebut adalah...',
    '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgi89dQw3T53jNYToUycgWc7o52jcir24J04_qhwQaLxcZogHRGgUm-lx2sUFZirGru_kiHPKIZlArIB1keqCGHC6wV7QF2O3NFryG9O_nS8jtpEflE-2VS9CgMac0Y69LDuad01tfJNB1OGmRATpP0fFeI5uO8PTftl1qdmECv8OQVEcNkHRaaKjrR4V1q/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi4t16p3_lCe3GDXoAkT5iyhK-xBTiCQqWBLc-b1ZIgjrnml-kLzkKvfZHtSUOte60BfO48i_CCS3Bz-gafqvfWWET5cp7-t91CsPKQAYCbu7GAKSewGox0KK7ZIhyH5IV3UJNJJIuGMuinMp1_VuRnmE2ytZXV5YbmZa3dBH5BDRmjWuC18iKRBuLyk0rc/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhFFNxvYxGJimx0jJ797YLmkVHGMAWloctKIO7Tspc6euEuG_ixPqgftP96tmavKgif5dHTWMdi-LtFStiVTMcKcfHVvd1otM4FhtQOECSQYoUMNFNdvc-2XcoDw-rXvwFSuu99ol0JBZdIOEFga4vv52QOUIDtnVIWjxq9fpu_Pk0pmQcry9DWdKsG0lTB/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEganQ6I5ZtA1GxFN5FqMTi09Wcgq21oN0BdfUxAaEB0bjAe_EQnSzeBmWOOl9J9r73rTTDt8V63AwLdlf8q1EIPke8vHLTa4hq68w4a2HD2DD8wHAFpy5Hx4qL0VBybgeyOpL7UhtkQ1v1CyZtoVjioSVJLqcybS2rG43fFN0s4aStgycR4Qx7BIjmbBgwE/s1600/soal-tka-sd-matematika.jpg]"]'::jsonb, '2'::jsonb, '{"opsi": ["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgi89dQw3T53jNYToUycgWc7o52jcir24J04_qhwQaLxcZogHRGgUm-lx2sUFZirGru_kiHPKIZlArIB1keqCGHC6wV7QF2O3NFryG9O_nS8jtpEflE-2VS9CgMac0Y69LDuad01tfJNB1OGmRATpP0fFeI5uO8PTftl1qdmECv8OQVEcNkHRaaKjrR4V1q/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi4t16p3_lCe3GDXoAkT5iyhK-xBTiCQqWBLc-b1ZIgjrnml-kLzkKvfZHtSUOte60BfO48i_CCS3Bz-gafqvfWWET5cp7-t91CsPKQAYCbu7GAKSewGox0KK7ZIhyH5IV3UJNJJIuGMuinMp1_VuRnmE2ytZXV5YbmZa3dBH5BDRmjWuC18iKRBuLyk0rc/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhFFNxvYxGJimx0jJ797YLmkVHGMAWloctKIO7Tspc6euEuG_ixPqgftP96tmavKgif5dHTWMdi-LtFStiVTMcKcfHVvd1otM4FhtQOECSQYoUMNFNdvc-2XcoDw-rXvwFSuu99ol0JBZdIOEFga4vv52QOUIDtnVIWjxq9fpu_Pk0pmQcry9DWdKsG0lTB/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEganQ6I5ZtA1GxFN5FqMTi09Wcgq21oN0BdfUxAaEB0bjAe_EQnSzeBmWOOl9J9r73rTTDt8V63AwLdlf8q1EIPke8vHLTa4hq68w4a2HD2DD8wHAFpy5Hx4qL0VBybgeyOpL7UhtkQ1v1CyZtoVjioSVJLqcybS2rG43fFN0s4aStgycR4Qx7BIjmbBgwE/s1600/soal-tka-sd-matematika.jpg]"], "kunci": 2}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (C) [Gambar]',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Kubus yang terbentuk berdasarkan jaring-jaring tersebut adalah...'))
      AND COALESCE(qb.options_json::text, '') = '["[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgi89dQw3T53jNYToUycgWc7o52jcir24J04_qhwQaLxcZogHRGgUm-lx2sUFZirGru_kiHPKIZlArIB1keqCGHC6wV7QF2O3NFryG9O_nS8jtpEflE-2VS9CgMac0Y69LDuad01tfJNB1OGmRATpP0fFeI5uO8PTftl1qdmECv8OQVEcNkHRaaKjrR4V1q/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi4t16p3_lCe3GDXoAkT5iyhK-xBTiCQqWBLc-b1ZIgjrnml-kLzkKvfZHtSUOte60BfO48i_CCS3Bz-gafqvfWWET5cp7-t91CsPKQAYCbu7GAKSewGox0KK7ZIhyH5IV3UJNJJIuGMuinMp1_VuRnmE2ytZXV5YbmZa3dBH5BDRmjWuC18iKRBuLyk0rc/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhFFNxvYxGJimx0jJ797YLmkVHGMAWloctKIO7Tspc6euEuG_ixPqgftP96tmavKgif5dHTWMdi-LtFStiVTMcKcfHVvd1otM4FhtQOECSQYoUMNFNdvc-2XcoDw-rXvwFSuu99ol0JBZdIOEFga4vv52QOUIDtnVIWjxq9fpu_Pk0pmQcry9DWdKsG0lTB/s1600/soal-tka-sd-matematika.jpg]", "[IMG:https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEganQ6I5ZtA1GxFN5FqMTi09Wcgq21oN0BdfUxAaEB0bjAe_EQnSzeBmWOOl9J9r73rTTDt8V63AwLdlf8q1EIPke8vHLTa4hq68w4a2HD2DD8wHAFpy5Hx4qL0VBybgeyOpL7UhtkQ1v1CyZtoVjioSVJLqcybS2rG43fFN0s4aStgycR4Qx7BIjmbBgwE/s1600/soal-tka-sd-matematika.jpg]"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 23", "body": "Rendi menemukan kardus besar berisi kardus-kardus kecil berbentuk seperti gambar berikut!\n\nBerapa banyak kardus kecil dalam kardus besar?\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Di dalam kardus besar terdapat $19$ kardus kecil.\n\n(2) Tinggi kardus besar sama dengan $3$ kardus kecil.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiP3VDMqECcUHUR_72J-XJYP4Y9WvR1k88Lx8REuuwOFJOGQOjsNPHG3Np0ZNCHD5HfG4f1rhYTDwIJQL3uwWlR_Xu6zFF9qSWxEsP5Jq5hOCsU-82kEiBT7PntuIcBNYXnI5fP8MB8i8o9ZgNaJePrNrV91ECLtNTMFFsnVV8utxmtTSHMChqOT6vCvrJx/s1600/soal-tka-sd-matematika.jpg", "extra_images": ["https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhF7qLYOq82Y-O-gpon_78KNHkAVHnnDb6rieayPle4NUGwMKqk4EIlMDMX0NBHscvvVrKhJ8pDOrW-edqEsm7Bg5voqx2rg4WdS2PtBnzycujveeiDOliaIVP7I_jOR_xySpXf-ePd1dvFRIS7LrdG2RpJfNIBut3Dn7Ui_WicwMqGw4FcwmUWfHvJVY95/s1600/soal-tka-sd-matematika.jpg"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 23", "body": "Rendi menemukan kardus besar berisi kardus-kardus kecil berbentuk seperti gambar berikut!\n\nBerapa banyak kardus kecil dalam kardus besar?\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Di dalam kardus besar terdapat $19$ kardus kecil.\n\n(2) Tinggi kardus besar sama dengan $3$ kardus kecil.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiP3VDMqECcUHUR_72J-XJYP4Y9WvR1k88Lx8REuuwOFJOGQOjsNPHG3Np0ZNCHD5HfG4f1rhYTDwIJQL3uwWlR_Xu6zFF9qSWxEsP5Jq5hOCsU-82kEiBT7PntuIcBNYXnI5fP8MB8i8o9ZgNaJePrNrV91ECLtNTMFFsnVV8utxmtTSHMChqOT6vCvrJx/s1600/soal-tka-sd-matematika.jpg", "extra_images": ["https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhF7qLYOq82Y-O-gpon_78KNHkAVHnnDb6rieayPle4NUGwMKqk4EIlMDMX0NBHscvvVrKhJ8pDOrW-edqEsm7Bg5voqx2rg4WdS2PtBnzycujveeiDOliaIVP7I_jOR_xySpXf-ePd1dvFRIS7LrdG2RpJfNIBut3Dn7Ui_WicwMqGw4FcwmUWfHvJVY95/s1600/soal-tka-sd-matematika.jpg"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 23", "body": "Rendi menemukan kardus besar berisi kardus-kardus kecil berbentuk seperti gambar berikut!\n\nBerapa banyak kardus kecil dalam kardus besar?\n\nBerdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Di dalam kardus besar terdapat $19$ kardus kecil.\n\n(2) Tinggi kardus besar sama dengan $3$ kardus kecil.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiP3VDMqECcUHUR_72J-XJYP4Y9WvR1k88Lx8REuuwOFJOGQOjsNPHG3Np0ZNCHD5HfG4f1rhYTDwIJQL3uwWlR_Xu6zFF9qSWxEsP5Jq5hOCsU-82kEiBT7PntuIcBNYXnI5fP8MB8i8o9ZgNaJePrNrV91ECLtNTMFFsnVV8utxmtTSHMChqOT6vCvrJx/s1600/soal-tka-sd-matematika.jpg", "extra_images": ["https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhF7qLYOq82Y-O-gpon_78KNHkAVHnnDb6rieayPle4NUGwMKqk4EIlMDMX0NBHscvvVrKhJ8pDOrW-edqEsm7Bg5voqx2rg4WdS2PtBnzycujveeiDOliaIVP7I_jOR_xySpXf-ePd1dvFRIS7LrdG2RpJfNIBut3Dn7Ui_WicwMqGw4FcwmUWfHvJVY95/s1600/soal-tka-sd-matematika.jpg"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model F No. 23', '(3) Susunan kardus kardus kecil dilihat dari atas', '(3) Susunan kardus kardus kecil dilihat dari atas',
    '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'::jsonb, '0'::jsonb, '{"opsi": ["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"], "kunci": 0}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (A) Pernyataan $1$ dan $2$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('(3) Susunan kardus kardus kecil dilihat dari atas'))
      AND COALESCE(qb.options_json::text, '') = '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 24", "body": "Pak Bima menguras sebuah akuarium dengan bentuk dan ukuran seperti pada\n\ngambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiiobsDmELamIJap8d9h6dig3r5Q8KNZMyYpdFEydyRK8BNOsBIfWe0Co2gPovaKg6xAL-J9efz3vamtoY2Z8PNMauUZFlFkuHb9hvz6iCe3tn8jOMYX4BNKAv3hZ2eT7WU8WiKeSkbrduesuZSIJeyvI4SRd3apVh8fPgocQ-WTvTmjK1DAFJxGbBy2l92/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 24", "body": "Pak Bima menguras sebuah akuarium dengan bentuk dan ukuran seperti pada\n\ngambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiiobsDmELamIJap8d9h6dig3r5Q8KNZMyYpdFEydyRK8BNOsBIfWe0Co2gPovaKg6xAL-J9efz3vamtoY2Z8PNMauUZFlFkuHb9hvz6iCe3tn8jOMYX4BNKAv3hZ2eT7WU8WiKeSkbrduesuZSIJeyvI4SRd3apVh8fPgocQ-WTvTmjK1DAFJxGbBy2l92/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 24", "body": "Pak Bima menguras sebuah akuarium dengan bentuk dan ukuran seperti pada\n\ngambar.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiiobsDmELamIJap8d9h6dig3r5Q8KNZMyYpdFEydyRK8BNOsBIfWe0Co2gPovaKg6xAL-J9efz3vamtoY2Z8PNMauUZFlFkuHb9hvz6iCe3tn8jOMYX4BNKAv3hZ2eT7WU8WiKeSkbrduesuZSIJeyvI4SRd3apVh8fPgocQ-WTvTmjK1DAFJxGbBy2l92/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 24', 'Setelah akuarium tersebut kosong, Pak Bima mengisi akuarium tersebut dengan air menggunakan ember. Akuarium diisi air $\frac{2}{3}$ bagian dari kapasitas penuh. Banyak air yang diperlukan Pak Bima ada sebanyak....', 'Setelah akuarium tersebut kosong, Pak Bima mengisi akuarium tersebut dengan air menggunakan ember. Akuarium diisi air $\frac{2}{3}$ bagian dari kapasitas penuh. Banyak air yang diperlukan Pak Bima ada sebanyak....',
    '["$13$ ember", "$24$ ember", "$27$ ember", "$40$ ember"]'::jsonb, '2'::jsonb, '{"opsi": ["$13$ ember", "$24$ ember", "$27$ ember", "$40$ ember"], "kunci": 2}'::jsonb,
    'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Hitung volume menggunakan rumus bangun ruang (misal V balok = p × l × t; 1 dm³ = 1 liter) dan samakan seluruh satuannya.', 'Kunci: (C) $27$ ember',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Setelah akuarium tersebut kosong, Pak Bima mengisi akuarium tersebut dengan air menggunakan ember. Akuarium diisi air $\frac{2}{3}$ bagian dari kapasitas penuh. Banyak air yang diperlukan Pak Bima ada sebanyak....'))
      AND COALESCE(qb.options_json::text, '') = '["$13$ ember", "$24$ ember", "$27$ ember", "$40$ ember"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'mahir'::public.question_level_enum, 'mahir', 'mahir',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 25", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhQ-eiYbBqUa26wxBQ0Td2Dnkk50M6rdRWI84lBV2TN6Iw0dYByTHXj6kXEbAh5K-PZDxQQ6xTSOAJw8aXJWjwiHZnrqDiw9UiTJdYviOU0gaFm3K0Zuv4wN8AGjWzg3Vikr1MAHaiyLR9M-iLj_k4BjQY28q27mDCJT_iwYPV_bojmIcIIut9FSA403IeC/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 25", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhQ-eiYbBqUa26wxBQ0Td2Dnkk50M6rdRWI84lBV2TN6Iw0dYByTHXj6kXEbAh5K-PZDxQQ6xTSOAJw8aXJWjwiHZnrqDiw9UiTJdYviOU0gaFm3K0Zuv4wN8AGjWzg3Vikr1MAHaiyLR9M-iLj_k4BjQY28q27mDCJT_iwYPV_bojmIcIIut9FSA403IeC/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 25", "body": "Perhatikan gambar berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhQ-eiYbBqUa26wxBQ0Td2Dnkk50M6rdRWI84lBV2TN6Iw0dYByTHXj6kXEbAh5K-PZDxQQ6xTSOAJw8aXJWjwiHZnrqDiw9UiTJdYviOU0gaFm3K0Zuv4wN8AGjWzg3Vikr1MAHaiyLR9M-iLj_k4BjQY28q27mDCJT_iwYPV_bojmIcIIut9FSA403IeC/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model F No. 25', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    '["Volume balok pada gambar adalah $5.184\\ \\text{cm}^{3}$", "Volume balok tiga kali volume kubus .", "Volume bangun ruang gabungan pada gambar adalah $6.802\\ \\text{cm}^{3}$"]'::jsonb, '[true, true, false]'::jsonb, '{"opsi": ["Volume balok pada gambar adalah $5.184\\ \\text{cm}^{3}$", "Volume balok tiga kali volume kubus .", "Volume bangun ruang gabungan pada gambar adalah $6.802\\ \\text{cm}^{3}$"], "kunci": [true, true, false]}'::jsonb,
    'Lakukan perhitungan untuk setiap pernyataan secara terpisah, lalu cocokkan hasilnya dengan status Benar atau Salah.', 'Lakukan perhitungan untuk setiap pernyataan secara terpisah, lalu cocokkan hasilnya dengan status Benar atau Salah.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Benar; Pernyataan 3: Salah',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Volume balok pada gambar adalah $5.184\\ \\text{cm}^{3}$", "Volume balok tiga kali volume kubus .", "Volume bangun ruang gabungan pada gambar adalah $6.802\\ \\text{cm}^{3}$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 26", "body": "Daftar nilai ulangan matematika siswa Kelas VI SD Bahagia sebagai berikut:\n$85$; $100$; $85$; $80$; $90$; $95$;\n$85$; $75$; $75$; $80$; $70$; $85$;\n$95$; $75$; $85$; $100$; $90$; $85$;\n$80$; $90$; $70$; $85$; $80$; dan $70$."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 26", "body": "Daftar nilai ulangan matematika siswa Kelas VI SD Bahagia sebagai berikut:\n$85$; $100$; $85$; $80$; $90$; $95$;\n$85$; $75$; $75$; $80$; $70$; $85$;\n$95$; $75$; $85$; $100$; $90$; $85$;\n$80$; $90$; $70$; $85$; $80$; dan $70$."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 26", "body": "Daftar nilai ulangan matematika siswa Kelas VI SD Bahagia sebagai berikut:\n$85$; $100$; $85$; $80$; $90$; $95$;\n$85$; $75$; $75$; $80$; $70$; $85$;\n$95$; $75$; $85$; $100$; $90$; $85$;\n$80$; $90$; $70$; $85$; $80$; dan $70$."}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model F No. 26', 'Tabel frekuensi yang tepat berdasarkan data tersebut adalah....', 'Tabel frekuensi yang tepat berdasarkan data tersebut adalah....',
    '["70 (3) | 75 (3) | 80 (5) | 85 (7) | 90 (4) | 95 (2) | 100 (2)", "70 (3) | 75 (3) | 80 (4) | 85 (6) | 90 (3) | 95 (2) | 100 (1)", "70 (3) | 75 (3) | 80 (4) | 85 (7) | 90 (3) | 95 (2) | 100 (2)", "70 (3) | 75 (3) | 80 (4) | 85 (7) | 90 (4) | 95 (2) | 100 (2)"]'::jsonb, '2'::jsonb, '{"opsi": ["70 (3) | 75 (3) | 80 (5) | 85 (7) | 90 (4) | 95 (2) | 100 (2)", "70 (3) | 75 (3) | 80 (4) | 85 (6) | 90 (3) | 95 (2) | 100 (1)", "70 (3) | 75 (3) | 80 (4) | 85 (7) | 90 (3) | 95 (2) | 100 (2)", "70 (3) | 75 (3) | 80 (4) | 85 (7) | 90 (4) | 95 (2) | 100 (2)"], "kunci": 2}'::jsonb,
    'Untuk rata-rata, jumlahkan seluruh nilai lalu bagi dengan banyak data; untuk modus/frekuensi, hitung kemunculan tiap nilai secara teliti.', 'Untuk rata-rata, jumlahkan seluruh nilai lalu bagi dengan banyak data; untuk modus/frekuensi, hitung kemunculan tiap nilai secara teliti.', 'Kunci: (C) 70 (3) | 75 (3) | 80 (4) | 85 (7) | 90 (3) | 95 (2) | 100 (2)',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Tabel frekuensi yang tepat berdasarkan data tersebut adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["70 (3) | 75 (3) | 80 (5) | 85 (7) | 90 (4) | 95 (2) | 100 (2)", "70 (3) | 75 (3) | 80 (4) | 85 (6) | 90 (3) | 95 (2) | 100 (1)", "70 (3) | 75 (3) | 80 (4) | 85 (7) | 90 (3) | 95 (2) | 100 (2)", "70 (3) | 75 (3) | 80 (4) | 85 (7) | 90 (4) | 95 (2) | 100 (2)"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'level_0'::public.question_level_enum, 'level_0', 'level_0',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Bacaan Defantri SD Matematika Model F • No. 27", "body": "Dalam kegiatan pemilihan ketua kelas terdapat $20$ siswa menggunakan hak suara.\nHasil penghitungan suara sah sebagai berikut\nAndi, Ilham, Ayu, Galang, Ayu,\nAyu, Ayu, Andi, Ilham, Ilham,\nGalang, Ilham, Galang, Ayu, Galang,\nAndi, Galang, Andi, Ilham, dan Galang."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 27", "body": "Dalam kegiatan pemilihan ketua kelas terdapat $20$ siswa menggunakan hak suara.\nHasil penghitungan suara sah sebagai berikut\nAndi, Ilham, Ayu, Galang, Ayu,\nAyu, Ayu, Andi, Ilham, Ilham,\nGalang, Ilham, Galang, Ayu, Galang,\nAndi, Galang, Andi, Ilham, dan Galang."}'::jsonb, '{"title": "Bacaan Defantri SD Matematika Model F • No. 27", "body": "Dalam kegiatan pemilihan ketua kelas terdapat $20$ siswa menggunakan hak suara.\nHasil penghitungan suara sah sebagai berikut\nAndi, Ilham, Ayu, Galang, Ayu,\nAyu, Ayu, Andi, Ilham, Ilham,\nGalang, Ilham, Galang, Ayu, Galang,\nAndi, Galang, Andi, Ilham, dan Galang."}'::jsonb,
    'Bilangan — Defantri SD Matematika Model F No. 27', 'Ketua kelas yang terpilih adalah....', 'Ketua kelas yang terpilih adalah....',
    '["Galang", "Ilham", "Andi", "Ayu"]'::jsonb, '0'::jsonb, '{"opsi": ["Galang", "Ilham", "Andi", "Ayu"], "kunci": 0}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (A) Galang',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Ketua kelas yang terpilih adalah....'))
      AND COALESCE(qb.options_json::text, '') = '["Galang", "Ilham", "Andi", "Ayu"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Data dan Ketidakpastian', 'Defantri SD Matematika Model F',
    'level_1_2'::public.question_level_enum, 'level_1_2', 'level_1_2',
    'pg_tunggal'::public.question_type_enum, 'tabel_json'::public.stimulus_type_enum,
    '{"title": "Data Defantri SD Matematika Model F • No. 28", "headers": ["Hari", "Jumlah Baju yang Dijahit"], "rows": [["Senin", "18 potong"], ["Selasa", "16 potong"], ["Rabu", "25 potong"], ["Kamis", "21 potong"], ["Jumat", "30 potong"]]}'::jsonb, '{"title": "Data Defantri SD Matematika Model F • No. 28", "headers": ["Hari", "Jumlah Baju yang Dijahit"], "rows": [["Senin", "18 potong"], ["Selasa", "16 potong"], ["Rabu", "25 potong"], ["Kamis", "21 potong"], ["Jumat", "30 potong"]]}'::jsonb, '{"title": "Data Defantri SD Matematika Model F • No. 28", "headers": ["Hari", "Jumlah Baju yang Dijahit"], "rows": [["Senin", "18 potong"], ["Selasa", "16 potong"], ["Rabu", "25 potong"], ["Kamis", "21 potong"], ["Jumat", "30 potong"]]}'::jsonb,
    'Data dan Ketidakpastian — Defantri SD Matematika Model F No. 28', 'Bu Siti bekerja di sebuah konveksi pakaian. Ia akan mendapatkan bonus
mingguan jika dapat menjahit rata rata $20$ potong baju per hari dalam waktu $6$ hari kerja.
Hasil jahitan Bu Siti selama $5$ hari adalah sebagai berikut:


Agar bisa mencapai target dan memperoleh bonus, pada hari Sabtu Bu Siti harus menjahit minimal....potong baju.', 'Bu Siti bekerja di sebuah konveksi pakaian. Ia akan mendapatkan bonus
mingguan jika dapat menjahit rata rata $20$ potong baju per hari dalam waktu $6$ hari kerja.
Hasil jahitan Bu Siti selama $5$ hari adalah sebagai berikut:


Agar bisa mencapai target dan memperoleh bonus, pada hari Sabtu Bu Siti harus menjahit minimal....potong baju.',
    '["$24$", "$22$", "$18$", "$10$"]'::jsonb, '3'::jsonb, '{"opsi": ["$24$", "$22$", "$18$", "$10$"], "kunci": 3}'::jsonb,
    'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Gunakan hubungan Jarak = Kecepatan × Waktu, lalu konversikan satuan jam/menit secara teliti.', 'Kunci: (D) $10$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Bu Siti bekerja di sebuah konveksi pakaian. Ia akan mendapatkan bonus
mingguan jika dapat menjahit rata rata $20$ potong baju per hari dalam waktu $6$ hari kerja.
Hasil jahitan Bu Siti selama $5$ hari adalah sebagai berikut:


Agar bisa mencapai target dan memperoleh bonus, pada hari Sabtu Bu Siti harus menjahit minimal....potong baju.'))
      AND COALESCE(qb.options_json::text, '') = '["$24$", "$22$", "$18$", "$10$"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Bilangan', 'Defantri SD Matematika Model F',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pgk_kategori'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 29", "body": "Perhatikan piktogram berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj2T8sFfq4W9ubTMXVdF7NP6rDaWhqQ9SfwtnbXTrsSKxCDl6kNf9alQe45chrRAnor1RagMAjgDySwiGTF1PgQSquYT3EU8scM0Iyh4jbjjv0tYiAyahWG13cR8BDdL7Mpil-b6AbzYUggCQlEwgiKvhrCbgzGPj-NhExqFAK2HkHjCqUEzXME9wxXAMW9/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 29", "body": "Perhatikan piktogram berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj2T8sFfq4W9ubTMXVdF7NP6rDaWhqQ9SfwtnbXTrsSKxCDl6kNf9alQe45chrRAnor1RagMAjgDySwiGTF1PgQSquYT3EU8scM0Iyh4jbjjv0tYiAyahWG13cR8BDdL7Mpil-b6AbzYUggCQlEwgiKvhrCbgzGPj-NhExqFAK2HkHjCqUEzXME9wxXAMW9/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 29", "body": "Perhatikan piktogram berikut!", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj2T8sFfq4W9ubTMXVdF7NP6rDaWhqQ9SfwtnbXTrsSKxCDl6kNf9alQe45chrRAnor1RagMAjgDySwiGTF1PgQSquYT3EU8scM0Iyh4jbjjv0tYiAyahWG13cR8BDdL7Mpil-b6AbzYUggCQlEwgiKvhrCbgzGPj-NhExqFAK2HkHjCqUEzXME9wxXAMW9/s1600/soal-tka-sd-matematika.jpg", "kategori_labels": ["Benar", "Salah"]}'::jsonb,
    'Bilangan — Defantri SD Matematika Model F No. 29', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!', 'Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    '["Jumlah siswa pada tahun 2019/2020 adalah $28$ siswa", "Jumlah seluruh siswa SD Ceria pada piktogram tersebut adalah $168$ siswa.", "Dari data 2019/2020 sampai 2024/2025, banyak siswa laki-laki $2$ kurangnya dari siswa perempuan"]'::jsonb, '[true, false, true]'::jsonb, '{"opsi": ["Jumlah siswa pada tahun 2019/2020 adalah $28$ siswa", "Jumlah seluruh siswa SD Ceria pada piktogram tersebut adalah $168$ siswa.", "Dari data 2019/2020 sampai 2024/2025, banyak siswa laki-laki $2$ kurangnya dari siswa perempuan"], "kunci": [true, false, true]}'::jsonb,
    'Lakukan perhitungan untuk setiap pernyataan secara terpisah, lalu cocokkan hasilnya dengan status Benar atau Salah.', 'Lakukan perhitungan untuk setiap pernyataan secara terpisah, lalu cocokkan hasilnya dengan status Benar atau Salah.', 'Kunci: Pernyataan 1: Benar; Pernyataan 2: Salah; Pernyataan 3: Benar',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('Berdasarkan informasi di atas, tentukan Benar atau Salah untuk setiap pernyataan berikut!'))
      AND COALESCE(qb.options_json::text, '') = '["Jumlah siswa pada tahun 2019/2020 adalah $28$ siswa", "Jumlah seluruh siswa SD Ceria pada piktogram tersebut adalah $168$ siswa.", "Dari data 2019/2020 sampai 2024/2025, banyak siswa laki-laki $2$ kurangnya dari siswa perempuan"]'
);

INSERT INTO public.question_bank (
    jenjang, mapel, elemen, sub_elemen, cognitive_level, level_code, level,
    question_type, stimulus_type, stimulus_content, stimulus_data, stimulus_payload,
    competency_indicator, question_text, pertanyaan,
    options_json, correct_answer, opsi_kunci_json,
    hint_text, petunjuk_visual, explanation_text,
    is_official_exam, is_drill_available, is_curated, is_active,
    linked_group_id, linked_order
)
SELECT
    'SD', 'Matematika', 'Geometri dan Pengukuran', 'Defantri SD Matematika Model F',
    'cakap'::public.question_level_enum, 'cakap', 'cakap',
    'pg_tunggal'::public.question_type_enum, 'teks'::public.stimulus_type_enum,
    '{"title": "Stimulus Defantri SD Matematika Model F • No. 30", "body": "Berdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Jumlah siswa SD Persahabatan ada $150$ siswa.\n\n(2) Jumlah siswa laki laki lebih banyak dari siswa perempuan.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiUgkI7P9xmVkVA2_GmqKeFd3tOC3oGxg5Yc7kO4QI3YHT6vpyvW2ejyZUrrccqvsUMlltNtjwSI01hOfrUlX3mdiu3Wrb21_P_HpMJORwROs5mxZLfzL6zdIKdKTy4p6W6soHKm2Cku-LJt8aOlFXb5-N9DqTDb5qYbcuF2YIeDVxSpYHvEfA35VbfUhS8/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 30", "body": "Berdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Jumlah siswa SD Persahabatan ada $150$ siswa.\n\n(2) Jumlah siswa laki laki lebih banyak dari siswa perempuan.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiUgkI7P9xmVkVA2_GmqKeFd3tOC3oGxg5Yc7kO4QI3YHT6vpyvW2ejyZUrrccqvsUMlltNtjwSI01hOfrUlX3mdiu3Wrb21_P_HpMJORwROs5mxZLfzL6zdIKdKTy4p6W6soHKm2Cku-LJt8aOlFXb5-N9DqTDb5qYbcuF2YIeDVxSpYHvEfA35VbfUhS8/s1600/soal-tka-sd-matematika.jpg"}'::jsonb, '{"title": "Stimulus Defantri SD Matematika Model F • No. 30", "body": "Berdasarkan informasi di atas, tentukan pernyataan berikut yang Benar !\n\n(1) Jumlah siswa SD Persahabatan ada $150$ siswa.\n\n(2) Jumlah siswa laki laki lebih banyak dari siswa perempuan.", "image_url": "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiUgkI7P9xmVkVA2_GmqKeFd3tOC3oGxg5Yc7kO4QI3YHT6vpyvW2ejyZUrrccqvsUMlltNtjwSI01hOfrUlX3mdiu3Wrb21_P_HpMJORwROs5mxZLfzL6zdIKdKTy4p6W6soHKm2Cku-LJt8aOlFXb5-N9DqTDb5qYbcuF2YIeDVxSpYHvEfA35VbfUhS8/s1600/soal-tka-sd-matematika.jpg"}'::jsonb,
    'Geometri dan Pengukuran — Defantri SD Matematika Model F No. 30', '(3) Siswa terbanyak kelas $\text{II}$ dan $\text{IV}$, sedangkan siswa paling sedikit kelas $\text{III}$.', '(3) Siswa terbanyak kelas $\text{II}$ dan $\text{IV}$, sedangkan siswa paling sedikit kelas $\text{III}$.',
    '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'::jsonb, '1'::jsonb, '{"opsi": ["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"], "kunci": 1}'::jsonb,
    'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Tuliskan data yang diketahui, perhatikan konversi satuan jika ada, dan kerjakan langkah operasi hitung secara berurutan (kali/bagi sebelum tambah/kurang).', 'Kunci: (B) Pernyataan $1$ dan $3$',
    TRUE, TRUE, TRUE, TRUE,
    NULL, 1
WHERE NOT EXISTS (
    SELECT 1 FROM public.question_bank qb
    WHERE COALESCE(qb.is_active, TRUE) = TRUE
      AND LOWER(qb.mapel) = LOWER('Matematika')
      AND LOWER(TRIM(COALESCE(qb.question_text, qb.pertanyaan, ''))) = LOWER(TRIM('(3) Siswa terbanyak kelas $\text{II}$ dan $\text{IV}$, sedangkan siswa paling sedikit kelas $\text{III}$.'))
      AND COALESCE(qb.options_json::text, '') = '["Pernyataan $1$ dan $2$", "Pernyataan $1$ dan $3$", "Pernyataan $2$ dan $3$", "Pernyataan $1$, $2$, dan $3$"]'
);
