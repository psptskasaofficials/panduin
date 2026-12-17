-- PANDU TKA: server-side exam-session takeover and distinct expired-token reason.
-- Revoke previous active session rows atomically before issuing a new exam credential.
-- Expired token status takes precedence only when the token's validity window has ended.

create or replace function public.student_verify_exam_token(
  p_nisn varchar,
  p_token_code varchar,
  p_mapel varchar
) returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
    v_student record;
    v_token record;
    v_schedule record;
    v_cycle record;
    v_today date := (now() at time zone 'Asia/Jakarta')::date;
    v_cur_time time := (now() at time zone 'Asia/Jakarta')::time;
begin
    select * into v_student
    from public.students
    where trim(nisn) = trim(p_nisn)
    limit 1;

    if not found then
        return jsonb_build_object('success', false, 'message', 'NISN murid tidak terdaftar.');
    end if;

    if v_student.school_id is not null and not exists (
        select 1 from public.schools sc
        where sc.id = v_student.school_id and coalesce(sc.is_active, true) = true
    ) then
        return jsonb_build_object('success', false, 'message', 'Sekolah sedang dinonaktifkan untuk akses Panduin TKA oleh Admin.');
    end if;

    if trim(coalesce(p_mapel, '')) not in ('Bahasa Indonesia', 'Matematika', 'Bahasa Inggris') then
        return jsonb_build_object('success', false, 'message', 'Pilih mata pelajaran spesifik (Bahasa Indonesia, Matematika, atau Bahasa Inggris).');
    end if;

    if v_student.school_id is not null then
        perform public.cleanup_out_of_schedule_exam_tokens(v_student.school_id);
    end if;

    select * into v_token
    from public.exam_tokens
    where upper(trim(token_code)) = upper(trim(p_token_code))
    limit 1;

    if not found then
        return jsonb_build_object('success', false, 'message', 'Token tidak ditemukan atau sudah terhapus karena di luar jadwal Kepala Sekolah.');
    end if;

    if v_token.school_id is not null and v_token.school_id <> v_student.school_id then
        return jsonb_build_object('success', false, 'message', 'Token ini bukan untuk satuan pendidikan Anda.');
    end if;

    -- The teacher's explicit closed state takes precedence over the timestamp.
    -- The Token Ujian page labels is_open=false as "Ditutup", even after valid_until.
    if coalesce(v_token.is_open, false) = false then
        return jsonb_build_object('success', false, 'code', 'EXAM_TOKEN_CLOSED', 'message', 'Token sesi ujian telah ditutup oleh Guru.');
    end if;

    if v_token.valid_until is not null and now() > v_token.valid_until then
        return jsonb_build_object('success', false, 'code', 'EXAM_TOKEN_EXPIRED', 'message', 'Masa aktif token sudah berakhir. Hubungi Guru untuk token sesi berikutnya.');
    end if;

    if v_token.cycle_id is not null then
        select * into v_cycle
        from public.mapping_cycles
        where id = v_token.cycle_id;

        if found then
            if v_cycle.status <> 'active' then
                return jsonb_build_object('success', false, 'message', 'Periode siklus pemetaan untuk token ini sudah ditutup.');
            end if;
            if v_today < v_cycle.start_date or v_today > v_cycle.end_date then
                return jsonb_build_object(
                    'success', false,
                    'message', format('Di luar periode siklus aktif (%s s.d. %s).', v_cycle.start_date, v_cycle.end_date)
                );
            end if;
        end if;
    end if;

    if v_token.schedule_id is not null then
        select * into v_schedule
        from public.school_exam_schedules
        where id = v_token.schedule_id;

        if not found or coalesce(v_schedule.is_active, true) = false then
            return jsonb_build_object('success', false, 'message', 'Jadwal ujian dari Kepala Sekolah tidak aktif atau tidak ditemukan.');
        end if;

        if v_schedule.exam_date is not null and v_today <> v_schedule.exam_date then
            return jsonb_build_object(
                'success', false,
                'message', format('Token ini hanya berlaku sesuai jadwal Kepala Sekolah pada tanggal %s.', v_schedule.exam_date)
            );
        end if;

        if v_schedule.start_time is not null and v_schedule.end_time is not null then
            if v_cur_time < v_schedule.start_time or v_cur_time > v_schedule.end_time then
                return jsonb_build_object(
                    'success', false,
                    'message', format('Di luar jam sesi ujian sekolah (%s – %s WIB).', left(v_schedule.start_time::text, 5), left(v_schedule.end_time::text, 5))
                );
            end if;
        end if;

        if not exists (
            select 1
            from jsonb_array_elements_text(coalesce(v_schedule.mapel_list, '["Bahasa Indonesia","Matematika"]'::jsonb)) m
            where lower(trim(m)) = lower(trim(p_mapel))
        ) then
            return jsonb_build_object(
                'success', false,
                'message', format('Mata uji %s tidak dijadwalkan Kepala Sekolah pada sesi jadwal ini.', p_mapel)
            );
        end if;
    end if;

    if lower(trim(coalesce(v_token.mapel_scope, ''))) <> lower(trim(p_mapel)) then
        return jsonb_build_object(
            'success', false,
            'message', format('Token ini khusus untuk mata uji %s (bukan %s).', coalesce(v_token.mapel_scope, '-'), p_mapel)
        );
    end if;

    if exists (
        select 1
        from public.assessment_sessions a
        left join public.exam_tokens t on upper(trim(t.token_code)) = upper(trim(coalesce(a.token_code, '')))
        where a.student_id = v_student.id
          and lower(trim(a.mapel)) = lower(trim(p_mapel))
          and coalesce(a.token_code, '') <> ''
          and (
              (v_token.cycle_id is not null and coalesce(a.cycle_id, t.cycle_id) = v_token.cycle_id)
              or upper(trim(a.token_code)) = upper(trim(p_token_code))
          )
    ) or exists (
        select 1
        from public.exam_token_usages u
        left join public.exam_tokens t on t.id = u.token_id
        where u.student_id = v_student.id
          and lower(trim(u.mapel)) = lower(trim(p_mapel))
          and (
              u.token_id = v_token.id
              or (v_token.cycle_id is not null and t.cycle_id = v_token.cycle_id)
          )
    ) then
        return jsonb_build_object(
            'success', false,
            'already_used', true,
            'message', format('Anda sudah menyelesaikan Tes Resmi mata uji %s pada siklus pemetaan aktif ini (maksimal 1 kali per mata uji per siklus).', p_mapel)
        );
    end if;

    return jsonb_build_object(
        'success', true,
        'message', format('Token %s terverifikasi. Selamat mengerjakan 30 soal %s!', upper(trim(p_token_code)), p_mapel),
        'token_id', v_token.id,
        'schedule_id', v_token.schedule_id,
        'cycle_id', v_token.cycle_id
    );
end;
$function$;

create or replace function public.student_start_exam_monitoring_session_legacy(
  p_nisn varchar,
  p_token_code varchar,
  p_mapel varchar
) returns jsonb
language plpgsql
security definer
set search_path = 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_verification jsonb;
  v_student_id uuid;
  v_token_id uuid;
  v_expires_at timestamptz;
  v_session_token text;
  v_new_session_id uuid;
begin
  v_verification := public.student_verify_exam_token(p_nisn, p_token_code, p_mapel);
  if coalesce((v_verification->>'success')::boolean, false) is not true then
    return v_verification;
  end if;

  select id into v_student_id
  from public.students
  where trim(nisn) = trim(p_nisn)
  limit 1;
  v_token_id := nullif(v_verification->>'token_id', '')::uuid;

  select least(coalesce(valid_until, now() + interval '3 hours'), now() + interval '3 hours')
  into v_expires_at
  from public.exam_tokens
  where id = v_token_id;

  -- UPDATE obtains row locks: any in-flight autosave commits first. Once this
  -- transaction commits, all older credentials fail the existing revoked_at check.
  update public.student_exam_monitoring_sessions
  set revoked_at = now()
  where student_id = v_student_id
    and token_id = v_token_id
    and lower(trim(mapel)) = lower(trim(p_mapel))
    and revoked_at is null;

  v_session_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.student_exam_monitoring_sessions(
    student_id, token_id, mapel, token_hash, expires_at
  ) values (
    v_student_id, v_token_id, p_mapel,
    extensions.digest(convert_to(v_session_token, 'UTF8'), 'sha256'),
    coalesce(v_expires_at, now() + interval '3 hours')
  )
  returning id into v_new_session_id;

  -- Copy the most recent saved progress, including from the session just revoked.
  insert into public.student_exam_progress(session_id, answers, ragu_flags, current_index, updated_at)
  select v_new_session_id, p.answers, p.ragu_flags, p.current_index, p.updated_at
  from public.student_exam_monitoring_sessions old_s
  join public.student_exam_progress p on p.session_id = old_s.id
  where old_s.student_id = v_student_id
    and old_s.token_id = v_token_id
    and lower(trim(old_s.mapel)) = lower(trim(p_mapel))
    and old_s.id <> v_new_session_id
  order by old_s.created_at desc
  limit 1
  on conflict (session_id) do nothing;

  return v_verification || jsonb_build_object(
    'exam_session_token', v_session_token,
    'session_expires_at', coalesce(v_expires_at, now() + interval '3 hours')
  );
end;
$function$;

create or replace function public.student_start_exam_monitoring_session_secure(
  p_nisn varchar,
  p_token_code varchar,
  p_mapel varchar,
  p_student_session_token text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_expected_student_id uuid;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success', false, 'code', 'STUDENT_SESSION_INVALID', 'message', 'Sesi login murid tidak valid atau telah berakhir.');
  end if;

  select id into v_expected_student_id
  from public.students
  where trim(nisn) = trim(p_nisn)
  limit 1;

  if v_expected_student_id is null or v_expected_student_id <> v_student_id then
    return jsonb_build_object('success', false, 'code', 'BINDING_MISMATCH', 'message', 'Identitas murid tidak sesuai dengan sesi masuk.');
  end if;

  -- Serialize concurrent attempts for this student/token/subject. The legacy
  -- routine revokes old exam sessions and creates the replacement atomically.
  perform pg_advisory_xact_lock(hashtextextended(
    v_student_id::text || ':' || lower(trim(p_mapel)) || ':' || upper(trim(p_token_code)), 0
  ));

  return public.student_start_exam_monitoring_session_legacy(p_nisn, p_token_code, p_mapel);
end;
$function$;
