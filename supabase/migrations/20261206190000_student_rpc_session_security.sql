-- Harden student-facing RPC identity and authoritative answer scoring.
-- Existing V1 behavior is retained behind server-only legacy functions.
begin;

create table if not exists public.student_auth_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  token_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_seen_at timestamptz
);
create index if not exists student_auth_sessions_student_active_idx
  on public.student_auth_sessions(student_id, expires_at desc)
  where revoked_at is null;
alter table public.student_auth_sessions enable row level security;
alter table public.student_auth_sessions force row level security;
revoke all on public.student_auth_sessions from public, anon, authenticated, service_role;

alter function public.student_login_and_profile(varchar,varchar) rename to student_login_and_profile_legacy;
alter function public.student_change_password(varchar,varchar,varchar) rename to student_change_password_legacy;
alter function public.student_get_drill_questions(varchar,varchar) rename to student_get_drill_questions_legacy;
alter function public.student_submit_drill_attempt(varchar,uuid,varchar,varchar,boolean) rename to student_submit_drill_attempt_legacy;
alter function public.student_start_exam_monitoring_session(varchar,varchar,varchar) rename to student_start_exam_monitoring_session_legacy;
alter function public.student_get_official_exam_questions(varchar,varchar,varchar) rename to student_get_official_exam_questions_legacy;
alter function public.student_complete_official_exam(varchar,varchar,varchar,varchar,integer,jsonb) rename to student_complete_official_exam_legacy;

revoke all on function public.student_login_and_profile_legacy(varchar,varchar) from public, anon, authenticated;
revoke all on function public.student_change_password_legacy(varchar,varchar,varchar) from public, anon, authenticated;
revoke all on function public.student_get_drill_questions_legacy(varchar,varchar) from public, anon, authenticated;
revoke all on function public.student_submit_drill_attempt_legacy(varchar,uuid,varchar,varchar,boolean) from public, anon, authenticated;
revoke all on function public.student_start_exam_monitoring_session_legacy(varchar,varchar,varchar) from public, anon, authenticated;
revoke all on function public.student_get_official_exam_questions_legacy(varchar,varchar,varchar) from public, anon, authenticated;
revoke all on function public.student_complete_official_exam_legacy(varchar,varchar,varchar,varchar,integer,jsonb) from public, anon, authenticated;

create or replace function public.student_session_student_id(p_session_token text)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select s.student_id
  from public.student_auth_sessions s
  where s.token_hash = extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256')
    and s.revoked_at is null
    and s.expires_at > now()
  limit 1
$$;
revoke all on function public.student_session_student_id(text) from public, anon, authenticated;

create or replace function public.student_revoke_session(p_student_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_revoked integer;
  v_student_id uuid;
begin
  select student_id into v_student_id
  from public.student_auth_sessions
  where token_hash=extensions.digest(convert_to(coalesce(p_student_session_token,''),'UTF8'),'sha256')
    and revoked_at is null;
  update public.student_auth_sessions
  set revoked_at=now()
  where token_hash=extensions.digest(convert_to(coalesce(p_student_session_token,''),'UTF8'),'sha256')
    and revoked_at is null;
  get diagnostics v_revoked = row_count;
  if v_student_id is not null then
    update public.student_exam_monitoring_sessions
    set revoked_at=now()
    where student_id=v_student_id and revoked_at is null;
  end if;
  return jsonb_build_object('success',v_revoked>0);
end;
$$;

create or replace function public.student_login_and_profile(p_nisn varchar, p_password varchar)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_student_id uuid;
  v_token text;
  v_expires timestamptz := now() + interval '12 hours';
begin
  v_result := public.student_login_and_profile_legacy(p_nisn, p_password);
  if coalesce((v_result->>'success')::boolean, false) is not true then
    return v_result;
  end if;

  select id into v_student_id
  from public.students
  where trim(nisn) = trim(p_nisn)
  limit 1;
  if v_student_id is null then
    return jsonb_build_object('success', false, 'message', 'Sesi murid tidak dapat dibuat.');
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.student_auth_sessions(student_id, token_hash, expires_at)
  values (
    v_student_id,
    extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'),
    v_expires
  );

  return v_result || jsonb_build_object(
    'student', (v_result->'student') - 'student_password',
    'student_session_token', v_token,
    'student_session_expires_at', v_expires
  );
end;
$$;

create or replace function public.student_get_profile_secure(p_student_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id',a.id,
      'mapel',a.mapel,
      'token_code',a.token_code,
      'schedule_id',t.schedule_id,
      'determined_level',coalesce(a.determined_level::text,a.diagnosed_level::text,'level_0'),
      'score_percentage',coalesce(a.score_percentage,0),
      'answers_detail',coalesce(a.answers_audit,'[]'::jsonb),
      'cognitive_analysis',a.cognitive_analysis,
      'created_at',a.completed_at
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

  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,
    'student',to_jsonb(v_student)-'student_password',
    'school',to_jsonb(v_school),
    'sessions',v_sessions,
    'drill_summary',v_drill_summary
  );
end;
$$;

create or replace function public.student_change_password(p_nisn varchar, p_old_password varchar, p_new_password varchar)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_student_id uuid;
begin
  v_result := public.student_change_password_legacy(p_nisn, p_old_password, p_new_password);
  if coalesce((v_result->>'success')::boolean, false) is true then
    select id into v_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
    update public.student_auth_sessions set revoked_at=now()
    where student_id=v_student_id and revoked_at is null;
    update public.student_exam_monitoring_sessions set revoked_at=now()
    where student_id=v_student_id and revoked_at is null;
  end if;
  return v_result;
end;
$$;

create or replace function public.student_get_drill_questions_secure(
  p_student_session_token text,
  p_mapel varchar
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_nisn varchar;
  v_result jsonb;
  v_clean_questions jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success', false, 'message', 'Sesi murid tidak valid atau telah berakhir.');
  end if;
  select nisn into v_nisn from public.students where id=v_student_id;
  v_result := public.student_get_drill_questions_legacy(v_nisn, p_mapel);
  if coalesce((v_result->>'success')::boolean, false) is not true then
    return v_result;
  end if;
  select coalesce(jsonb_agg(q.value - 'correct_answer' - 'opsi_kunci_json'), '[]'::jsonb)
  into v_clean_questions
  from jsonb_array_elements(coalesce(v_result->'questions','[]'::jsonb)) q(value);
  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;
  return v_result || jsonb_build_object('questions',v_clean_questions);
end;
$$;

create or replace function public.student_submit_drill_attempt_secure(
  p_student_session_token text,
  p_question_id uuid,
  p_mapel varchar,
  p_level_code varchar,
  p_user_answer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_school_jenjang varchar;
  v_question record;
  v_correct boolean := false;
  v_stars integer := 0;
  v_expected jsonb;
  v_actual jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select coalesce(sc.jenjang,'SD') into v_school_jenjang
  from public.students st left join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id;

  select q.id,q.mapel,q.jenjang,q.question_type,q.correct_answer,q.is_active,q.is_drill_available
  into v_question
  from public.question_bank q
  where q.id=p_question_id
    and lower(trim(q.mapel))=lower(trim(p_mapel))
    and q.is_active=true
    and coalesce(q.is_drill_available,true)=true
    and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_school_jenjang)))
  limit 1;

  if not found then
    return jsonb_build_object('success',false,'message','Soal tidak valid untuk sesi latihan ini.');
  end if;

  if v_question.question_type::text='pg_tunggal' then
    v_correct := jsonb_typeof(p_user_answer)='number' and p_user_answer=v_question.correct_answer;
  elsif v_question.question_type::text='pgk_mcma' then
    if jsonb_typeof(p_user_answer)='array' and jsonb_typeof(v_question.correct_answer)='array' then
      select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
      into v_expected from jsonb_array_elements_text(v_question.correct_answer) e(x);
      select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
      into v_actual from jsonb_array_elements_text(p_user_answer) e(x);
      v_correct := v_expected=v_actual and jsonb_array_length(v_expected)>0;
    end if;
  elsif v_question.question_type::text='pgk_kategori' then
    if jsonb_typeof(v_question.correct_answer)='array'
       and jsonb_typeof(p_user_answer) in ('array','object') then
      select coalesce(bool_and(
        case
          when jsonb_typeof(p_user_answer)='array'
            then coalesce((p_user_answer -> ((e.ordinality-1)::integer)) = e.value,false)
          else coalesce((p_user_answer ->> (e.ordinality-1)::text)::boolean = (e.value #>> '{}')::boolean,false)
        end
      ),false)
      into v_correct
      from jsonb_array_elements(v_question.correct_answer) with ordinality e(value,ordinality);
      if jsonb_typeof(p_user_answer)='array' then
        v_correct := v_correct and jsonb_array_length(p_user_answer)=jsonb_array_length(v_question.correct_answer);
      else
        v_correct := v_correct and jsonb_object_length(p_user_answer)=jsonb_array_length(v_question.correct_answer);
      end if;
    end if;
  end if;

  v_stars := case when v_correct then 2 else 0 end;
  insert into public.student_drill_logs(student_id,question_id,mapel,level_code,is_correct,stars_earned)
  values(v_student_id,p_question_id,p_mapel,p_level_code,v_correct,v_stars);

  return jsonb_build_object('success',true,'is_correct',v_correct,'stars_earned',v_stars);
end;
$$;

create or replace function public.student_start_exam_monitoring_session_secure(
  p_nisn varchar,
  p_token_code varchar,
  p_mapel varchar,
  p_student_session_token text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_expected_student_id uuid;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;
  select id into v_expected_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_expected_student_id is null or v_expected_student_id<>v_student_id then
    return jsonb_build_object('success',false,'message','Identitas murid tidak sesuai dengan sesi masuk.');
  end if;
  return public.student_start_exam_monitoring_session_legacy(p_nisn,p_token_code,p_mapel);
end;
$$;

create or replace function public.student_get_official_exam_questions_secure(
  p_nisn varchar,
  p_mapel varchar,
  p_token_code varchar,
  p_student_session_token text,
  p_exam_session_token text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_expected_student_id uuid;
  v_result jsonb;
  v_clean_questions jsonb;
  v_session_valid boolean;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  select id into v_expected_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_student_id is null or v_expected_student_id is null or v_student_id<>v_expected_student_id then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau tidak cocok.');
  end if;

  select exists(
    select 1
    from public.student_exam_monitoring_sessions s
    join public.exam_tokens t on t.id=s.token_id
    where s.student_id=v_student_id
      and lower(trim(s.mapel))=lower(trim(p_mapel))
      and upper(trim(t.token_code))=upper(trim(p_token_code))
      and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
      and s.revoked_at is null
      and s.expires_at>now()
  ) into v_session_valid;
  if not v_session_valid then
    return jsonb_build_object('success',false,'message','Sesi ujian tidak valid atau telah berakhir.');
  end if;

  v_result := public.student_get_official_exam_questions_legacy(p_nisn,p_mapel,p_token_code);
  if coalesce((v_result->>'success')::boolean,false) is not true then return v_result; end if;
  select coalesce(jsonb_agg(q.value - 'correct_answer' - 'opsi_kunci_json'),'[]'::jsonb)
  into v_clean_questions
  from jsonb_array_elements(coalesce(v_result->'questions','[]'::jsonb)) q(value);

  if jsonb_array_length(v_clean_questions)<>30 then
    return jsonb_build_object('success',false,'message','Paket ujian resmi belum memiliki 30 soal aktif yang valid. Hubungi Guru.');
  end if;
  return v_result || jsonb_build_object('questions',v_clean_questions);
end;
$$;

create or replace function public.student_complete_official_exam_secure(
  p_nisn varchar,
  p_mapel varchar,
  p_token_code varchar,
  p_final_level varchar,
  p_score_pct integer,
  p_answers_audit jsonb,
  p_exam_session_token text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
  v_token_check jsonb;
  v_item jsonb;
  v_user_answer jsonb;
  v_question record;
  v_verified_answers jsonb := '[]'::jsonb;
  v_is_correct boolean;
  v_expected jsonb;
  v_actual jsonb;
  v_total integer := 0;
  v_correct integer := 0;
  v_score integer := 0;
  v_counts bigint[];
  v_final_level varchar;
  v_result jsonb;
begin
  select id into v_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  select * into v_session
  from public.student_exam_monitoring_sessions s
  where s.student_id=v_student_id
    and lower(trim(s.mapel))=lower(trim(p_mapel))
    and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and s.revoked_at is null
    and s.expires_at>now()
  for update;
  if not found then
    return jsonb_build_object('success',false,'message','Sesi ujian tidak valid, kedaluwarsa, atau sudah digunakan.');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)), 0));

  v_token_check := public.student_verify_exam_token(p_nisn,p_token_code,p_mapel);
  if coalesce((v_token_check->>'success')::boolean,false) is not true
     or nullif(v_token_check->>'token_id','')::uuid is distinct from v_session.token_id then
    return jsonb_build_object('success',false,'message',coalesce(v_token_check->>'message','Token ujian tidak lagi valid.'));
  end if;

  if jsonb_typeof(p_answers_audit)<>'array' or jsonb_array_length(p_answers_audit)<>30 then
    return jsonb_build_object('success',false,'message','Audit jawaban tidak lengkap. Paket harus berisi tepat 30 butir.');
  end if;
  if (select count(distinct x.value->>'question_id') from jsonb_array_elements(p_answers_audit) x)<>30 then
    return jsonb_build_object('success',false,'message','Daftar soal ujian mengandung ID kosong atau duplikat.');
  end if;

  for v_item in select value from jsonb_array_elements(p_answers_audit)
  loop
    begin
      select q.id,q.mapel,q.jenjang,q.elemen,q.sub_elemen,q.level_code,q.question_type,
             q.competency_indicator,q.correct_answer,q.is_active,q.is_official_exam
      into v_question
      from public.question_bank q
      join public.students st on st.id=v_student_id
      left join public.schools sc on sc.id=st.school_id
      where q.id=(v_item->>'question_id')::uuid
        and q.is_active=true
        and coalesce(q.is_official_exam,true)=true
        and lower(trim(q.mapel))=lower(trim(p_mapel))
        and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(coalesce(sc.jenjang,'SD'))))
      limit 1;
    exception when invalid_text_representation then
      return jsonb_build_object('success',false,'message','ID soal pada audit tidak valid.');
    end;
    if not found then
      return jsonb_build_object('success',false,'message','Ada soal yang tidak termasuk bank soal resmi aktif untuk jenjang dan mata uji ini.');
    end if;

    v_user_answer := v_item->'user_answer';
    v_is_correct := false;
    if v_question.question_type::text='pg_tunggal' then
      v_is_correct := jsonb_typeof(v_user_answer)='number' and v_user_answer=v_question.correct_answer;
    elsif v_question.question_type::text='pgk_mcma' then
      if jsonb_typeof(v_user_answer)='array' and jsonb_typeof(v_question.correct_answer)='array' then
        select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
        into v_expected from jsonb_array_elements_text(v_question.correct_answer) e(x);
        select coalesce(jsonb_agg(to_jsonb(x::integer) order by x::integer),'[]'::jsonb)
        into v_actual from jsonb_array_elements_text(v_user_answer) e(x);
        v_is_correct := v_expected=v_actual and jsonb_array_length(v_expected)>0;
      end if;
    elsif v_question.question_type::text='pgk_kategori' then
      if jsonb_typeof(v_user_answer) in ('array','object') and jsonb_typeof(v_question.correct_answer)='array' then
        select coalesce(bool_and(
          case
            when jsonb_typeof(v_user_answer)='array' then (v_user_answer -> ((e.ordinality-1)::integer))=e.value
            else (v_user_answer ->> (e.ordinality-1)::text)::boolean=(e.value #>> '{}')::boolean
          end
        ),false)
        into v_is_correct
        from jsonb_array_elements(v_question.correct_answer) with ordinality e(value,ordinality);
        if jsonb_typeof(v_user_answer)='array' then
          v_is_correct := v_is_correct and jsonb_array_length(v_user_answer)=jsonb_array_length(v_question.correct_answer);
        else
          v_is_correct := v_is_correct and jsonb_object_length(v_user_answer)=jsonb_array_length(v_question.correct_answer);
        end if;
      end if;
    end if;

    v_total := v_total+1;
    if v_is_correct then v_correct:=v_correct+1; end if;
    v_verified_answers := v_verified_answers || jsonb_build_array(jsonb_build_object(
      'no',v_total,
      'question_id',v_question.id,
      'elemen',coalesce(v_question.elemen,'Umum'),
      'sub_elemen',coalesce(v_question.sub_elemen,''),
      'level_code',coalesce(v_question.level_code,'level_0'),
      'question_type',v_question.question_type::text,
      'competency',coalesce(v_question.competency_indicator,''),
      'user_answer',v_user_answer,
      'is_correct',v_is_correct
    ));
  end loop;

  v_score := round((v_correct::numeric/greatest(v_total,1))*100);

  select array[
    count(*) filter(where x.value->>'level_code'='intervensi'),
    count(*) filter(where x.value->>'level_code'='level_0'),
    count(*) filter(where x.value->>'level_code'='level_1_2'),
    count(*) filter(where x.value->>'level_code'='cakap'),
    count(*) filter(where x.value->>'level_code'='mahir'),
    count(*) filter(where x.value->>'level_code'='intervensi' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='level_0' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='level_1_2' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='cakap' and (x.value->>'is_correct')::boolean),
    count(*) filter(where x.value->>'level_code'='mahir' and (x.value->>'is_correct')::boolean)
  ] into v_counts from jsonb_array_elements(v_verified_answers) x;

  v_final_level := case
    when v_counts[1]>0 and v_counts[6]<ceil(v_counts[1]::numeric*0.5) then 'intervensi'
    when v_counts[2]>0 and v_counts[7]<ceil(v_counts[2]::numeric*0.5) then 'level_0'
    when v_counts[3]>0 and v_counts[8]<ceil(v_counts[3]::numeric*0.5) then 'level_1_2'
    when v_counts[4]>0 and v_counts[9]<ceil(v_counts[4]::numeric*0.5) then 'cakap'
    when v_counts[5]>0 and v_counts[10]>=ceil(v_counts[5]::numeric*0.5) and v_counts[10]>0 then 'mahir'
    else 'cakap'
  end;

  v_result := public.student_complete_official_exam_legacy(
    p_nisn,p_mapel,p_token_code,v_final_level,v_score,v_verified_answers
  );
  if coalesce((v_result->>'success')::boolean,false) is true then
    update public.student_exam_monitoring_sessions set revoked_at=now()
    where id=v_session.id;
    return v_result || jsonb_build_object(
      'verified_answers',v_verified_answers,
      'score_percentage',v_score,
      'determined_level',v_final_level
    );
  end if;
  return v_result;
end;
$$;

revoke all on function public.student_revoke_session(text) from public;
revoke all on function public.student_get_profile_secure(text) from public;
revoke all on function public.student_login_and_profile(varchar,varchar) from public;
revoke all on function public.student_change_password(varchar,varchar,varchar) from public;
revoke all on function public.student_get_drill_questions_secure(text,varchar) from public;
revoke all on function public.student_submit_drill_attempt_secure(text,uuid,varchar,varchar,jsonb) from public;
revoke all on function public.student_start_exam_monitoring_session_secure(varchar,varchar,varchar,text) from public;
revoke all on function public.student_get_official_exam_questions_secure(varchar,varchar,varchar,text,text) from public;
revoke all on function public.student_complete_official_exam_secure(varchar,varchar,varchar,varchar,integer,jsonb,text) from public;

grant execute on function public.student_revoke_session(text) to anon,authenticated;
grant execute on function public.student_get_profile_secure(text) to anon,authenticated;
grant execute on function public.student_login_and_profile(varchar,varchar) to anon,authenticated;
grant execute on function public.student_change_password(varchar,varchar,varchar) to anon,authenticated;
grant execute on function public.student_get_drill_questions_secure(text,varchar) to anon,authenticated;
grant execute on function public.student_submit_drill_attempt_secure(text,uuid,varchar,varchar,jsonb) to anon,authenticated;
grant execute on function public.student_start_exam_monitoring_session_secure(varchar,varchar,varchar,text) to anon,authenticated;
grant execute on function public.student_get_official_exam_questions_secure(varchar,varchar,varchar,text,text) to anon,authenticated;
grant execute on function public.student_complete_official_exam_secure(varchar,varchar,varchar,varchar,integer,jsonb,text) to anon,authenticated;

commit;
