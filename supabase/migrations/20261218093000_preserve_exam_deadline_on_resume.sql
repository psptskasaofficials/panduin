-- A resume must retain the first start time and original deadline.
-- This prevents opening a second tab or extending the token from resetting the exam clock.
create or replace function public.student_start_exam_monitoring_session_legacy(
  p_nisn varchar,
  p_token_code varchar,
  p_mapel varchar
) returns jsonb
language plpgsql security definer
set search_path = 'public','extensions','pg_temp'
as $function$
declare
  v_verification jsonb;
  v_student_id uuid;
  v_token_id uuid;
  v_token public.exam_tokens%rowtype;
  v_schedule_end timestamptz;
  v_duration integer;
  v_deadline timestamptz;
  v_original_started_at timestamptz;
  v_existing_deadline timestamptz;
  v_has_prior_session boolean := false;
  v_session_token text;
  v_new_session_id uuid;
begin
  v_verification := public.student_verify_exam_token(p_nisn,p_token_code,p_mapel);
  if coalesce((v_verification->>'success')::boolean,false) is not true then
    return v_verification;
  end if;

  select id into v_student_id from public.students
  where trim(nisn)=trim(p_nisn) limit 1;
  v_token_id := nullif(v_verification->>'token_id','')::uuid;

  select * into v_token from public.exam_tokens where id=v_token_id for update;
  if not found then
    return jsonb_build_object('success',false,'code','TOKEN_INVALID','message','Token ujian tidak ditemukan.');
  end if;

  v_duration := greatest(30,least(240,coalesce(v_token.exam_duration_minutes,90)));
  if v_token.schedule_id is not null then
    select (exam_date + end_time) at time zone 'Asia/Jakarta'
      into v_schedule_end
    from public.school_exam_schedules where id=v_token.schedule_id;
  end if;

  -- A resumed session keeps its first start time and original deadline.
  -- Opening another tab or using teacher recovery never grants a fresh duration.
  select coalesce(started_at,created_at),coalesce(deadline_at,expires_at)
    into v_original_started_at,v_existing_deadline
  from public.student_exam_monitoring_sessions
  where student_id=v_student_id and token_id=v_token_id
    and lower(trim(mapel))=lower(trim(p_mapel))
  order by created_at desc
  limit 1;
  v_has_prior_session := found;

  if v_has_prior_session then
    if v_existing_deadline<=now() then
      return jsonb_build_object('success',false,'code','SESSION_EXPIRED','message','Waktu pengerjaan ujian telah berakhir. Token yang diperpanjang tidak menambah waktu ujian yang sudah dimulai.');
    end if;
    v_deadline := least(v_existing_deadline,coalesce(v_schedule_end,'infinity'::timestamptz));
  else
    v_original_started_at := now();
    v_deadline := least(
      v_original_started_at + make_interval(mins=>v_duration),
      coalesce(v_schedule_end,'infinity'::timestamptz)
    );
  end if;

  if v_deadline<=now() then
    return jsonb_build_object('success',false,'code','SCHEDULE_ENDED','message','Waktu pengerjaan sudah melewati batas akhir jadwal sekolah.');
  end if;

  -- Serialize takeover against autosave. The save RPC locks the session row,
  -- so any in-flight answer save commits before progress is copied below.
  update public.student_exam_monitoring_sessions
  set revoked_at=now()
  where student_id=v_student_id and token_id=v_token_id
    and lower(trim(mapel))=lower(trim(p_mapel))
    and revoked_at is null;

  v_session_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into public.student_exam_monitoring_sessions(
    student_id,token_id,mapel,token_hash,expires_at,started_at,deadline_at
  ) values (
    v_student_id,v_token_id,p_mapel,
    extensions.digest(convert_to(v_session_token,'UTF8'),'sha256'),
    v_deadline,v_original_started_at,v_deadline
  ) returning id into v_new_session_id;

  insert into public.student_exam_progress(session_id,answers,ragu_flags,current_index,updated_at)
  select v_new_session_id,p.answers,p.ragu_flags,p.current_index,p.updated_at
  from public.student_exam_monitoring_sessions old_s
  join public.student_exam_progress p on p.session_id=old_s.id
  where old_s.student_id=v_student_id
    and old_s.token_id=v_token_id
    and lower(trim(old_s.mapel))=lower(trim(p_mapel))
    and old_s.id<>v_new_session_id
  order by old_s.created_at desc
  limit 1
  on conflict(session_id) do nothing;

  return v_verification || jsonb_build_object(
    'exam_session_token',v_session_token,
    'session_expires_at',v_deadline,
    'started_at',v_original_started_at,
    'deadline_at',v_deadline,
    'exam_duration_minutes',v_duration
  );
end;
$function$;
