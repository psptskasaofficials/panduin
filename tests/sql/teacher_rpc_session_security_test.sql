-- Run after applying 20261206210000_teacher_rpc_session_security.sql.
-- Test fixtures are inserted inside a transaction and rolled back.
begin;

do $teacher_rpc_security_test$
declare
  v_teacher_id uuid;
  v_token text := encode(extensions.gen_random_bytes(32),'hex');
  v_result jsonb;
  v_rejected boolean := false;
begin
  select id into v_teacher_id from public.staff_accounts
  where role='teacher' and is_active=true limit 1;
  if v_teacher_id is null then raise exception 'No active teacher fixture'; end if;

  insert into public.staff_monitoring_sessions(staff_id,token_hash,expires_at)
  values(v_teacher_id,extensions.digest(convert_to(v_token,'UTF8'),'sha256'),now()+interval '1 hour');

  if public.staff_require_role_session(v_token,'teacher')<>v_teacher_id then
    raise exception 'Valid teacher session resolved to wrong identity';
  end if;

  begin
    perform public.staff_require_role_session(v_token,'principal');
  exception when others then
    if sqlerrm like 'Akses ditolak:%' then v_rejected:=true; else raise; end if;
  end;
  if not v_rejected then raise exception 'Wrong staff role was not rejected'; end if;

  v_result:=public.teacher_generate_exam_token_secure(
    v_token,gen_random_uuid(),'SQL security test','Bahasa Indonesia',90
  );
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Secure teacher token RPC accepted an unknown schedule';
  end if;

  v_rejected:=false;
  begin
    perform public.teacher_generate_exam_token_secure(
      'invalid-session-token',gen_random_uuid(),'SQL security test','Bahasa Indonesia',90
    );
  exception when others then
    if sqlerrm like 'Sesi staf tidak valid%' then v_rejected:=true; else raise; end if;
  end;
  if not v_rejected then raise exception 'Invalid staff session was accepted'; end if;

  if has_function_privilege('anon','public.teacher_generate_exam_token(uuid,uuid,character varying,character varying,integer)','EXECUTE')
     or has_function_privilege('authenticated','public.teacher_generate_exam_token(uuid,uuid,character varying,character varying,integer)','EXECUTE') then
    raise exception 'Legacy teacher token RPC remains public';
  end if;
  if not has_function_privilege('anon','public.teacher_generate_exam_token_secure(text,uuid,character varying,character varying,integer)','EXECUTE') then
    raise exception 'Secure teacher token RPC is not executable by browser role';
  end if;
end
$teacher_rpc_security_test$;

rollback;
