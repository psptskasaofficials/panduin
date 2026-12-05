-- Transaction-only test for staff login throttling and legacy RPC revocation.
begin;
do $staff_login_security_test$
declare
  v_staff record;
  v_login jsonb;
  v_wrong jsonb;
  v_i integer;
begin
  select id,login_id,pin_code into v_staff
  from public.staff_accounts
  where is_active=true and coalesce(pin_code,'')<>''
  order by created_at nulls last limit 1;
  if v_staff.id is null then raise exception 'No active staff fixture with a PIN exists'; end if;

  v_login := public.staff_login_with_pin(v_staff.login_id,v_staff.pin_code);
  if coalesce((v_login->>'success')::boolean,false) is not true
     or coalesce(v_login->>'session_token','')='' then
    raise exception 'Valid staff login failed: %',v_login;
  end if;

  perform public.staff_revoke_monitoring_session(v_login->>'session_token');

  for v_i in 1..5 loop
    v_wrong := public.staff_login_with_pin(v_staff.login_id,'WRONG-TEST-PIN');
  end loop;
  v_wrong := public.staff_login_with_pin(v_staff.login_id,v_staff.pin_code);
  if coalesce((v_wrong->>'success')::boolean,true) is not false
     or v_wrong->>'message' not ilike '%dibatasi%' then
    raise exception 'Staff login throttle did not activate after five failures';
  end if;

  if has_function_privilege('anon','public.staff_get_scoped_report(uuid,uuid,uuid,uuid,uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.staff_get_scoped_report(uuid,uuid,uuid,uuid,uuid)','EXECUTE')
     or has_function_privilege('anon','public.staff_login(character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.staff_login(character varying,character varying)','EXECUTE')
     or has_function_privilege('anon','public.curator_login_by_npsn(character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.curator_login_by_npsn(character varying,character varying)','EXECUTE')
     or has_function_privilege('anon','public.curator_login_by_npsn(character varying,text,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.curator_login_by_npsn(character varying,text,character varying)','EXECUTE')
     or has_function_privilege('anon','public.cleanup_out_of_schedule_exam_tokens(uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.cleanup_out_of_schedule_exam_tokens(uuid)','EXECUTE')
     or has_function_privilege('anon','public.trg_cleanup_tokens_on_schedule_change()','EXECUTE')
     or has_function_privilege('authenticated','public.trg_cleanup_tokens_on_schedule_change()','EXECUTE') then
    raise exception 'A legacy staff/curator/maintenance RPC remains executable by browser roles';
  end if;

  if not has_function_privilege('anon','public.staff_login_with_pin(character varying,character varying)','EXECUTE') then
    raise exception 'Current session-issuing staff login RPC lost browser access';
  end if;
end
$staff_login_security_test$;
rollback;
