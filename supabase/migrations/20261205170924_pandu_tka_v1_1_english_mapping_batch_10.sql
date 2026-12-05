-- English compulsory subject mapping batch 10.
-- Perkaban 45/2025 applies to SMA/MA and SMK/MAK; each legacy SMA/SMK question is mapped to both grade-specific framework versions.
-- All mappings remain proposed.
with frameworks as (
 select id,jenjang from public.tka_framework_versions where mapel='Bahasa Inggris' and jenjang in ('SMA','SMK')
 and version_label='Perkaban 45/2025 — portal Pusmendik diperiksa 2026-12-05'
), nodes as (
 select n.id node_id,n.code,f.id framework_id from frameworks f join public.tka_competency_nodes n on n.framework_version_id=f.id
), candidates(question_id,node_code,confidence,rationale) as (values
 ('07ea2fca-d285-4f74-9c62-ac0f99488b88'::uuid,'ENG_INF_01',0.90,'Menyimpulkan gagasan utama yang tersirat dalam teks.'),
 ('0a115698-276f-4ff7-ba0c-a504307f8f3a','ENG_INF_03',0.90,'Memprediksi tindakan penulis setelah pengalaman magang.'),
 ('13b181fa-59b0-41fd-810a-12434c668fc6','ENG_INF',0.55,'Menafsirkan ungkapan metaforis dalam konteks; subkompetensi resmi tidak menyebut figurative phrase secara terpisah.'),
 ('1b434f7c-a8f3-4928-9033-61efa4316843','ENG_EVA_01',0.65,'Menilai penerapan strategi belajar dalam situasi kehidupan pribadi.'),
 ('20e6d8d8-8aed-4e43-94a6-a02590c30fe0','ENG_EVA_02',0.80,'Menilai detail yang paling tepat dan persuasif untuk mendukung teks.'),
 ('210ea2d0-5baa-4066-9c76-1ac9569930de','ENG_INF_01',0.90,'Menyimpulkan nilai/pelajaran dari cerita.'),
 ('212d5263-a5e0-458c-9092-ef7bd06661f4','ENG_INF',0.55,'Menyimpulkan sasaran pembaca dari isi dan bentuk teks; subkompetensi target audience tidak disebut eksplisit.'),
 ('266a88ce-652f-4c13-97d6-b813ee8d7149','ENG_TXT_02',0.85,'Mengidentifikasi karakter penulis berdasarkan kosakata dan deskripsi dalam teks.'),
 ('2a1eca7d-42e3-446c-9845-9922fdf61b82','ENG_TXT',0.60,'Mengelompokkan informasi pada infografik; perlu review terhadap cakupan subkompetensi resmi.'),
 ('2cdde1cb-8776-4985-bb6a-2a7dd57f503e','ENG_TXT_03',0.90,'Menyusun urutan/bagan informasi berdasarkan infografik.'),
 ('2d0a8c4d-2327-4c26-b9e0-d3acf5e9d94c','ENG_INF_01',0.90,'Menyimpulkan nilai yang dapat dipelajari dari cerita.'),
 ('3001705d-5fda-4cbb-a3da-fb400b1db2f4','ENG_INF_01',0.80,'Menyimpulkan persamaan dan perbedaan karakter tokoh dari cerita.'),
 ('30ceeade-ba07-4813-b8cf-a36228221071','ENG_TXT_02',0.80,'Mengidentifikasi deskripsi/karakteristik fenomena yang disebutkan secara jelas dalam teks.'),
 ('35cc927a-3184-4df6-bb53-53dff938d371','ENG_EVA_04',0.90,'Menilai bagian teks yang mendukung penggambaran karakter tokoh.'),
 ('390d381b-79e7-439f-aba5-4d098e54ac04','ENG_INF_03',0.90,'Memprediksi dampak kualitas tidur yang buruk berdasarkan teks.'),
 ('48373b3b-1295-45ea-a32e-aa94fc73b885','ENG_INF_01',0.90,'Menyimpulkan pesan utama cerita.'),
 ('4bd61c28-5a77-40b8-813c-e060b6a47685','ENG_TXT',0.60,'Memadankan aktivitas dengan deskripsi teks; kandidat tekstual tingkat kompetensi, subkompetensi perlu telaah lebih lanjut.'),
 ('5c42b772-b9d4-4545-8172-03570d83048c','ENG_TXT_02',0.70,'Mengidentifikasi peristiwa/karakter berdasarkan informasi yang dinyatakan dalam teks.'),
 ('77a22ac8-c6da-4fcb-8704-846b55af655d','ENG_TXT',0.60,'Mengidentifikasi informasi tindakan yang disarankan dalam infografik.'),
 ('7830c478-707d-4287-833b-54b583d9d9c3','ENG_TXT',0.65,'Mengelompokkan strategi pada infografik; perlu review kesesuaian dengan subkompetensi resmi.'),
 ('7e4a509a-2a33-4ba0-908f-73387effea6c','ENG_INF_01',0.90,'Menyimpulkan gagasan utama teks tentang Bali.'),
 ('81994ce5-57d4-4615-842f-388385cb0024','ENG_EVA_05',0.70,'Menyimpulkan kesan/respons emosional pembaca terhadap teks.'),
 ('8925c5de-2833-4bb1-a58a-c8a5bb1c6b20','ENG_EVA_02',0.90,'Menilai bagian teks yang mendukung klaim tentang keindahan dan pentingnya terumbu karang.'),
 ('90848672-f0b3-4cd5-b03a-eb3dd3d5cccb','ENG_EVA_04',0.85,'Menilai bagian teks yang menggambarkan karakter Shero.'),
 ('911e2cef-4152-4d56-bb63-51223cf08b53','ENG_INF',0.55,'Menafsirkan makna frasa idiomatik dalam konteks; tidak ada subkompetensi idiom khusus pada matriks.'),
 ('92de772e-8dca-4aea-9bc7-f8848d9265c3','ENG_EVA_02',0.85,'Menilai kesesuaian ciri meja belajar dengan kriteria dalam teks.'),
 ('941025f1-41b9-4fa1-9436-115142da7f8f','ENG_INF_02',0.85,'Menjelaskan hubungan sebab-akibat tindakan tokoh dalam cerita.'),
 ('98b7fbf2-21bf-44a3-9166-24716dd5f6a9','ENG_INF_02',0.85,'Menjelaskan alasan/relasi sebab-akibat dalam peristiwa cerita.'),
 ('9f6fefbd-9d80-4088-9137-fc8b3f182cef','ENG_INF_01',0.70,'Menyimpulkan tujuan penulis berdasarkan isi teks.'),
 ('bda7fab4-cc4b-4f7b-8589-67dd9afad591','ENG_EVA_01',0.75,'Menilai tindakan yang relevan setelah membaca infografik perpustakaan.'),
 ('c648decf-255d-4f1a-bf5b-74fc18cf0f1c','ENG_INF_02',0.85,'Menjelaskan hubungan sebab-akibat yang menjelaskan reaksi tokoh lain.'),
 ('c69c3785-6bb3-4a5e-8735-d88c07192438','ENG_EVA_02',0.85,'Menilai kecukupan informasi tambahan untuk membuat teks lebih informatif.'),
 ('c9edbe30-0504-4b2d-9657-d724a91528ea','ENG_EVA_01',0.80,'Menilai tindakan pengelolaan uang yang relevan dengan kehidupan sehari-hari.'),
 ('cbbdb4c6-c2a0-4e6b-b959-1f4d510dbec1','ENG_INF',0.60,'Menyimpulkan sasaran pembaca infografik; perlu validasi konteks visual.'),
 ('ce0bfcaa-c1a8-46c0-bc71-720cdab42588','ENG_TXT',0.60,'Mengelompokkan lokasi berdasarkan informasi eksplisit dalam teks; subkompetensi perlu telaah.'),
 ('d993c0a1-a5aa-4d9e-80ab-b3de3480dd2f','ENG_TXT_03',0.95,'Menyusun outline berdasarkan bagian-bagian penting cerita.'),
 ('dea3f50a-2695-44c8-8024-bb5c558415cb','ENG_EVA_02',0.90,'Menilai dukungan data/fakta terhadap informasi yang disampaikan.'),
 ('df7613b2-b0ef-4908-b5cb-02e9c3e0e537','ENG_INF_03',0.90,'Memprediksi akhir cerita berdasarkan perubahan kondisi awal tokoh.'),
 ('e36428ab-ff26-4b56-b16e-ccb07c6a605b','ENG_INF_03',0.90,'Memprediksi kelanjutan/akhir cerita dari bagian tertentu.'),
 ('ee07738f-f83b-4ac1-b4dd-165f2b17673d','ENG_TXT',0.65,'Mengidentifikasi tindakan penulis yang dinyatakan secara eksplisit; subkompetensi khusus belum tepat.'),
 ('f13e14a3-4b9c-400e-b30d-00d90bee6166','ENG_EVA_02',0.90,'Menilai bukti yang mendukung argumen penulis.'),
 ('f265901f-afcb-40b6-a2c2-bdf67025d810','ENG_EVA_02',0.90,'Menilai informasi tambahan yang dapat meningkatkan daya persuasif teks.'),
 ('f327efba-8510-4277-b8b3-e3a2a1afa51a','ENG_INF_01',0.95,'Menyusun simpulan/ringkasan cerita berdasarkan gagasan utama.'),
 ('f6a33e60-5efd-4dd5-8339-76c089823f06','ENG_EVA_01',0.65,'Menilai tindakan yang relevan dengan sikap saling menghormati dalam kehidupan sehari-hari.'),
 ('f703cf87-4a37-40ca-a2bc-4df74a348f92','ENG_EVA_02',0.90,'Menilai bagian teks yang mendukung klaim tentang keindahan dan pentingnya terumbu karang.')
)
insert into public.tka_question_competency_mappings(question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note)
select c.question_id,n.node_id,'primary','proposed',c.confidence,c.rationale,
'Kerangka resmi Bahasa Inggris wajib Perkaban 45/2025 berlaku untuk SMA/MA dan SMK/MAK. Soal legacy berlabel SMA/SMK dipetakan ke kedua versi jenjang agar laporan siswa memilih versi sesuai jenjang. Status proposed.'
from candidates c join nodes n on n.code=c.node_code
on conflict(question_id,competency_node_id) do nothing;
