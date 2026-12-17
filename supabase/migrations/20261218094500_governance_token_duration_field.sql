-- Include the immutable exam duration in the staff governance token payload.
-- The base function predates this column and builds token JSON explicitly.
do $rename$
begin
  if to_regprocedure('public.staff_get_governance_data_impl(uuid)') is null
     and to_regprocedure('public.staff_get_governance_data(uuid)') is not null then
    alter function public.staff_get_governance_data(uuid)
      rename to staff_get_governance_data_impl;
  end if;
end;
$rename$;

create or replace function public.staff_get_governance_data(p_staff_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = 'public','pg_temp'
as $function$
declare
  v_result jsonb;
  v_tokens jsonb;
begin
  v_result := public.staff_get_governance_data_impl(p_staff_id);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    return v_result;
  end if;

  select coalesce(
    jsonb_agg(
      token.value || jsonb_build_object(
        'exam_duration_minutes',coalesce(t.exam_duration_minutes,90)
      )
    ),
    '[]'::jsonb
  )
  into v_tokens
  from jsonb_array_elements(coalesce(v_result->'tokens','[]'::jsonb)) token(value)
  left join public.exam_tokens t on t.id=(token.value->>'id')::uuid;

  return jsonb_set(v_result,'{tokens}',coalesce(v_tokens,'[]'::jsonb),true);
end;
$function$;

grant execute on function public.staff_get_governance_data(uuid) to anon, authenticated;
