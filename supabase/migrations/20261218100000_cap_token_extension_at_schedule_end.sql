-- Token extensions cannot exceed the scheduled school window.
create or replace function public.teacher_reopen_exam_token_secure(
  p_session_token text,
  p_token_id uuid,
  p_duration_minutes integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_teacher_id uuid;
  v_token public.exam_tokens%rowtype;
  v_schedule public.school_exam_schedules%rowtype;
  v_now_local timestamp;
  v_schedule_end timestamptz;
  v_new_valid_until timestamptz;
begin
  v_teacher_id := public.staff_require_role_session(p_session_token,'teacher');
  if p_duration_minutes not in (5,15,30,60,90,120) then
    return jsonb_build_object('success',false,'message','Perpanjangan masa aktif token harus 5, 15, 30, 60, 90, atau 120 menit.');
  end if;

  select * into v_token
  from public.exam_tokens
  where id=p_token_id and teacher_id=v_teacher_id
  for update;

  if not found then
    return jsonb_build_object('success',false,'message','Token tidak ditemukan atau bukan milik sekolah Anda.');
  end if;

  if v_token.schedule_id is not null then
    select * into v_schedule
    from public.school_exam_schedules
    where id=v_token.schedule_id and coalesce(is_active,true)=true;

    if not found then
      return jsonb_build_object('success',false,'message','Jadwal ujian sudah tidak aktif. Token tidak dapat dibuka kembali.');
    end if;

    v_now_local := now() at time zone 'Asia/Jakarta';
    if (v_schedule.exam_date is not null and v_schedule.exam_date<>v_now_local::date)
       or (v_schedule.start_time is not null and v_now_local::time<v_schedule.start_time)
       or (v_schedule.end_time is not null and v_now_local::time>v_schedule.end_time) then
      return jsonb_build_object('success',false,'message','Token hanya dapat dibuka kembali selama jadwal ujian masih berlangsung.');
    end if;

    if lower(trim(v_token.mapel_scope)) not in (
      select lower(trim(value)) from jsonb_array_elements_text(
        coalesce(v_schedule.mapel_list,'["Bahasa Indonesia","Matematika"]'::jsonb)
      ) as allowed(value)
    ) then
      return jsonb_build_object('success',false,'message','Mata uji token tidak sesuai dengan jadwal sekolah.');
    end if;

    v_schedule_end := (v_schedule.exam_date + v_schedule.end_time) at time zone 'Asia/Jakarta';
  end if;

  v_new_valid_until := greatest(coalesce(v_token.valid_until,now()),now())
    + make_interval(mins=>p_duration_minutes);
  if v_schedule_end is not null then
    v_new_valid_until := least(v_new_valid_until,v_schedule_end);
  end if;

  if v_new_valid_until<=now() then
    return jsonb_build_object('success',false,'message','Jadwal sekolah telah berakhir. Masa aktif token tidak dapat diperpanjang lagi.');
  end if;

  update public.exam_tokens
  set is_open=true,valid_until=v_new_valid_until
  where id=p_token_id and teacher_id=v_teacher_id;

  return jsonb_build_object(
    'success',true,
    'valid_until',v_new_valid_until,
    'message','Token dibuka kembali. Masa aktif diperpanjang sesuai batas akhir jadwal sekolah.'
  );
end;
$function$;
