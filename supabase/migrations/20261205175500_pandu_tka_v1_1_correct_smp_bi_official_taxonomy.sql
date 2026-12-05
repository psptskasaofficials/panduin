-- Correct SMP Bahasa Indonesia subcompetency taxonomy to the current official Pusmendik SMP framework.
-- SD taxonomy is intentionally not changed.
with fw as (
 select id from public.tka_framework_versions where jenjang='SMP' and mapel='Bahasa Indonesia'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), changes(code,label,sort_order) as (values
 ('BI_TXT_01','Mengidentifikasi penggunaan istilah dalam berbagai bidang.',1),
 ('BI_TXT_02','Mengidentifikasi objek dan/atau latar berdasarkan kosakata yang digunakan dalam teks fiksi atau nonfiksi.',2),
 ('BI_TXT_03','Menyusun kerangka atau bagan berdasarkan bagian-bagian penting dalam teks.',3),
 ('BI_TXT_04','Mengidentifikasi informasi penting yang tersurat dalam teks.',4),
 ('BI_INF_01','Menyimpulkan ide pokok, gagasan pendukung, tokoh, peristiwa, latar, dan/atau nilai-nilai dalam dan/atau antarteks.',1),
 ('BI_INF_02','Menjelaskan kelogisan hubungan antarperistiwa, antargagasan, dan/atau antarinformasi dalam dan/atau antarteks.',2),
 ('BI_INF_03','Memprediksi peristiwa dalam teks.',3),
 ('BI_EVA_01','Menilai relevansi peristiwa dalam teks dengan kehidupan sehari-hari.',1),
 ('BI_EVA_02','Menilai kesesuaian dan/atau keakuratan unsur, kebahasaan, atau isi berdasarkan perbandingan informasi dalam dan/atau antarteks.',2),
 ('BI_EVA_03','Menyimpulkan respons emosional terhadap unsur teks fiksi.',3)
)
update public.tka_competency_nodes n
set label=c.label,sort_order=c.sort_order,description=null
from fw,changes c
where n.framework_version_id=fw.id and n.code=c.code;

with fw as (
 select id from public.tka_framework_versions where jenjang='SMP' and mapel='Bahasa Indonesia'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
)
insert into public.tka_competency_nodes(framework_version_id,parent_id,node_type,code,label,sort_order)
select fw.id,p.id,'subkompetensi','BI_INF_04','Menjelaskan bahasa kias dan citraan yang digunakan dalam teks fiksi.',4
from fw join public.tka_competency_nodes p on p.framework_version_id=fw.id and p.code='BI_INF'
on conflict(framework_version_id,code) do update set parent_id=excluded.parent_id,label=excluded.label,sort_order=excluded.sort_order;
