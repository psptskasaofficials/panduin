-- PANDU TKA V1.2.2: separate token admission window from fixed exam duration,
-- and revoke the previous live exam session when a student resumes in a new tab.
-- Safe/idempotent: additive columns and CREATE OR REPLACE functions only.

alter table public.exam_tokens
  add column if not exists exam_duration_minutes integer not null default 90;

alter table public.student_exam_monitoring_sessions
  add column if not exists started_at timestamptz,
  add column if not exists deadline_at timestamptz;

update public.student_exam_monitoring_sessions
set started_at = coalesce(started_at, created_at),
    deadline_at = coalesce(deadline_at, expires_at)
where started_at is null or deadline_at is null;

alter table public.student_exam_monitoring_sessions
  alter column started_at set default now();

create or replace function public.teacher_generate_exam_token_secure(
  p_session_token text,
  p_schedule_id uuid,
  p_token_label varchar,
  p_mapel_scope varchar,
  p_duration_minutes integer
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_teacher_id uuid;
  v_result jsonb;
  v_token_code text;
  v_schedule_end timestamptz;
begin
  v_teacher_id := public.staff_require_role_session(p_session_token, 'teacher');
  if p_duration_minutes not between 30 and 240 then
    return jsonb_build_object('success',false,'message','Durasi pengerjaan ujian harus 30–240 menit.');
  end if;

  v_result := public.teacher_generate_exam_token(
    v_teacher_id,p_schedule_id,p_token_label,p_mapel_scope,p_duration_minutes
  );
  if coalesce((v_result->>'success')::boolean,false) is not true then
    return v_result;
  end if;

  v_token_code := v_result->>'token_code';
  select (s.exam_date + s.end_time) at time zone 'Asia/Jakarta'
    into v_schedule_end
  from public.school_exam_schedules s
  join public.exam_tokens t on t.schedule_id=s.id
  where upper(trim(t.token_code))=upper(trim(v_token_code))
    and t.teacher_id=v_teacher_id
  limit 1;

  update public.exam_tokens
  set exam_duration_minutes=p_duration_minutes,
      valid_until=coalesce(v_schedule_end,valid_until)
  where upper(trim(token_code))=upper(trim(v_token_code))
    and teacher_id=v_teacher_id;

  return v_result || jsonb_build_object(
    'exam_duration_minutes',p_duration_minutes,
    'valid_until',coalesce(v_schedule_end,(v_result->>'valid_until')::timestamptz),
    'message','Token berhasil diterbitkan. Masa aktif token mengikuti jendela jadwal; durasi pengerjaan ditetapkan '||p_duration_minutes||' menit.'
  );
end;
$function$;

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

create or replace function public.student_start_exam_monitoring_session_secure(
  p_nisn varchar,
  p_token_code varchar,
  p_mapel varchar,
  p_student_session_token text
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_expected_student_id uuid;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'code','STUDENT_SESSION_INVALID','message','Sesi login murid tidak valid atau telah berakhir.');
  end if;
  select id into v_expected_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_expected_student_id is null or v_expected_student_id<>v_student_id then
    return jsonb_build_object('success',false,'code','BINDING_MISMATCH','message','Identitas murid tidak sesuai dengan sesi masuk.');
  end if;
  return public.student_start_exam_monitoring_session_legacy(p_nisn,p_token_code,p_mapel);
end;
$function$;

create or replace function public.student_save_exam_progress_secure(
  p_nisn varchar,p_student_session_token text,p_exam_session_token text,
  p_answers jsonb,p_ragu_flags jsonb,p_current_index integer
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare v_student_id uuid; v_session public.student_exam_monitoring_sessions%rowtype;
begin
  v_student_id:=public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists(
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then return jsonb_build_object('success',false,'code','STUDENT_SESSION_INVALID','message','Sesi login murid tidak valid.'); end if;
  if jsonb_typeof(p_answers)<>'object' or jsonb_typeof(p_ragu_flags)<>'object'
     or p_current_index not between 0 and 29 then
    return jsonb_build_object('success',false,'code','INVALID_PROGRESS','message','Format progres ujian tidak valid.');
  end if;

  select * into v_session from public.student_exam_monitoring_sessions
  where student_id=v_student_id
    and token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
  limit 1
  for update;
  if not found then
    return jsonb_build_object('success',false,'code','SESSION_INVALID','message','Sesi ujian tidak ditemukan.');
  end if;
  if v_session.revoked_at is not null then
    return jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dibuka di tab/perangkat lain. Tab ini tidak dapat menyimpan jawaban lagi. Lanjutkan dari tab terbaru.');
  end if;
  if v_session.expires_at<=now() then
    return jsonb_build_object('success',false,'code','SESSION_EXPIRED','message','Waktu pengerjaan ujian telah berakhir.');
  end if;

  insert into public.student_exam_progress(session_id,answers,ragu_flags,current_index,updated_at)
  values(v_session.id,p_answers,p_ragu_flags,p_current_index,now())
  on conflict(session_id) do update set answers=excluded.answers,
    ragu_flags=excluded.ragu_flags,current_index=excluded.current_index,updated_at=now();
  return jsonb_build_object('success',true,'saved_at',now());
end;
$function$;

create or replace function public.student_get_exam_progress_secure(
  p_nisn varchar,p_student_session_token text,p_exam_session_token text
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare v_student_id uuid; v_session public.student_exam_monitoring_sessions%rowtype; v_progress jsonb;
begin
  v_student_id:=public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists(
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then return jsonb_build_object('success',false,'code','STUDENT_SESSION_INVALID','message','Sesi login murid tidak valid.'); end if;

  select * into v_session from public.student_exam_monitoring_sessions
  where student_id=v_student_id
    and token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
  limit 1;
  if not found then return jsonb_build_object('success',false,'code','SESSION_INVALID','message','Sesi ujian tidak ditemukan.'); end if;
  if v_session.revoked_at is not null then
    return jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dibuka di tab/perangkat lain. Gunakan tab terbaru untuk melanjutkan.');
  end if;
  if v_session.expires_at<=now() then
    return jsonb_build_object('success',false,'code','SESSION_EXPIRED','message','Waktu pengerjaan ujian telah berakhir.');
  end if;

  select jsonb_build_object('answers',p.answers,'ragu_flags',p.ragu_flags,
    'current_index',p.current_index,'updated_at',p.updated_at)
  into v_progress from public.student_exam_progress p where p.session_id=v_session.id;
  return jsonb_build_object('success',true,
    'progress',coalesce(v_progress,jsonb_build_object('answers','{}'::jsonb,'ragu_flags','{}'::jsonb,'current_index',0)),
    'started_at',coalesce(v_session.started_at,v_session.created_at),
    'expires_at',coalesce(v_session.deadline_at,v_session.expires_at));
end;
$function$;

-- Keep all existing grants intact; only refresh PostgREST after applying this migration.

-- Fence stale submissions explicitly while preserving idempotent replay after a result is finalized.
do $rename$
begin
  if to_regprocedure('public.student_complete_official_exam_secure_impl(character varying,character varying,character varying,character varying,integer,jsonb,text)') is null
     and to_regprocedure('public.student_complete_official_exam_secure(character varying,character varying,character varying,character varying,integer,jsonb,text)') is not null then
    alter function public.student_complete_official_exam_secure(varchar,varchar,varchar,varchar,integer,jsonb,text)
      rename to student_complete_official_exam_secure_impl;
  end if;
end;
$rename$;

create or replace function public.student_complete_official_exam_secure(
  p_nisn varchar,
  p_mapel varchar,
  p_token_code varchar,
  p_final_level varchar,
  p_score_pct integer,
  p_answers_audit jsonb,
  p_exam_session_token text
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
  v_already_finalized boolean;
begin
  select id into v_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_student_id is null then
    return jsonb_build_object('success',false,'code','STUDENT_NOT_FOUND','message','Data murid tidak ditemukan.');
  end if;

  select * into v_session from public.student_exam_monitoring_sessions
  where student_id=v_student_id
    and lower(trim(mapel))=lower(trim(p_mapel))
    and token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
  order by created_at desc limit 1;

  if found and v_session.revoked_at is not null then
    select exists(
      select 1 from public.assessment_sessions a
      where a.student_id=v_student_id
        and lower(trim(a.mapel))=lower(trim(p_mapel))
        and upper(trim(coalesce(a.token_code,'')))=upper(trim(p_token_code))
    ) into v_already_finalized;
    if not v_already_finalized then
      return jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dibuka di tab/perangkat lain. Tab ini tidak dapat mengumpulkan jawaban. Lanjutkan dari tab terbaru.');
    end if;
  end if;

  return public.student_complete_official_exam_secure_impl(
    p_nisn,p_mapel,p_token_code,p_final_level,p_score_pct,p_answers_audit,p_exam_session_token
  );
end;
$function$;

revoke all on function public.student_complete_official_exam_secure(varchar,varchar,varchar,varchar,integer,jsonb,text) from public;
grant execute on function public.student_complete_official_exam_secure(varchar,varchar,varchar,varchar,integer,jsonb,text) to anon, authenticated;
