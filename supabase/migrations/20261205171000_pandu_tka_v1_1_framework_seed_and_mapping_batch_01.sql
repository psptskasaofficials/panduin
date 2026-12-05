-- PANDU TKA V1.1 — official framework seed and mapping proposal batch 01
-- Additive, idempotent. Does not update question_bank or approve any mapping.
-- Official sources:
-- SD/SMP: Perkaban 47/2025 and current Pusmendik framework portal.
-- SMA/SMK English: Perkaban 45/2025 and current Pusmendik framework portal.

begin;

insert into public.tka_framework_versions(jenjang,mapel,version_label,source_name,source_url,status,notes) values
('SD','Bahasa Indonesia','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','Perkaban 47 Tahun 2025; Portal Kerangka TKA Pusmendik','https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/?jenis=mata-pelajaran-wajib&mapel=bahasa-indonesia','draft','Jenis teks informasi dan fiksi adalah muatan teks, bukan elemen kompetensi.'),
('SD','Matematika','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','Perkaban 47 Tahun 2025; Portal Kerangka TKA Pusmendik','https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/?jenis=mata-pelajaran-wajib&mapel=matematika','draft','Elemen resmi: Bilangan; Geometri dan Pengukuran; Data.'),
('SMP','Bahasa Indonesia','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','Perkaban 47 Tahun 2025; Portal Kerangka TKA Pusmendik','https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/?jenis=mata-pelajaran-wajib&mapel=bahasa-indonesia','draft','Redaksi subkompetensi dari matriks Bahasa Indonesia SD/SMP pada Buletin Asesmen Vol. 27 Edisi 2 2025.'),
('SMP','Matematika','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','Perkaban 47 Tahun 2025; Portal Kerangka TKA Pusmendik','https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/?jenis=mata-pelajaran-wajib&mapel=matematika','draft','Elemen, subelemen, dan proses berpikir resmi Matematika SMP.'),
('SMA','Bahasa Inggris','Perkaban 45/2025 — portal Pusmendik diperiksa 2026-12-05','Perkaban 45 Tahun 2025; Portal Kerangka TKA Pusmendik','https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/?jenis=mata-pelajaran-wajib&mapel=bahasa-inggris','draft','Bank lama berlabel gabungan SMA/SMK; belum dipetakan sampai asal jenjang tiap butir tervalidasi.'),
('SMK','Bahasa Inggris','Perkaban 45/2025 — portal Pusmendik diperiksa 2026-12-05','Perkaban 45 Tahun 2025; Portal Kerangka TKA Pusmendik','https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/?jenis=mata-pelajaran-wajib&mapel=bahasa-inggris','draft','Bank lama berlabel gabungan SMA/SMK; belum dipetakan sampai asal jenjang tiap butir tervalidasi.')
on conflict(jenjang,mapel,version_label) do update set source_name=excluded.source_name,source_url=excluded.source_url,notes=excluded.notes;

-- Bahasa Indonesia: competency and subcompetency taxonomy
with fw as (select id,jenjang from public.tka_framework_versions where mapel='Bahasa Indonesia' and jenjang in ('SD','SMP')),
roots as (
 insert into public.tka_competency_nodes(framework_version_id,node_type,code,label,description,sort_order)
 select fw.id,'kompetensi',v.code,v.label,v.description,v.ord from fw cross join (values
 ('BI_TXT','Pemahaman Tekstual','Memahami informasi eksplisit, mengelompokkan, menyusun ulang, dan menyajikan kembali informasi eksplisit dari teks.',1),
 ('BI_INF','Pemahaman Inferensial','Menarik kesimpulan berdasarkan informasi tersirat dalam teks.',2),
 ('BI_EVA','Evaluasi dan Apresiasi','Membuat penilaian terhadap ide serta menanggapi teks secara emosional dan estetis.',3)
 ) v(code,label,description,ord)
 on conflict(framework_version_id,code) do update set label=excluded.label,description=excluded.description
 returning id,framework_version_id,code
)
insert into public.tka_competency_nodes(framework_version_id,parent_id,node_type,code,label,sort_order)
select r.framework_version_id,r.id,'subkompetensi',s.code,s.label,s.ord from roots r join (values
 ('BI_TXT','BI_TXT_01','Mengidentifikasi penggunaan kosakata umum dan khusus dalam berbagai bidang.',1),
 ('BI_TXT','BI_TXT_02','Mengidentifikasi objek berdasarkan kosakata yang digunakan dalam teks fiksi atau nonfiksi.',2),
 ('BI_TXT','BI_TXT_03','Menyusun kembali informasi dari teks dalam bentuk ikhtisar/bagan.',3),
 ('BI_TXT','BI_TXT_04','Mengidentifikasi informasi tersurat dalam teks.',4),
 ('BI_INF','BI_INF_01','Menyimpulkan ide pokok, gagasan pendukung, amanat, tokoh, peristiwa, dan/atau nilai-nilai dalam teks.',1),
 ('BI_INF','BI_INF_02','Menyimpulkan perubahan sederhana pada objek, karakter, dan/atau latar dalam teks fiksi atau nonfiksi.',2),
 ('BI_INF','BI_INF_03','Menjelaskan makna ungkapan yang digunakan dalam teks.',3),
 ('BI_EVA','BI_EVA_01','Menilai relevansi peristiwa dalam teks dengan kehidupan sehari-hari berdasarkan pengalaman atau pengetahuan pribadi.',1),
 ('BI_EVA','BI_EVA_02','Menilai kesesuaian antarunsur dan/atau antarinformasi dalam teks.',2),
 ('BI_EVA','BI_EVA_03','Menyimpulkan respons emosional terhadap unsur teks fiksi.',3)
) s(parent_code,code,label,ord) on s.parent_code=r.code
on conflict(framework_version_id,code) do update set parent_id=excluded.parent_id,label=excluded.label;

-- SD Mathematics
with fw as (select id from public.tka_framework_versions where jenjang='SD' and mapel='Matematika'),
roots as (
 insert into public.tka_competency_nodes(framework_version_id,node_type,code,label,sort_order)
 select fw.id,'elemen',v.code,v.label,v.ord from fw cross join (values
 ('SDM_BIL','Bilangan',1),('SDM_GEO','Geometri dan Pengukuran',2),('SDM_DAT','Data',3)
 ) v(code,label,ord)
 on conflict(framework_version_id,code) do update set label=excluded.label
 returning id,framework_version_id,code
)
insert into public.tka_competency_nodes(framework_version_id,parent_id,node_type,code,label,description,sort_order)
select r.framework_version_id,r.id,'subelemen',s.code,s.label,s.description,s.ord from roots r join (values
 ('SDM_BIL','SDM_BIL_RAS','Bilangan Rasional','Pecahan senilai; perbandingan dan pengurutan pecahan; relasi pecahan, desimal, persen; operasi bilangan cacah dan pecahan; faktor, kelipatan, KPK, dan FPB.',1),
 ('SDM_GEO','SDM_GEO_OBJ','Objek Geometri','Bentuk bangun datar; konstruksi bangun ruang dan visualisasi spasial tampak depan, atas, dan samping.',1),
 ('SDM_GEO','SDM_GEO_PEN','Pengukuran','Panjang, volume, berat, waktu, laju perubahan, keliling, luas, volume bangun ruang, sudut, dan penaksiran ukuran.',2),
 ('SDM_DAT','SDM_DAT_PEN','Penyajian dan Penggunaan Data','Penyajian data berupa gambar, piktogram, diagram batang, tabel frekuensi; pengambilan informasi dan penggunaan data.',1)
) s(parent_code,code,label,description,ord) on s.parent_code=r.code
on conflict(framework_version_id,code) do update set parent_id=excluded.parent_id,label=excluded.label,description=excluded.description;

-- SMP Mathematics
with fw as (select id from public.tka_framework_versions where jenjang='SMP' and mapel='Matematika'),
roots as (
 insert into public.tka_competency_nodes(framework_version_id,node_type,code,label,sort_order)
 select fw.id,'elemen',v.code,v.label,v.ord from fw cross join (values
 ('SMPM_BIL','Bilangan',1),('SMPM_ALJ','Aljabar',2),('SMPM_GEO','Geometri dan Pengukuran',3),('SMPM_DAT','Data dan Peluang',4)
 ) v(code,label,ord)
 on conflict(framework_version_id,code) do update set label=excluded.label
 returning id,framework_version_id,code
)
insert into public.tka_competency_nodes(framework_version_id,parent_id,node_type,code,label,description,sort_order)
select r.framework_version_id,r.id,'subelemen',s.code,s.label,s.description,s.ord from roots r join (values
 ('SMPM_BIL','SMPM_BIL_REAL','Bilangan Real','Perbandingan dan sifat bilangan; operasi aritmetika; estimasi; faktorisasi prima; rasio (skala, proporsi, laju perubahan); perbandingan senilai dan berbalik nilai. Cakupan bilangan bulat, rasional, irasional, pangkat bulat, akar, dan notasi ilmiah.',1),
 ('SMPM_ALJ','SMPM_ALJ_LIN','Persamaan dan Pertidaksamaan Linier','Persamaan linear satu variabel; pertidaksamaan linear satu variabel; sistem persamaan linear dua variabel.',1),
 ('SMPM_ALJ','SMPM_ALJ_BENTUK','Bentuk Aljabar','Bentuk aljabar dan sifat operasi komutatif, asosiatif, dan distributif.',2),
 ('SMPM_ALJ','SMPM_ALJ_FUNGSI','Fungsi','Relasi dan fungsi (domain, kodomain, range), serta penyajiannya.',3),
 ('SMPM_ALJ','SMPM_ALJ_BARISAN','Barisan dan Deret','Barisan berhingga bilangan dan deret berhingga bilangan.',4),
 ('SMPM_GEO','SMPM_GEO_OBJEK','Objek Geometri','Hubungan sudut; Teorema Pythagoras; kekongruenan dan kesebangunan; jaring-jaring prisma, tabung, limas, dan kerucut.',1),
 ('SMPM_GEO','SMPM_GEO_TRANS','Transformasi Geometri','Refleksi, translasi, rotasi, dan dilatasi terhadap titik, garis, dan bangun datar.',2),
 ('SMPM_GEO','SMPM_GEO_PENG','Pengukuran','Keliling dan luas bangun datar termasuk lingkaran dan gabungannya; volume prisma, limas, dan bola.',3),
 ('SMPM_DAT','SMPM_DAT_DATA','Data','Perumusan pertanyaan; penyajian dan interpretasi data; mean, median, modus, jangkauan; perbandingan ukuran pemusatan dan penyebaran.',1),
 ('SMPM_DAT','SMPM_DAT_PEL','Peluang','Peluang dan frekuensi relatif dari kejadian tunggal.',2)
) s(parent_code,code,label,description,ord) on s.parent_code=r.code
on conflict(framework_version_id,code) do update set parent_id=excluded.parent_id,label=excluded.label,description=excluded.description;

with fw as (select id from public.tka_framework_versions where jenjang='SMP' and mapel='Matematika')
insert into public.tka_competency_nodes(framework_version_id,node_type,code,label,description,sort_order)
select fw.id,'level_kognitif',v.code,v.label,v.description,v.ord from fw cross join (values
 ('SMPM_KOG_1','Pengetahuan dan Pemahaman (Knowing and Understanding)','Menghitung; memahami informasi dari grafik, tabel, diagram, infografis atau visual lain; mengelompokkan; mengidentifikasi.',1),
 ('SMPM_KOG_2','Aplikasi (Applying)','Memodelkan; mengaplikasikan strategi dan operasi; menginterpretasikan situasi, representasi, dan masalah matematika.',2),
 ('SMPM_KOG_3','Penalaran (Reasoning)','Menganalisis; memecahkan masalah; mengevaluasi; menyimpulkan; melakukan generalisasi.',3)
) v(code,label,description,ord)
on conflict(framework_version_id,code) do update set label=excluded.label,description=excluded.description;

-- SMA/SMK English mandatory subject. Keep separate frameworks; legacy grade is combined.
with fw as (select id from public.tka_framework_versions where mapel='Bahasa Inggris' and jenjang in ('SMA','SMK'))
insert into public.tka_competency_nodes(framework_version_id,node_type,code,label,description,sort_order)
select fw.id,'kompetensi',v.code,v.label,v.description,v.ord from fw cross join (values
 ('ENG_TXT','Pemahaman Tekstual','Memahami informasi eksplisit, mengelompokkan, menyusun ulang, dan menyajikan kembali informasi eksplisit dari teks.',1),
 ('ENG_INF','Pemahaman Inferensial','Menarik kesimpulan berdasarkan informasi tersirat dalam teks, pengalaman pribadi, serta intuisi untuk memahami isi teks.',2),
 ('ENG_EVA','Evaluasi dan Apresiasi','Membuat penilaian terhadap ide serta menanggapi teks secara emosional dan estetis.',3)
) v(code,label,description,ord)
on conflict(framework_version_id,code) do update set label=excluded.label,description=excluded.description;

-- Initial SD Mathematics broad crosswalk: proposed only; no legacy fields changed.
with nodes as (
 select fv.id framework_id,n.id node_id,n.code,n.label,fv.jenjang,fv.mapel
 from public.tka_framework_versions fv join public.tka_competency_nodes n on n.framework_version_id=fv.id
 where n.node_type='elemen' and fv.mapel='Matematika' and fv.jenjang in ('SD','SMP')
), candidates as (
 select q.id question_id,n.node_id,
 case
  when q.jenjang='SD' and q.elemen='Bilangan' then 0.70
  when q.jenjang='SD' and q.elemen='Geometri dan Pengukuran' then 0.70
  when q.jenjang='SD' and q.elemen='Data dan Ketidakpastian' then 0.60
  when q.jenjang='SD' and q.elemen='Aljabar & Perbandingan' then 0.45
  when q.jenjang='SMP' and q.elemen='Bilangan' then 0.65
  when q.jenjang='SMP' and q.elemen='Geometri dan Pengukuran' then 0.65
  when q.jenjang='SMP' and q.elemen='Data dan Ketidakpastian' then 0.45
 end confidence,
 case
  when q.jenjang='SD' and q.elemen='Bilangan' then 'SDM_BIL'
  when q.jenjang='SD' and q.elemen='Geometri dan Pengukuran' then 'SDM_GEO'
  when q.jenjang='SD' and q.elemen='Data dan Ketidakpastian' then 'SDM_DAT'
  when q.jenjang='SD' and q.elemen='Aljabar & Perbandingan' then 'SDM_BIL'
  when q.jenjang='SMP' and q.elemen='Bilangan' then 'SMPM_BIL'
  when q.jenjang='SMP' and q.elemen='Geometri dan Pengukuran' then 'SMPM_GEO'
  when q.jenjang='SMP' and q.elemen='Data dan Ketidakpastian' then 'SMPM_DAT'
 end code,
 case
  when q.jenjang='SD' and q.elemen='Aljabar & Perbandingan' then 'Label lama bukan elemen resmi SD; indikator mengarah pada rasio/perbandingan sehingga hanya dipetakan sementara ke elemen Bilangan.'
  when q.jenjang='SD' and q.elemen='Data dan Ketidakpastian' then 'Crosswalk nama elemen lama ke elemen resmi SD Data; subelemen dan indikator butir belum divalidasi.'
  when q.jenjang='SMP' and q.elemen='Data dan Ketidakpastian' then 'Crosswalk awal ke elemen resmi Data dan Peluang; belum dapat memilih subelemen Data atau Peluang karena label lama terlalu umum.'
  else 'Crosswalk awal berdasarkan label elemen lama yang sepadan; belum merupakan persetujuan pemetaan isi butir.'
 end rationale
 from public.question_bank q
 join nodes n on n.jenjang=q.jenjang and n.mapel=q.mapel
 and n.code=case
  when q.jenjang='SD' and q.elemen='Bilangan' then 'SDM_BIL'
  when q.jenjang='SD' and q.elemen='Geometri dan Pengukuran' then 'SDM_GEO'
  when q.jenjang='SD' and q.elemen='Data dan Ketidakpastian' then 'SDM_DAT'
  when q.jenjang='SD' and q.elemen='Aljabar & Perbandingan' then 'SDM_BIL'
  when q.jenjang='SMP' and q.elemen='Bilangan' then 'SMPM_BIL'
  when q.jenjang='SMP' and q.elemen='Geometri dan Pengukuran' then 'SMPM_GEO'
  when q.jenjang='SMP' and q.elemen='Data dan Ketidakpastian' then 'SMPM_DAT'
 end
 where q.mapel='Matematika'
 and ((q.jenjang='SD' and q.elemen in ('Bilangan','Geometri dan Pengukuran','Data dan Ketidakpastian','Aljabar & Perbandingan'))
   or (q.jenjang='SMP' and q.elemen in ('Bilangan','Geometri dan Pengukuran','Data dan Ketidakpastian')))
)
insert into public.tka_question_competency_mappings(question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note)
select question_id,node_id,'primary','proposed',confidence,rationale,'Batch crosswalk awal berdasarkan metadata legacy. Wajib telaah konten, subelemen, kompetensi, indikator, dan proses berpikir sebelum disetujui.'
from candidates where code is not null
on conflict(question_id,competency_node_id) do update
set mapping_status='proposed',confidence=excluded.confidence,rationale=excluded.rationale,evidence_note=excluded.evidence_note,updated_at=now();

-- Manually reviewed SMP Bahasa Indonesia sample #03: competency-level proposals only.
with fw as (
 select id from public.tka_framework_versions where jenjang='SMP' and mapel='Bahasa Indonesia'
 and version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
), node as (select id,code from public.tka_competency_nodes where framework_version_id=(select id from fw)),
candidates(question_id,competency_code,confidence,rationale,evidence_note) as (values
 ('00eceddb-5d04-41c3-aa60-a7add5a1427c'::uuid,'BI_TXT',0.850,'Menemukan masalah awal tokoh dari cerita; informasi dinyatakan dalam teks.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('2366ee95-b782-465c-9e52-c27e49b6f648','BI_TXT',0.550,'Membandingkan perilaku pada ilustrasi; klasifikasi sementara menunggu pemeriksaan visual.','Usulan telaah manual SMP #03; validasi ilustrasi wajib.'),
 ('2ab93a12-2964-452d-8826-d4769680ef2c','BI_TXT',0.800,'Mengidentifikasi makna istilah sensor LiDAR dalam teks informasi.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('2e3698fa-7654-4789-ab31-859b200a279f','BI_TXT',0.850,'Menemukan contoh pekerjaan yang disebutkan secara eksplisit dalam teks.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('33398027-3593-421c-9a91-bc8ec1b7001f','BI_TXT',0.850,'Mengidentifikasi informasi manfaat kombucha yang dinyatakan dalam teks.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('39594fd4-4b9b-4e9d-b7e1-9a4b38d1fcf0','BI_TXT',0.800,'Menentukan penggunaan istilah dalam konteks teks informasi.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('4abe6f79-512f-4d84-8edc-64ce00cc5c35','BI_EVA',0.800,'Menilai kesesuaian pernyataan dengan tindakan dan sikap tokoh.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('4c804597-29ab-45fd-ab33-130865acffec','BI_INF',0.900,'Menyimpulkan gagasan pokok paragraf.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('59637be1-0bb6-4be5-b543-b8e9438eb00d','BI_INF',0.800,'Menjelaskan hubungan logis informasi antarparagraf.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('5e39fd77-897a-428f-a24f-e7cb800266ab','BI_INF',0.800,'Menyimpulkan pesan pidato dari isi teks.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('5ecfedc8-6f23-482c-a792-d0209357a422','BI_INF',0.850,'Menyimpulkan sifat tokoh berdasarkan tindakan dalam cerita.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('738f041c-667d-4474-8192-e6df6557abd2','BI_TXT',0.850,'Mengidentifikasi tujuan langkah kerja yang dinyatakan dalam teks prosedur.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('775c1980-919d-4316-84e8-50151daffe27','BI_INF',0.850,'Menyimpulkan dan membandingkan sifat dua tokoh berdasarkan cerita.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('85ff95b9-cdc4-42d9-9839-f6b7baca7cbc','BI_TXT',0.450,'Klasifikasi tekstual sementara; pertanyaan bergantung pada puisi berbentuk gambar.','Usulan telaah manual SMP #03; validasi visual wajib sebelum disetujui.'),
 ('a4c1e520-41ee-44c4-aca9-2717d1d6ba91','BI_INF',0.800,'Menyimpulkan sikap tokoh berdasarkan peristiwa dalam cerita.','Usulan telaah manual SMP #03; perlu review stimulus karena jenis teks legacy tidak konsisten.'),
 ('ed6e2979-2c2a-4d10-ae20-4937eb08c15c','BI_EVA',0.550,'Menilai relevansi informasi terhadap manfaat ekonomi dalam kehidupan sehari-hari.','Usulan telaah manual SMP #03; pastikan bukan sekadar mengambil informasi tersurat.'),
 ('ee1c4519-0ea3-4b29-9982-6a5565f290cc','BI_INF',0.450,'Klasifikasi inferensial sementara untuk penyimpulan pesan puisi.','Usulan telaah manual SMP #03; validasi visual wajib sebelum disetujui.'),
 ('f740a71b-e92e-49a9-b414-a69494f20c7d','BI_INF',0.900,'Memprediksi tindakan tokoh berikutnya berdasarkan informasi cerita.','Usulan telaah manual SMP #03; perlu review reviewer.'),
 ('f786a3cf-7b59-4c38-be02-85f40e5716aa','BI_EVA',0.550,'Menilai dukungan bukti teks terhadap suatu pernyataan.','Usulan telaah manual SMP #03; validasi visual dan bukti wajib.'),
 ('f8314ecf-1f3d-4496-a12d-eb587f6d179f','BI_TXT',0.450,'Klasifikasi tekstual sementara untuk kosakata/latar waktu dalam puisi.','Usulan telaah manual SMP #03; validasi visual wajib sebelum disetujui.')
)
insert into public.tka_question_competency_mappings(question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note)
select c.question_id,n.id,'primary','proposed',c.confidence,c.rationale,c.evidence_note
from candidates c join node n on n.code=c.competency_code
on conflict(question_id,competency_node_id) do update
set mapping_status='proposed',confidence=excluded.confidence,rationale=excluded.rationale,evidence_note=excluded.evidence_note,updated_at=now();

commit;
