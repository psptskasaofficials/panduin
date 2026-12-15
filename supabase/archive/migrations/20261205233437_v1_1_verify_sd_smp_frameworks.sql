-- Mark only the four SD/SMP frameworks verified after official source cross-check.
-- This does not approve any question mapping or release any question.

do $$
declare
  v_framework_count integer;
begin
  select count(*) into v_framework_count
  from public.tka_framework_versions
  where (jenjang, mapel) in (
    ('SD', 'Bahasa Indonesia'),
    ('SD', 'Matematika'),
    ('SMP', 'Bahasa Indonesia'),
    ('SMP', 'Matematika')
  );

  if v_framework_count <> 4 then
    raise exception 'Expected exactly four SD/SMP framework versions; found %', v_framework_count;
  end if;

  if exists (
    select 1
    from public.tka_framework_versions f
    left join public.tka_competency_nodes n on n.framework_version_id = f.id
    where (f.jenjang, f.mapel) in (
      ('SD', 'Bahasa Indonesia'),
      ('SD', 'Matematika'),
      ('SMP', 'Bahasa Indonesia'),
      ('SMP', 'Matematika')
    )
    group by f.id, f.jenjang, f.mapel
    having count(n.id) <> case
      when f.jenjang = 'SD' and f.mapel = 'Bahasa Indonesia' then 13
      when f.jenjang = 'SD' and f.mapel = 'Matematika' then 10
      when f.jenjang = 'SMP' and f.mapel = 'Bahasa Indonesia' then 14
      when f.jenjang = 'SMP' and f.mapel = 'Matematika' then 17
      else -1
    end
  ) then
    raise exception 'Framework node counts do not match the verified official crosswalk';
  end if;

  if exists (
    select 1
    from public.tka_framework_versions f
    join public.tka_competency_nodes n on n.framework_version_id = f.id
    where (f.jenjang, f.mapel) in (
      ('SD', 'Bahasa Indonesia'),
      ('SD', 'Matematika'),
      ('SMP', 'Bahasa Indonesia'),
      ('SMP', 'Matematika')
    )
      and (n.source_page is null or btrim(n.source_page) = '')
  ) then
    raise exception 'Every framework node must retain a source page citation';
  end if;
end
$$;

update public.tka_framework_versions f
set status = 'verified',
    notes = concat_ws(
      E'\n',
      nullif(f.notes, ''),
      'Verified 2026-12-06 against official Perkaban 047/H/AN/2025 and current Pusmendik SD/SMP framework portal; 54 nodes, expected per-framework node counts, hierarchy, and printed-page citations checked. See docs/v1.1/official-framework-structural-validation.md. This does not approve question mappings.'
    ),
    updated_at = now()
where (f.jenjang, f.mapel) in (
  ('SD', 'Bahasa Indonesia'),
  ('SD', 'Matematika'),
  ('SMP', 'Bahasa Indonesia'),
  ('SMP', 'Matematika')
)
  and f.status = 'draft';
