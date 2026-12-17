-- A token's admission window controls first entry only. Once a student has
-- started an exam, the session's fixed deadline controls resume access.
-- Closed/expired tokens still reject new students; existing unfinished sessions
-- may resume until their original deadline, even after the token is closed/expired.

-- Expired-token cleanup must not delete a token while an official exam
-- session is still resumable or awaiting automatic/manual finalization.
create or replace function public.cleanup_out_of_schedule_exam_tokens(
  p_school_id uuid default null
) returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_cur_time time := (now() at time zone 'Asia/Jakarta')::time;
  v_deleted_count integer := 0;
begin
  delete from public.exam_tokens t
  where (p_school_id is null or t.school_id=p_school_id)
    and not exists (
      select 1
      from public.tka_v1_1_student_assessment_sessions sess
      where sess.exam_token_id=t.id
    )
    and not exists (
      select 1
      from public.assessment_sessions a
      where upper(trim(coalesce(a.token_code,'')))=upper(trim(t.token_code))
    )
    and not exists (
      select 1
      from public.exam_token_usages u
      where u.token_id=t.id
    )
    and not exists (
      select 1
      from public.student_exam_monitoring_sessions es
      where es.token_id=t.id
        and (
          coalesce(es.deadline_at,es.expires_at)>now()
          or es.finalization_status='needs_review'
          or (
            es.revoked_at is null
            and es.finalization_status in ('pending','processing','retry')
          )
        )
    )
    and not exists (
      select 1
      from public.school_exam_schedules s
      join public.mapping_cycles c on c.id=s.cycle_id
      where s.id=t.schedule_id
        and s.school_id=t.school_id
        and coalesce(s.is_active,true)=true
        and c.status='active'
        and v_today>=c.start_date
        and v_today<=c.end_date
        and s.exam_date=v_today
        and v_cur_time>=s.start_time
        and v_cur_time<=s.end_time
        and (t.valid_until is null or now()<=t.valid_until)
    );

  get diagnostics v_deleted_count=row_count;
  return v_deleted_count;
end;
$function$;

revoke all on function public.cleanup_out_of_schedule_exam_tokens(uuid) from public,anon,authenticated;
grant execute on function public.cleanup_out_of_schedule_exam_tokens(uuid) to postgres;

create or replace function public.student_verify_exam_token(
  p_nisn varchar,
  p_token_code varchar,
  p_mapel varchar
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student record;
  v_token record;
  v_schedule record;
  v_cycle record;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_cur_time time := (now() at time zone 'Asia/Jakarta')::time;
  v_has_active_session boolean := false;
begin
  select * into v_student
  from public.students
  where trim(nisn)=trim(p_nisn)
  limit 1;

  if not found then
    return jsonb_build_object('success',false,'message','NISN murid tidak terdaftar.');
  end if;

  if v_student.school_id is not null and not exists (
    select 1 from public.schools sc
    where sc.id=v_student.school_id and coalesce(sc.is_active,true)=true
  ) then
    return jsonb_build_object('success',false,'message','Sekolah sedang dinonaktifkan untuk akses Panduin TKA oleh Admin.');
  end if;

  if trim(coalesce(p_mapel,'')) not in ('Bahasa Indonesia','Matematika','Bahasa Inggris') then
    return jsonb_build_object('success',false,'message','Pilih mata pelajaran spesifik (Bahasa Indonesia, Matematika, atau Bahasa Inggris).');
  end if;

  select * into v_token
  from public.exam_tokens
  where upper(trim(token_code))=upper(trim(p_token_code))
  limit 1;

  if not found then
    return jsonb_build_object('success',false,'code','EXAM_TOKEN_NOT_FOUND','message','Token tidak ditemukan atau sudah terhapus karena di luar jadwal Kepala Sekolah.');
  end if;

  if v_token.school_id is not null and v_token.school_id<>v_student.school_id then
    return jsonb_build_object('success',false,'code','EXAM_TOKEN_NOT_ELIGIBLE','message','Token ini bukan untuk satuan pendidikan Anda.');
  end if;

  if lower(trim(coalesce(v_token.mapel_scope,'')))<>lower(trim(p_mapel)) then
    return jsonb_build_object('success',false,'code','EXAM_TOKEN_NOT_ELIGIBLE',
      'message',format('Token ini khusus untuk mata uji %s (bukan %s).',coalesce(v_token.mapel_scope,'-'),p_mapel));
  end if;

  -- A completed result always wins over any stale session record.
  if exists (
    select 1
    from public.assessment_sessions a
    left join public.exam_tokens t on upper(trim(t.token_code))=upper(trim(coalesce(a.token_code,'')))
    where a.student_id=v_student.id
      and lower(trim(a.mapel))=lower(trim(p_mapel))
      and coalesce(a.token_code,'')<>''
      and (
        (v_token.cycle_id is not null and coalesce(a.cycle_id,t.cycle_id)=v_token.cycle_id)
        or upper(trim(a.token_code))=upper(trim(p_token_code))
      )
  ) then
    return jsonb_build_object(
      'success',false,
      'code','EXAM_TOKEN_FINALIZED',
      'already_used',true,
      'message',format('Anda sudah menyelesaikan Tes Resmi mata uji %s pada siklus pemetaan aktif ini.',p_mapel)
    );
  end if;

  -- The original session proves that admission already happened. It remains
  -- resumable even if its prior tab was fenced or the token admission window
  -- has since closed/expired. The fixed session deadline is the only timer.
  select exists (
    select 1
    from public.student_exam_monitoring_sessions s
    where s.student_id=v_student.id
      and s.token_id=v_token.id
      and lower(trim(s.mapel))=lower(trim(p_mapel))
      and coalesce(s.deadline_at,s.expires_at)>now()
  ) into v_has_active_session;

  if v_has_active_session then
    return jsonb_build_object(
      'success',true,
      'message','Sesi ujian yang sudah dimulai masih aktif. Lanjutkan dengan sisa waktu semula.',
      'token_id',v_token.id,
      'schedule_id',v_token.schedule_id,
      'cycle_id',v_token.cycle_id,
      'resume_existing_session',true
    );
  end if;

  -- Cleanup applies only to new admissions, never to a valid in-progress exam.
  if v_student.school_id is not null then
    perform public.cleanup_out_of_schedule_exam_tokens(v_student.school_id);
  end if;

  select * into v_token
  from public.exam_tokens
  where id=v_token.id;

  if not found then
    return jsonb_build_object('success',false,'code','EXAM_TOKEN_NOT_FOUND','message','Token tidak ditemukan atau sudah terhapus karena di luar jadwal Kepala Sekolah.');
  end if;

  -- The teacher's explicit closed state takes precedence over timestamp expiry.
  if coalesce(v_token.is_open, false) = false then
    return jsonb_build_object('success',false,'code','EXAM_TOKEN_CLOSED','message','Token sesi ujian telah ditutup oleh Guru.');
  end if;

  if v_token.valid_until is not null and now() > v_token.valid_until then
    return jsonb_build_object('success',false,'code','EXAM_TOKEN_EXPIRED','message','Masa aktif token sudah berakhir. Hubungi Guru untuk token sesi berikutnya.');
  end if;

  if exists (
    select 1
    from public.exam_token_usages u
    left join public.exam_tokens t on t.id=u.token_id
    where u.student_id=v_student.id
      and lower(trim(u.mapel))=lower(trim(p_mapel))
      and (
        u.token_id=v_token.id
        or (v_token.cycle_id is not null and t.cycle_id=v_token.cycle_id)
      )
  ) then
    return jsonb_build_object(
      'success',false,
      'already_used',true,
      'message',format('Anda sudah menggunakan token Tes Resmi mata uji %s pada siklus pemetaan ini.',p_mapel)
    );
  end if;

  if v_token.cycle_id is not null then
    select * into v_cycle from public.mapping_cycles where id=v_token.cycle_id;
    if found then
      if v_cycle.status<>'active' then
        return jsonb_build_object('success',false,'message','Periode siklus pemetaan untuk token ini sudah ditutup.');
      end if;
      if v_today<v_cycle.start_date or v_today>v_cycle.end_date then
        return jsonb_build_object('success',false,'message',format('Di luar periode siklus aktif (%s s.d. %s).',v_cycle.start_date,v_cycle.end_date));
      end if;
    end if;
  end if;

  if v_token.schedule_id is not null then
    select * into v_schedule
    from public.school_exam_schedules
    where id=v_token.schedule_id;

    if not found or coalesce(v_schedule.is_active,true)=false then
      return jsonb_build_object('success',false,'message','Jadwal ujian dari Kepala Sekolah tidak aktif atau tidak ditemukan.');
    end if;

    if v_schedule.exam_date is not null and v_today<>v_schedule.exam_date then
      return jsonb_build_object('success',false,'message',format('Token ini hanya berlaku sesuai jadwal Kepala Sekolah pada tanggal %s.',v_schedule.exam_date));
    end if;

    if v_schedule.start_time is not null and v_schedule.end_time is not null
       and (v_cur_time<v_schedule.start_time or v_cur_time>v_schedule.end_time) then
      return jsonb_build_object('success',false,'message',format('Di luar jam sesi ujian sekolah (%s – %s WIB).',left(v_schedule.start_time::text,5),left(v_schedule.end_time::text,5)));
    end if;

    if not exists (
      select 1
      from jsonb_array_elements_text(coalesce(v_schedule.mapel_list,'["Bahasa Indonesia","Matematika"]'::jsonb)) m
      where lower(trim(m))=lower(trim(p_mapel))
    ) then
      return jsonb_build_object('success',false,'message',format('Mata uji %s tidak dijadwalkan Kepala Sekolah pada sesi jadwal ini.',p_mapel));
    end if;
  end if;

  return jsonb_build_object(
    'success',true,
    'message',format('Token %s terverifikasi. Selamat mengerjakan 30 soal %s!',upper(trim(p_token_code)),p_mapel),
    'token_id',v_token.id,
    'schedule_id',v_token.schedule_id,
    'cycle_id',v_token.cycle_id
  );
end;
$function$;

revoke all on function public.student_verify_exam_token(varchar,varchar,varchar) from public;
grant execute on function public.student_verify_exam_token(varchar,varchar,varchar) to anon,authenticated;
