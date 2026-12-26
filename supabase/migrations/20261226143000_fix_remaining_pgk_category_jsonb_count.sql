-- Replace unsupported jsonb_object_length calls in all remaining PGK Kategori submit paths.
-- PostgreSQL provides jsonb_object_keys; count its rows to validate object answer cardinality.
-- This covers official exam finalization and independent practice submissions.

CREATE OR REPLACE FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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
  v_existing record;
begin
  select id into v_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  -- Preserve idempotent browser retries when the cron finalizer has already
  -- completed this exam. Return only the persisted canonical assessment result.
  select s.* into v_session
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

  select * into v_session
  from public.student_exam_monitoring_sessions s
  where s.student_id=v_student_id
    and lower(trim(s.mapel))=lower(trim(p_mapel))
    and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and s.revoked_at is null
    and s.expires_at>now()
  for update;
  if not found then
    -- The cron may have committed between the first read and this row lock.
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
          v_is_correct := v_is_correct and (select count(*) from jsonb_object_keys(v_user_answer))=jsonb_array_length(v_question.correct_answer);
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

  -- A concurrent cron finalizer may have persisted the result while this
  -- request was waiting. Prefer that canonical result over a stale error.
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
$$;

CREATE OR REPLACE FUNCTION public.student_submit_practice_attempt_secure(p_student_session_token text, p_practice_session_token text, p_answers jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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
  if (select count(distinct x.value->>'question_id') from jsonb_array_elements(p_answers) x)<>v_total then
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
          v_is_correct := v_is_correct and (select count(*) from jsonb_object_keys(v_answer))=jsonb_array_length(v_expected);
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
