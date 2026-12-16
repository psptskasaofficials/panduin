-- V1.2.1: cross-device exam resume and expiry auto-submit.
-- Apply only to the V1.2.1 Supabase project after Preview validation.

ALTER TABLE public.student_exam_monitoring_sessions
  ADD COLUMN IF NOT EXISTS submission_locked_at timestamptz;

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
BEGIN
  v_student_id := public.student_session_student_id(p_student_session_token);
  IF v_student_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id=v_student_id AND trim(s.nisn)=trim(p_nisn)
  ) THEN
    RETURN jsonb_build_object('success',false,'message','Sesi murid tidak valid atau tidak cocok.');
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended(v_student_id::text || ':' || lower(trim(p_mapel)) || ':' || upper(trim(p_token_code)),0)
  );

  -- Transfer the active exam to this device by rotating the one-time session token.
  SELECT ms.id, ms.token_id, ms.expires_at
  INTO v_existing
  FROM public.student_exam_monitoring_sessions ms
  JOIN public.exam_tokens t ON t.id=ms.token_id
  WHERE ms.student_id=v_student_id
    AND lower(trim(ms.mapel))=lower(trim(p_mapel))
    AND upper(trim(t.token_code))=upper(trim(p_token_code))
    AND ms.revoked_at IS NULL
    AND ms.expires_at>now()
  ORDER BY ms.created_at DESC
  LIMIT 1
  FOR UPDATE OF ms;

  IF FOUND THEN
    v_session_token := encode(extensions.gen_random_bytes(32),'hex');
    UPDATE public.student_exam_monitoring_sessions
    SET token_hash=extensions.digest(convert_to(v_session_token,'UTF8'),'sha256')
    WHERE id=v_existing.id;

    RETURN jsonb_build_object(
      'success',true,
      'token_id',v_existing.token_id,
      'exam_session_token',v_session_token,
      'session_expires_at',v_existing.expires_at,
      'resumed',true
    );
  END IF;

  RETURN public.student_start_exam_monitoring_session_legacy(p_nisn,p_token_code,p_mapel);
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
$function$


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
     OR CASE
          WHEN jsonb_typeof(p_answers_audit)='array' THEN jsonb_array_length(p_answers_audit)<>30
          ELSE true
        END THEN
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

  SELECT * INTO v_session
  FROM public.student_exam_monitoring_sessions
  WHERE student_id=v_student_id
    AND lower(trim(mapel))=lower(trim(p_mapel))
    AND token_hash=extensions.digest(convert_to(coalesce(p_exam_session_token,''),'UTF8'),'sha256')
    AND revoked_at IS NULL
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND OR v_session.submission_locked_at IS NOT NULL THEN
    RETURN jsonb_build_object('success',false,'message','Sesi ujian tidak aktif atau sudah dikunci.');
  END IF;

  IF v_session.expires_at > now()+interval '5 seconds' THEN
    RETURN jsonb_build_object('success',false,'message','Waktu ujian belum habis.');
  END IF;

  IF v_session.expires_at < now()-interval '2 minutes' THEN
    RETURN jsonb_build_object('success',false,'message','Batas waktu pengumpulan otomatis telah terlewati. Hubungi pengawas.');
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

  RETURN v_result || jsonb_build_object('auto_submitted',true);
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
