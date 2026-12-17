-- Serialize autosave with session takeover. If an autosave begins first,
-- takeover waits and then copies its committed progress. If takeover begins first,
-- the old session is revoked before the save can proceed.
create or replace function public.student_save_exam_progress_secure(
  p_nisn varchar,
  p_student_session_token text,
  p_exam_session_token text,
  p_answers jsonb,
  p_ragu_flags jsonb,
  p_current_index integer
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
begin
  v_student_id:=public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists(
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then
    return jsonb_build_object('success',false,'code','STUDENT_SESSION_INVALID','message','Sesi login murid tidak valid.');
  end if;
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
