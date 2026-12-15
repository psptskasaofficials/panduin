-- Secure autosave/resume for official student exams.
create table if not exists public.student_exam_progress (
  session_id uuid primary key references public.student_exam_monitoring_sessions(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  ragu_flags jsonb not null default '{}'::jsonb,
  current_index integer not null default 0 check (current_index between 0 and 29),
  updated_at timestamptz not null default now()
);
alter table public.student_exam_progress enable row level security;
revoke all on public.student_exam_progress from anon, authenticated;

create or replace function public.student_save_exam_progress_secure(
  p_nisn varchar, p_student_session_token text, p_exam_session_token text,
  p_answers jsonb, p_ragu_flags jsonb, p_current_index integer
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_student_id uuid; v_session_id uuid;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists (
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then return jsonb_build_object('success',false,'message','Sesi murid tidak valid.'); end if;
  if jsonb_typeof(p_answers)<>'object' or jsonb_typeof(p_ragu_flags)<>'object'
     or p_current_index not between 0 and 29 then
    return jsonb_build_object('success',false,'message','Format progres ujian tidak valid.');
  end if;
  select id into v_session_id from public.student_exam_monitoring_sessions
  where student_id=v_student_id
    and token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and revoked_at is null and expires_at>now()
  order by created_at desc limit 1;
  if v_session_id is null then return jsonb_build_object('success',false,'message','Sesi ujian tidak valid atau kedaluwarsa.'); end if;
  insert into public.student_exam_progress(session_id,answers,ragu_flags,current_index,updated_at)
  values(v_session_id,p_answers,p_ragu_flags,p_current_index,now())
  on conflict(session_id) do update set answers=excluded.answers,
    ragu_flags=excluded.ragu_flags,current_index=excluded.current_index,updated_at=now();
  return jsonb_build_object('success',true,'saved_at',now());
end;
$$;

create or replace function public.student_get_exam_progress_secure(
  p_nisn varchar, p_student_session_token text, p_exam_session_token text
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_student_id uuid; v_session public.student_exam_monitoring_sessions%rowtype; v_progress jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists (
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then return jsonb_build_object('success',false,'message','Sesi murid tidak valid.'); end if;
  select * into v_session from public.student_exam_monitoring_sessions
  where student_id=v_student_id
    and token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and revoked_at is null and expires_at>now()
  order by created_at desc limit 1;
  if not found then return jsonb_build_object('success',false,'message','Sesi ujian tidak valid atau kedaluwarsa.'); end if;
  select jsonb_build_object('answers',p.answers,'ragu_flags',p.ragu_flags,
    'current_index',p.current_index,'updated_at',p.updated_at)
  into v_progress from public.student_exam_progress p where p.session_id=v_session.id;
  return jsonb_build_object('success',true,'progress',coalesce(v_progress,
    jsonb_build_object('answers','{}'::jsonb,'ragu_flags','{}'::jsonb,'current_index',0)),
    'started_at',v_session.created_at,'expires_at',v_session.expires_at);
end;
$$;

revoke all on function public.student_save_exam_progress_secure(varchar,text,text,jsonb,jsonb,integer) from public;
revoke all on function public.student_get_exam_progress_secure(varchar,text,text) from public;
grant execute on function public.student_save_exam_progress_secure(varchar,text,text,jsonb,jsonb,integer) to anon, authenticated;
grant execute on function public.student_get_exam_progress_secure(varchar,text,text) to anon, authenticated;

-- Serialize session creation and refuse a second active attempt for the same token/mapel.
create or replace function public.student_start_exam_monitoring_session_secure(
  p_nisn varchar, p_token_code varchar, p_mapel varchar, p_student_session_token text
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_student_id uuid; v_existing boolean;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists (
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau tidak cocok.'); end if;
  perform pg_advisory_xact_lock(hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)) || ':' || upper(trim(p_token_code)),0));
  select exists (
    select 1 from public.student_exam_monitoring_sessions ms
    join public.exam_tokens t on t.id=ms.token_id
    where ms.student_id=v_student_id
      and lower(trim(ms.mapel))=lower(trim(p_mapel))
      and upper(trim(t.token_code))=upper(trim(p_token_code))
      and ms.revoked_at is null and ms.expires_at>now()
  ) into v_existing;
  if v_existing then
    return jsonb_build_object('success',false,'message','Masih ada sesi ujian aktif. Lanjutkan melalui browser/perangkat yang digunakan saat memulai ujian; sistem tidak membuat sesi baru.');
  end if;
  return public.student_start_exam_monitoring_session_legacy(p_nisn,p_token_code,p_mapel);
end;
$$;
revoke all on function public.student_start_exam_monitoring_session_secure(varchar,varchar,varchar,text) from public;
grant execute on function public.student_start_exam_monitoring_session_secure(varchar,varchar,varchar,text) to anon, authenticated;
