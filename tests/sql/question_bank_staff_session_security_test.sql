-- Run after applying 20261206230000_question_bank_staff_session_security.sql.
-- Test question insert/delete and role checks are rolled back.
begin;

do $question_bank_staff_session_test$
declare
  v_teacher uuid;
  v_admin uuid;
  t_teacher text:=encode(extensions.gen_random_bytes(32),'hex');
  t_admin text:=encode(extensions.gen_random_bytes(32),'hex');
  v_result jsonb;
  v_question_id uuid;
  v_rejected boolean:=false;
begin
  select id into v_teacher from public.staff_accounts where role='teacher' and is_active=true limit 1;
  select id into v_admin from public.staff_accounts where role='super_admin' and is_active=true limit 1;
  if v_teacher is null or v_admin is null then raise exception 'Staff fixtures missing'; end if;

  insert into public.staff_monitoring_sessions(staff_id,token_hash,expires_at) values
    (v_teacher,extensions.digest(convert_to(t_teacher,'UTF8'),'sha256'),now()+interval '1 hour'),
    (v_admin,extensions.digest(convert_to(t_admin,'UTF8'),'sha256'),now()+interval '1 hour');

  v_result:=public.staff_get_questions_v2_secure(t_teacher,'Bahasa Indonesia','SD');
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Secure question retrieval failed: %',v_result;
  end if;

  v_result:=public.staff_upsert_question_v3_secure(
    t_teacher,null,'Bahasa Indonesia','level_0','pg_tunggal','Kompetensi uji SQL',
    'none',null,'Soal uji keamanan sesi staf?','["A","B","C","D"]'::jsonb,'0'::jsonb,
    'Petunjuk uji','Pembahasan uji',false,false,'Teks Informasi','Subelemen uji','SD'
  );
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Secure question insert failed: %',v_result;
  end if;
  v_question_id:=(v_result->>'question_id')::uuid;

  v_rejected:=false;
  begin
    perform public.staff_delete_question_secure(t_teacher,v_question_id);
  exception when others then
    if sqlerrm like 'Akses ditolak:%' then v_rejected:=true; else raise; end if;
  end;
  if not v_rejected then raise exception 'Teacher session was allowed to delete question'; end if;

  v_result:=public.staff_delete_question_secure(t_admin,v_question_id);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Super admin session could not delete test question: %',v_result;
  end if;

  if has_function_privilege('anon','public.staff_get_questions_v2(uuid,character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.staff_upsert_question_v3(uuid,uuid,character varying,character varying,character varying,text,character varying,jsonb,text,jsonb,jsonb,text,text,boolean,boolean,character varying,character varying,character varying)','EXECUTE')
     or has_function_privilege('anon','public.staff_delete_question(uuid,uuid)','EXECUTE') then
    raise exception 'Legacy question bank RPC remains publicly executable';
  end if;
end
$question_bank_staff_session_test$;

rollback;
