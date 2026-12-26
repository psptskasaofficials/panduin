-- Run after the migration chain. Guards all affected submit functions against
-- unsupported jsonb_object_length and verifies object-key counting semantics.
do $$
declare
  v_count integer;
  v_definition text;
  v_function_count integer := 0;
begin
  select count(*) into v_count
  from jsonb_object_keys('{"0":true,"1":false,"2":true}'::jsonb);
  if v_count <> 3 then
    raise exception 'Expected three JSONB object keys, got %', v_count;
  end if;

  for v_definition in
    select pg_get_functiondef(p.oid)
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.proname in (
        'student_submit_drill_attempt_secure',
        'student_complete_official_exam_secure',
        'student_submit_practice_attempt_secure'
      )
  loop
    v_function_count := v_function_count + 1;
    if position('jsonb_object_length' in v_definition) > 0 then
      raise exception 'Unsupported jsonb_object_length remains in an affected submit function';
    end if;
  end loop;

  if v_function_count <> 3 then
    raise exception 'Expected all three affected submit functions, found %', v_function_count;
  end if;
end $$;

select 'PGK Kategori JSONB object-count compatibility test passed' as result;
