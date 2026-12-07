-- PANDU TKA V1.1: official SD/SMP framework provenance and missing SD Math cognitive levels.
-- Additive metadata/seed only. Frameworks remain draft; mappings remain unchanged and proposed.
begin;

update public.tka_framework_versions
set source_document_date = date '2025-07-24'
where jenjang in ('SD','SMP')
  and mapel in ('Bahasa Indonesia','Matematika')
  and version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05';

do $$
begin
  if (
    select count(*) from public.tka_framework_versions
    where jenjang in ('SD','SMP')
      and mapel in ('Bahasa Indonesia','Matematika')
      and version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
      and source_document_date = date '2025-07-24'
  ) <> 4 then
    raise exception 'Expected exactly four in-scope framework versions with official source date.';
  end if;
end
$$;

update public.tka_competency_nodes n
set source_page = case
  -- SD Bahasa Indonesia: official subcompetency table spans printed pages 9–10.
  when f.jenjang = 'SD' and f.mapel = 'Bahasa Indonesia' and n.code in ('BI_TXT','BI_TXT_01','BI_TXT_02') then '9'
  when f.jenjang = 'SD' and f.mapel = 'Bahasa Indonesia' and n.code in (
    'BI_TXT_03','BI_TXT_04','BI_INF','BI_INF_01','BI_INF_02','BI_INF_03',
    'BI_EVA','BI_EVA_01','BI_EVA_02','BI_EVA_03'
  ) then '10'

  -- SMP Bahasa Indonesia: official subcompetency table is on printed page 17.
  when f.jenjang = 'SMP' and f.mapel = 'Bahasa Indonesia' then '17'

  -- SD Matematika: cognitive levels pp. 11–12; content elements pp. 13–15.
  when f.jenjang = 'SD' and f.mapel = 'Matematika' and n.code in ('SDM_BIL','SDM_BIL_RAS') then '13'
  when f.jenjang = 'SD' and f.mapel = 'Matematika' and n.code in ('SDM_GEO','SDM_GEO_OBJ','SDM_GEO_PEN') then '14'
  when f.jenjang = 'SD' and f.mapel = 'Matematika' and n.code in ('SDM_DAT','SDM_DAT_PEN') then '15'

  -- SMP Matematika: cognitive levels pp. 19–20; elements/sub-elements pp. 21–25.
  when f.jenjang = 'SMP' and f.mapel = 'Matematika' and n.code in ('SMPM_KOG_1','SMPM_KOG_2') then '19'
  when f.jenjang = 'SMP' and f.mapel = 'Matematika' and n.code = 'SMPM_KOG_3' then '20'
  when f.jenjang = 'SMP' and f.mapel = 'Matematika' and n.code in (
    'SMPM_BIL','SMPM_BIL_REAL','SMPM_ALJ','SMPM_ALJ_LIN'
  ) then '21'
  when f.jenjang = 'SMP' and f.mapel = 'Matematika' and n.code in (
    'SMPM_ALJ_BENTUK','SMPM_ALJ_FUNGSI','SMPM_ALJ_BARISAN'
  ) then '22'
  when f.jenjang = 'SMP' and f.mapel = 'Matematika' and n.code in (
    'SMPM_GEO','SMPM_GEO_OBJEK','SMPM_GEO_TRANS'
  ) then '23'
  when f.jenjang = 'SMP' and f.mapel = 'Matematika' and n.code in (
    'SMPM_GEO_PENG','SMPM_DAT','SMPM_DAT_DATA'
  ) then '24'
  when f.jenjang = 'SMP' and f.mapel = 'Matematika' and n.code = 'SMPM_DAT_PEL' then '25'
  else n.source_page
end
from public.tka_framework_versions f
where n.framework_version_id = f.id
  and f.jenjang in ('SD','SMP')
  and f.mapel in ('Bahasa Indonesia','Matematika')
  and f.version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05';

-- The official SD Mathematics framework defines these three cognitive levels on pp. 11–12.
-- These are official TKA cognitive levels, not PANDU's internal mastery/rank levels.
insert into public.tka_competency_nodes
  (framework_version_id, parent_id, node_type, code, label, description, source_page, sort_order)
select f.id, null, 'level_kognitif', v.code, v.label, v.description, v.source_page, v.sort_order
from public.tka_framework_versions f
cross join (values
  (
    'SDM_KOG_1',
    'Pengetahuan dan Pemahaman (Knowing and Understanding)',
    'Menghitung; memahami informasi dari grafik fungsi, tabel, diagram, infografis, atau bentuk visual lainnya; mengelompokkan; mengidentifikasi.',
    '11',
    1
  ),
  (
    'SDM_KOG_2',
    'Aplikasi (Applying)',
    'Memodelkan permasalahan kontekstual terkait cakupan sub-elemen ke dalam kalimat matematika; mengaplikasikan rumus matematika untuk menyelesaikan permasalahan yang melibatkan konsep dan prosedur matematis yang familiar dan rutin; menjelaskan makna dari berbagai situasi, kejadian, pernyataan, representasi, atau masalah matematika.',
    '11–12',
    2
  ),
  (
    'SDM_KOG_3',
    'Penalaran (Reasoning)',
    'Menganalisis; memecahkan masalah; mengevaluasi; menyimpulkan.',
    '12',
    3
  )
) as v(code,label,description,source_page,sort_order)
where f.jenjang = 'SD'
  and f.mapel = 'Matematika'
  and f.version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
on conflict (framework_version_id, code) do nothing;

do $$
declare
  in_scope_frameworks integer;
  in_scope_nodes integer;
  missing_provenance integer;
  sd_math_levels integer;
begin
  select count(*) into in_scope_frameworks
  from public.tka_framework_versions
  where jenjang in ('SD','SMP')
    and mapel in ('Bahasa Indonesia','Matematika')
    and version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
    and source_document_date = date '2025-07-24'
    and status = 'draft';

  select count(*) into in_scope_nodes
  from public.tka_competency_nodes n
  join public.tka_framework_versions f on f.id = n.framework_version_id
  where f.jenjang in ('SD','SMP')
    and f.mapel in ('Bahasa Indonesia','Matematika')
    and f.version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05';

  select count(*) into missing_provenance
  from public.tka_competency_nodes n
  join public.tka_framework_versions f on f.id = n.framework_version_id
  where f.jenjang in ('SD','SMP')
    and f.mapel in ('Bahasa Indonesia','Matematika')
    and f.version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
    and n.source_page is null;

  select count(*) into sd_math_levels
  from public.tka_competency_nodes n
  join public.tka_framework_versions f on f.id = n.framework_version_id
  where f.jenjang = 'SD'
    and f.mapel = 'Matematika'
    and f.version_label = 'Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
    and n.node_type = 'level_kognitif'
    and n.code in ('SDM_KOG_1','SDM_KOG_2','SDM_KOG_3');

  if in_scope_frameworks <> 4 then raise exception 'Expected 4 in-scope framework versions, found %', in_scope_frameworks; end if;
  if in_scope_nodes <> 54 then raise exception 'Expected 54 in-scope nodes after SD Math cognitive levels, found %', in_scope_nodes; end if;
  if missing_provenance <> 0 then raise exception 'Expected no missing source_page values, found %', missing_provenance; end if;
  if sd_math_levels <> 3 then raise exception 'Expected all 3 official SD Math cognitive levels, found %', sd_math_levels; end if;
end
$$;

commit;
