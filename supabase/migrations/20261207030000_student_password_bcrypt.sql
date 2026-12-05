begin;

-- Convert the existing 96 plaintext credentials to bcrypt hashes. Students
-- retain their current password, including the NISN default where applicable.
update public.students
set student_password = extensions.crypt(
  coalesce(nullif(btrim(student_password),''),btrim(nisn)),
  extensions.gen_salt('bf',12)
)
where student_password is null
   or btrim(student_password)=''
   or btrim(student_password) !~ '^\$2[aby]\$';

create or replace function public.student_login_and_profile_legacy(
  p_nisn character varying,
  p_password character varying
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student public.students%rowtype;
  v_school record;
  v_sessions jsonb := '[]'::jsonb;
  v_drill_summary jsonb := '{}'::jsonb;
  v_candidate text := trim(coalesce(p_password,''));
  v_saved text;
begin
  select * into v_student
  from public.students
  where trim(nisn)=trim(p_nisn)
  limit 1
  for update;

  if not found then
    return jsonb_build_object('success',false,'message','NISN tidak terdaftar. Hubungi Guru kelas Anda.');
  end if;

  v_saved := coalesce(nullif(trim(v_student.student_password),''),trim(v_student.nisn));
  if v_saved ~ '^\$2[aby]\$' then
    if extensions.crypt(v_candidate,v_saved) is distinct from v_saved then
      return jsonb_build_object('success',false,'message','Password murid salah. Gunakan password yang telah Anda tetapkan.');
    end if;
  else
    if v_saved is distinct from v_candidate then
      return jsonb_build_object('success',false,'message','Password murid salah. Gunakan password yang telah Anda tetapkan.');
    end if;
    update public.students
    set student_password=extensions.crypt(v_candidate,extensions.gen_salt('bf',12))
    where id=v_student.id;
    v_student.student_password := (select student_password from public.students where id=v_student.id);
  end if;

  select id,nama_sekolah,npsn,jenjang,is_active into v_school
  from public.schools where id=v_student.school_id;

  if not found or coalesce(v_school.is_active,true)=false then
    return jsonb_build_object('success',false,'message','Akses sekolah ke Panduin TKA sedang dinonaktifkan oleh Admin.');
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id',a.id,'mapel',a.mapel,'token_code',a.token_code,
      'schedule_id',t.schedule_id,
      'determined_level',coalesce(a.determined_level::text,a.diagnosed_level::text,'level_0'),
      'score_percentage',coalesce(a.score_percentage,0),
      'answers_detail',coalesce(a.answers_audit,'[]'::jsonb),
      'cognitive_analysis',a.cognitive_analysis,'created_at',a.completed_at
    ) order by a.completed_at desc
  ),'[]'::jsonb)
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

  return jsonb_build_object(
    'success',true,
    'student',row_to_json(v_student),
    'school',case when v_school.id is not null then row_to_json(v_school) else null end,
    'sessions',v_sessions,
    'drill_summary',v_drill_summary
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
  from public.students
  where trim(nisn)=trim(p_nisn)
  limit 1
  for update;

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

  if length(v_new)<4 then
    return jsonb_build_object('success',false,'message','Password baru minimal 4 karakter.');
  end if;

  update public.students
  set student_password=extensions.crypt(v_new,extensions.gen_salt('bf',12))
  where id=v_student.id;

  return jsonb_build_object('success',true,'message','Password murid berhasil diperbarui.');
end;
$function$;

revoke all on function public.student_login_and_profile_legacy(character varying,character varying) from public,anon,authenticated;
revoke all on function public.student_change_password_legacy(character varying,character varying,character varying) from public,anon,authenticated;
grant execute on function public.student_login_and_profile_legacy(character varying,character varying) to postgres,service_role;
grant execute on function public.student_change_password_legacy(character varying,character varying,character varying) to postgres,service_role;

commit;
