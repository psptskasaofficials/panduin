begin;

alter table public.students
  add column if not exists must_change_password boolean not null default true;

update public.students
set must_change_password = case
  when student_password ~ '^\$2[aby]\$'
    then extensions.crypt(trim(nisn),student_password)=student_password
  else coalesce(nullif(trim(student_password),''),trim(nisn))=trim(nisn)
end;

create table if not exists public.student_login_attempts (
  nisn_hash bytea primary key,
  attempt_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.student_login_attempts enable row level security;
alter table public.student_login_attempts force row level security;
revoke all on public.student_login_attempts from public,anon,authenticated;

create or replace function public.student_login_and_profile(
  p_nisn character varying,
  p_password character varying
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
  v_student_id uuid;
  v_token text;
  v_expires timestamptz := now()+interval '12 hours';
  v_key bytea;
  v_attempts public.student_login_attempts%rowtype;
  v_count integer;
  v_must_change boolean;
begin
  if coalesce(trim(p_nisn),'')='' or coalesce(trim(p_password),'')='' then
    return jsonb_build_object('success',false,'message','NISN atau password murid tidak sesuai.');
  end if;

  v_key := extensions.digest(convert_to(lower(trim(p_nisn)),'UTF8'),'sha256');
  insert into public.student_login_attempts(nisn_hash,attempt_count,window_started_at)
  values(v_key,0,now()) on conflict(nisn_hash) do nothing;

  select * into v_attempts
  from public.student_login_attempts where nisn_hash=v_key for update;

  if v_attempts.locked_until is not null and v_attempts.locked_until>now() then
    return jsonb_build_object('success',false,'message','Login sementara dibatasi. Coba kembali beberapa menit lagi.');
  end if;

  v_result := public.student_login_and_profile_legacy(p_nisn,p_password);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    v_count := case when v_attempts.window_started_at<now()-interval '15 minutes'
      then 1 else v_attempts.attempt_count+1 end;
    update public.student_login_attempts
    set attempt_count=v_count,
        window_started_at=case when v_attempts.window_started_at<now()-interval '15 minutes' then now() else v_attempts.window_started_at end,
        locked_until=case when v_count>=5 then now()+interval '15 minutes' else null end,
        updated_at=now()
    where nisn_hash=v_key;
    return v_result;
  end if;

  update public.student_login_attempts
  set attempt_count=0,window_started_at=now(),locked_until=null,updated_at=now()
  where nisn_hash=v_key;

  select id,must_change_password into v_student_id,v_must_change
  from public.students where trim(nisn)=trim(p_nisn) limit 1;

  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak dapat dibuat.');
  end if;

  v_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into public.student_auth_sessions(student_id,token_hash,expires_at)
  values(v_student_id,extensions.digest(convert_to(v_token,'UTF8'),'sha256'),v_expires);

  return v_result || jsonb_build_object(
    'student',(v_result->'student')-'student_password',
    'student_session_token',v_token,
    'student_session_expires_at',v_expires,
    'must_change_password',coalesce(v_must_change,false)
  );
end;
$function$;

create or replace function public.student_get_profile_secure(p_student_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_student public.students%rowtype;
  v_school public.schools%rowtype;
  v_sessions jsonb := '[]'::jsonb;
  v_drill_summary jsonb := '{}'::jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select * into v_student from public.students where id=v_student_id;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  select * into v_school from public.schools where id=v_student.school_id;
  if not found or coalesce(v_school.is_active,true)=false then
    return jsonb_build_object('success',false,'message','Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',a.id,'mapel',a.mapel,'token_code',a.token_code,'schedule_id',t.schedule_id,
    'determined_level',coalesce(a.determined_level::text,a.diagnosed_level::text,'level_0'),
    'score_percentage',coalesce(a.score_percentage,0),
    'answers_detail',coalesce(a.answers_audit,'[]'::jsonb),
    'cognitive_analysis',a.cognitive_analysis,'created_at',a.completed_at
  ) order by a.completed_at desc),'[]'::jsonb)
  into v_sessions
  from public.assessment_sessions a
  left join public.exam_tokens t on upper(trim(t.token_code))=upper(trim(coalesce(a.token_code,'')))
  where a.student_id=v_student.id;

  select jsonb_build_object(
    'total_attempts',count(*),
    'correct_attempts',count(*) filter(where is_correct=true),
    'total_stars',coalesce(sum(stars_earned),0)
  ) into v_drill_summary
  from public.student_drill_logs where student_id=v_student.id;

  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,
    'student',to_jsonb(v_student)-'student_password',
    'school',to_jsonb(v_school),
    'sessions',v_sessions,
    'drill_summary',v_drill_summary,
    'must_change_password',coalesce(v_student.must_change_password,false)
  );
end;
$function$;

create or replace function public.student_change_password_legacy(
  p_nisn character varying,
  p_old_password character varying,
  p_new_password character varying
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student public.students%rowtype;
  v_saved text;
  v_old text := trim(coalesce(p_old_password,''));
  v_new text := trim(coalesce(p_new_password,''));
begin
  select * into v_student
  from public.students where trim(nisn)=trim(p_nisn) limit 1 for update;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  v_saved := coalesce(nullif(trim(v_student.student_password),''),trim(v_student.nisn));
  if v_saved ~ '^\$2[aby]\$' then
    if extensions.crypt(v_old,v_saved) is distinct from v_saved then
      return jsonb_build_object('success',false,'message','Password lama tidak sesuai.');
    end if;
  elsif v_saved is distinct from v_old then
    return jsonb_build_object('success',false,'message','Password lama tidak sesuai.');
  end if;

  if length(v_new)<8 then
    return jsonb_build_object('success',false,'message','Password baru minimal 8 karakter.');
  end if;

  update public.students
  set student_password=extensions.crypt(v_new,extensions.gen_salt('bf',12)),
      must_change_password=false
  where id=v_student.id;

  return jsonb_build_object('success',true,'message','Password murid berhasil diperbarui.');
end;
$function$;

commit;
