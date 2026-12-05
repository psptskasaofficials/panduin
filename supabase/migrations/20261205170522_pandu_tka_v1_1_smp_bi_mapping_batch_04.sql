-- SMP Bahasa Indonesia manual review batch 04. All records remain proposed.
with fw as (
 select id from public.tka_framework_versions where jenjang='SMP' and mapel='Bahasa Indonesia'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), nodes as (select id,code from public.tka_competency_nodes where framework_version_id=(select id from fw)),
candidates(question_id,node_code,confidence,rationale) as (values
 ('01d0955d-5e48-45f7-ae1d-00ef69ae81fa'::uuid,'BI_INF_04',0.850,'Menafsirkan bahasa kias pada larik puisi.'),
 ('05394902-384b-4d30-a7e8-dc5ab940f30f','BI_INF_01',0.850,'Menyimpulkan nilai/pelajaran dari peristiwa dalam cerita.'),
 ('11fb1f4a-f907-44af-86f9-ba138ff3655f','BI_INF_03',0.900,'Memprediksi peristiwa jika tokoh tidak melakukan tindakan tertentu.'),
 ('2b7e14b9-1347-4e98-aa7f-02ace558cc9c','BI_EVA_03',0.900,'Menilai respons emosional pembaca terhadap suasana puisi.'),
 ('323591ca-5b20-4126-8908-1956836fc7a6','BI_TXT_04',0.950,'Mengidentifikasi informasi tersurat tentang tokoh dalam cerita.'),
 ('337f36b9-9dd1-4514-87cb-94fc0cafe14d','BI_INF_01',0.850,'Menyusun simpulan urutan peristiwa dalam cerita.'),
 ('3d6d2368-9910-41c2-b191-ae6e46aef642','BI_INF_03',0.900,'Memprediksi konsekuensi peristiwa berdasarkan kondisi cerita.'),
 ('75f5b895-e038-4555-87c2-c0ec5ab6ae4a','BI_TXT_04',0.950,'Mengidentifikasi alasan tokoh yang dinyatakan secara eksplisit.'),
 ('857d805d-2eef-4ece-86f9-9a4e7c971d33','BI_INF_03',0.900,'Memprediksi akibat jika tokoh mematuhi aturan dalam cerita.'),
 ('9300d27d-6707-466c-a478-84cdf98373a8','BI_INF_04',0.900,'Menafsirkan makna kias kata dalam puisi.'),
 ('a089c583-58fd-46a7-a83f-a9af7573df51','BI_EVA_01',0.700,'Menilai relevansi pesan bacaan dengan tindakan sehari-hari; perlu review opsi.'),
 ('d68ac4b0-64cc-4a78-9e05-bc6033d126d4','BI_INF_04',0.800,'Menafsirkan ungkapan kias dalam puisi; teks stimulus perlu dipastikan tampil lengkap.'),
 ('e8f2691c-3711-4c64-b0cf-aa6563767dd5','BI_INF_02',0.800,'Menjelaskan hubungan alasan dan bukti yang mendukung pendapat tokoh.'),
 ('ec904df7-3b7c-4e69-9cd8-2282205ec521','BI_TXT_04',0.950,'Mengidentifikasi sasaran pidato yang disebutkan secara eksplisit.'),
 ('0245b331-81a7-49c7-a342-9234d1f1cab7','BI_INF_02',0.750,'Menjelaskan hubungan sebab-akibat dari hasil uji biodegradasi; stimulus tabel/gambar perlu dicek.'),
 ('033cc80b-6f2e-43d6-ba04-8213a922bc06','BI_EVA_02',0.550,'Menilai keterbacaan/kesesuaian penyajian informasi; perlu pemeriksaan pertanyaan dan opsi lengkap.'),
 ('07fbe2c9-9c5a-4f19-8a85-b8623692b3ca','BI_INF_02',0.650,'Menjelaskan alasan tindakan tokoh berdasarkan hubungan informasi dan gambar; validasi visual wajib.'),
 ('0de7283c-d9fd-4ac0-a547-f719fabc98e5','BI_INF_01',0.700,'Menyimpulkan tujuan penggunaan peta dalam brosur berdasarkan konteks informasi.'),
 ('1f00204e-1039-40df-9f32-362c8488dc63','BI_TXT_04',0.950,'Mengambil informasi tersurat dari tabel jadwal.'),
 ('31e8c9ca-1b00-472d-9f54-7842f9235ab4','BI_EVA_02',0.850,'Menilai keunggulan penyajian dua teks berdasarkan perbandingan informasi dan bahasa.'),
 ('398bb198-a247-4b2a-8a2a-08d3bf41ec4b','BI_INF_02',0.650,'Menjelaskan hubungan ekspresi tokoh dengan situasi dalam teks dan gambar; validasi visual wajib.'),
 ('3dae19d0-93cf-4d28-bfbe-5fa6bb5125d2','BI_INF_02',0.750,'Membandingkan informasi pada dua teks; pastikan tugasnya bukan penilaian keakuratan.'),
 ('4f9602c7-e7cc-45e4-98f6-edfb62708aad','BI_INF_01',0.800,'Menyimpulkan tujuan penulis menyajikan informasi uji biodegradasi.'),
 ('524e250a-4404-43c7-98c4-c80f97e296ac','BI_INF_02',0.750,'Menjelaskan alasan/bukti yang mendukung pendapat berdasarkan informasi teks.'),
 ('55159e9b-df49-4c40-b482-fd89404d2e2d','BI_INF_02',0.750,'Menjelaskan hubungan informasi dan alasan yang mendukung kesesuaian pilihan karier.')
)
insert into public.tka_question_competency_mappings(question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note)
select c.question_id,n.id,'primary','proposed',c.confidence,c.rationale,
'Usulan telaah manual SMP Bahasa Indonesia batch 04 berdasarkan kerangka resmi SMP. Beberapa butir masih memerlukan validasi visual atau pemeriksaan opsi lengkap.'
from candidates c join nodes n on n.code=c.node_code
on conflict(question_id,competency_node_id) do update
set mapping_status='proposed',confidence=excluded.confidence,rationale=excluded.rationale,evidence_note=excluded.evidence_note,updated_at=now();
