-- PANDU TKA V1.1: refine SMP Mathematics node descriptions against Perkaban 47/2025.
-- Descriptive metadata only; no mapping status or framework release status is changed.

update public.tka_competency_nodes n
set description = 'Hubungan antar-sudut yang terbentuk oleh dua garis yang berpotongan dan oleh dua garis sejajar yang dipotong suatu garis transversal (termasuk penentuan besar sudut dalam segitiga); Teorema Pythagoras; kekongruenan dan kesebangunan bangun datar; jaring-jaring bangun ruang (prisma, tabung, limas, dan kerucut).'
from public.tka_framework_versions f
where n.framework_version_id = f.id
  and f.jenjang = 'SMP'
  and f.mapel = 'Matematika'
  and n.code = 'SMPM_GEO_OBJEK';

update public.tka_competency_nodes n
set description = 'Transformasi tunggal (refleksi, translasi, rotasi, dan dilatasi) terhadap titik, garis, dan bangun datar pada bidang.'
from public.tka_framework_versions f
where n.framework_version_id = f.id
  and f.jenjang = 'SMP'
  and f.mapel = 'Matematika'
  and n.code = 'SMPM_GEO_TRANS';

update public.tka_competency_nodes n
set description = 'Keliling dan luas bangun datar (daerah segi banyak dan daerah lingkaran, serta daerah gabungannya); volume bangun ruang (prisma, limas, dan bola).'
from public.tka_framework_versions f
where n.framework_version_id = f.id
  and f.jenjang = 'SMP'
  and f.mapel = 'Matematika'
  and n.code = 'SMPM_GEO_PENG';

update public.tka_competency_nodes n
set description = 'Perumusan pertanyaan untuk mendapatkan data; penyajian dan penginterpretasian data; penentuan dan penaksiran rerata (mean), median, modus, dan jangkauan (range); perbandingan ukuran pemusatan dan ukuran penyebaran beberapa kelompok data. Penyajian data meliputi diagram batang, diagram garis, diagram lingkaran, dan tabel.'
from public.tka_framework_versions f
where n.framework_version_id = f.id
  and f.jenjang = 'SMP'
  and f.mapel = 'Matematika'
  and n.code = 'SMPM_DAT_DATA';
