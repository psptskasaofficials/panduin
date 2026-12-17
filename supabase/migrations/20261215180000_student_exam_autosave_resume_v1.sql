-- Secure autosave/resume for official student exams on the V1 database.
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
declare v_student_id uuid; v_session public.student_exam_monitoring_sessions%rowtype;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists (
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then return jsonb_build_object('success',false,'message','Sesi murid tidak valid.'); end if;
  if jsonb_typeof(p_answers)<>'object' or jsonb_typeof(p_ragu_flags)<>'object'
     or p_current_index not between 0 and 29 then
    return jsonb_build_object('success',false,'message','Format progres ujian tidak valid.');
  end if;
  select * into v_session from public.student_exam_monitoring_sessions
  where student_id=v_student_id
    and token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
  order by created_at desc limit 1;
  if not found then
    return jsonb_build_object('success',false,'code','SESSION_INVALID','message','Sesi ujian tidak valid.');
  end if;
  if v_session.revoked_at is not null then
    return jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dibuka di tab atau perangkat lain. Gunakan tab terbaru.');
  end if;
  if v_session.expires_at<=now() then
    return jsonb_build_object('success',false,'code','SESSION_EXPIRED','message','Masa pengerjaan ujian pada sesi ini telah berakhir.');
  end if;
  insert into public.student_exam_progress(session_id,answers,ragu_flags,current_index,updated_at)
  values(v_session.id,p_answers,p_ragu_flags,p_current_index,now())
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
  order by created_at desc limit 1;
  if not found then
    return jsonb_build_object('success',false,'code','SESSION_INVALID','message','Sesi ujian tidak valid.');
  end if;
  if v_session.revoked_at is not null then
    return jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dibuka di tab atau perangkat lain. Gunakan tab terbaru.');
  end if;
  if v_session.expires_at<=now() then
    return jsonb_build_object('success',false,'code','SESSION_EXPIRED','message','Masa pengerjaan ujian pada sesi ini telah berakhir.');
  end if;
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
