\set ON_ERROR_STOP on
-- Disposable PostgreSQL test for official framework provenance and SD Mathematics cognitive levels.
do $roles$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then execute 'create role anon nologin'; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then execute 'create role authenticated nologin'; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then execute 'create role service_role nologin'; end if;
end
$roles$;

create table public.tka_framework_versions (
  id uuid primary key default gen_random_uuid(),
  jenjang text not null,
  mapel text not null,
  version_label text not null,
  source_document_date date,
  status text not null,
  unique (jenjang,mapel,version_label)
);
create table public.tka_competency_nodes (
  id uuid primary key default gen_random_uuid(),
  framework_version_id uuid not null references public.tka_framework_versions(id),
  parent_id uuid,
  node_type text not null,
  code text not null,
  label text not null,
  description text,
  source_page text,
  sort_order integer not null,
  unique (framework_version_id,code)
);

insert into public.tka_framework_versions(jenjang,mapel,version_label,status) values
 ('SD','Bahasa Indonesia','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','draft'),
 ('SD','Matematika','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','draft'),
 ('SMP','Bahasa Indonesia','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','draft'),
 ('SMP','Matematika','Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05','draft'),
 ('SMA','Bahasa Inggris','Perkaban 45/2025 — historical hold','draft');

insert into public.tka_competency_nodes(framework_version_id,node_type,code,label,sort_order)
select f.id,'subkompetensi',v.code,v.code,1
from public.tka_framework_versions f
join (values
  ('SD','Bahasa Indonesia','BI_EVA'),
  ('SD','Bahasa Indonesia','BI_EVA_01'),
  ('SD','Bahasa Indonesia','BI_EVA_02'),
  ('SD','Bahasa Indonesia','BI_EVA_03'),
  ('SD','Bahasa Indonesia','BI_INF'),
  ('SD','Bahasa Indonesia','BI_INF_01'),
  ('SD','Bahasa Indonesia','BI_INF_02'),
  ('SD','Bahasa Indonesia','BI_INF_03'),
  ('SD','Bahasa Indonesia','BI_TXT'),
  ('SD','Bahasa Indonesia','BI_TXT_01'),
  ('SD','Bahasa Indonesia','BI_TXT_02'),
  ('SD','Bahasa Indonesia','BI_TXT_03'),
  ('SD','Bahasa Indonesia','BI_TXT_04'),
  ('SD','Matematika','SDM_BIL'),
  ('SD','Matematika','SDM_BIL_RAS'),
  ('SD','Matematika','SDM_DAT'),
  ('SD','Matematika','SDM_DAT_PEN'),
  ('SD','Matematika','SDM_GEO'),
  ('SD','Matematika','SDM_GEO_OBJ'),
  ('SD','Matematika','SDM_GEO_PEN'),
  ('SMP','Bahasa Indonesia','BI_EVA'),
  ('SMP','Bahasa Indonesia','BI_EVA_01'),
  ('SMP','Bahasa Indonesia','BI_EVA_02'),
  ('SMP','Bahasa Indonesia','BI_EVA_03'),
  ('SMP','Bahasa Indonesia','BI_INF'),
  ('SMP','Bahasa Indonesia','BI_INF_01'),
  ('SMP','Bahasa Indonesia','BI_INF_02'),
  ('SMP','Bahasa Indonesia','BI_INF_03'),
  ('SMP','Bahasa Indonesia','BI_INF_04'),
  ('SMP','Bahasa Indonesia','BI_TXT'),
  ('SMP','Bahasa Indonesia','BI_TXT_01'),
  ('SMP','Bahasa Indonesia','BI_TXT_02'),
  ('SMP','Bahasa Indonesia','BI_TXT_03'),
  ('SMP','Bahasa Indonesia','BI_TXT_04'),
  ('SMP','Matematika','SMPM_ALJ'),
  ('SMP','Matematika','SMPM_ALJ_BARISAN'),
  ('SMP','Matematika','SMPM_ALJ_BENTUK'),
  ('SMP','Matematika','SMPM_ALJ_FUNGSI'),
  ('SMP','Matematika','SMPM_ALJ_LIN'),
  ('SMP','Matematika','SMPM_BIL'),
  ('SMP','Matematika','SMPM_BIL_REAL'),
  ('SMP','Matematika','SMPM_DAT'),
  ('SMP','Matematika','SMPM_DAT_DATA'),
  ('SMP','Matematika','SMPM_DAT_PEL'),
  ('SMP','Matematika','SMPM_GEO'),
  ('SMP','Matematika','SMPM_GEO_OBJEK'),
  ('SMP','Matematika','SMPM_GEO_PENG'),
  ('SMP','Matematika','SMPM_GEO_TRANS'),
  ('SMP','Matematika','SMPM_KOG_1'),
  ('SMP','Matematika','SMPM_KOG_2'),
  ('SMP','Matematika','SMPM_KOG_3')
) as v(jenjang,mapel,code) on v.jenjang=f.jenjang and v.mapel=f.mapel;

insert into public.tka_competency_nodes(framework_version_id,node_type,code,label,sort_order)
select id,'subkompetensi','HISTORICAL_SMA_NODE','Historical SMA node',1
from public.tka_framework_versions where jenjang='SMA';

\ir ../../supabase/archive/migrations/20261205184215_pandu_tka_v1_1_official_provenance_and_sd_math_levels.sql
\ir ../../supabase/archive/migrations/20261205184215_pandu_tka_v1_1_official_provenance_and_sd_math_levels.sql

do $$
declare
  framework_count integer;
  node_count integer;
  null_pages integer;
  sd_levels integer;
  sma_untouched integer;
begin
  select count(*) into framework_count from public.tka_framework_versions
  where jenjang in ('SD','SMP') and source_document_date=date '2025-07-24' and status='draft';
  select count(*) into node_count from public.tka_competency_nodes n
  join public.tka_framework_versions f on f.id=n.framework_version_id
  where f.jenjang in ('SD','SMP');
  select count(*) into null_pages from public.tka_competency_nodes n
  join public.tka_framework_versions f on f.id=n.framework_version_id
  where f.jenjang in ('SD','SMP') and n.source_page is null;
  select count(*) into sd_levels from public.tka_competency_nodes n
  join public.tka_framework_versions f on f.id=n.framework_version_id
  where f.jenjang='SD' and f.mapel='Matematika' and n.node_type='level_kognitif';
  select count(*) into sma_untouched from public.tka_framework_versions
  where jenjang='SMA' and source_document_date is null and status='draft';

  if framework_count<>4 then raise exception 'Expected 4 dated in-scope frameworks; got %',framework_count; end if;
  if node_count<>54 then raise exception 'Expected 54 in-scope nodes; got %',node_count; end if;
  if null_pages<>0 then raise exception 'Expected zero missing page provenance; got %',null_pages; end if;
  if sd_levels<>3 then raise exception 'Expected 3 SD Math cognitive levels; got %',sd_levels; end if;
  if sma_untouched<>1 then raise exception 'Out-of-scope SMA framework was modified'; end if;
end
$$;


do $verify$
declare mismatches integer;
begin
  with expected(jenjang,mapel,code,source_page) as (
    values
  ('SD','Bahasa Indonesia','BI_TXT','9'),
  ('SD','Bahasa Indonesia','BI_TXT_01','9'),
  ('SD','Bahasa Indonesia','BI_TXT_02','9'),
  ('SD','Bahasa Indonesia','BI_TXT_03','10'),
  ('SD','Bahasa Indonesia','BI_TXT_04','10'),
  ('SD','Bahasa Indonesia','BI_INF','10'),
  ('SD','Bahasa Indonesia','BI_INF_01','10'),
  ('SD','Bahasa Indonesia','BI_INF_02','10'),
  ('SD','Bahasa Indonesia','BI_INF_03','10'),
  ('SD','Bahasa Indonesia','BI_EVA','10'),
  ('SD','Bahasa Indonesia','BI_EVA_01','10'),
  ('SD','Bahasa Indonesia','BI_EVA_02','10'),
  ('SD','Bahasa Indonesia','BI_EVA_03','10'),
  ('SD','Matematika','SDM_BIL','13'),
  ('SD','Matematika','SDM_BIL_RAS','13'),
  ('SD','Matematika','SDM_GEO','14'),
  ('SD','Matematika','SDM_GEO_OBJ','14'),
  ('SD','Matematika','SDM_GEO_PEN','14'),
  ('SD','Matematika','SDM_DAT','15'),
  ('SD','Matematika','SDM_DAT_PEN','15'),
  ('SD','Matematika','SDM_KOG_1','11'),
  ('SD','Matematika','SDM_KOG_2','11–12'),
  ('SD','Matematika','SDM_KOG_3','12'),
  ('SMP','Bahasa Indonesia','BI_EVA','17'),
  ('SMP','Bahasa Indonesia','BI_EVA_01','17'),
  ('SMP','Bahasa Indonesia','BI_EVA_02','17'),
  ('SMP','Bahasa Indonesia','BI_EVA_03','17'),
  ('SMP','Bahasa Indonesia','BI_INF','17'),
  ('SMP','Bahasa Indonesia','BI_INF_01','17'),
  ('SMP','Bahasa Indonesia','BI_INF_02','17'),
  ('SMP','Bahasa Indonesia','BI_INF_03','17'),
  ('SMP','Bahasa Indonesia','BI_INF_04','17'),
  ('SMP','Bahasa Indonesia','BI_TXT','17'),
  ('SMP','Bahasa Indonesia','BI_TXT_01','17'),
  ('SMP','Bahasa Indonesia','BI_TXT_02','17'),
  ('SMP','Bahasa Indonesia','BI_TXT_03','17'),
  ('SMP','Bahasa Indonesia','BI_TXT_04','17'),
  ('SMP','Matematika','SMPM_KOG_1','19'),
  ('SMP','Matematika','SMPM_KOG_2','19'),
  ('SMP','Matematika','SMPM_KOG_3','20'),
  ('SMP','Matematika','SMPM_BIL','21'),
  ('SMP','Matematika','SMPM_BIL_REAL','21'),
  ('SMP','Matematika','SMPM_ALJ','21'),
  ('SMP','Matematika','SMPM_ALJ_LIN','21'),
  ('SMP','Matematika','SMPM_ALJ_BENTUK','22'),
  ('SMP','Matematika','SMPM_ALJ_FUNGSI','22'),
  ('SMP','Matematika','SMPM_ALJ_BARISAN','22'),
  ('SMP','Matematika','SMPM_GEO','23'),
  ('SMP','Matematika','SMPM_GEO_OBJEK','23'),
  ('SMP','Matematika','SMPM_GEO_TRANS','23'),
  ('SMP','Matematika','SMPM_GEO_PENG','24'),
  ('SMP','Matematika','SMPM_DAT','24'),
  ('SMP','Matematika','SMPM_DAT_DATA','24'),
  ('SMP','Matematika','SMPM_DAT_PEL','25')
  ),
  actual as (
    select f.jenjang,f.mapel,n.code,n.source_page
    from public.tka_competency_nodes n
    join public.tka_framework_versions f on f.id=n.framework_version_id
    where f.jenjang in ('SD','SMP')
      and f.mapel in ('Bahasa Indonesia','Matematika')
      and f.version_label='Perkaban 47/2025 — portal Pusmendik diperiksa 2026-12-05'
  ),
  diff as (
    (select * from expected except select * from actual)
    union all
    (select * from actual except select * from expected)
  )
  select count(*) into mismatches from diff;
  if mismatches<>0 then raise exception 'Official provenance page crosswalk mismatch: % rows',mismatches; end if;
end
$verify$;

select 'PASS: 54 exact provenance page assignments, 3 SD Math cognitive levels, idempotency, and scope isolation' as test_result;
