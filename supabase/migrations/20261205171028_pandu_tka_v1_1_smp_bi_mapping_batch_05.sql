-- SMP Bahasa Indonesia manual review batch 05. All proposals remain proposed.
with fw as (
 select id from public.tka_framework_versions where jenjang='SMP' and mapel='Bahasa Indonesia'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), nodes as (select id,code from public.tka_competency_nodes where framework_version_id=(select id from fw)),
candidates(question_id,node_code,confidence,rationale) as (values
 ('5789a81b-1b92-492e-82d7-7658269cb115'::uuid,'BI_INF_02',0.850,'Menjelaskan hubungan logis isi beberapa paragraf dalam teks laporan observasi.'),
 ('57d656e3-3cbe-47cf-a28a-db2444e31c3b','BI_TXT_04',0.600,'Mengidentifikasi alat yang disebutkan dalam teks; stimulus utama perlu dipastikan lengkap.'),
 ('5bb8fa78-4069-4190-a8da-1612cddc38f9','BI_EVA_02',0.900,'Menilai kesesuaian penggunaan bahasa pada teks prosedur.'),
 ('5c6e2640-4ca8-4951-a714-76f8af5be33b','BI_INF_01',0.750,'Menyimpulkan pemahaman tokoh dari penjelasan yang diterima.'),
 ('5ede9642-0a0a-4d29-992a-6375f2c3efad','BI_INF_03',0.850,'Memprediksi dampak jika habitat satwa terus terancam.'),
 ('64607606-c52e-421b-bd8d-595f01ec4ef4','BI_TXT_04',0.900,'Mengidentifikasi informasi eksplisit tentang makanan satwa.'),
 ('6753b1e2-74b8-43cf-98f8-1c158a773769','BI_TXT_04',0.950,'Mengidentifikasi tindakan tokoh yang dinyatakan secara eksplisit dalam cerita.'),
 ('69637e8a-7210-4442-9650-ded8fc4c6741','BI_TXT_02',0.700,'Mengidentifikasi kosakata yang menggambarkan suasana/suara dalam teks ulasan.'),
 ('73164052-0d5b-4c7f-a5ea-17c35ad0a877','BI_EVA_02',0.900,'Menilai keandalan informasi berdasarkan sumber/bukti yang disajikan.'),
 ('85836d24-975a-4e11-90f7-6742d9a7ee15','BI_TXT_01',0.700,'Mengidentifikasi penggunaan kata yang menandai potensi pengolahan kembali bahan.'),
 ('884d4e2c-6d77-4aef-a2c8-a98f6bef0613','BI_INF_02',0.650,'Menjelaskan alasan perlindungan kawasan berdasarkan hubungan informasi teks; stimulus lengkap perlu diperiksa.'),
 ('8dbc4dd9-48d6-4236-aca9-2fb005fe5020','BI_INF_01',0.750,'Menyimpulkan alasan tindakan tokoh berdasarkan konteks cerita dan tradisi.'),
 ('8fab8926-a8da-4a64-ba0c-f2473e672852','BI_TXT_03',0.950,'Menyusun kerangka berdasarkan bagian penting dalam teks.'),
 ('9ba5d120-0d11-464f-a672-0ccc73b97ed1','BI_INF_03',0.800,'Memprediksi akibat jika satu langkah pada proses tidak dilakukan.'),
 ('a2dc4e5d-5a78-49a4-ab4f-c6507e9c05e6','BI_INF_02',0.850,'Menjelaskan hubungan tujuan dan fungsi langkah dalam teks prosedur.'),
 ('aa03be41-e38b-44f9-8c43-9a9d9d007abf','BI_EVA_02',0.600,'Menilai kesesuaian penempatan gambar dengan isi teks; perlu pemeriksaan visual.'),
 ('d20d5089-1dc1-4ae0-926b-0d78cbf874c8','BI_INF_01',0.750,'Menyimpulkan tujuan utama brosur dari isi dan konteks penyajiannya.'),
 ('dcc7c5bc-a081-4702-9cca-ab729d098764','BI_EVA_02',0.800,'Menilai kesesuaian judul dengan isi pidato.'),
 ('eb8dab2e-0276-47bd-9788-332d933478e8','BI_TXT_01',0.900,'Mengidentifikasi makna/penggunaan istilah dalam bidang tertentu berdasarkan konteks.'),
 ('ef26a04f-77cd-4595-9d32-1515cc81c265','BI_TXT_04',0.850,'Mengidentifikasi informasi tentang peristiwa yang disebutkan dalam cerita.'),
 ('f7dce5ee-9493-476f-aa36-54d4ca8cad5d','BI_INF_03',0.850,'Memprediksi dampak jika kondisi pada teks prosedur tidak terpenuhi.'),
 ('ff581b0b-27fb-44cd-baa9-70ed05cff215','BI_TXT_03',0.850,'Menyusun urutan proses berdasarkan bagian penting dalam teks.')
)
insert into public.tka_question_competency_mappings(question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note)
select c.question_id,n.id,'primary','proposed',c.confidence,c.rationale,
'Usulan telaah manual SMP Bahasa Indonesia batch 05. Butir yang stimulusnya belum terbaca atau mengandung gambar harus diperiksa reviewer sebelum disetujui.'
from candidates c join nodes n on n.code=c.node_code
on conflict(question_id,competency_node_id) do nothing;
