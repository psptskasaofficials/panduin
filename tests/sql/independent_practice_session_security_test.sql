-- Run after applying 20261205220411_independent_practice_session_security.sql.
-- All test rows and attempts are rolled back.
begin;

do $independent_practice_security_test$
declare
  v_student_id uuid;
  v_nisn varchar;
  v_school_id uuid;
  v_student_token text := encode(extensions.gen_random_bytes(32),'hex');
  v_practice_token text;
  v_schedule_id uuid;
  v_mapel varchar;
  v_result jsonb;
  v_questions jsonb;
  v_answers jsonb;
  v_question_id uuid;
  v_expected jsonb;
  v_wrong jsonb;
  v_question_type text;
begin
  select st.id,st.nisn,st.school_id into v_student_id,v_nisn,v_school_id
  from public.students st
  join public.independent_practice_schedules s on s.school_id=st.school_id
  where s.is_active=true and current_date between s.start_date and s.end_date
  limit 1;
  if v_student_id is null then
    raise exception 'Test requires a student whose school has an active independent-practice schedule';
  end if;

  insert into public.student_auth_sessions(student_id,token_hash,expires_at)
  values(v_student_id,extensions.digest(convert_to(v_student_token,'UTF8'),'sha256'),now()+interval '1 hour');

  v_result := public.student_get_practice_schedules_secure(v_student_token);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Secure schedule listing failed: %',v_result;
  end if;
  if jsonb_array_length(v_result->'schedules')=0 then
    raise exception 'Secure schedule listing returned no active schedule';
  end if;

  select id,mapel into v_schedule_id,v_mapel
  from public.independent_practice_schedules
  where school_id=v_school_id and is_active=true
    and current_date between start_date and end_date
  limit 1;

  v_result := public.student_start_practice_questions_secure(v_student_token,v_schedule_id);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    raise exception 'Secure practice start failed: %',v_result;
  end if;
  v_practice_token := v_result->>'practice_session_token';
  v_questions := v_result->'questions';
  if coalesce(v_practice_token,'')='' or jsonb_array_length(v_questions)=0 then
    raise exception 'Secure practice start did not issue a session or questions';
  end if;
  if exists(select 1 from jsonb_array_elements(v_questions) q(value)
    where q.value ? 'correct_answer' or q.value ? 'opsi_kunci_json') then
    raise exception 'Practice question response exposed answer keys';
  end if;

  select jsonb_agg(jsonb_build_object('question_id',q.id,'user_answer',q.correct_answer))
  into v_answers
  from jsonb_array_elements(v_questions) item(value)
  join lateral (
    select d.id,d.correct_answer from public.curator_question_drafts d
    where d.id=(item.value->>'id')::uuid
    union all
    select b.id,coalesce(b.correct_answer,b.opsi_kunci_json->'kunci','0'::jsonb)
    from public.question_bank b where b.id=(item.value->>'id')::uuid
  ) q on true;

  if jsonb_array_length(v_answers)<>jsonb_array_length(v_questions) then
    raise exception 'Could not construct answer fixtures for every selected question';
  end if;

  v_result := public.student_submit_practice_attempt_secure(
    v_student_token,v_practice_token,v_answers
  );
  if coalesce((v_result->>'success')::boolean,false) is not true
     or (v_result->>'score_percentage')::integer<>100
     or (v_result->>'correct_count')::integer<>(v_result->>'total_questions')::integer then
    raise exception 'Server did not compute practice score from answer keys: %',v_result;
  end if;

  v_result := public.student_submit_practice_attempt_secure(
    v_student_token,v_practice_token,v_answers
  );
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Completed practice session was replayed successfully';
  end if;

  v_result := public.student_start_practice_questions_secure('invalid-session-token',v_schedule_id);
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Invalid student session was accepted for practice start';
  end if;

  if has_function_privilege('anon','public.student_get_practice_schedules(character varying,character varying)','EXECUTE')
     or has_function_privilege('authenticated','public.student_get_practice_schedules(character varying,character varying)','EXECUTE')
     or has_function_privilege('anon','public.student_start_practice_questions(character varying,uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.student_start_practice_questions(character varying,uuid)','EXECUTE')
     or has_function_privilege('anon','public.student_submit_practice_attempt(character varying,uuid,character varying,character varying,character varying,integer,integer,integer,jsonb)','EXECUTE')
     or has_function_privilege('authenticated','public.student_submit_practice_attempt(character varying,uuid,character varying,character varying,character varying,integer,integer,integer,jsonb)','EXECUTE') then
    raise exception 'Legacy NPSN/NISN practice RPCs remain executable by browser roles';
  end if;

  if has_table_privilege('anon','public.independent_practice_sessions','SELECT')
     or has_table_privilege('authenticated','public.independent_practice_sessions','SELECT') then
    raise exception 'Direct practice session table access is granted';
  end if;
end
$independent_practice_security_test$;

rollback;
