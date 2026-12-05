begin;

create table if not exists public.parent_auth_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  token_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '12 hours'),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);
alter table public.parent_auth_sessions enable row level security;
alter table public.parent_auth_sessions force row level security;
revoke all on public.parent_auth_sessions from public,anon,authenticated;

create table if not exists public.parent_login_attempts (
  nisn_hash bytea primary key,
  attempt_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.parent_login_attempts enable row level security;
alter table public.parent_login_attempts force row level security;
revoke all on public.parent_login_attempts from public,anon,authenticated;

create or replace function public.parent_session_student_id(p_session_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_student_id uuid;
begin
  if coalesce(p_session_token,'')='' then return null; end if;
  select s.student_id into v_student_id
  from public.parent_auth_sessions s
  where s.token_hash=extensions.digest(convert_to(p_session_token,'UTF8'),'sha256')
    and s.revoked_at is null and s.expires_at>now()
  limit 1;
  return v_student_id;
end;
$$;
revoke all on function public.parent_session_student_id(text) from public,anon,authenticated;

create or replace function public.parent_get_dashboard_secure(p_parent_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_student jsonb;
  v_milestones jsonb := '[]'::jsonb;
  v_checkins jsonb := '[]'::jsonb;
  v_sessions jsonb := '[]'::jsonb;
begin
  v_student_id := public.parent_session_student_id(p_parent_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi wali tidak valid atau telah berakhir.');
  end if;

  select jsonb_build_object(
    'id',s.id,'nisn',s.nisn,'nama_siswa',s.nama_siswa,'kelas',s.kelas,
    'active_level_bindo',coalesce(s.active_level_bindo,'level_0'::public.cognitive_level_enum),
    'active_level_mtk',coalesce(s.active_level_mtk,'level_0'::public.cognitive_level_enum),
    'active_level_bing',coalesce(s.active_level_bing,'level_0'::public.cognitive_level_enum),
    'streak_count',s.streak_count,'badges_json',s.badges_json,
    'nama_sekolah',sc.nama_sekolah,'jenjang',sc.jenjang
  ) into v_student
  from public.students s
  left join public.schools sc on sc.id=s.school_id
  where s.id=v_student_id;

  if v_student is null then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  select coalesce(jsonb_agg(row_to_json(m) order by m.updated_at desc),'[]'::jsonb)
    into v_milestones
  from public.learning_milestones m where m.student_id=v_student_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',c.id,'checkin_date',c.checkin_date,'completed_activity',c.completed_activity,
    'parent_note',c.parent_note,'teacher_reply',c.teacher_reply,'replied_at',c.replied_at,
    'created_at',c.created_at,'sender_role',coalesce(c.sender_role,'parent'),
    'teacher_nama',coalesce(tc.nama_lengkap,'')
  ) order by coalesce(c.created_at,c.checkin_date::timestamptz) desc),'[]'::jsonb)
    into v_checkins
  from public.parent_checkins c
  left join public.staff_accounts tc on tc.id=c.teacher_id
  where c.student_id=v_student_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',a.id,'mapel',a.mapel,'token_code',a.token_code,
    'cycle_id',coalesce(a.cycle_id,t.cycle_id),
    'determined_level',coalesce(a.determined_level::text,a.diagnosed_level::text,'level_0'),
    'score_percentage',coalesce(a.score_percentage,0),
    'answers_detail',coalesce(a.answers_audit,'[]'::jsonb),
    'cognitive_analysis',a.cognitive_analysis,'created_at',a.completed_at
  ) order by a.completed_at desc),'[]'::jsonb)
    into v_sessions
  from public.assessment_sessions a
  left join public.exam_tokens t on upper(trim(t.token_code))=upper(trim(coalesce(a.token_code,'')))
  where a.student_id=v_student_id;

  update public.parent_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_parent_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,'student',v_student,'milestones',v_milestones,'checkins',v_checkins,
    'sessions',v_sessions,'parent_session_token',p_parent_session_token
  );
end;
$$;

create or replace function public.parent_login_with_code_secure(
  p_nisn character varying,
  p_access_code character varying
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key bytea;
  v_attempts public.parent_login_attempts%rowtype;
  v_count integer;
  v_student_id uuid;
  v_token text;
  v_result jsonb;
begin
  if coalesce(trim(p_nisn),'')='' or coalesce(trim(p_access_code),'')='' then
    return jsonb_build_object('success',false,'message','NISN atau Kode Akses Wali tidak sesuai.');
  end if;

  v_key := extensions.digest(convert_to(lower(trim(p_nisn)),'UTF8'),'sha256');
  insert into public.parent_login_attempts(nisn_hash,attempt_count,window_started_at)
  values(v_key,0,now()) on conflict(nisn_hash) do nothing;

  select * into v_attempts
  from public.parent_login_attempts where nisn_hash=v_key for update;

  if v_attempts.locked_until is not null and v_attempts.locked_until>now() then
    return jsonb_build_object('success',false,'message','Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  end if;

  select s.id into v_student_id
  from public.students s
  join public.schools sc on sc.id=s.school_id
  where trim(s.nisn)=trim(p_nisn)
    and upper(trim(s.parent_access_code))=upper(trim(p_access_code))
    and coalesce(sc.is_active,true)=true
  limit 1;

  if v_student_id is null then
    v_count := case when v_attempts.window_started_at<now()-interval '15 minutes'
      then 1 else v_attempts.attempt_count+1 end;
    update public.parent_login_attempts
    set attempt_count=v_count,
        window_started_at=case when v_attempts.window_started_at<now()-interval '15 minutes' then now() else v_attempts.window_started_at end,
        locked_until=case when v_count>=5 then now()+interval '15 minutes' else null end,
        updated_at=now()
    where nisn_hash=v_key;
    return jsonb_build_object('success',false,'message','NISN atau Kode Akses Wali tidak sesuai.');
  end if;

  update public.parent_login_attempts
  set attempt_count=0,window_started_at=now(),locked_until=null,updated_at=now()
  where nisn_hash=v_key;

  v_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into public.parent_auth_sessions(student_id,token_hash,expires_at)
  values(v_student_id,extensions.digest(convert_to(v_token,'UTF8'),'sha256'),now()+interval '12 hours');

  v_result := public.parent_get_dashboard_secure(v_token);
  return v_result;
end;
$$;

create or replace function public.parent_submit_checkin_secure(
  p_parent_session_token text,
  p_milestone_id uuid,
  p_completed_activity character varying,
  p_parent_note text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_student record;
begin
  v_student_id := public.parent_session_student_id(p_parent_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi wali tidak valid atau telah berakhir.');
  end if;

  select nisn,parent_access_code into v_student
  from public.students where id=v_student_id;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  return public.parent_submit_checkin(
    v_student.nisn,v_student.parent_access_code,p_milestone_id,
    p_completed_activity,p_parent_note
  );
end;
$$;

create or replace function public.parent_revoke_session(p_parent_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.parent_auth_sessions
  set revoked_at=now()
  where token_hash=extensions.digest(convert_to(coalesce(p_parent_session_token,''),'UTF8'),'sha256')
    and revoked_at is null;
  return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.parent_get_dashboard(character varying,character varying) from public,anon,authenticated;
revoke all on function public.parent_login_with_code(character varying) from public,anon,authenticated;
revoke all on function public.parent_submit_checkin(character varying,character varying,uuid,character varying,text) from public,anon,authenticated;

revoke all on function public.parent_get_dashboard_secure(text) from public;
revoke all on function public.parent_login_with_code_secure(character varying,character varying) from public;
revoke all on function public.parent_submit_checkin_secure(text,uuid,character varying,text) from public;
revoke all on function public.parent_revoke_session(text) from public;

grant execute on function public.parent_get_dashboard_secure(text) to anon,authenticated;
grant execute on function public.parent_login_with_code_secure(character varying,character varying) to anon,authenticated;
grant execute on function public.parent_submit_checkin_secure(text,uuid,character varying,text) to anon,authenticated;
grant execute on function public.parent_revoke_session(text) to anon,authenticated;

commit;
