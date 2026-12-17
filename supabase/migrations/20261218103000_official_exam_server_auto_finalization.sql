-- Server-side finalization for expired official exams.
-- The question package is persisted by the secured question-delivery RPC so
-- the database can grade the last autosaved answers even if the browser is gone.

alter table public.student_exam_monitoring_sessions
  add column if not exists question_ids jsonb,
  add column if not exists finalization_status text not null default 'pending',
  add column if not exists finalization_source text,
  add column if not exists finalization_error text,
  add column if not exists finalized_at timestamptz;

do $constraint$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.student_exam_monitoring_sessions'::regclass
      and conname = 'student_exam_monitoring_sessions_finalization_status_check'
  ) then
    alter table public.student_exam_monitoring_sessions
      add constraint student_exam_monitoring_sessions_finalization_status_check
      check (finalization_status in ('pending','processing','completed','completed_auto','needs_review','retry'));
  end if;
end;
$constraint$;

create index if not exists idx_student_exam_sessions_auto_finalize
  on public.student_exam_monitoring_sessions (deadline_at)
  where revoked_at is null and finalization_status in ('pending','retry');

-- Persist the exact server-delivered 30-question package on the active session.
create or replace function public.student_get_official_exam_questions_secure(
  p_nisn varchar,
  p_mapel varchar,
  p_token_code varchar,
  p_student_session_token text,
  p_exam_session_token text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_expected_student_id uuid;
  v_session_id uuid;
  v_result jsonb;
  v_clean_questions jsonb;
  v_question_ids jsonb;
  v_question_count integer;
  v_unique_question_count integer;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  select id into v_expected_student_id
  from public.students
  where trim(nisn)=trim(p_nisn)
  limit 1;

  if v_student_id is null or v_expected_student_id is null or v_student_id<>v_expected_student_id then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau tidak cocok.');
  end if;

  select s.id into v_session_id
  from public.student_exam_monitoring_sessions s
  join public.exam_tokens t on t.id=s.token_id
  where s.student_id=v_student_id
    and lower(trim(s.mapel))=lower(trim(p_mapel))
    and upper(trim(t.token_code))=upper(trim(p_token_code))
    and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and s.revoked_at is null
    and s.expires_at>now()
  order by s.created_at desc
  limit 1
  for update of s;

  if v_session_id is null then
    return jsonb_build_object('success',false,'code','SESSION_INVALID','message','Sesi ujian tidak valid atau telah berakhir.');
  end if;

  v_result := public.student_get_official_exam_questions_legacy(p_nisn,p_mapel,p_token_code);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    return v_result;
  end if;

  select coalesce(
    jsonb_agg(q.value - 'correct_answer' - 'opsi_kunci_json' order by q.ordinality),
    '[]'::jsonb
  )
  into v_clean_questions
  from jsonb_array_elements(coalesce(v_result->'questions','[]'::jsonb))
    with ordinality q(value,ordinality);

  if jsonb_array_length(v_clean_questions)<>30 then
    return jsonb_build_object('success',false,'message','Paket ujian resmi belum memiliki 30 soal aktif yang valid. Hubungi Guru.');
  end if;

  select coalesce(
    jsonb_agg(to_jsonb(q.value->>'id') order by q.ordinality),
    '[]'::jsonb
  )
  into v_question_ids
  from jsonb_array_elements(v_clean_questions) with ordinality q(value,ordinality);

  select count(*),count(distinct q.value)
  into v_question_count,v_unique_question_count
  from jsonb_array_elements_text(v_question_ids) q(value)
  where q.value ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';

  if v_question_count<>30 or v_unique_question_count<>30 then
    return jsonb_build_object('success',false,'message','Paket ujian resmi tidak memiliki 30 ID soal unik yang valid.');
  end if;

  update public.student_exam_monitoring_sessions
  set question_ids=v_question_ids,
      finalization_status=case
        when finalization_status in ('completed','completed_auto') then finalization_status
        else 'pending'
      end
  where id=v_session_id
    and revoked_at is null
    and expires_at>now();

  if not found then
    return jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah berpindah atau berakhir. Muat ulang sesi terbaru.');
  end if;

  return v_result || jsonb_build_object('questions',v_clean_questions);
end;
$function$;

revoke all on function public.student_get_official_exam_questions_secure(varchar,varchar,varchar,text,text) from public;
grant execute on function public.student_get_official_exam_questions_secure(varchar,varchar,varchar,text,text) to anon, authenticated;

-- Finalize expired sessions from the last committed autosave. A temporary
-- internal session credential lets us reuse the existing server-side grader,
-- preserving its question validation, scoring, mastery analysis and replay guard.
create or replace function public.student_finalize_expired_official_exam_sessions()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_candidate record;
  v_session public.student_exam_monitoring_sessions%rowtype;
  v_answers jsonb;
  v_audit jsonb;
  v_question_count integer;
  v_unique_question_count integer;
  v_nisn text;
  v_token_code text;
  v_finalizer_token text;
  v_finalizer_session_id uuid;
  v_result jsonb;
  v_finalized integer := 0;
  v_needs_review integer := 0;
begin
  for v_candidate in
    select s.id
    from public.student_exam_monitoring_sessions s
    where coalesce(s.deadline_at,s.expires_at)<=now()-interval '120 seconds'
      and s.revoked_at is null
      and s.finalization_status in ('pending','retry')
    order by coalesce(s.deadline_at,s.expires_at)
    limit 100
  loop
    v_finalizer_session_id := null;
    begin
      select * into v_session
      from public.student_exam_monitoring_sessions s
      where s.id=v_candidate.id
        and coalesce(s.deadline_at,s.expires_at)<=now()-interval '120 seconds'
        and s.revoked_at is null
        and s.finalization_status in ('pending','retry')
      for update skip locked;

      if not found then
        continue;
      end if;

      update public.student_exam_monitoring_sessions
      set finalization_status='processing',
          finalization_error=null
      where id=v_session.id;

      if v_session.question_ids is null
         or jsonb_typeof(v_session.question_ids)<>'array'
         or jsonb_array_length(v_session.question_ids)<>30 then
        update public.student_exam_monitoring_sessions
        set finalization_status='needs_review',
            finalization_source='deadline_cron',
            finalization_error='Paket soal resmi tidak tersimpan lengkap pada sesi.',
            finalized_at=now(),
            revoked_at=coalesce(revoked_at,now())
        where id=v_session.id;
        v_needs_review := v_needs_review+1;
        continue;
      end if;

      select count(*),count(distinct q.value)
      into v_question_count,v_unique_question_count
      from jsonb_array_elements_text(v_session.question_ids) q(value)
      where q.value ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';

      if v_question_count<>30 or v_unique_question_count<>30 then
        update public.student_exam_monitoring_sessions
        set finalization_status='needs_review',
            finalization_source='deadline_cron',
            finalization_error='Daftar soal sesi tidak berisi 30 ID unik yang valid.',
            finalized_at=now(),
            revoked_at=coalesce(revoked_at,now())
        where id=v_session.id;
        v_needs_review := v_needs_review+1;
        continue;
      end if;

      select st.nisn,t.token_code
      into v_nisn,v_token_code
      from public.students st
      join public.exam_tokens t on t.id=v_session.token_id
      where st.id=v_session.student_id;

      if v_nisn is null or v_token_code is null then
        update public.student_exam_monitoring_sessions
        set finalization_status='needs_review',
            finalization_source='deadline_cron',
            finalization_error='Identitas murid atau token asal tidak dapat diverifikasi.',
            finalized_at=now(),
            revoked_at=coalesce(revoked_at,now())
        where id=v_session.id;
        v_needs_review := v_needs_review+1;
        continue;
      end if;

      select coalesce(p.answers,'{}'::jsonb)
      into v_answers
      from public.student_exam_progress p
      where p.session_id=v_session.id;
      v_answers := coalesce(v_answers,'{}'::jsonb);

      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'no',q.ordinality,
            'question_id',q.value,
            'user_answer',coalesce(v_answers->q.value,'null'::jsonb)
          )
          order by q.ordinality
        ),
        '[]'::jsonb
      )
      into v_audit
      from jsonb_array_elements_text(v_session.question_ids)
        with ordinality q(value,ordinality);

      v_finalizer_token := encode(extensions.gen_random_bytes(32),'hex');
      insert into public.student_exam_monitoring_sessions(
        student_id,token_id,mapel,token_hash,expires_at,started_at,deadline_at
      ) values (
        v_session.student_id,
        v_session.token_id,
        v_session.mapel,
        extensions.digest(convert_to(v_finalizer_token,'UTF8'),'sha256'),
        now()+interval '5 minutes',
        coalesce(v_session.started_at,v_session.created_at),
        coalesce(v_session.deadline_at,v_session.expires_at)
      )
      returning id into v_finalizer_session_id;

      v_result := public.student_complete_official_exam_secure_impl(
        v_nisn,
        v_session.mapel,
        v_token_code,
        'cakap',
        0,
        v_audit,
        v_finalizer_token
      );

      if coalesce((v_result->>'success')::boolean,false) is true then
        update public.student_exam_monitoring_sessions
        set finalization_status='completed_auto',
            finalization_source='deadline_cron',
            finalization_error=null,
            finalized_at=now(),
            revoked_at=coalesce(revoked_at,now())
        where id=v_session.id;

        update public.exam_token_usages
        set status='completed',
            completed_at=coalesce(completed_at,now())
        where token_id=v_session.token_id
          and student_id=v_session.student_id
          and lower(trim(mapel))=lower(trim(v_session.mapel));

        delete from public.student_exam_monitoring_sessions
        where id=v_finalizer_session_id;
        v_finalizer_session_id := null;
        v_finalized := v_finalized+1;
      else
        update public.student_exam_monitoring_sessions
        set finalization_status='needs_review',
            finalization_source='deadline_cron',
            finalization_error=left(coalesce(v_result->>'message','Finalisasi otomatis tidak berhasil.'),1000),
            finalized_at=now(),
            revoked_at=coalesce(revoked_at,now())
        where id=v_session.id;

        delete from public.student_exam_monitoring_sessions
        where id=v_finalizer_session_id;
        v_finalizer_session_id := null;
        v_needs_review := v_needs_review+1;
      end if;
    exception when others then
      if v_finalizer_session_id is not null then
        delete from public.student_exam_monitoring_sessions where id=v_finalizer_session_id;
      end if;
      update public.student_exam_monitoring_sessions
      set finalization_status='needs_review',
          finalization_source='deadline_cron',
          finalization_error=left(sqlerrm,1000),
          finalized_at=now(),
          revoked_at=coalesce(revoked_at,now())
      where id=v_candidate.id
        and revoked_at is null;
      v_needs_review := v_needs_review+1;
    end;
  end loop;

  return jsonb_build_object(
    'success',true,
    'finalized_automatically',v_finalized,
    'needs_review',v_needs_review
  );
end;
$function$;

revoke all on function public.student_finalize_expired_official_exam_sessions() from public,anon,authenticated;
grant execute on function public.student_finalize_expired_official_exam_sessions() to postgres;

-- A client submit racing the cron finalizer must receive the already-persisted
-- result instead of a stale-session error or a duplicate-submit rejection.
create or replace function public.student_complete_official_exam_secure(
  p_nisn varchar,
  p_mapel varchar,
  p_token_code varchar,
  p_final_level varchar,
  p_score_pct integer,
  p_answers_audit jsonb,
  p_exam_session_token text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
  v_result jsonb;
  v_existing record;
begin
  select id into v_student_id
  from public.students
  where trim(nisn)=trim(p_nisn)
  limit 1;

  if v_student_id is null then
    return jsonb_build_object('success',false,'code','STUDENT_NOT_FOUND','message','Data murid tidak ditemukan.');
  end if;

  select * into v_session
  from public.student_exam_monitoring_sessions s
  join public.exam_tokens t on t.id=s.token_id
  where s.student_id=v_student_id
    and lower(trim(s.mapel))=lower(trim(p_mapel))
    and upper(trim(t.token_code))=upper(trim(p_token_code))
    and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
  order by s.created_at desc
  limit 1;

  if found and v_session.revoked_at is not null then
    select a.score_percentage,a.determined_level,a.answers_audit,a.cognitive_analysis
    into v_existing
    from public.assessment_sessions a
    where a.student_id=v_student_id
      and lower(trim(a.mapel))=lower(trim(p_mapel))
      and upper(trim(coalesce(a.token_code,'')))=upper(trim(p_token_code))
    order by a.completed_at desc
    limit 1;

    if found then
      return jsonb_build_object(
        'success',true,
        'message','Hasil ujian telah tersimpan.',
        'determined_level',v_existing.determined_level::text,
        'score_percentage',coalesce(v_existing.score_percentage,0),
        'verified_answers',coalesce(v_existing.answers_audit,'[]'::jsonb),
        'cognitive_analysis',coalesce(v_existing.cognitive_analysis,'{}'::jsonb),
        'already_finalized',true
      );
    end if;

    return jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dibuka di tab/perangkat lain. Tab ini tidak dapat mengumpulkan jawaban. Lanjutkan dari tab terbaru.');
  end if;

  v_result := public.student_complete_official_exam_secure_impl(
    p_nisn,p_mapel,p_token_code,p_final_level,p_score_pct,p_answers_audit,p_exam_session_token
  );

  if coalesce((v_result->>'success')::boolean,false) is true then
    return v_result;
  end if;

  -- The cron may have finalized while this browser request waited on the
  -- session row lock. Re-read the canonical result after the implementation returns.
  select a.score_percentage,a.determined_level,a.answers_audit,a.cognitive_analysis
  into v_existing
  from public.assessment_sessions a
  where a.student_id=v_student_id
    and lower(trim(a.mapel))=lower(trim(p_mapel))
    and upper(trim(coalesce(a.token_code,'')))=upper(trim(p_token_code))
  order by a.completed_at desc
  limit 1;

  if found then
    return jsonb_build_object(
      'success',true,
      'message','Hasil ujian telah tersimpan.',
      'determined_level',v_existing.determined_level::text,
      'score_percentage',coalesce(v_existing.score_percentage,0),
      'verified_answers',coalesce(v_existing.answers_audit,'[]'::jsonb),
      'cognitive_analysis',coalesce(v_existing.cognitive_analysis,'{}'::jsonb),
      'already_finalized',true
    );
  end if;

  return v_result;
end;
$function$;

revoke all on function public.student_complete_official_exam_secure(varchar,varchar,varchar,varchar,integer,jsonb,text) from public;
grant execute on function public.student_complete_official_exam_secure(varchar,varchar,varchar,varchar,integer,jsonb,text) to anon,authenticated;

-- Return a distinct staff-facing status for auto-completed and exceptional sessions.
do $rename_recovery$
begin
  if to_regprocedure('public.teacher_search_exam_recovery_secure_base(text,text,integer)') is null
     and to_regprocedure('public.teacher_search_exam_recovery_secure(text,text,integer)') is not null then
    alter function public.teacher_search_exam_recovery_secure(text,text,integer)
      rename to teacher_search_exam_recovery_secure_base;
  end if;
  if to_regprocedure('public.staff_search_exam_recovery_secure_base(text,text,uuid,uuid,integer)') is null
     and to_regprocedure('public.staff_search_exam_recovery_secure(text,text,uuid,uuid,integer)') is not null then
    alter function public.staff_search_exam_recovery_secure(text,text,uuid,uuid,integer)
      rename to staff_search_exam_recovery_secure_base;
  end if;
end;
$rename_recovery$;

revoke all on function public.teacher_search_exam_recovery_secure_base(text,text,integer) from public,anon,authenticated;
revoke all on function public.staff_search_exam_recovery_secure_base(text,text,uuid,uuid,integer) from public,anon,authenticated;

create or replace function public.teacher_search_exam_recovery_secure(
  p_session_token text,
  p_query text,
  p_limit integer default 20
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
  v_rows jsonb;
begin
  v_result := public.teacher_search_exam_recovery_secure_base(p_session_token,p_query,p_limit);
  if coalesce((v_result->>'success')::boolean,false) is not true then
    return v_result;
  end if;

  select coalesce(jsonb_agg(
    case
      when s.finalization_status in ('completed_auto','needs_review') then
        r.value || jsonb_build_object(
          'work_status',s.finalization_status,
          'finalization_status',s.finalization_status,
          'finalization_message',case
            when s.finalization_status='completed_auto' then 'Selesai otomatis karena waktu habis.'
            else 'Hasil belum dapat difinalisasi otomatis. Perlu pemeriksaan petugas.'
          end
        )
      else r.value
    end
    order by r.ordinality
  ),'[]'::jsonb)
  into v_rows
  from jsonb_array_elements(coalesce(v_result->'results','[]'::jsonb))
    with ordinality r(value,ordinality)
  left join public.student_exam_monitoring_sessions s
    on s.id=nullif(r.value->>'session_id','')::uuid;

  return jsonb_set(v_result,'{results}',v_rows,true);
end;
$function$;

create or replace function public.staff_search_exam_recovery_secure(
  p_session_token text,
  p_query text,
  p_supervisor_id uuid default null,
  p_school_id uuid default null,
  p_limit integer default 30
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
  v_rows jsonb;
begin
  v_result := public.staff_search_exam_recovery_secure_base(
    p_session_token,p_query,p_supervisor_id,p_school_id,p_limit
  );
  if coalesce((v_result->>'success')::boolean,false) is not true then
    return v_result;
  end if;

  select coalesce(jsonb_agg(
    case
      when s.finalization_status in ('completed_auto','needs_review') then
        r.value || jsonb_build_object(
          'work_status',s.finalization_status,
          'finalization_status',s.finalization_status,
          'finalization_message',case
            when s.finalization_status='completed_auto' then 'Selesai otomatis karena waktu habis.'
            else 'Hasil belum dapat difinalisasi otomatis. Perlu pemeriksaan petugas.'
          end
        )
      else r.value
    end
    order by r.ordinality
  ),'[]'::jsonb)
  into v_rows
  from jsonb_array_elements(coalesce(v_result->'results','[]'::jsonb))
    with ordinality r(value,ordinality)
  left join public.student_exam_monitoring_sessions s
    on s.id=nullif(r.value->>'session_id','')::uuid;

  return jsonb_set(v_result,'{results}',v_rows,true);
end;
$function$;

revoke all on function public.teacher_search_exam_recovery_secure(text,text,integer) from public;
grant execute on function public.teacher_search_exam_recovery_secure(text,text,integer) to anon,authenticated;
revoke all on function public.staff_search_exam_recovery_secure(text,text,uuid,uuid,integer) from public;
grant execute on function public.staff_search_exam_recovery_secure(text,text,uuid,uuid,integer) to anon,authenticated;

-- pg_cron is bundled with Supabase but is not present in a stock PostgreSQL
-- test container. Install and schedule it when the target database provides it.
do $cron$
begin
  if exists (
    select 1 from pg_available_extensions where name='pg_cron'
  ) then
    execute 'create extension if not exists pg_cron with schema pg_catalog';
    execute 'grant usage on schema cron to postgres';
    execute 'grant all privileges on all tables in schema cron to postgres';
    execute $schedule$
      select cron.schedule(
        'pandu-tka-auto-finalize-expired-exams',
        '* * * * *',
        'select public.student_finalize_expired_official_exam_sessions();'
      )
    $schedule$;
  else
    raise notice 'pg_cron is unavailable; the finalization RPC is installed but no automatic schedule was registered.';
  end if;
end;
$cron$;
