begin;

create table if not exists public.staff_login_attempts (
  login_id_hash bytea primary key,
  attempt_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.staff_login_attempts enable row level security;
alter table public.staff_login_attempts force row level security;
revoke all on public.staff_login_attempts from public,anon,authenticated;

create or replace function public.staff_login_with_pin(
  p_login_id character varying,
  p_pin character varying
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_staff public.staff_accounts%rowtype;
  v_school jsonb := null;
  v_key bytea;
  v_attempts public.staff_login_attempts%rowtype;
  v_count integer;
  v_session_token text;
  v_expires_at timestamptz := now()+interval '12 hours';
begin
  if coalesce(trim(p_login_id),'')='' or coalesce(trim(p_pin),'')='' then
    return jsonb_build_object('success',false,'message','ID Login atau PIN tidak sesuai.');
  end if;

  v_key := extensions.digest(convert_to(lower(trim(p_login_id)),'UTF8'),'sha256');
  insert into public.staff_login_attempts(login_id_hash,attempt_count,window_started_at)
  values(v_key,0,now()) on conflict(login_id_hash) do nothing;

  select * into v_attempts
  from public.staff_login_attempts where login_id_hash=v_key for update;

  if v_attempts.locked_until is not null and v_attempts.locked_until>now() then
    return jsonb_build_object('success',false,'message','Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  end if;

  select * into v_staff
  from public.staff_accounts
  where trim(login_id)=trim(p_login_id)
    and trim(pin_code)=trim(p_pin)
    and is_active=true
  limit 1;

  if not found then
    v_count := case when v_attempts.window_started_at<now()-interval '15 minutes'
      then 1 else v_attempts.attempt_count+1 end;
    update public.staff_login_attempts
    set attempt_count=v_count,
        window_started_at=case when v_attempts.window_started_at<now()-interval '15 minutes' then now() else v_attempts.window_started_at end,
        locked_until=case when v_count>=5 then now()+interval '15 minutes' else null end,
        updated_at=now()
    where login_id_hash=v_key;
    return jsonb_build_object('success',false,'message','ID Login atau PIN tidak sesuai.');
  end if;

  if v_staff.school_id is not null then
    select jsonb_build_object(
      'id',sc.id,'npsn',sc.npsn,'nama_sekolah',sc.nama_sekolah,
      'jenjang',sc.jenjang,'kecamatan',sc.kecamatan,'kabupaten',sc.kabupaten,
      'nama_kepsek',sc.nama_kepsek,'supervisor_id',sc.supervisor_id,
      'is_active',sc.is_active,'curator_access_active',sc.curator_access_active
    ) into v_school
    from public.schools sc
    where sc.id=v_staff.school_id and coalesce(sc.is_active,true)=true;

    if v_school is null then
      return jsonb_build_object('success',false,'message','Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
    end if;
  end if;

  update public.staff_login_attempts
  set attempt_count=0,window_started_at=now(),locked_until=null,updated_at=now()
  where login_id_hash=v_key;

  delete from public.staff_monitoring_sessions
  where staff_id=v_staff.id and (expires_at<=now() or revoked_at is not null);

  v_session_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into public.staff_monitoring_sessions(staff_id,token_hash,expires_at)
  values(v_staff.id,extensions.digest(convert_to(v_session_token,'UTF8'),'sha256'),v_expires_at);

  return jsonb_build_object(
    'success',true,
    'staff',jsonb_build_object(
      'id',v_staff.id,'login_id',v_staff.login_id,'nama_lengkap',v_staff.nama_lengkap,
      'role',v_staff.role,'jabatan',v_staff.jabatan,'school_id',v_staff.school_id,
      'kelas_binaan',v_staff.kelas_binaan,'is_active',v_staff.is_active
    ),
    'school',v_school,'session_token',v_session_token,'session_expires_at',v_expires_at
  );
end;
$function$;

-- Retire caller-ID based or NPSN-only legacy endpoints not used by the app.
revoke all on function public.staff_get_scoped_report(uuid,uuid,uuid,uuid,uuid) from public,anon,authenticated;
revoke all on function public.staff_login(character varying,character varying) from public,anon,authenticated;
revoke all on function public.curator_login_by_npsn(character varying,character varying) from public,anon,authenticated;
revoke all on function public.curator_login_by_npsn(character varying,text,character varying) from public,anon,authenticated;
revoke all on function public.cleanup_out_of_schedule_exam_tokens(uuid) from public,anon,authenticated;
grant execute on function public.cleanup_out_of_schedule_exam_tokens(uuid) to service_role;
revoke all on function public.trg_cleanup_tokens_on_schedule_change() from public,anon,authenticated;

commit;
