-- Re-map imported Defantri SD items to skill-based indicators and correct clear element/level mismatches.
-- Source provenance remains in sub_elemen; it is removed from the student-facing competency indicator.

WITH source_items AS (
  SELECT
    id,
    mapel,
    elemen,
    lower(concat_ws(' ',
      question_text,
      pertanyaan,
      stimulus_content->>'body',
      stimulus_content->>'text',
      stimulus_data->>'body',
      stimulus_data->>'text',
      stimulus_payload->>'body',
      stimulus_payload->>'text',
      options_json::text
    )) AS search_text,
    question_text,
    pertanyaan
  FROM public.question_bank
  WHERE coalesce(is_active, true) = true
    AND sub_elemen ILIKE 'Defantri SD %'
),
mapped AS (
  SELECT
    id,
    mapel,
    question_text,
    pertanyaan,
    CASE
      WHEN mapel = 'Matematika' AND search_text ~ '(diagram|grafik|piktogram|tabel frekuensi|frekuensi|rata.?rata|median|modus|hasil panen|jumlah siswa|data tanaman|pemungutan suara|hasil penghitungan suara|nilai ulangan|nilai.*siswa|sumatif|jumlah pembeli|jadwal|tanggal|kursus)' THEN 'Data dan Ketidakpastian'
      WHEN mapel = 'Matematika' AND search_text ~ '(trapesium|layang|sudut|kubus|balok|jaring.?jaring|keliling|luas|volume|pukul|jam|menit|detik|liter|jerigen|berat|massa|panjang|kecepatan|skala peta|meter|cm|km|akuarium|tiang lampu|peta)' THEN 'Geometri dan Pengukuran'
      WHEN mapel = 'Matematika' AND search_text ~ '(rasio|perbandingan)' THEN 'Aljabar & Perbandingan'
      WHEN mapel = 'Matematika' THEN 'Bilangan'
      ELSE elemen
    END AS mapped_element
  FROM source_items
)
UPDATE public.question_bank AS qb
SET
  elemen = mapped.mapped_element,
  competency_indicator = CASE
    WHEN mapped.mapel = 'Matematika' AND mapped.mapped_element = 'Data dan Ketidakpastian'
      THEN 'Membaca, mengolah, dan menafsirkan data dalam bentuk tabel, diagram, grafik, atau piktogram.'
    WHEN mapped.mapel = 'Matematika' AND mapped.mapped_element = 'Geometri dan Pengukuran'
      THEN 'Menggunakan sifat bangun, pengukuran, dan hubungan antarsatuan untuk menyelesaikan masalah.'
    WHEN mapped.mapel = 'Matematika' AND mapped.mapped_element = 'Aljabar & Perbandingan'
      THEN 'Menalar hubungan rasio dan perbandingan dalam konteks sehari-hari.'
    WHEN mapped.mapel = 'Matematika'
      THEN 'Menggunakan operasi hitung bilangan, pecahan, desimal, dan persen untuk menyelesaikan masalah.'
    WHEN coalesce(mapped.question_text, mapped.pertanyaan, '') ~* 'kalimat utama|gagasan utama'
      THEN 'Mengidentifikasi gagasan utama dan kalimat utama dalam paragraf.'
    WHEN coalesce(mapped.question_text, mapped.pertanyaan, '') ~* 'ringkasan|meringkas'
      THEN 'Merumuskan ringkasan berdasarkan informasi penting dalam teks.'
    WHEN coalesce(mapped.question_text, mapped.pertanyaan, '') ~* 'amanat|pesan'
      THEN 'Menyimpulkan amanat atau pesan yang disampaikan dalam teks.'
    WHEN coalesce(mapped.question_text, mapped.pertanyaan, '') ~* 'watak|karakter|perasaan tokoh'
      THEN 'Menganalisis watak, perubahan sikap, dan perasaan tokoh berdasarkan teks.'
    WHEN coalesce(mapped.question_text, mapped.pertanyaan, '') ~* 'makna kata|makna ungkapan|arti kata'
      THEN 'Menafsirkan makna kata dan ungkapan berdasarkan konteks.'
    WHEN coalesce(mapped.question_text, mapped.pertanyaan, '') ~* 'urutan|susunan kalimat'
      THEN 'Menyusun urutan informasi atau peristiwa secara logis dan padu.'
    WHEN coalesce(mapped.question_text, mapped.pertanyaan, '') ~* 'persamaan|perbedaan|kedua teks'
      THEN 'Membandingkan informasi dan gagasan dari dua bagian atau lebih dalam teks.'
    WHEN mapped.mapped_element = 'Teks Sastra'
      THEN 'Menafsirkan makna, unsur bahasa, dan pesan dalam teks sastra.'
    WHEN mapped.mapped_element = 'Teks Fiksi'
      THEN 'Memahami unsur intrinsik, informasi, dan hubungan peristiwa dalam teks fiksi.'
    ELSE 'Menemukan, menafsirkan, dan mengevaluasi informasi dalam teks.'
  END
FROM mapped
WHERE qb.id = mapped.id;

-- Clear level mismatches confirmed from the wording and cognitive demand of these SD items.
UPDATE public.question_bank
SET level_code = 'level_1_2',
    level = 'level_1_2',
    cognitive_level = 'level_1_2'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model A'
  AND coalesce(question_text, pertanyaan, '') ILIKE 'Saat Idul Adha%';

UPDATE public.question_bank
SET level_code = 'level_0',
    level = 'level_0',
    cognitive_level = 'level_0'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model A'
  AND coalesce(question_text, pertanyaan, '') ILIKE 'Sifat-sifatnya trapezium sama kaki%';

UPDATE public.question_bank
SET level_code = 'level_1_2',
    level = 'level_1_2',
    cognitive_level = 'level_1_2'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model A'
  AND coalesce(question_text, pertanyaan, '') ILIKE 'Hasil dari $100.000%';

UPDATE public.question_bank
SET level_code = 'level_1_2',
    level = 'level_1_2',
    cognitive_level = 'level_1_2'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model F'
  AND coalesce(question_text, pertanyaan, '') ILIKE 'Hasil dari $280%';

UPDATE public.question_bank
SET level_code = 'level_1_2',
    level = 'level_1_2',
    cognitive_level = 'level_1_2'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model F'
  AND coalesce(stimulus_content->>'body', stimulus_data->>'body', stimulus_payload->>'body', '') ILIKE 'Rina mempunyai pita sepanjang%';

UPDATE public.question_bank
SET level_code = 'level_1_2',
    level = 'level_1_2',
    cognitive_level = 'level_1_2'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model F'
  AND coalesce(stimulus_content->>'body', stimulus_data->>'body', stimulus_payload->>'body', '') ILIKE '%25 lampu penerangan%';

UPDATE public.question_bank
SET elemen = 'Geometri dan Pengukuran',
    competency_indicator = 'Menentukan banyak objek melalui visualisasi susunan ruang tiga dimensi.'
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model F'
  AND coalesce(question_text, pertanyaan, '') ILIKE '%Susunan kardus kardus kecil dilihat dari atas%';

UPDATE public.question_bank
SET level_code = 'level_1_2',
    level = 'level_1_2',
    cognitive_level = 'level_1_2'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model F'
  AND coalesce(question_text, pertanyaan, '') ILIKE '%Susunan kardus kardus kecil dilihat dari atas%';

UPDATE public.question_bank
SET level_code = 'cakap',
    level = 'cakap',
    cognitive_level = 'cakap'::public.question_level_enum
WHERE coalesce(is_active, true) = true
  AND sub_elemen ILIKE 'Defantri SD Matematika Model F'
  AND coalesce(question_text, pertanyaan, '') ILIKE 'Bu Siti bekerja di sebuah konveksi%';

-- Preserve the source package in sub_elemen for provenance; no source/author/sequence text remains in indicators.
