-- PANDU TKA V1.1 — SD Mathematics subelement refinement batch 03.
-- Updates only V1.1 proposal rows; never changes legacy question_bank fields.
with fw as (
 select id from public.tka_framework_versions where jenjang='SD' and mapel='Matematika'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), node as (
 select id,code from public.tka_competency_nodes where framework_version_id=(select id from fw)
), target as (
 select q.id question_id,'SDM_BIL_RAS' node_code,0.78::numeric confidence,
 'Subelemen Bilangan Rasional berdasarkan isi/label lama bilangan; perlu pemeriksaan indikator dan tuntutan tiap butir.' rationale
 from public.question_bank q where q.jenjang='SD' and q.mapel='Matematika' and q.elemen='Bilangan'
 union all
 select q.id,'SDM_BIL_RAS',0.50,'Label lama Aljabar & Perbandingan bukan elemen resmi SD; indikator rasio diarahkan sementara ke Bilangan Rasional.'
 from public.question_bank q where q.jenjang='SD' and q.mapel='Matematika' and q.elemen='Aljabar & Perbandingan'
 union all
 select q.id,'SDM_DAT_PEN',0.72,'Crosswalk ke Penyajian dan Penggunaan Data; periksa apakah butir hanya membaca data atau menuntut operasi konsep lain.'
 from public.question_bank q where q.jenjang='SD' and q.mapel='Matematika' and q.elemen='Data dan Ketidakpastian'
 union all
 select q.id,case when q.sub_elemen in ('Bangun Ruang','Sifat Bangun Datar') then 'SDM_GEO_OBJ' else 'SDM_GEO_PEN' end,
 0.78,'Subelemen ditentukan dari materi eksplisit pada label lama; tetap perlu review konten dan stimulus.'
 from public.question_bank q where q.jenjang='SD' and q.mapel='Matematika' and q.elemen='Geometri dan Pengukuran'
 and q.sub_elemen in ('Bangun Ruang','Sifat Bangun Datar','Kecepatan & Waktu','Keliling Bangun Datar','Pengukuran Berat','Pengukuran Panjang','Pengukuran Panjang & Ruang','Pengukuran Volume','Pengukuran Waktu','Volume Bangun Ruang')
 union all
 select q.id,case when q.id in ('019a8c57-4deb-4491-b732-5aa5cb0ac469','15d3cac6-5839-4628-b8c1-f42ea03d66f3','65813e5e-53c4-4a37-809d-b69858f44f6b','87c0ea46-34ba-42cb-b7a5-e7538e9528f9') then 'SDM_GEO_OBJ' else 'SDM_GEO_PEN' end,
 0.70,'Telaah manual atas tuntutan pertanyaan; stimulus visual tetap perlu diperiksa sebelum persetujuan.'
 from public.question_bank q where q.id in (
 '019a8c57-4deb-4491-b732-5aa5cb0ac469','0d41f102-53d2-48ee-83c5-6e550e8bcc15',
 '15d3cac6-5839-4628-b8c1-f42ea03d66f3','1d8c38bf-f044-454f-8d93-6cd760d9c23b',
 '2289476d-381d-4d7f-afd8-e7dc04ea4fe9','2894f5a1-d376-4cb6-a55a-645a1ea1424d',
 '29c7216e-4762-4ff5-904a-c9182e92bda8','2b1df7f9-3dd9-4baa-a151-8916831f1317',
 '30ec5279-928b-4b43-a5d3-49c4192438b5','37135c63-96c3-4ee2-8eb5-1fdb1d25f4a1',
 '422f46a6-3775-465b-80f0-1a9abba47ac3','56a5c754-025f-44e5-80bc-50c7bb743859',
 '65813e5e-53c4-4a37-809d-b69858f44f6b','70d73b4b-c197-43ca-93f9-aed678f5316a',
 '87c0ea46-34ba-42cb-b7a5-e7538e9528f9','8f1b10ec-68cd-4403-9e45-639bc5635944',
 '9a33af3e-c4dd-4f75-b29a-f84c8141b7cf','a54e3b05-1af3-4c58-b248-87d32aa64af3',
 'b7fd25ba-1a8b-48e2-92c8-5d52d45c12e8','d927d1d8-b842-476c-8cda-aa6c12600006'
 ) and q.jenjang='SD' and q.mapel='Matematika'
)
update public.tka_question_competency_mappings m
set competency_node_id=n.id,confidence=t.confidence,rationale=t.rationale,
evidence_note='Batch telaah subelemen SD Matematika. Status tetap proposed; bukan pengesahan final.',updated_at=now()
from target t join node n on n.code=t.node_code
where m.question_id=t.question_id and m.mapping_status='proposed';
