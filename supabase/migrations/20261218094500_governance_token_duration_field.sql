-- Include immutable exam duration in the session-bound staff governance payload.
-- Keep the UUID implementation private to the secured text/session-token wrapper.
create or replace function public.staff_get_governance_data(p_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = 'public','pg_temp'
as $function$
declare
  v_auth jsonb;
  v_staff_id uuid;
  v_result jsonb;
  v_tokens jsonb;
begin
  v_auth := public.staff_validate_monitoring_session(p_session_token);
  if coalesce((v_auth->>'success')::boolean,false) is not true then
    return jsonb_build_object('success',false,'message','Sesi staf tidak valid atau telah berakhir.');
  end if;

  v_staff_id := (v_auth->'staff'->>'id')::uuid;
  v_result := public.staff_get_governance_data(v_staff_id);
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

revoke all on function public.staff_get_governance_data(text) from public;
grant execute on function public.staff_get_governance_data(text) to anon, authenticated;
