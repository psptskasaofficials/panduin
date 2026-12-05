-- Add complete English compulsory-subject subcompetencies from Perkaban 45/2025.
-- Same framework applies to SMA/MA and SMK/MAK; create separate versioned copies for grade-scoped reporting.
with fw as (
 select id,jenjang from public.tka_framework_versions where mapel='Bahasa Inggris' and jenjang in ('SMA','SMK')
 and version_label='Perkaban 45/2025 — portal Pusmendik diperiksa 2026-12-05'
), roots as (select fw.id framework_version_id,n.id,n.code from fw join public.tka_competency_nodes n on n.framework_version_id=fw.id)
insert into public.tka_competency_nodes(framework_version_id,parent_id,node_type,code,label,sort_order)
select r.framework_version_id,r.id,'subkompetensi',v.code,v.label,v.ord
from roots r join (values
 ('ENG_TXT','ENG_TXT_01','Mengidentifikasi penggunaan kata serapan dari bahasa daerah/asing dalam berbagai bidang.',1),
 ('ENG_TXT','ENG_TXT_02','Mengidentifikasi latar, karakter, dan/atau fenomena berdasarkan kosakata yang digunakan dalam teks fiksi atau nonfiksi.',2),
 ('ENG_TXT','ENG_TXT_03','Menyusun kerangka atau bagan berdasarkan bagian-bagian penting dalam teks.',3),
 ('ENG_INF','ENG_INF_01','Menyimpulkan ide pokok, gagasan pendukung, tokoh, peristiwa, latar, konflik, atau nilai-nilai dalam teks.',1),
 ('ENG_INF','ENG_INF_02','Menjelaskan hubungan makna antarkalimat dan/atau antarparagraf dalam teks.',2),
 ('ENG_INF','ENG_INF_03','Memprediksi lanjutan atau akhir uraian/cerita berdasarkan bagian tertentu dalam teks.',3),
 ('ENG_EVA','ENG_EVA_01','Menilai relevansi peristiwa dalam teks dengan kehidupan sehari-hari.',1),
 ('ENG_EVA','ENG_EVA_02','Menilai keakuratan, kesesuaian, kecukupan, atau ketepatan informasi dalam teks.',2),
 ('ENG_EVA','ENG_EVA_03','Menilai ketepatan dan kesesuaian penggunaan bahasa dalam teks.',3),
 ('ENG_EVA','ENG_EVA_04','Menilai ketepatan bagian teks untuk menggambarkan karakter, peristiwa, atau latar dalam teks fiksi.',4),
 ('ENG_EVA','ENG_EVA_05','Menyimpulkan respons emosional terhadap unsur puisi, prosa, dan drama.',5)
) v(parent_code,code,label,ord) on v.parent_code=r.code
on conflict(framework_version_id,code) do update set parent_id=excluded.parent_id,label=excluded.label,sort_order=excluded.sort_order;
