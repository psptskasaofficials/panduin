-- Run after 20261207020000_revoke_legacy_staff_rpcs.sql.
begin;
do $legacy_staff_rpc_test$
declare
  v_signature text;
begin
  foreach v_signature in array array[
    'public.teacher_add_student_parent(uuid,character varying,character varying,character varying,character varying,character varying,character varying)',
    'public.ks_add_teacher(uuid,character varying,character varying,character varying,character varying)',
    'public.ks_create_exam_schedule(uuid,uuid,character varying,date,time without time zone,time without time zone)',
    'public.supervisor_add_school_ks(uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying)',
    'public.supervisor_delete_announcement(uuid,uuid)',
    'public.supervisor_upsert_announcement(uuid,uuid,character varying,text,character varying,character varying,character varying,integer)',
    'public.admin_upsert_announcement(uuid,uuid,character varying,text,character varying,character varying,character varying,integer)'
  ] loop
    if has_function_privilege('anon',v_signature,'EXECUTE')
       or has_function_privilege('authenticated',v_signature,'EXECUTE') then
      raise exception 'Legacy staff RPC remains executable by browser roles: %',v_signature;
    end if;
  end loop;

  if not has_function_privilege('anon','public.teacher_upsert_student_secure(text,uuid,character varying,character varying,character varying,character varying,character varying,character varying)','EXECUTE')
     or not has_function_privilege('anon','public.ks_upsert_teacher_secure(text,uuid,character varying,character varying,character varying,character varying)','EXECUTE')
     or not has_function_privilege('anon','public.ks_create_exam_schedule_v2_secure(text,uuid,character varying,date,time without time zone,time without time zone,jsonb)','EXECUTE')
     or not has_function_privilege('anon','public.supervisor_upsert_school_ks_secure(text,uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying)','EXECUTE')
     or not has_function_privilege('anon','public.admin_upsert_announcement_v2_secure(text,uuid,character varying,text,character varying,character varying,character varying,integer,text,text)','EXECUTE') then
    raise exception 'A currently used session-bound replacement RPC lost its browser grant';
  end if;
end
$legacy_staff_rpc_test$;
rollback;
