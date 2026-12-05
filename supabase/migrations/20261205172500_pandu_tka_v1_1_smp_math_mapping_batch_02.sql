-- PANDU TKA V1.1 — SMP Mathematics manual subelement mapping batch 02.
-- Proposed only; no existing question data is changed and no mapping is approved.
with fw as (
 select id from public.tka_framework_versions where jenjang='SMP' and mapel='Matematika'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), nodes as (
 select id,code from public.tka_competency_nodes where framework_version_id=(select id from fw)
), candidates(question_id,node_code,confidence,rationale) as (values
 ('10340a94-576e-4d11-82ff-d65506e4ff43'::uuid,'SMPM_ALJ_FUNGSI',0.900,'Memodelkan harga paket kuota sebagai fungsi dari kuota internet.'),
 ('146ef2a0-40ac-4b47-b54f-bac5993683b6','SMPM_ALJ_BARISAN',0.600,'Menghitung kebutuhan batu bata pada pola pagar bertingkat; perlu verifikasi gambar pola.'),
 ('19e6b6ca-11db-488f-bf8a-fa1d74ec66e7','SMPM_ALJ_LIN',0.850,'Menentukan harga dari dua jenis barang dengan relasi dua variabel; kandidat sistem persamaan linear.'),
 ('2ee6a63d-ff04-4d0f-a6b2-768993268994','SMPM_ALJ_FUNGSI',0.650,'Menginterpretasikan grafik tarif pemakaian air dan biaya; kandidat relasi fungsi.'),
 ('3c111a03-9312-4ad2-b683-b831c8b86a08','SMPM_BIL_REAL',0.900,'Perbandingan berbalik nilai antara jumlah pegawai dan waktu penyelesaian proyek.'),
 ('51a61841-9857-4ca5-9b91-b10d528a3501','SMPM_ALJ_BARISAN',0.650,'Menentukan banyak objek pada tingkat tertentu dari pola susunan berulang.'),
 ('530aeed9-defa-49d0-ba96-37a21bb51412','SMPM_BIL_REAL',0.900,'Perbandingan berbalik nilai antara jumlah pegawai dan lama pekerjaan.'),
 ('53a4194d-a85d-48d4-b5c2-df962e3e384e','SMPM_ALJ_BARISAN',0.850,'Menentukan jumlah dan pola barisan aritmetika dari panjang potongan yang berkurang tetap.'),
 ('750e5ef9-9171-43f2-b8d7-8ab4d823cffa','SMPM_ALJ_FUNGSI',0.900,'Mengidentifikasi apakah diagram panah memenuhi syarat fungsi.'),
 ('929671f6-9fce-48d0-bb0c-1a68b3b02b60','SMPM_ALJ_BENTUK',0.850,'Menyusun ekspresi aljabar dari total harga beberapa barang.'),
 ('9a2b2a30-25b6-4cc9-9897-9a6d507405bc','SMPM_ALJ_BARISAN',0.850,'Menentukan suku pola bilangan dari susunan titik.'),
 ('9b3dc8cc-f9e4-4b2f-81c4-b33d18b611bc','SMPM_BIL_REAL',0.900,'Perbandingan berbalik nilai pada kebutuhan pegawai dan waktu renovasi.'),
 ('a56c5c48-8723-4113-85ad-71dabfe942e6','SMPM_ALJ_LIN',0.900,'Menentukan himpunan penyelesaian pertidaksamaan linear pada garis bilangan.'),
 ('b179f836-de41-47f2-baf9-3e8ab76647ad','SMPM_ALJ_LIN',0.900,'Menguji nilai variabel dalam sistem persamaan linear dua variabel.'),
 ('bebfd520-eab0-43d0-a325-7199ad5a7953','SMPM_ALJ_BENTUK',0.900,'Menyederhanakan hasil operasi bentuk aljabar.'),
 ('bf37abda-6ada-42cf-b202-d6746f778877','SMPM_ALJ_LIN',0.900,'Memodelkan biaya tetap dan biaya per kilometer sebagai pertidaksamaan linear.'),
 ('da78e442-1093-4de4-bd49-50aacec8e14e','SMPM_ALJ_BENTUK',0.800,'Menganalisis pernyataan terkait bentuk aljabar; periksa representasi gambar sebelum disetujui.'),
 ('ef85a795-f56d-4204-94e9-a587a3120a72','SMPM_ALJ_FUNGSI',0.950,'Menghitung keluaran fungsi linear f(x)=5x+10 untuk input tertentu.')
)
insert into public.tka_question_competency_mappings(question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note)
select c.question_id,n.id,'primary','proposed',c.confidence,c.rationale,
'Usulan telaah manual Matematika SMP batch 02; pemetaan subelemen berdasarkan isi pertanyaan dan stimulus teks. Belum disetujui; gambar/diagram yang relevan tetap harus diperiksa reviewer.'
from candidates c join nodes n on n.code=c.node_code
on conflict(question_id,competency_node_id) do update
set mapping_status='proposed',confidence=excluded.confidence,rationale=excluded.rationale,evidence_note=excluded.evidence_note,updated_at=now();
