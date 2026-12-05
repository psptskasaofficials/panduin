-- Run after 20261207040000_revoke_legacy_student_exam_rpcs.sql.
begin;
do $legacy_student_exam_rpc_test$
declare
  v_signature text;
begin
  foreach v_signature in array array[
    'public.student_start_exam(character varying,character varying,character varying)',
    'public.student_submit_exam(uuid,uuid,character varying,jsonb)',
    'public.student_verify_exam_token(character varying,character varying,character varying)'
  ] loop
    if has_function_privilege('anon',v_signature,'EXECUTE')
       or has_function_privilege('authenticated',v_signature,'EXECUTE') then
      raise exception 'Obsolete student exam RPC remains executable: %',v_signature;
    end if;
  end loop;

  if not has_function_privilege('anon','public.student_start_exam_monitoring_session_secure(character varying,character varying,character varying,text)','EXECUTE')
     or not has_function_privilege('anon','public.student_get_official_exam_questions_secure(character varying,character varying,character varying,text,text)','EXECUTE')
     or not has_function_privilege('anon','public.student_complete_official_exam_secure(character varying,character varying,character varying,character varying,integer,jsonb,text)','EXECUTE') then
    raise exception 'A session-bound official exam RPC lost its browser grant';
  end if;
end
$legacy_student_exam_rpc_test$;
rollback;
