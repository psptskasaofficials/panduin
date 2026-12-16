-- V1.2.1: cross-device exam resume and expiry auto-submit.
-- Apply only to the V1.2.1 Supabase project after Preview validation.

ALTER TABLE public.student_exam_monitoring_sessions
  ADD COLUMN IF NOT EXISTS submission_locked_at timestamptz;

ALTER TABLE public.student_exam_monitoring_sessions
  ADD COLUMN IF NOT EXISTS session_version integer NOT NULL DEFAULT 1
  CHECK (session_version > 0);

ALTER TABLE public.student_exam_monitoring_sessions
  ADD COLUMN IF NOT EXISTS submission_result jsonb;

CREATE OR REPLACE FUNCTION public.student_start_exam_monitoring_session_secure(
  p_nisn character varying,
  p_token_code character varying,
  p_mapel character varying,
  p_student_session_token text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  v_student_id uuid;
  v_existing record;
  v_session_token text;
  v_session_version integer;
  v_legacy_result jsonb;
BEGIN
  v_student_id := public.student_session_student_id(p_student_session_token);
  IF v_student_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id=v_student_id AND trim(s.nisn)=trim(p_nisn)
  ) THEN
    RETURN jsonb_build_object('success',false,'message','Sesi murid tidak valid atau tidak cocok.');
  END IF;

  -- Use the same per-student/per-subject lock order as completion so
  -- resume and submit cannot deadlock while competing for the session row.
  PERFORM pg_advisory_xact_lock(
    hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)),0)
  );

  -- Transfer the active exam to this device by rotating the one-time session token.
  SELECT ms.id, ms.token_id, ms.expires_at, ms.submission_locked_at,
         ms.session_version, ms.submission_result
  INTO v_existing
  FROM public.student_exam_monitoring_sessions ms
  JOIN public.exam_tokens t ON t.id=ms.token_id
  WHERE ms.student_id=v_student_id
    AND lower(trim(ms.mapel))=lower(trim(p_mapel))
    AND upper(trim(t.token_code))=upper(trim(p_token_code))
    AND ms.revoked_at IS NULL
  ORDER BY ms.created_at DESC
  LIMIT 1
  FOR UPDATE OF ms;

  IF FOUND THEN
    -- A timeout submission may be in progress. Do not rotate its token or
    -- allow a second device to take over until that transaction completes.
    IF v_existing.submission_locked_at IS NOT NULL OR v_existing.submission_result IS NOT NULL THEN
      RETURN jsonb_build_object('success',false,'code','EXAM_SUBMISSION_LOCKED','message','Jawaban sedang atau sudah dikumpulkan. Periksa hasil ujian; sesi tidak dapat dipindahkan.');
    END IF;

    IF v_existing.expires_at <= now() THEN
      RETURN jsonb_build_object('success',false,'code','EXAM_DEADLINE_REACHED','message','Waktu ujian telah habis. Sesi lama tidak dapat dimulai ulang; sistem perlu menyelesaikan pengumpulan.');
    END IF;

    v_session_token := encode(extensions.gen_random_bytes(32),'hex');
    UPDATE public.student_exam_monitoring_sessions
    SET token_hash=extensions.digest(convert_to(v_session_token,'UTF8'),'sha256'),
        session_version=coalesce(v_existing.session_version,1)+1
    WHERE id=v_existing.id
    RETURNING session_version INTO v_session_version;

    RETURN jsonb_build_object(
      'success',true,
      'token_id',v_existing.token_id,
      'exam_session_token',v_session_token,
      'session_expires_at',v_existing.expires_at,
      'session_version',v_session_version,
      'resumed',true
    );
  END IF;

  v_legacy_result := public.student_start_exam_monitoring_session_legacy(p_nisn,p_token_code,p_mapel);
  RETURN coalesce(v_legacy_result,'{}'::jsonb) || jsonb_build_object('session_version',1);
END;
$function$;

CREATE OR REPLACE FUNCTION public.student_save_exam_progress_secure(p_nisn character varying, p_student_session_token text, p_exam_session_token text, p_answers jsonb, p_ragu_flags jsonb, p_current_index integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_student_id uuid; v_session_id uuid;
begin
  v_student_id := public.student_session_student_id(p_student_session_token);
  if v_student_id is null or not exists (
    select 1 from public.students s where s.id=v_student_id and trim(s.nisn)=trim(p_nisn)
  ) then return jsonb_build_object('success',false,'message','Sesi murid tidak valid.'); end if;
  if jsonb_typeof(p_answers)<>'object' or jsonb_typeof(p_ragu_flags)<>'object'
     or p_current_index not between 0 and 29 then
    return jsonb_build_object('success',false,'message','Format progres ujian tidak valid.');
  end if;
  select id into v_session_id from public.student_exam_monitoring_sessions
  where student_id=v_student_id
    and token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    and revoked_at is null and expires_at>now() and submission_locked_at is null
  order by created_at desc limit 1 for update;
  if v_session_id is null then return jsonb_build_object('success',false,'message','Sesi ujian tidak valid atau kedaluwarsa.'); end if;
  insert into public.student_exam_progress(session_id,answers,ragu_flags,current_index,updated_at)
  values(v_session_id,p_answers,p_ragu_flags,p_current_index,now())
  on conflict(session_id) do update set answers=excluded.answers,
    ragu_flags=excluded.ragu_flags,current_index=excluded.current_index,updated_at=now();
  return jsonb_build_object('success',true,'saved_at',now());
end;
$function$;


CREATE OR REPLACE FUNCTION public.student_complete_official_exam_secure(p_nisn character varying, p_mapel character varying, p_token_code character varying, p_final_level character varying, p_score_pct integer, p_answers_audit jsonb, p_exam_session_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  -- Acquire the subject lock before the session row, matching resume and
  -- automatic submission. This prevents lock-order inversion under concurrency.
  perform pg_advisory_xact_lock(hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)), 0));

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

  if v_session.submission_locked_at is not null then
    -- The session was locked by the server-side timeout RPC. Revalidate the exact
    -- token identity, but do not reject merely because its schedule clock expired.
    if not exists (
      select 1 from public.exam_tokens t
      where t.id=v_session.token_id
        and upper(trim(t.token_code))=upper(trim(p_token_code))
        and lower(trim(t.mapel_scope))=lower(trim(p_mapel))
    ) then
      return jsonb_build_object('success',false,'message','Identitas token sesi tidak cocok.');
    end if;
    v_token_check := jsonb_build_object('success',true,'token_id',v_session.token_id);
  else
    v_token_check := public.student_verify_exam_token(p_nisn,p_token_code,p_mapel);
    if coalesce((v_token_check->>'success')::boolean,false) is not true
       or nullif(v_token_check->>'token_id','')::uuid is distinct from v_session.token_id then
      return jsonb_build_object('success',false,'message',coalesce(v_token_check->>'message','Token ujian tidak lagi valid.'));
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
          v_is_correct := v_is_correct and (select count(*)::integer from jsonb_object_keys(v_user_answer))=jsonb_array_length(v_question.correct_answer);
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
$function$;



-- Version-aware progress RPCs make a transferred session explicit to the old device.
-- current_index is retained as the canonical stored last-question index.
CREATE OR REPLACE FUNCTION public.student_get_exam_progress_versioned_secure(
  p_nisn varchar,
  p_student_session_token text,
  p_exam_session_token text,
  p_mapel varchar,
  p_session_version integer
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
  v_progress jsonb;
BEGIN
  v_student_id := public.student_session_student_id(p_student_session_token);
  IF v_student_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.students s WHERE s.id=v_student_id AND trim(s.nisn)=trim(p_nisn)
  ) THEN
    RETURN jsonb_build_object('success',false,'code','STUDENT_SESSION_INVALID','message','Sesi login murid tidak valid.');
  END IF;

  SELECT * INTO v_session
  FROM public.student_exam_monitoring_sessions s
  WHERE s.student_id=v_student_id
    AND lower(trim(s.mapel))=lower(trim(p_mapel))
    AND s.revoked_at IS NULL
  ORDER BY s.created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success',false,'code','EXAM_SESSION_NOT_FOUND','message','Sesi ujian aktif tidak ditemukan.');
  END IF;

  IF v_session.token_hash IS DISTINCT FROM extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
     OR v_session.session_version IS DISTINCT FROM p_session_version THEN
    RETURN jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dipindahkan ke perangkat lain. Lanjutkan dari perangkat terbaru.');
  END IF;

  IF v_session.submission_result IS NOT NULL THEN
    RETURN jsonb_build_object('success',false,'code','EXAM_ALREADY_SUBMITTED','message','Ujian ini sudah dikumpulkan. Silakan periksa riwayat hasil ujian.');
  END IF;

  SELECT jsonb_build_object(
    'answers',p.answers,
    'ragu_flags',p.ragu_flags,
    'current_index',p.current_index,
    'last_question_index',p.current_index,
    'updated_at',p.updated_at
  )
  INTO v_progress
  FROM public.student_exam_progress p
  WHERE p.session_id=v_session.id;

  RETURN jsonb_build_object(
    'success',true,
    'progress',coalesce(v_progress,jsonb_build_object('answers','{}'::jsonb,'ragu_flags','{}'::jsonb,'current_index',0,'last_question_index',0)),
    'started_at',v_session.created_at,
    'expires_at',v_session.expires_at,
    'session_version',v_session.session_version,
    'deadline_reached',v_session.expires_at<=now()
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.student_save_exam_progress_versioned_secure(
  p_nisn varchar,
  p_student_session_token text,
  p_exam_session_token text,
  p_mapel varchar,
  p_session_version integer,
  p_answers jsonb,
  p_ragu_flags jsonb,
  p_current_index integer
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
BEGIN
  v_student_id := public.student_session_student_id(p_student_session_token);
  IF v_student_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.students s WHERE s.id=v_student_id AND trim(s.nisn)=trim(p_nisn)
  ) THEN
    RETURN jsonb_build_object('success',false,'code','STUDENT_SESSION_INVALID','message','Sesi login murid tidak valid.');
  END IF;

  SELECT * INTO v_session
  FROM public.student_exam_monitoring_sessions s
  WHERE s.student_id=v_student_id
    AND lower(trim(s.mapel))=lower(trim(p_mapel))
    AND s.revoked_at IS NULL
  ORDER BY s.created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success',false,'code','EXAM_SESSION_NOT_FOUND','message','Sesi ujian aktif tidak ditemukan.');
  END IF;

  IF v_session.token_hash IS DISTINCT FROM extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
     OR v_session.session_version IS DISTINCT FROM p_session_version THEN
    RETURN jsonb_build_object('success',false,'code','SESSION_MOVED','message','Sesi ujian telah dipindahkan ke perangkat lain. Jawaban pada perangkat ini dikunci.');
  END IF;

  IF v_session.submission_result IS NOT NULL OR v_session.submission_locked_at IS NOT NULL THEN
    RETURN jsonb_build_object('success',false,'code','EXAM_SUBMISSION_LOCKED','message','Jawaban telah dikunci untuk pengumpulan.');
  END IF;

  IF v_session.expires_at<=now() THEN
    RETURN jsonb_build_object('success',false,'code','EXAM_DEADLINE_REACHED','message','Waktu ujian telah habis. Jawaban baru tidak dapat disimpan.');
  END IF;

  IF jsonb_typeof(p_answers) IS DISTINCT FROM 'object'
     OR jsonb_typeof(p_ragu_flags) IS DISTINCT FROM 'object'
     OR p_current_index IS NULL
     OR p_current_index NOT BETWEEN 0 AND 29 THEN
    RETURN jsonb_build_object('success',false,'code','INVALID_PROGRESS','message','Format progres ujian tidak valid.');
  END IF;

  INSERT INTO public.student_exam_progress(session_id,answers,ragu_flags,current_index,updated_at)
  VALUES(v_session.id,p_answers,p_ragu_flags,p_current_index,now())
  ON CONFLICT(session_id) DO UPDATE SET
    answers=excluded.answers,
    ragu_flags=excluded.ragu_flags,
    current_index=excluded.current_index,
    updated_at=now();

  RETURN jsonb_build_object('success',true,'saved_at',now(),'session_version',v_session.session_version,'last_question_index',p_current_index);
END;
$function$;

REVOKE ALL ON FUNCTION public.student_get_exam_progress_versioned_secure(varchar,text,text,varchar,integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.student_save_exam_progress_versioned_secure(varchar,text,text,varchar,integer,jsonb,jsonb,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_get_exam_progress_versioned_secure(varchar,text,text,varchar,integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.student_save_exam_progress_versioned_secure(varchar,text,text,varchar,integer,jsonb,jsonb,integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.student_auto_complete_official_exam_secure(
  p_nisn character varying,
  p_mapel character varying,
  p_token_code character varying,
  p_student_session_token text,
  p_exam_session_token text,
  p_answers jsonb,
  p_ragu_flags jsonb,
  p_current_index integer,
  p_final_level character varying,
  p_score_pct integer,
  p_answers_audit jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  v_student_id uuid;
  v_session public.student_exam_monitoring_sessions%rowtype;
  v_result jsonb;
BEGIN
  v_student_id := public.student_session_student_id(p_student_session_token);
  IF v_student_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id=v_student_id AND trim(s.nisn)=trim(p_nisn)
  ) THEN
    RETURN jsonb_build_object('success',false,'message','Sesi murid tidak valid atau tidak cocok.');
  END IF;

  IF jsonb_typeof(p_answers) IS DISTINCT FROM 'object'
     OR jsonb_typeof(p_ragu_flags) IS DISTINCT FROM 'object'
     OR p_current_index IS NULL
     OR p_current_index NOT BETWEEN 0 AND 29
     OR jsonb_typeof(p_answers_audit) IS DISTINCT FROM 'array' THEN
    RETURN jsonb_build_object('success',false,'message','Data otomatisasi pengumpulan tidak lengkap.');
  END IF;

  IF jsonb_array_length(p_answers_audit) <> 30 THEN
    RETURN jsonb_build_object('success',false,'message','Data otomatisasi pengumpulan tidak lengkap.');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_answers_audit) item
    WHERE coalesce(p_answers -> (item.value->>'question_id'),'null'::jsonb)
      IS DISTINCT FROM coalesce(item.value->'user_answer','null'::jsonb)
  ) THEN
    RETURN jsonb_build_object('success',false,'message','Snapshot jawaban tidak konsisten.');
  END IF;

  -- Keep the same lock order as resume and manual completion.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)),0));

  SELECT * INTO v_session
  FROM public.student_exam_monitoring_sessions
  WHERE student_id=v_student_id
    AND lower(trim(mapel))=lower(trim(p_mapel))
    AND token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success',false,'message','Sesi ujian tidak ditemukan.');
  END IF;

  IF v_session.submission_result IS NOT NULL THEN
    RETURN v_session.submission_result;
  END IF;

  IF v_session.revoked_at IS NOT NULL OR v_session.submission_locked_at IS NOT NULL THEN
    RETURN jsonb_build_object('success',false,'message','Sesi ujian tidak aktif atau sudah dikunci.');
  END IF;

  IF v_session.expires_at > now()+interval '5 seconds' THEN
    RETURN jsonb_build_object('success',false,'message','Waktu ujian belum habis.');
  END IF;

  -- Lock first, then persist the final client snapshot. Ordinary autosaves are rejected
  -- once submission_locked_at is set. A short internal expiry extension lets the
  -- existing secure grader finish atomically without accepting further answer edits.
  UPDATE public.student_exam_monitoring_sessions
  SET submission_locked_at=now(), expires_at=now()+interval '2 minutes'
  WHERE id=v_session.id;

  INSERT INTO public.student_exam_progress(session_id,answers,ragu_flags,current_index,updated_at)
  VALUES(v_session.id,p_answers,p_ragu_flags,p_current_index,now())
  ON CONFLICT(session_id) DO UPDATE SET
    answers=excluded.answers,
    ragu_flags=excluded.ragu_flags,
    current_index=excluded.current_index,
    updated_at=now();

  v_result := public.student_complete_official_exam_secure(
    p_nisn,p_mapel,p_token_code,p_final_level,p_score_pct,p_answers_audit,p_exam_session_token
  );

  IF coalesce((v_result->>'success')::boolean,false) IS NOT TRUE THEN
    UPDATE public.student_exam_monitoring_sessions
    SET submission_locked_at=NULL, expires_at=v_session.expires_at
    WHERE id=v_session.id AND revoked_at IS NULL;
    RETURN v_result;
  END IF;

  v_result := v_result || jsonb_build_object('auto_submitted',true);
  UPDATE public.student_exam_monitoring_sessions
  SET submission_result=v_result
  WHERE id=v_session.id;
  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.student_auto_complete_official_exam_secure(
  character varying,character varying,character varying,text,text,jsonb,jsonb,integer,character varying,integer,jsonb
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_auto_complete_official_exam_secure(
  character varying,character varying,character varying,text,text,jsonb,jsonb,integer,character varying,integer,jsonb
) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.student_start_exam_monitoring_session_secure(character varying,character varying,character varying,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_start_exam_monitoring_session_secure(character varying,character varying,character varying,text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.student_save_exam_progress_secure(character varying,text,text,jsonb,jsonb,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_save_exam_progress_secure(character varying,text,text,jsonb,jsonb,integer) TO anon, authenticated;
