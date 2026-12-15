\set ON_ERROR_STOP on

create table public.tka_framework_versions (
  id uuid primary key,
  jenjang text not null,
  mapel text not null,
  status text not null,
  notes text,
  updated_at timestamptz not null default now()
);
create table public.tka_competency_nodes (
  id uuid primary key,
  framework_version_id uuid not null references public.tka_framework_versions(id),
  code text not null,
  description text,
  source_page text
);

insert into public.tka_framework_versions (id,jenjang,mapel,status) values
 ('11111111-1111-4111-8111-111111111111','SD','Bahasa Indonesia','draft'),
 ('22222222-2222-4222-8222-222222222222','SD','Matematika','draft'),
 ('33333333-3333-4333-8333-333333333333','SMP','Bahasa Indonesia','draft'),
 ('44444444-4444-4444-8444-444444444444','SMP','Matematika','draft');

insert into public.tka_competency_nodes (id,framework_version_id,code,description,source_page)
select gen_random_uuid(),'11111111-1111-4111-8111-111111111111','SD_BI_'||g,'fixture','9'
from generate_series(1,13) g;
insert into public.tka_competency_nodes (id,framework_version_id,code,description,source_page)
select gen_random_uuid(),'22222222-2222-4222-8222-222222222222','SD_MATH_'||g,'fixture','13'
from generate_series(1,10) g;
insert into public.tka_competency_nodes (id,framework_version_id,code,description,source_page)
select gen_random_uuid(),'33333333-3333-4333-8333-333333333333','SMP_BI_'||g,'fixture','17'
from generate_series(1,14) g;

insert into public.tka_competency_nodes (id,framework_version_id,code,description,source_page) values
 (gen_random_uuid(),'44444444-4444-4444-8444-444444444444','SMPM_GEO_OBJEK','old','23'),
 (gen_random_uuid(),'44444444-4444-4444-8444-444444444444','SMPM_GEO_TRANS','old','23'),
 (gen_random_uuid(),'44444444-4444-4444-8444-444444444444','SMPM_GEO_PENG','old','24'),
 (gen_random_uuid(),'44444444-4444-4444-8444-444444444444','SMPM_DAT_DATA','old','24');
insert into public.tka_competency_nodes (id,framework_version_id,code,description,source_page)
select gen_random_uuid(),'44444444-4444-4444-8444-444444444444','SMPM_FIXTURE_'||g,'fixture','21'
from generate_series(1,13) g;

\ir ../../supabase/archive/migrations/20261205233356_v1_1_refine_smp_math_official_descriptions.sql
\ir ../../supabase/archive/migrations/20261205233437_v1_1_verify_sd_smp_frameworks.sql

do $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.tka_framework_versions where status='verified';
  if v_count <> 4 then raise exception 'Expected four verified frameworks, found %', v_count; end if;

  select count(*) into v_count from public.tka_competency_nodes;
  if v_count <> 54 then raise exception 'Expected 54 framework nodes, found %', v_count; end if;

  if not exists (select 1 from public.tka_competency_nodes where code='SMPM_GEO_OBJEK' and description ilike '%transversal%') then
    raise exception 'SMP geometry description was not refined';
  end if;
  if not exists (select 1 from public.tka_competency_nodes where code='SMPM_GEO_TRANS' and description ilike '%tunggal%') then
    raise exception 'SMP transformation description was not refined';
  end if;
  if not exists (select 1 from public.tka_competency_nodes where code='SMPM_GEO_PENG' and description ilike '%daerah lingkaran%') then
    raise exception 'SMP measurement description was not refined';
  end if;
  if not exists (select 1 from public.tka_competency_nodes where code='SMPM_DAT_DATA' and description ilike '%penaksiran%') then
    raise exception 'SMP data description was not refined';
  end if;
  if exists (select 1 from public.tka_competency_nodes where source_page is null or btrim(source_page)='') then
    raise exception 'All framework nodes must have source page references';
  end if;
end
$$;

select 'official SD/SMP framework verification migration tests passed' as result;
