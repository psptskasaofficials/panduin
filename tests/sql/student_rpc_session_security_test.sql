-- Run after applying 20261206190000_student_rpc_session_security.sql.
-- The transaction is rolled back; fixture inserts never persist.
begin;

do $student_rpc_security_test$
declare
  v_student_id uuid;
  v_nisn varchar;
  v_jenjang text;
  v_question record;
  v_token text := encode(extensions.gen_random_bytes(32),'hex');
  v_result jsonb;
  v_wrong_answer jsonb;
begin
  select st.id,st.nisn,coalesce(sc.jenjang,'SD')
    into v_student_id,v_nisn,v_jenjang
  from public.students st
  left join public.schools sc on sc.id=st.school_id
  limit 1;
  if v_student_id is null then raise exception 'Test requires one existing student row'; end if;

  insert into public.student_auth_sessions(student_id,token_hash,expires_at)
  values(v_student_id,extensions.digest(convert_to(v_token,'UTF8'),'sha256'),now()+interval '1 hour');

  v_result := public.student_get_profile_secure(v_token);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Secure profile refresh failed: %',v_result;
  end if;
  if (v_result->'student') ? 'student_password' then
    raise exception 'Student password leaked through secure profile RPC';
  end if;

  select q.id,q.mapel,q.level_code,q.correct_answer
    into v_question
  from public.question_bank q
  where q.is_active=true
    and coalesce(q.is_drill_available,true)=true
    and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_jenjang)))
  order by q.created_at
  limit 1;
  if not found then raise exception 'Test requires one active drill question for the student jenjang'; end if;

  v_result := public.student_get_drill_questions_secure(v_token,v_question.mapel);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Secure drill fetch failed: %',v_result;
  end if;
  if exists(select 1 from jsonb_array_elements(v_result->'questions') q(value)
            where q.value ? 'correct_answer' or q.value ? 'opsi_kunci_json') then
    raise exception 'Secure drill fetch exposed answer key';
  end if;

  for v_question in
    select distinct on (q.question_type) q.id,q.mapel,q.level_code,q.correct_answer,q.question_type
    from public.question_bank q
    where q.is_active=true
      and coalesce(q.is_drill_available,true)=true
      and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_jenjang)))
    order by q.question_type,q.created_at
  loop
    v_result := public.student_submit_drill_attempt_secure(
      v_token,v_question.id,v_question.mapel,v_question.level_code,v_question.correct_answer
    );
    if coalesce((v_result->>'success')::boolean,false) is not true
       or coalesce((v_result->>'is_correct')::boolean,false) is not true then
      raise exception 'Server-side drill grading failed for %: %',v_question.question_type,v_result;
    end if;

    v_wrong_answer := case
      when v_question.question_type::text='pg_tunggal' then '999'::jsonb
      else '[]'::jsonb
    end;
    v_result := public.student_submit_drill_attempt_secure(
      v_token,v_question.id,v_question.mapel,v_question.level_code,v_wrong_answer
    );
    if coalesce((v_result->>'success')::boolean,false) is not true
       or coalesce((v_result->>'is_correct')::boolean,true) is not false then
      raise exception 'Server-side grading accepted wrong answer for %: %',v_question.question_type,v_result;
    end if;
  end loop;

  v_result := public.student_get_drill_questions_secure('invalid-session-token',v_question.mapel);
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Invalid student session was accepted';
  end if;

  v_result := public.student_revoke_session(v_token);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Student logout did not revoke session';
  end if;
  v_result := public.student_get_drill_questions_secure(v_token,v_question.mapel);
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Revoked student session was still accepted';
  end if;

  v_result := public.student_get_official_exam_questions_secure(
    v_nisn,v_question.mapel,'INVALID-TOKEN', 'invalid-session-token','invalid-exam-session'
  );
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Invalid exam/student session was accepted';
  end if;

  v_result := public.student_complete_official_exam_secure(
    v_nisn,v_question.mapel,'INVALID-TOKEN','mahir',100,'[]'::jsonb,'invalid-exam-session'
  );
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Invalid exam session was allowed to complete an exam';
  end if;

  if has_table_privilege('anon','public.student_auth_sessions','SELECT')
     or has_table_privilege('authenticated','public.student_auth_sessions','SELECT') then
    raise exception 'Direct student session table access is granted';
  end if;
  if has_function_privilege('anon','public.student_submit_drill_attempt_legacy(character varying,uuid,character varying,character varying,boolean)','EXECUTE')
     or has_function_privilege('authenticated','public.student_submit_drill_attempt_legacy(character varying,uuid,character varying,character varying,boolean)','EXECUTE') then
    raise exception 'Legacy NISN-only drill submit remains executable';
  end if;
end
$student_rpc_security_test$;

rollback;
