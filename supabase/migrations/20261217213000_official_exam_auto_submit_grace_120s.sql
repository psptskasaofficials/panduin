-- Permit automatic finalization for 120 seconds after the existing server session deadline.
-- This does not extend answer editing/autosave, create new sessions, or alter scoring.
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
  v_existing_result record;
begin
  select id into v_student_id from public.students where trim(nisn)=trim(p_nisn) limit 1;
  if v_student_id is null then
    return jsonb_build_object('success',false,'message','Data murid tidak ditemukan.');
  end if;

  -- Replay-safe response: if the database committed but the browser lost the
  -- response, return the already finalized result instead of creating a duplicate.
  select a.answers_audit, a.score_percentage, a.determined_level, a.cognitive_analysis
  into v_existing_result
  from public.assessment_sessions a
  where a.student_id = v_student_id
    and lower(trim(a.mapel)) = lower(trim(p_mapel))
    and upper(trim(coalesce(a.token_code, ''))) = upper(trim(p_token_code))
    and exists (
      select 1
      from public.student_exam_monitoring_sessions replay_s
      join public.exam_tokens replay_t on replay_t.id = replay_s.token_id
      where replay_s.student_id = v_student_id
        and lower(trim(replay_s.mapel)) = lower(trim(p_mapel))
        and replay_s.token_hash = extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
        and upper(trim(replay_t.token_code)) = upper(trim(p_token_code))
    )
  order by a.completed_at desc
  limit 1;
  if found then
    return jsonb_build_object(
      'success', true,
      'message', 'Hasil ujian resmi sudah tersimpan.',
      'verified_answers', coalesce(v_existing_result.answers_audit, '[]'::jsonb),
      'score_percentage', coalesce(v_existing_result.score_percentage, 0),
      'determined_level', v_existing_result.determined_level::text,
      'cognitive_analysis', v_existing_result.cognitive_analysis
    );
  end if;

  select * into v_session
  from public.student_exam_monitoring_sessions s
  where s.student_id=v_student_id
    and lower(trim(s.mapel))=lower(trim(p_mapel))
    and s.token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and s.revoked_at is null
    and s.expires_at > now() - interval '120 seconds'
  for update;
  if not found then
    return jsonb_build_object('success',false,'message','Sesi ujian tidak valid, kedaluwarsa, atau sudah digunakan.');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)), 0));

  -- Existing sessions remain valid when staff closes the token. New sessions
  -- are still blocked by student_verify_exam_token / session-start validation.
  -- Completion is bound to the original student, mapel, token ID and token code.
  if not exists (
    select 1 from public.exam_tokens t
    where t.id = v_session.token_id
      and upper(trim(t.token_code)) = upper(trim(p_token_code))
      and lower(trim(t.mapel_scope)) = lower(trim(p_mapel))
      and (t.school_id is null or t.school_id = (select st.school_id from public.students st where st.id = v_student_id))
      and (t.schedule_id is null or exists (
        select 1 from public.school_exam_schedules sch
        where sch.id = t.schedule_id
          and lower(trim(p_mapel)) in (
            select lower(trim(mapels.mapel)) from jsonb_array_elements_text(
              coalesce(sch.mapel_list, '["Bahasa Indonesia","Matematika"]'::jsonb)
            ) AS mapels(mapel)
          )
      ))
  ) then
    return jsonb_build_object('success',false,'message','Sesi tidak cocok dengan token ujian asal.');
  end if;

  if v_session.expires_at > now() then
    -- Do not call the normal token verifier after expiry: it performs normal
    -- schedule cleanup and rejects expired tokens. Validate the existing session
    -- and its original token directly for this bounded 120-second finalization.
    if v_session.expires_at <= now() - interval '120 seconds'
       or not exists (
         select 1 from public.exam_tokens t
         where t.id = v_session.token_id
           and upper(trim(t.token_code)) = upper(trim(p_token_code))
           and lower(trim(t.mapel_scope)) = lower(trim(p_mapel))
           and (t.valid_until is null or t.valid_until > now() - interval '120 seconds')
           and (t.school_id is null or t.school_id = (select st.school_id from public.students st where st.id = v_student_id))
           and (t.cycle_id is null or exists (
             select 1 from public.mapping_cycles mc
             where mc.id = t.cycle_id and mc.status = 'active'
               and (now() at time zone 'Asia/Jakarta')::date between mc.start_date and mc.end_date
           ))
           and (t.schedule_id is null or exists (
             select 1 from public.school_exam_schedules sch
             where sch.id = t.schedule_id
               and coalesce(sch.is_active,true) = true
               and (sch.exam_date is null or sch.exam_date = (now() at time zone 'Asia/Jakarta')::date)
               and (sch.start_time is null or (now() at time zone 'Asia/Jakarta')::time >= sch.start_time)
               and (sch.end_time is null or (now() at time zone 'Asia/Jakarta')::time <= sch.end_time + interval '120 seconds')
               and lower(trim(p_mapel)) in (
                 select lower(trim(mapels.mapel)) from jsonb_array_elements_text(
                   coalesce(sch.mapel_list, '["Bahasa Indonesia","Matematika"]'::jsonb)
                 ) AS mapels(mapel)
               )
           ))
       ) then
      return jsonb_build_object('success',false,'message','Sesi finalisasi telah melewati toleransi 120 detik atau token/jadwal tidak lagi valid.');
    end if;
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

REVOKE ALL ON FUNCTION public.student_complete_official_exam_secure(character varying, character varying, character varying, character varying, integer, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_complete_official_exam_secure(character varying, character varying, character varying, character varying, integer, jsonb, text) TO anon, authenticated;
