-- Transaction-only student login throttling and optional password-change test.
begin;
do $student_login_throttle_test$
declare
  v_student record;
  v_login jsonb;
  v_change jsonb;
  v_blocked jsonb;
  v_old_token text;
  v_i integer;
begin
  select id,nisn into v_student
  from public.students order by created_at nulls last limit 1 for update;
  if v_student.id is null then raise exception 'No student fixture exists'; end if;

  update public.students
  set student_password=extensions.crypt('Pandu-Test-Password-2026',extensions.gen_salt('bf',4)),
      must_change_password=false
  where id=v_student.id;

  v_login := public.student_login_and_profile(v_student.nisn,'Pandu-Test-Password-2026');
  if coalesce((v_login->>'success')::boolean,false) is not true
     or coalesce(v_login->>'student_session_token','')=''
     or coalesce((v_login->>'must_change_password')::boolean,true) is not false
     or (v_login->'student') ? 'student_password' then
    raise exception 'Student login did not issue a safe session without forcing a password change: %',v_login;
  end if;
  v_old_token := v_login->>'student_session_token';
  perform public.student_revoke_session(v_old_token);

  v_change := public.student_change_password(v_student.nisn,'Pandu-Test-Password-2026','Pandu-New-Password-2026');
  if coalesce((v_change->>'success')::boolean,false) is not true then
    raise exception 'Student password change failed: %',v_change;
  end if;

  v_login := public.student_login_and_profile(v_student.nisn,'Pandu-New-Password-2026');
  if coalesce((v_login->>'success')::boolean,false) is not true
     or coalesce((v_login->>'must_change_password')::boolean,true) is not false then
    raise exception 'Optional password change did not preserve normal login: %',v_login;
  end if;
  v_old_token := v_login->>'student_session_token';
  perform public.student_revoke_session(v_old_token);

  for v_i in 1..5 loop
    v_blocked := public.student_login_and_profile(v_student.nisn,'WRONG-TEST-PASSWORD');
  end loop;
  v_blocked := public.student_login_and_profile(v_student.nisn,'Pandu-New-Password-2026');
  if coalesce((v_blocked->>'success')::boolean,true) is not false
     or v_blocked->>'message' not ilike '%dibatasi%' then
    raise exception 'Student login throttle did not activate after five failures';
  end if;
end
$student_login_throttle_test$;
rollback;
