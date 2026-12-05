-- SEMUA Bahasa Indonesia: scope-confirmed SD items.
-- Legacy question_bank.jenjang is intentionally not rewritten.
with fw as (
 select id from public.tka_framework_versions where jenjang='SD' and mapel='Bahasa Indonesia'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), node as (
 select id from public.tka_competency_nodes where framework_version_id=(select id from fw) and code='BI_TXT_04'
), candidates(question_id,confidence,rationale) as (values
 ('13c4e7cc-a872-4f52-aa9c-394e4594a7e2'::uuid,0.950,'Stimulus secara eksplisit menyebut siswa kelas VI SD; butir menilai identifikasi informasi tersurat pada teks informasi.'),
 ('22089257-8682-415c-a2d3-4526a0442768',0.800,'Tabel jadwal secara eksplisit menyebut SD Negeri; butir meminta memilih pernyataan berdasarkan informasi tersurat dan perbandingan durasi pada tabel.')
)
insert into public.tka_question_competency_mappings(question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note)
select c.question_id,n.id,'primary','proposed',c.confidence,c.rationale,
'Usulan pemetaan jenjang SD dari bank legacy berlabel SEMUA; label jenjang pada question_bank tidak diubah. Butir duplikat 81657f6a yang tidak aktif tidak dipetakan.'
from candidates c cross join node n
on conflict(question_id,competency_node_id) do nothing;