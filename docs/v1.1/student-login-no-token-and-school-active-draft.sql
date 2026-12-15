-- V1.1 login contract adjustment.
-- DRAFT ONLY: apply only in a dedicated V1.1 environment after review.
-- This explicitly replaces the current wrapper without changing the legacy
-- credential/profile function. A normal login checks school active status but
-- does NOT create a student test-session token.
create or replace function public.student_login_and_profile(
  p_nisn character varying,
  p_password character varying
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
  v_student_id uuid;
  v_school_active boolean;
  v_attempts public.student_login_attempts%rowtype;
  v_key bytea;
  v_count integer;
begin
  if coalesce(trim(p_nisn),'')='' or coalesce(trim(p_password),'')='' then
    return jsonb_build_object('success',false,'message','NISN atau password murid tidak sesuai.');
  end if;

  v_key := extensions.digest(convert_to(lower(trim(p_nisn)),'UTF8'),'sha256');
  insert into public.student_login_attempts(nisn_hash,attempt_count,window_started_at)
  values(v_key,0,now()) on conflict(nisn_hash) do nothing;

  select * into v_attempts
  from public.student_login_attempts where nisn_hash=v_key for update;

  if v_attempts.locked_until is not null and v_attempts.locked_until>now() then
    return jsonb_build_object('success',false,'message','Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  end if;

  v_result := public.student_login_and_profile_legacy(p_nisn,p_password);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    v_count := case when v_attempts.window_started_at<now()-interval '15 minutes'
      then 1 else v_attempts.attempt_count+1 end;
    update public.student_login_attempts
    set attempt_count=v_count,
        window_started_at=case when v_attempts.window_started_at<now()-interval '15 minutes' then now() else v_attempts.window_started_at end,
        locked_until=case when v_count>=5 then now()+interval '15 minutes' else null end,
        updated_at=now()
    where nisn_hash=v_key;
    return v_result;
  end if;

  update public.student_login_attempts
  set attempt_count=0,window_started_at=now(),locked_until=null,updated_at=now()
  where nisn_hash=v_key;

  select st.id, sc.is_active
  into v_student_id, v_school_active
  from public.students st
  left join public.schools sc on sc.id=st.school_id
  where trim(st.nisn)=trim(p_nisn)
  limit 1;

  if v_student_id is null or v_school_active is distinct from true then
    return jsonb_build_object(
      'success',false,
      'message','Sekolah belum terdaftar aktif. Murid belum dapat login.'
    );
  end if;

  -- Deliberately do not insert into student_auth_sessions and do not return
  -- any session token here. Test-scoped credentials are issued only after
  -- the student's official exam token has been verified for a test.
  return v_result;
end;
$function$;
