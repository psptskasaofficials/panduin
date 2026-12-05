begin;

create table if not exists public.independent_practice_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  schedule_id uuid not null references public.independent_practice_schedules(id) on delete cascade,
  token_hash bytea not null unique,
  question_ids uuid[] not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '3 hours'),
  completed_at timestamptz
);
alter table public.independent_practice_sessions enable row level security;
alter table public.independent_practice_sessions force row level security;
revoke all on public.independent_practice_sessions from public, anon, authenticated;

create or replace function public.student_get_practice_schedules_secure(p_student_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_school_id uuid;
  v_school record;
  v_schedules jsonb := '[]'::jsonb;
  v_attempts jsonb := '[]'::jsonb;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select sc.* into v_school
  from public.students st
  join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id;
  if not found then
    return jsonb_build_object('success',false,'message','Sekolah atau akun murid tidak aktif.');
  end if;
  if coalesce(v_school.is_active,true)=false then
    return jsonb_build_object('success',false,'message','Sekolah atau akun murid tidak aktif.');
  end if;

  v_school_id := v_school.id;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc),'[]'::jsonb)
    into v_schedules
  from public.independent_practice_schedules s
  where s.school_id=v_school_id and s.is_active=true
    and current_date between s.start_date and s.end_date;

  select coalesce(jsonb_agg(to_jsonb(a) order by a.completed_at desc),'[]'::jsonb)
    into v_attempts
  from (
    select distinct on (schedule_id)
      id,schedule_id,student_nisn,student_name,mapel,total_questions,
      correct_count,score_percentage,completed_at
    from public.independent_practice_attempts
    where school_id=v_school_id and student_id=v_student_id
    order by schedule_id,completed_at desc
  ) a;

  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,
    'school',jsonb_build_object('id',v_school.id,'npsn',v_school.npsn,
      'nama_sekolah',v_school.nama_sekolah,'jenjang',coalesce(v_school.jenjang,'SD')),
    'schedules',v_schedules,'my_attempts',v_attempts
  );
end;
$$;

create or replace function public.student_start_practice_questions_secure(
  p_student_session_token text,
  p_schedule_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_school_id uuid;
  v_school_jenjang text;
  v_sched record;
  v_items jsonb := '[]'::jsonb;
  v_question_ids uuid[] := array[]::uuid[];
  v_session_token text := encode(extensions.gen_random_bytes(32),'hex');
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;
  select st.school_id,coalesce(sc.jenjang,'SD')
    into v_school_id,v_school_jenjang
  from public.students st join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id and coalesce(sc.is_active,true)=true;
  if v_school_id is null then
    return jsonb_build_object('success',false,'message','Sekolah atau akun murid tidak aktif.');
  end if;

  select * into v_sched
  from public.independent_practice_schedules s
  where s.id=p_schedule_id and s.school_id=v_school_id
    and s.is_active=true and current_date between s.start_date and s.end_date
  limit 1;
  if not found then
    return jsonb_build_object('success',false,'message','Jadwal latihan tidak aktif atau bukan milik sekolah Anda.');
  end if;

  with curator_pool as (
    select d.id,d.mapel,d.jenjang,d.elemen,d.sub_elemen,d.target_level as level_code,
      d.question_type::text as question_type,d.competency_indicator,d.stimulus_type,
      d.stimulus_data as stimulus_content,d.question_text,d.options_json,d.correct_answer,
      d.hint_text,d.explanation_text,d.linked_group_id,d.linked_order,0 as source_priority
    from public.curator_question_drafts d
    where d.school_id=v_school_id and d.is_active=true and d.is_in_practice_bank=true
      and lower(trim(d.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(d.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
  ),
  official_pool as (
    select q.id,q.mapel,coalesce(q.jenjang,'SEMUA') as jenjang,q.elemen,q.sub_elemen,
      coalesce(q.level_code,'level_0') as level_code,q.question_type::text as question_type,
      q.competency_indicator,coalesce(q.stimulus_type::text,'none') as stimulus_type,
      coalesce(q.stimulus_content,q.stimulus_data,q.stimulus_payload) as stimulus_content,
      coalesce(q.question_text,q.pertanyaan,'') as question_text,
      coalesce(q.options_json,q.opsi_kunci_json->'opsi','[]'::jsonb) as options_json,
      coalesce(q.correct_answer,q.opsi_kunci_json->'kunci','0'::jsonb) as correct_answer,
      coalesce(q.hint_text,q.petunjuk_visual) as hint_text,q.explanation_text,
      q.linked_group_id,coalesce(q.linked_order,1) as linked_order,1 as source_priority
    from public.question_bank q
    where coalesce(q.is_active,true)=true
      and v_sched.question_source in ('mixed','bank_kurasi')
      and lower(trim(q.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
  ),
  combined as (
    select * from curator_pool
    union all
    select * from official_pool where v_sched.question_source<>'curator_school'
  ),
  grouped as (
    select c.*,coalesce(c.linked_group_id::text,'solo:'||c.id::text) as grp_key,
      first_value(c.source_priority) over (
        partition by coalesce(c.linked_group_id::text,'solo:'||c.id::text)
        order by c.linked_order asc
      ) as grp_priority
    from combined c
  ),
  picked as (
    select * from grouped
    order by grp_priority,md5(grp_key||v_sched.id::text),linked_order
    limit greatest(1,least(coalesce(v_sched.question_count,10),50))
  )
  select
    coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'mapel',p.mapel,'jenjang',p.jenjang,'elemen',p.elemen,
      'sub_elemen',p.sub_elemen,'level_code',p.level_code,'question_type',p.question_type,
      'competency_indicator',p.competency_indicator,'stimulus_type',p.stimulus_type,
      'stimulus_content',p.stimulus_content,'question_text',p.question_text,
      'options_json',p.options_json,'hint_text',p.hint_text,
      'explanation_text',p.explanation_text,'linked_group_id',p.linked_group_id,
      'linked_order',p.linked_order
    ) order by p.grp_priority,md5(p.grp_key||v_sched.id::text),p.linked_order),'[]'::jsonb),
    coalesce(array_agg(p.id order by p.grp_priority,md5(p.grp_key||v_sched.id::text),p.linked_order),array[]::uuid[])
  into v_items,v_question_ids
  from picked p;

  if cardinality(v_question_ids)=0 then
    return jsonb_build_object('success',false,'message','Belum ada soal latihan aktif untuk jadwal ini.');
  end if;

  insert into public.independent_practice_sessions(
    student_id,schedule_id,token_hash,question_ids,expires_at
  ) values (
    v_student_id,v_sched.id,
    extensions.digest(convert_to(v_session_token,'UTF8'),'sha256'),
    v_question_ids,now()+interval '3 hours'
  );

  update public.student_auth_sessions
  set last_seen_at=now()
  where token_hash=extensions.digest(convert_to(p_student_session_token,'UTF8'),'sha256')
    and revoked_at is null;

  return jsonb_build_object(
    'success',true,'schedule',to_jsonb(v_sched),'questions',v_items,
    'practice_session_token',v_session_token
  );
end;
$$;

create or replace function public.student_submit_practice_attempt_secure(
  p_student_session_token text,
  p_practice_session_token text,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
  v_student record;
  v_sched record;
  v_session public.independent_practice_sessions%rowtype;
  v_item jsonb;
  v_question record;
  v_expected jsonb;
  v_actual jsonb;
  v_expected_int integer[];
  v_actual_int integer[];
  v_is_correct boolean;
  v_correct integer := 0;
  v_total integer;
  v_score integer;
  v_answers_summary jsonb := '[]'::jsonb;
  v_attempt_id uuid;
  v_answer jsonb;
  v_i integer;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Sesi murid tidak valid atau telah berakhir.');
  end if;

  select st.id,st.school_id,st.nisn,st.nama_siswa,coalesce(sc.jenjang,'SD') as jenjang
    into v_student
  from public.students st join public.schools sc on sc.id=st.school_id
  where st.id=v_student_id and coalesce(sc.is_active,true)=true;
  if not found then
    return jsonb_build_object('success',false,'message','Data murid atau sekolah tidak aktif.');
  end if;

  select * into v_session
  from public.independent_practice_sessions s
  where s.student_id=v_student_id
    and s.token_hash=extensions.digest(convert_to(coalesce(p_practice_session_token,''),'UTF8'),'sha256')
    and s.completed_at is null and s.expires_at>now()
  for update;
  if not found then
    return jsonb_build_object('success',false,'message','Sesi latihan tidak valid, kedaluwarsa, atau sudah dikirim.');
  end if;

  select * into v_sched
  from public.independent_practice_schedules s
  where s.id=v_session.schedule_id and s.school_id=v_student.school_id
    and s.is_active=true and current_date between s.start_date and s.end_date;
  if not found then
    return jsonb_build_object('success',false,'message','Jadwal latihan sudah tidak aktif.');
  end if;

  v_total := cardinality(v_session.question_ids);
  if jsonb_typeof(p_answers) is distinct from 'array' then
    return jsonb_build_object('success',false,'message','Format jawaban tidak valid.');
  end if;
  if jsonb_array_length(p_answers)<>v_total then
    return jsonb_build_object('success',false,'message','Jawaban belum lengkap atau tidak sesuai paket soal.');
  end if;
  if (select count(distinct x.value->>'question_id') from jsonb_array_elements(p_answers) x)<>v_total
     or exists(select 1 from jsonb_array_elements(p_answers) x
       where coalesce(x.value->>'question_id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
    return jsonb_build_object('success',false,'message','Daftar jawaban mengandung ID kosong atau duplikat.');
  end if;

  for v_item in select value from jsonb_array_elements(p_answers)
  loop
    begin
      if not ((v_item->>'question_id')::uuid = any(v_session.question_ids)) then
        return jsonb_build_object('success',false,'message','Ada soal yang tidak termasuk paket latihan sesi ini.');
      end if;
    exception when invalid_text_representation then
      return jsonb_build_object('success',false,'message','ID soal pada jawaban tidak valid.');
    end;

    select d.id,d.question_type::text as question_type,d.correct_answer,d.target_level as level_code
      into v_question
    from public.curator_question_drafts d
    where d.id=(v_item->>'question_id')::uuid and d.school_id=v_student.school_id
      and d.is_active=true and d.is_in_practice_bank=true
      and lower(trim(d.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(d.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
    limit 1;

    if not found and v_sched.question_source in ('mixed','bank_kurasi') then
      select q.id,q.question_type::text as question_type,
        coalesce(q.correct_answer,q.opsi_kunci_json->'kunci','0'::jsonb) as correct_answer,
        coalesce(q.level_code,'level_0') as level_code
      into v_question
      from public.question_bank q
      where q.id=(v_item->>'question_id')::uuid and q.is_active=true
        and lower(trim(q.mapel))=lower(trim(v_sched.mapel))
        and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
      limit 1;
    end if;
    if not found then
      return jsonb_build_object('success',false,'message','Butir soal tidak lagi valid untuk paket latihan ini.');
    end if;

    v_answer := v_item->'user_answer';
    v_expected := v_question.correct_answer;
    v_is_correct := false;

    if v_question.question_type='pg_tunggal' then
      v_is_correct := jsonb_typeof(v_answer)='number' and v_answer=v_expected;
    elsif v_question.question_type='pgk_mcma' then
      if jsonb_typeof(v_answer)='array' and jsonb_typeof(v_expected)='array'
        and not exists(select 1 from jsonb_array_elements(v_answer) e where jsonb_typeof(e.value)<>'number')
        and not exists(select 1 from jsonb_array_elements(v_expected) e where jsonb_typeof(e.value)<>'number') then
        select coalesce(array_agg(x::integer order by x::integer),array[]::integer[])
          into v_actual_int from jsonb_array_elements_text(v_answer) e(x);
        select coalesce(array_agg(x::integer order by x::integer),array[]::integer[])
          into v_expected_int from jsonb_array_elements_text(v_question.correct_answer) e(x);
        v_is_correct := v_actual_int=v_expected_int and cardinality(v_actual_int)>0;
      end if;
    elsif v_question.question_type='pgk_kategori' then
      if jsonb_typeof(v_expected)='array' and jsonb_typeof(v_answer) in ('array','object')
        and jsonb_array_length(v_expected)>0 then
        v_is_correct := true;
        for v_i in 0..jsonb_array_length(v_expected)-1 loop
          if jsonb_typeof(v_answer)='array' then
            v_actual := v_answer->v_i;
          else
            v_actual := v_answer->v_i::text;
          end if;
          if v_actual is distinct from v_expected->v_i then
            v_is_correct := false;
            exit;
          end if;
        end loop;
        if jsonb_typeof(v_answer)='array' then
          v_is_correct := v_is_correct and jsonb_array_length(v_answer)=jsonb_array_length(v_expected);
        else
          v_is_correct := v_is_correct and jsonb_object_length(v_answer)=jsonb_array_length(v_expected);
        end if;
      end if;
    end if;

    if v_is_correct then v_correct:=v_correct+1; end if;
    v_answers_summary := v_answers_summary || jsonb_build_array(jsonb_build_object(
      'no',jsonb_array_length(v_answers_summary)+1,
      'question_id',v_question.id,'level_code',coalesce(v_question.level_code,'level_0'),
      'user_answer',v_answer,'is_correct',v_is_correct
    ));
  end loop;

  v_score := round((v_correct::numeric/greatest(v_total,1))*100);
  select id into v_attempt_id
  from public.independent_practice_attempts
  where schedule_id=v_sched.id and school_id=v_student.school_id
    and student_id=v_student_id
  order by completed_at desc limit 1;

  if v_attempt_id is null then
    insert into public.independent_practice_attempts(
      schedule_id,school_id,student_id,student_nisn,student_name,mapel,
      total_questions,correct_count,score_percentage,answers_summary_json
    ) values (
      v_sched.id,v_student.school_id,v_student_id,v_student.nisn,v_student.nama_siswa,
      v_sched.mapel,v_total,v_correct,v_score,v_answers_summary
    ) returning id into v_attempt_id;
  else
    update public.independent_practice_attempts
    set student_nisn=v_student.nisn,student_name=v_student.nama_siswa,
      mapel=v_sched.mapel,total_questions=v_total,correct_count=v_correct,
      score_percentage=v_score,answers_summary_json=v_answers_summary,completed_at=now()
    where id=v_attempt_id;
  end if;

  update public.independent_practice_sessions set completed_at=now()
  where id=v_session.id;

  return jsonb_build_object(
    'success',true,'attempt_id',v_attempt_id,'correct_count',v_correct,
    'total_questions',v_total,'score_percentage',v_score,
    'message','Hasil latihan mandiri berhasil dihitung dan dicatat oleh server.'
  );
end;
$$;

revoke all on function public.student_get_practice_schedules(varchar,varchar) from public,anon,authenticated;
revoke all on function public.student_start_practice_questions(varchar,uuid) from public,anon,authenticated;
revoke all on function public.student_submit_practice_attempt(varchar,uuid,varchar,varchar,varchar,integer,integer,integer,jsonb) from public,anon,authenticated;

revoke all on function public.student_get_practice_schedules_secure(text) from public;
revoke all on function public.student_start_practice_questions_secure(text,uuid) from public;
revoke all on function public.student_submit_practice_attempt_secure(text,text,jsonb) from public;

grant execute on function public.student_get_practice_schedules_secure(text) to anon,authenticated;
grant execute on function public.student_start_practice_questions_secure(text,uuid) to anon,authenticated;
grant execute on function public.student_submit_practice_attempt_secure(text,text,jsonb) to anon,authenticated;

commit;
) then
    return jsonb_build_object('success',false,'message','Daftar jawaban mengandung ID kosong atau duplikat.');
  end if;

  for v_item in select value from jsonb_array_elements(p_answers)
  loop
    begin
      if not ((v_item->>'question_id')::uuid = any(v_session.question_ids)) then
        return jsonb_build_object('success',false,'message','Ada soal yang tidak termasuk paket latihan sesi ini.');
      end if;
    exception when invalid_text_representation then
      return jsonb_build_object('success',false,'message','ID soal pada jawaban tidak valid.');
    end;

    select d.id,d.question_type::text as question_type,d.correct_answer,d.target_level as level_code
      into v_question
    from public.curator_question_drafts d
    where d.id=(v_item->>'question_id')::uuid and d.school_id=v_student.school_id
      and d.is_active=true and d.is_in_practice_bank=true
      and lower(trim(d.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(d.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
    limit 1;

    if not found and v_sched.question_source in ('mixed','bank_kurasi') then
      select q.id,q.question_type::text as question_type,
        coalesce(q.correct_answer,q.opsi_kunci_json->'kunci','0'::jsonb) as correct_answer,
        coalesce(q.level_code,'level_0') as level_code
      into v_question
      from public.question_bank q
      where q.id=(v_item->>'question_id')::uuid and q.is_active=true
        and lower(trim(q.mapel))=lower(trim(v_sched.mapel))
        and upper(trim(coalesce(q.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
      limit 1;
    end if;
    if not found then
      return jsonb_build_object('success',false,'message','Butir soal tidak lagi valid untuk paket latihan ini.');
    end if;

    v_answer := v_item->'user_answer';
    v_expected := v_question.correct_answer;
    v_is_correct := false;

    if v_question.question_type='pg_tunggal' then
      v_is_correct := jsonb_typeof(v_answer)='number' and v_answer=v_expected;
    elsif v_question.question_type='pgk_mcma' then
      if jsonb_typeof(v_answer)='array' and jsonb_typeof(v_expected)='array'
        and not exists(select 1 from jsonb_array_elements(v_answer) e where jsonb_typeof(e.value)<>'number')
        and not exists(select 1 from jsonb_array_elements(v_expected) e where jsonb_typeof(e.value)<>'number') then
        select coalesce(array_agg(x::integer order by x::integer),array[]::integer[])
          into v_actual from jsonb_array_elements_text(v_answer) e(x);
        select coalesce(array_agg(x::integer order by x::integer),array[]::integer[])
          into v_expected from jsonb_array_elements_text(v_question.correct_answer) e(x);
        v_is_correct := v_actual=v_expected and cardinality(v_actual)>0;
      end if;
    elsif v_question.question_type='pgk_kategori' then
      if jsonb_typeof(v_expected)='array' and jsonb_typeof(v_answer) in ('array','object')
        and jsonb_array_length(v_expected)>0 then
        v_is_correct := true;
        for v_i in 0..jsonb_array_length(v_expected)-1 loop
          if jsonb_typeof(v_answer)='array' then
            v_actual := v_answer->v_i;
          else
            v_actual := v_answer->v_i::text;
          end if;
          if v_actual is distinct from v_expected->v_i then
            v_is_correct := false;
            exit;
          end if;
        end loop;
        if jsonb_typeof(v_answer)='array' then
          v_is_correct := v_is_correct and jsonb_array_length(v_answer)=jsonb_array_length(v_expected);
        else
          v_is_correct := v_is_correct and jsonb_object_length(v_answer)=jsonb_array_length(v_expected);
        end if;
      end if;
    end if;

    if v_is_correct then v_correct:=v_correct+1; end if;
    v_answers_summary := v_answers_summary || jsonb_build_array(jsonb_build_object(
      'no',jsonb_array_length(v_answers_summary)+1,
      'question_id',v_question.id,'level_code',coalesce(v_question.level_code,'level_0'),
      'user_answer',v_answer,'is_correct',v_is_correct
    ));
  end loop;

  v_score := round((v_correct::numeric/greatest(v_total,1))*100);
  select id into v_attempt_id
  from public.independent_practice_attempts
  where schedule_id=v_sched.id and school_id=v_student.school_id
    and student_id=v_student_id
  order by completed_at desc limit 1;

  if v_attempt_id is null then
    insert into public.independent_practice_attempts(
      schedule_id,school_id,student_id,student_nisn,student_name,mapel,
      total_questions,correct_count,score_percentage,answers_summary_json
    ) values (
      v_sched.id,v_student.school_id,v_student_id,v_student.nisn,v_student.nama_siswa,
      v_sched.mapel,v_total,v_correct,v_score,v_answers_summary
    ) returning id into v_attempt_id;
  else
    update public.independent_practice_attempts
    set student_nisn=v_student.nisn,student_name=v_student.nama_siswa,
      mapel=v_sched.mapel,total_questions=v_total,correct_count=v_correct,
      score_percentage=v_score,answers_summary_json=v_answers_summary,completed_at=now()
    where id=v_attempt_id;
  end if;

  update public.independent_practice_sessions set completed_at=now()
  where id=v_session.id;

  return jsonb_build_object(
    'success',true,'attempt_id',v_attempt_id,'correct_count',v_correct,
    'total_questions',v_total,'score_percentage',v_score,
    'message','Hasil latihan mandiri berhasil dihitung dan dicatat oleh server.'
  );
end;
$$;

revoke all on function public.student_get_practice_schedules(varchar,varchar) from public,anon,authenticated;
revoke all on function public.student_start_practice_questions(varchar,uuid) from public,anon,authenticated;
revoke all on function public.student_submit_practice_attempt(varchar,uuid,varchar,varchar,varchar,integer,integer,integer,jsonb) from public,anon,authenticated;

revoke all on function public.student_get_practice_schedules_secure(text) from public;
revoke all on function public.student_start_practice_questions_secure(text,uuid) from public;
revoke all on function public.student_submit_practice_attempt_secure(text,text,jsonb) from public;

grant execute on function public.student_get_practice_schedules_secure(text) to anon,authenticated;
grant execute on function public.student_start_practice_questions_secure(text,uuid) to anon,authenticated;
grant execute on function public.student_submit_practice_attempt_secure(text,text,jsonb) to anon,authenticated;

commit;
