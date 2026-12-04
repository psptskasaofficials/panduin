-- Final manual corrections after reviewing imported SD Mathematics question wording.
-- These are limited to clear element mismatches, confirmed cognitive levels, and source typos.

UPDATE public.question_bank
SET elemen = 'Bilangan',
    competency_indicator = 'Menjumlahkan bilangan cacah dalam konteks pengumpulan jumlah bibit ikan.'
WHERE id = '10a596b8-c35f-442b-a37f-70fe12c993b5';

UPDATE public.question_bank
SET elemen = 'Bilangan',
    competency_indicator = 'Menghitung total belanja dan uang kembalian dalam konteks transaksi.'
WHERE id = '8421f2ef-464c-4da5-9a89-a197f4248474';

UPDATE public.question_bank
SET elemen = 'Geometri dan Pengukuran',
    competency_indicator = 'Menghitung waktu tempuh berdasarkan informasi waktu keberangkatan dan kecepatan perjalanan.'
WHERE id = '1d8c38bf-f044-454f-8d93-6cd760d9c23b';

UPDATE public.question_bank
SET elemen = 'Geometri dan Pengukuran',
    competency_indicator = 'Menganalisis hubungan jarak, waktu, dan kecepatan dalam perjalanan.'
WHERE id = 'a54e3b05-1af3-4c58-b248-87d32aa64af3';

UPDATE public.question_bank
SET elemen = 'Data dan Ketidakpastian',
    competency_indicator = 'Mengolah data ukuran sepatu dan menentukan nilai yang mewakili kumpulan data.'
WHERE id = '3ef4885b-c915-4f5a-92fd-8b390097aef5';

UPDATE public.question_bank
SET competency_indicator = 'Menafsirkan dan membandingkan pecahan melalui representasi gambar.'
WHERE id = 'eb7f99e1-a8ba-4d79-9006-c12298200137';

UPDATE public.question_bank
SET stimulus_content = CASE
  WHEN stimulus_content ? 'body' THEN jsonb_set(
    stimulus_content,
    '{body}',
    to_jsonb(replace(stimulus_content->>'body', '$212\ \text{m}$', '$2\frac{1}{2}\ \text{m}$'))
  )
  ELSE stimulus_content
END,
stimulus_data = CASE
  WHEN stimulus_data ? 'body' THEN jsonb_set(
    stimulus_data,
    '{body}',
    to_jsonb(replace(stimulus_data->>'body', '$212\ \text{m}$', '$2\frac{1}{2}\ \text{m}$'))
  )
  ELSE stimulus_data
END,
stimulus_payload = CASE
  WHEN stimulus_payload ? 'body' THEN jsonb_set(
    stimulus_payload,
    '{body}',
    to_jsonb(replace(stimulus_payload->>'body', '$212\ \text{m}$', '$2\frac{1}{2}\ \text{m}$'))
  )
  ELSE stimulus_payload
END,
competency_indicator = 'Menghitung sisa panjang pita dan membaginya sama panjang untuk beberapa hiasan.'
WHERE id = 'd927d1d8-b842-476c-8cda-aa6c12600006';

UPDATE public.question_bank
SET question_text = replace(question_text, 'tida ekor', 'tiga ekor'),
    pertanyaan = replace(pertanyaan, 'tida ekor', 'tiga ekor')
WHERE id = '2dbe5e1d-055b-44a0-ba35-c55281f8147f';

UPDATE public.question_bank
SET question_text = replace(question_text, 'meggunakan', 'menggunakan'),
    pertanyaan = replace(pertanyaan, 'meggunakan', 'menggunakan')
WHERE id = 'b7fd25ba-1a8b-48e2-92c8-5d52d45c12e8';

UPDATE public.question_bank
SET question_text = replace(question_text, 'membaya dengan', 'membayar dengan'),
    pertanyaan = replace(pertanyaan, 'membaya dengan', 'membayar dengan')
WHERE id = '8421f2ef-464c-4da5-9a89-a197f4248474';

-- Remove the same imported-source suffix from inactive items too, so later reactivation cannot expose it.
UPDATE public.question_bank
SET competency_indicator = CASE
  WHEN mapel = 'Matematika' AND elemen = 'Data dan Ketidakpastian'
    THEN 'Membaca, mengolah, dan menafsirkan data dalam bentuk tabel, diagram, grafik, atau piktogram.'
  WHEN mapel = 'Matematika' AND elemen = 'Geometri dan Pengukuran'
    THEN 'Menggunakan sifat bangun, pengukuran, dan hubungan antarsatuan untuk menyelesaikan masalah.'
  WHEN mapel = 'Matematika' AND elemen = 'Aljabar & Perbandingan'
    THEN 'Menalar hubungan rasio dan perbandingan dalam konteks sehari-hari.'
  WHEN mapel = 'Matematika'
    THEN 'Menggunakan operasi hitung bilangan, pecahan, desimal, dan persen untuk menyelesaikan masalah.'
  ELSE regexp_replace(competency_indicator, '\s*[—–-]\s*Defantri.*$', '', 'i')
END
WHERE sub_elemen ILIKE 'Defantri SD %'
  AND coalesce(competency_indicator, '') ~* '(defantri|model\s+[a-z0-9]+\s+no\.?\s*\d+)';
