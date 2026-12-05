-- Run after applying 20261206220000_management_rpc_session_security.sql.
-- All session fixtures and invalid-object calls are rolled back.
begin;

do $management_rpc_security_test$
declare
  v_admin uuid;
  v_headmaster uuid;
  v_supervisor uuid;
  t_admin text:=encode(extensions.gen_random_bytes(32),'hex');
  t_headmaster text:=encode(extensions.gen_random_bytes(32),'hex');
  t_supervisor text:=encode(extensions.gen_random_bytes(32),'hex');
  v_result jsonb;
  v_rejected boolean:=false;
begin
  select id into v_admin from public.staff_accounts where role='super_admin' and is_active=true limit 1;
  select id into v_headmaster from public.staff_accounts where role='headmaster' and is_active=true limit 1;
  select id into v_supervisor from public.staff_accounts where role='supervisor' and is_active=true limit 1;
  if v_admin is null or v_headmaster is null or v_supervisor is null then
    raise exception 'Required role fixtures are missing';
  end if;

  insert into public.staff_monitoring_sessions(staff_id,token_hash,expires_at) values
    (v_admin,extensions.digest(convert_to(t_admin,'UTF8'),'sha256'),now()+interval '1 hour'),
    (v_headmaster,extensions.digest(convert_to(t_headmaster,'UTF8'),'sha256'),now()+interval '1 hour'),
    (v_supervisor,extensions.digest(convert_to(t_supervisor,'UTF8'),'sha256'),now()+interval '1 hour');

  if public.staff_require_role_session(t_admin,'super_admin')<>v_admin
     or public.staff_require_role_session(t_headmaster,'headmaster')<>v_headmaster
     or public.staff_require_role_session(t_supervisor,'supervisor')<>v_supervisor then
    raise exception 'Staff session role resolution failed';
  end if;

  begin
    perform public.admin_delete_supervisor_secure(t_headmaster,gen_random_uuid());
  exception when others then
    if sqlerrm like 'Akses ditolak:%' then v_rejected:=true; else raise; end if;
  end;
  if not v_rejected then raise exception 'Headmaster token was accepted by super-admin RPC'; end if;

  v_result:=public.ks_create_exam_schedule_v2_secure(
    t_headmaster,gen_random_uuid(),'SQL security test',current_date,'07:30','08:30','["Bahasa Indonesia"]'::jsonb
  );
  if coalesce((v_result->>'success')::boolean,true) then
    raise exception 'Headmaster RPC accepted an unknown cycle';
  end if;

  v_result:=public.supervisor_manage_cycle_secure(
    t_supervisor,'update','SQL security test',current_date,current_date,'',gen_random_uuid()
  );
  if coalesce((v_result->>'success')::boolean,true) then
    raise exception 'Supervisor RPC accepted an unknown cycle';
  end if;

  if has_function_privilege('anon','public.admin_delete_supervisor(uuid,uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.admin_delete_supervisor(uuid,uuid)','EXECUTE')
     or has_function_privilege('anon','public.ks_create_exam_schedule_v2(uuid,uuid,character varying,date,time without time zone,time without time zone,jsonb)','EXECUTE')
     or has_function_privilege('authenticated','public.supervisor_manage_cycle(uuid,character varying,character varying,date,date,text,uuid)','EXECUTE') then
    raise exception 'A legacy management RPC remains publicly executable';
  end if;
  if not has_function_privilege('anon','public.admin_delete_supervisor_secure(text,uuid)','EXECUTE')
     or not has_function_privilege('anon','public.ks_create_exam_schedule_v2_secure(text,uuid,character varying,date,time without time zone,time without time zone,jsonb)','EXECUTE')
     or not has_function_privilege('anon','public.supervisor_manage_cycle_secure(text,character varying,character varying,date,date,text,uuid)','EXECUTE') then
    raise exception 'A secure management RPC is not executable by browser roles';
  end if;
end
$management_rpc_security_test$;

rollback;
