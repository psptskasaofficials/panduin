-- Transaction-only parent session, rate-limit, and secret-stripping regression test.
begin;
do $parent_session_security_test$
declare
  v_student record;
  v_login jsonb;
  v_refresh jsonb;
  v_checkin jsonb;
  v_wrong jsonb;
  v_token text;
  v_i integer;
begin
  select id,nisn,parent_access_code into v_student
  from public.students
  where coalesce(parent_access_code,'')<>''
  order by created_at nulls last limit 1;

  if v_student.id is null then raise exception 'No student fixture with parent access code'; end if;

  v_login := public.parent_login_with_code_secure(v_student.nisn,v_student.parent_access_code);
  if coalesce((v_login->>'success')::boolean,false) is not true
     or coalesce(v_login->>'parent_session_token','')='' then
    raise exception 'Parent login failed: %',v_login;
  end if;
  v_token := v_login->>'parent_session_token';

  if (v_login->'student') ? 'parent_access_code'
     or (v_login->'student') ? 'student_password' then
    raise exception 'Parent dashboard exposed credentials: %',v_login->'student';
  end if;

  v_refresh := public.parent_get_dashboard_secure(v_token);
  if coalesce((v_refresh->>'success')::boolean,false) is not true
     or v_refresh->'student'->>'nisn' is distinct from v_student.nisn then
    raise exception 'Parent session refresh failed: %',v_refresh;
  end if;

  v_checkin := public.parent_submit_checkin_secure(
    v_token,null,'Test transaksi pengujian keamanan','Tidak ada data yang disimpan permanen'
  );
  if coalesce((v_checkin->>'success')::boolean,false) is not true then
    raise exception 'Session-bound parent check-in failed: %',v_checkin;
  end if;

  perform public.parent_revoke_session(v_token);
  v_refresh := public.parent_get_dashboard_secure(v_token);
  if coalesce((v_refresh->>'success')::boolean,true) is not false then
    raise exception 'Revoked parent session was accepted';
  end if;

  for v_i in 1..5 loop
    v_wrong := public.parent_login_with_code_secure(v_student.nisn,'WRONG-TEST-CODE');
  end loop;
  v_wrong := public.parent_login_with_code_secure(v_student.nisn,v_student.parent_access_code);
  if coalesce((v_wrong->>'success')::boolean,true) is not false
     or v_wrong->>'message' not ilike '%dibatasi%' then
    raise exception 'Parent login rate limit did not lock the account key';
  end if;

  if has_function_privilege('anon','public.parent_get_dashboard(character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.parent_get_dashboard(character varying,character varying)','EXECUTE')
     or has_function_privilege('anon','public.parent_submit_checkin(character varying,character varying,uuid,character varying,text)','EXECUTE')
     or has_function_privilege('authenticated','public.parent_submit_checkin(character varying,character varying,uuid,character varying,text)','EXECUTE')
     or has_function_privilege('anon','public.parent_login_with_code(character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.parent_login_with_code(character varying)','EXECUTE') then
    raise exception 'Legacy parent RPC remains executable by browser roles';
  end if;
end
$parent_session_security_test$;
rollback;
