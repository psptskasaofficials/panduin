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


do $official_exam_e2e$
declare
  v_student_id uuid;
  v_nisn varchar;
  v_school_id uuid;
  v_cycle_id uuid;
  v_schedule_id uuid;
  v_teacher_id uuid;
  v_student_token text := encode(extensions.gen_random_bytes(32),'hex');
  v_exam_token text := 'SECURE-RPC-TEST-' || substr(md5(random()::text),1,12);
  v_exam_session_token text;
  v_start_result jsonb;
  v_questions_result jsonb;
  v_answers jsonb;
  v_result jsonb;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  select st.id,st.nisn,sc.id,mc.id,ses.id,ses.created_by
  into v_student_id,v_nisn,v_school_id,v_cycle_id,v_schedule_id,v_teacher_id
  from public.students st
  join public.schools sc on sc.id=st.school_id
  join public.school_exam_schedules ses on ses.school_id=sc.id
  join public.mapping_cycles mc on mc.id=ses.cycle_id
  join public.staff_accounts sa on sa.id=ses.created_by
  where sc.jenjang='SD'
    and not exists(
      select 1 from public.assessment_sessions a
      where a.student_id=st.id and lower(trim(a.mapel))='bahasa indonesia'
    )
    and not exists(
      select 1 from public.exam_token_usages u
      where u.student_id=st.id and lower(trim(u.mapel))='bahasa indonesia'
    )
  limit 1;
  if v_student_id is null then
    raise exception 'Official exam E2E test requires an SD student with no existing Bahasa Indonesia attempt';
  end if;

  update public.mapping_cycles
  set status='active',start_date=v_today,end_date=v_today
  where id=v_cycle_id;
  update public.school_exam_schedules
  set exam_date=v_today,start_time='00:00:00',end_time='23:59:59',
      is_active=true,mapel_list='["Bahasa Indonesia","Matematika"]'::jsonb
  where id=v_schedule_id;

  insert into public.exam_tokens(
    cycle_id,schedule_id,school_id,teacher_id,token_code,token_label,mapel_scope,
    valid_from,valid_until,is_open
  ) values (
    v_cycle_id,v_schedule_id,v_school_id,v_teacher_id,v_exam_token,'Temporary SQL security test',
    'Bahasa Indonesia',now()-interval '1 minute',now()+interval '2 hours',true
  );

  insert into public.student_auth_sessions(student_id,token_hash,expires_at)
  values(v_student_id,extensions.digest(convert_to(v_student_token,'UTF8'),'sha256'),now()+interval '1 hour');

  v_start_result := public.student_start_exam_monitoring_session_secure(
    v_nisn,v_exam_token,'Bahasa Indonesia',v_student_token
  );
  if coalesce((v_start_result->>'success')::boolean,false) is not true then
    raise exception 'Secure exam start failed: %',v_start_result;
  end if;
  v_exam_session_token := v_start_result->>'exam_session_token';
  if coalesce(v_exam_session_token,'')='' then
    raise exception 'Secure exam start did not issue an exam session token';
  end if;

  v_questions_result := public.student_get_official_exam_questions_secure(
    v_nisn,'Bahasa Indonesia',v_exam_token,v_student_token,v_exam_session_token
  );
  if coalesce((v_questions_result->>'success')::boolean,false) is not true
     or jsonb_array_length(v_questions_result->'questions')<>30 then
    raise exception 'Secure exam question retrieval failed: %',v_questions_result;
  end if;
  if exists(
    select 1 from jsonb_array_elements(v_questions_result->'questions') q(value)
    where q.value ? 'correct_answer' or q.value ? 'opsi_kunci_json'
  ) then
    raise exception 'Official exam response exposed answer key';
  end if;

  select jsonb_agg(jsonb_build_object('question_id',q.id,'user_answer',q.correct_answer))
  into v_answers
  from jsonb_array_elements(v_questions_result->'questions') item(value)
  join public.question_bank q on q.id=(item.value->>'id')::uuid;
  if jsonb_array_length(v_answers)<>30 then
    raise exception 'Could not construct 30 server-side answer fixtures';
  end if;

  -- Deliberately submit a forged client score/level; server must override both.
  v_result := public.student_complete_official_exam_secure(
    v_nisn,'Bahasa Indonesia',v_exam_token,'intervensi',0,v_answers,v_exam_session_token
  );
  if coalesce((v_result->>'success')::boolean,false) is not true
     or (v_result->>'score_percentage')::integer<>100
     or v_result->>'determined_level'<>'mahir' then
    raise exception 'Server did not recompute exam score/mastery: %',v_result;
  end if;
  if jsonb_array_length(v_result->'verified_answers')<>30
     or exists(
       select 1 from jsonb_array_elements(v_result->'verified_answers') a(value)
       where coalesce((a.value->>'is_correct')::boolean,false) is not true
     ) then
    raise exception 'Server verified answer audit is incomplete or incorrect';
  end if;

  v_result := public.student_complete_official_exam_secure(
    v_nisn,'Bahasa Indonesia',v_exam_token,'mahir',100,v_answers,v_exam_session_token
  );
  if coalesce((v_result->>'success')::boolean,true) is not false then
    raise exception 'Exam session replay was accepted after completion';
  end if;
end
$official_exam_e2e$;

rollback;
