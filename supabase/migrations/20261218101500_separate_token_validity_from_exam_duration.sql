-- Separate the time window in which a student may START from the time allowed
-- to COMPLETE an exam after starting. Keep the legacy RPC for older clients.
create or replace function public.teacher_generate_exam_token_with_windows_secure(
  p_session_token text,
  p_schedule_id uuid,
  p_token_label varchar,
  p_mapel_scope varchar,
  p_exam_duration_minutes integer,
  p_token_validity_minutes integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_teacher_id uuid;
  v_result jsonb;
  v_token_code text;
  v_token_id uuid;
  v_schedule_end timestamptz;
  v_valid_until timestamptz;
begin
  v_teacher_id := public.staff_require_role_session(p_session_token,'teacher');

  if p_exam_duration_minutes not between 30 and 240 then
    return jsonb_build_object('success',false,'message','Durasi pengerjaan ujian harus 30–240 menit.');
  end if;
  if p_token_validity_minutes not in (15,30,60,90,120,180,240) then
    return jsonb_build_object('success',false,'message','Masa aktif token harus 15, 30, 60, 90, 120, 180, atau 240 menit.');
  end if;

  -- Reuse the established issuance validation and ownership checks.
  v_result := public.teacher_generate_exam_token_secure(
    p_session_token,
    p_schedule_id,
    p_token_label,
    p_mapel_scope,
    p_exam_duration_minutes
  );
  if coalesce((v_result->>'success')::boolean,false) is not true then
    return v_result;
  end if;

  v_token_code := v_result->>'token_code';
  select t.id,(s.exam_date + s.end_time) at time zone 'Asia/Jakarta'
    into v_token_id,v_schedule_end
  from public.exam_tokens t
  join public.school_exam_schedules s on s.id=t.schedule_id
  where upper(trim(t.token_code))=upper(trim(v_token_code))
    and t.teacher_id=v_teacher_id
    and t.schedule_id=p_schedule_id
  limit 1
  for update of t;

  if v_token_id is null then
    return jsonb_build_object('success',false,'message','Token berhasil dibuat tetapi jadwal aktifnya tidak dapat diverifikasi. Hubungi Admin.');
  end if;

  v_valid_until := least(
    now() + make_interval(mins=>p_token_validity_minutes),
    coalesce(v_schedule_end,(v_result->>'valid_until')::timestamptz)
  );
  if v_valid_until<=now() then
    update public.exam_tokens set is_open=false where id=v_token_id;
    return jsonb_build_object('success',false,'message','Jendela jadwal sekolah sudah berakhir. Token tidak dapat diaktifkan.');
  end if;

  update public.exam_tokens
  set exam_duration_minutes=p_exam_duration_minutes,
      valid_until=v_valid_until,
      is_open=true
  where id=v_token_id and teacher_id=v_teacher_id;

  return v_result || jsonb_build_object(
    'exam_duration_minutes',p_exam_duration_minutes,
    'token_validity_minutes',p_token_validity_minutes,
    'valid_until',v_valid_until,
    'message','Token berhasil diterbitkan. Murid dapat mulai selama masa aktif token; durasi pengerjaan dihitung terpisah sejak ujian dimulai.'
  );
end;
$function$;

revoke all on function public.teacher_generate_exam_token_with_windows_secure(text,uuid,varchar,varchar,integer,integer) from public;
grant execute on function public.teacher_generate_exam_token_with_windows_secure(text,uuid,varchar,varchar,integer,integer) to anon, authenticated;
