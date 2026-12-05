-- Refine the first 20 manually reviewed SMP Bahasa Indonesia proposals from competency to official subcompetency.
-- All remain proposed; no question_bank legacy metadata is changed.
with fw as (
 select id from public.tka_framework_versions where jenjang='SMP' and mapel='Bahasa Indonesia'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), nodes as (select id,code from public.tka_competency_nodes where framework_version_id=(select id from fw)),
targets(question_id,node_code,confidence,rationale) as (values
 ('00eceddb-5d04-41c3-aa60-a7add5a1427c'::uuid,'BI_TXT_04',0.850,'Mengidentifikasi masalah awal tokoh yang dinyatakan dalam kutipan cerita.'),
 ('2366ee95-b782-465c-9e52-c27e49b6f648','BI_TXT_04',0.500,'Mengidentifikasi informasi/perbedaan yang tampak pada ilustrasi; klasifikasi sementara menunggu validasi visual.'),
 ('2ab93a12-2964-452d-8826-d4769680ef2c','BI_TXT_01',0.800,'Mengidentifikasi penggunaan istilah sensor LiDAR dalam bidang teknologi.'),
 ('2e3698fa-7654-4789-ab31-859b200a279f','BI_TXT_04',0.850,'Mengidentifikasi contoh pekerjaan yang disebutkan secara eksplisit dalam teks.'),
 ('33398027-3593-421c-9a91-bc8ec1b7001f','BI_TXT_04',0.850,'Mengidentifikasi informasi manfaat kombucha yang dinyatakan dalam teks.'),
 ('39594fd4-4b9b-4e9d-b7e1-9a4b38d1fcf0','BI_TXT_01',0.800,'Mengidentifikasi penggunaan istilah perekonomian dalam konteks teks.'),
 ('4abe6f79-512f-4d84-8edc-64ce00cc5c35','BI_EVA_02',0.800,'Menilai kesesuaian pernyataan dengan tindakan dan sikap tokoh berdasarkan teks.'),
 ('4c804597-29ab-45fd-ab33-130865acffec','BI_INF_01',0.900,'Menyimpulkan ide pokok paragraf.'),
 ('59637be1-0bb6-4be5-b543-b8e9438eb00d','BI_INF_02',0.800,'Menjelaskan kelogisan hubungan informasi antarparagraf.'),
 ('5e39fd77-897a-428f-a24f-e7cb800266ab','BI_INF_01',0.800,'Menyimpulkan pesan yang disampaikan dalam pidato.'),
 ('5ecfedc8-6f23-482c-a792-d0209357a422','BI_INF_01',0.850,'Menyimpulkan karakter tokoh berdasarkan tindakan dalam cerita.'),
 ('738f041c-667d-4474-8192-e6df6557abd2','BI_TXT_04',0.850,'Mengidentifikasi tujuan langkah kerja yang dinyatakan dalam teks prosedur.'),
 ('775c1980-919d-4316-84e8-50151daffe27','BI_INF_02',0.850,'Menyimpulkan perbandingan karakter dua tokoh berdasarkan petunjuk teks.'),
 ('85ff95b9-cdc4-42d9-9839-f6b7baca7cbc','BI_TXT_02',0.450,'Mengidentifikasi latar waktu berdasarkan kosakata dalam puisi; validasi visual wajib.'),
 ('a4c1e520-41ee-44c4-aca9-2717d1d6ba91','BI_INF_01',0.800,'Menyimpulkan sikap tokoh berdasarkan peristiwa dan tindakan dalam cerita.'),
 ('ed6e2979-2c2a-4d10-ae20-4937eb08c15c','BI_EVA_01',0.550,'Menilai relevansi informasi tentang pemilihan barang dengan kehidupan sehari-hari; pastikan opsi sesuai.'),
 ('ee1c4519-0ea3-4b29-9982-6a5565f290cc','BI_INF_01',0.450,'Menyimpulkan pesan puisi; validasi visual wajib sebelum disetujui.'),
 ('f740a71b-e92e-49a9-b414-a69494f20c7d','BI_INF_03',0.900,'Memprediksi tindakan tokoh selanjutnya berdasarkan peristiwa dalam teks.'),
 ('f786a3cf-7b59-4c38-be02-85f40e5716aa','BI_EVA_02',0.550,'Menilai dukungan bukti teks terhadap pernyataan; validasi visual wajib.'),
 ('f8314ecf-1f3d-4496-a12d-eb587f6d179f','BI_TXT_02',0.450,'Mengidentifikasi latar waktu berdasarkan kosakata puisi; validasi visual wajib.')
)
update public.tka_question_competency_mappings m
set competency_node_id=n.id,confidence=t.confidence,rationale=t.rationale,
evidence_note='Refinement manual SMP Bahasa Indonesia dari kompetensi ke subkompetensi resmi; status tetap proposed.'
from targets t join nodes n on n.code=t.node_code
where m.question_id=t.question_id and m.mapping_status='proposed';
