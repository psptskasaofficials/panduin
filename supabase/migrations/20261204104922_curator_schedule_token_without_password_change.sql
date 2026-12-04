-- Allow schedule management through an active curator session without forced password rotation.
CREATE OR REPLACE FUNCTION public.curator_manage_practice_schedule(
  p_session_token text,
  p_action character varying DEFAULT 'create'::character varying,
  p_schedule_id uuid DEFAULT NULL::uuid,
  p_title character varying DEFAULT NULL::character varying,
  p_mapel character varying DEFAULT 'Bahasa Indonesia'::character varying,
  p_jenjang character varying DEFAULT 'SD'::character varying,
  p_question_count integer DEFAULT 15,
  p_duration_minutes integer DEFAULT 30,
  p_start_date date DEFAULT CURRENT_DATE,
  p_end_date date DEFAULT (CURRENT_DATE + 7),
  p_question_source character varying DEFAULT 'mixed'::character varying,
  p_is_active boolean DEFAULT true
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_npsn varchar;
BEGIN
  SELECT s.npsn INTO v_npsn
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token, ''), 'UTF8'), 'sha256'), 'hex')
    AND cs.revoked_at IS NULL
    AND cs.expires_at > now()
    AND coalesce(s.curator_access_active, false) = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Sesi kurator tidak valid atau akses kurator dinonaktifkan.');
  END IF;

  RETURN public.curator_manage_practice_schedule(
    v_npsn, p_action, p_schedule_id, p_title, p_mapel, p_jenjang,
    p_question_count, p_duration_minutes, p_start_date, p_end_date,
    p_question_source, p_is_active
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.curator_manage_practice_schedule(
  character varying, character varying, uuid, character varying, character varying,
  character varying, integer, integer, date, date, character varying, boolean
) FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.curator_change_password(text, text, text)
FROM PUBLIC, anon, authenticated;
