-- Transaction-only regression test. No credentials or sessions persist.
begin;
do $student_password_bcrypt_test$
declare
  v_student record;
  v_test_password text := 'Pandu-Test-Password-2026';
  v_new_password text := 'Pandu-New-Password-2026';
  v_login jsonb;
  v_change jsonb;
  v_saved text;
  v_old_session_token text;
begin
  select id,nisn,student_password into v_student
  from public.students
  order by created_at nulls last
  limit 1
  for update;
  if v_student.id is null then
    raise exception 'No student fixture exists';
  end if;

  update public.students
  set student_password=extensions.crypt(v_test_password,extensions.gen_salt('bf',4))
  where id=v_student.id;

  v_login := public.student_login_and_profile(v_student.nisn,v_test_password);
  if coalesce((v_login->>'success')::boolean,false) is not true
     or coalesce(v_login->>'student_session_token','')=''
     or (v_login->'student') ? 'student_password' then
    raise exception 'Bcrypt login failed or returned password material: %',v_login;
  end if;
  v_old_session_token := v_login->>'student_session_token';

  v_login := public.student_login_and_profile(v_student.nisn,'wrong-password');
  if coalesce((v_login->>'success')::boolean,true) is not false then
    raise exception 'Incorrect password was accepted';
  end if;

  v_change := public.student_change_password(v_student.nisn,v_test_password,v_new_password);
  if coalesce((v_change->>'success')::boolean,false) is not true then
    raise exception 'Password change failed: %',v_change;
  end if;

  v_login := public.student_login_and_profile(v_student.nisn,v_test_password);
  if coalesce((v_login->>'success')::boolean,true) is not false then
    raise exception 'Old password still works after password change';
  end if;

  v_login := public.student_login_and_profile(v_student.nisn,v_new_password);
  if coalesce((v_login->>'success')::boolean,false) is not true
     or coalesce(v_login->>'student_session_token','')='' then
    raise exception 'New bcrypt password did not authenticate: %',v_login;
  end if;

  select student_password into v_saved from public.students where id=v_student.id;
  if v_saved !~ '^\$2[aby]\$' then
    raise exception 'Stored student password is not bcrypt';
  end if;

  if not exists(
    select 1 from public.student_auth_sessions
    where student_id=v_student.id
      and token_hash=extensions.digest(convert_to(v_old_session_token,'UTF8'),'sha256')
      and revoked_at is not null
  ) then
    raise exception 'Password change failed to revoke the previous session';
  end if;
end
$student_password_bcrypt_test$;
rollback;
