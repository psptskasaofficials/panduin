-- V1.2 Preview: schedule-level source and competency filters.
-- Requires the strict Premium entitlement migration already present in this branch.
ALTER TABLE public.independent_practice_schedules
  ADD COLUMN IF NOT EXISTS selected_elements text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS selected_sub_elements text[] NOT NULL DEFAULT ARRAY[]::text[];

ALTER TABLE public.independent_practice_schedules
  DROP CONSTRAINT IF EXISTS independent_practice_schedules_question_count_check;
ALTER TABLE public.independent_practice_schedules
  ADD CONSTRAINT independent_practice_schedules_question_count_check
  CHECK (question_count BETWEEN 10 AND 30);

CREATE OR REPLACE FUNCTION public.curator_manage_practice_schedule_v2(
  p_session_token text,
  p_action character varying DEFAULT 'create',
  p_schedule_id uuid DEFAULT NULL,
  p_title character varying DEFAULT NULL,
  p_mapel character varying DEFAULT 'Bahasa Indonesia',
  p_jenjang character varying DEFAULT 'SD',
  p_question_count integer DEFAULT 15,
  p_duration_minutes integer DEFAULT 30,
  p_start_date date DEFAULT CURRENT_DATE,
  p_end_date date DEFAULT (CURRENT_DATE + 7),
  p_question_source character varying DEFAULT 'mixed',
  p_is_active boolean DEFAULT true,
  p_selected_elements text[] DEFAULT ARRAY[]::text[],
  p_selected_sub_elements text[] DEFAULT ARRAY[]::text[]
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_school record;
  v_result jsonb;
  v_schedule_id uuid;
  v_elements text[] := ARRAY[]::text[];
  v_sub_elements text[] := ARRAY[]::text[];
BEGIN
  SELECT s.* INTO v_school
  FROM public.curator_auth_sessions cs
  JOIN public.schools s ON s.id = cs.school_id
  WHERE cs.token_hash = encode(extensions.digest(convert_to(coalesce(p_session_token,''),'UTF8'),'sha256'),'hex')
    AND cs.revoked_at IS NULL
    AND cs.expires_at > now()
    AND public.school_has_active_premium(s.id)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success',false,'code','PREMIUM_REQUIRED',
      'message','Sesi sekolah tidak valid atau Premium sekolah tidak aktif.');
  END IF;

  IF p_action = 'create' THEN
    IF p_question_count IS NULL OR p_question_count < 10 OR p_question_count > 30 THEN
      RETURN jsonb_build_object('success',false,'message','Jumlah soal harus antara 10 dan maksimal 30 soal.');
    END IF;
    IF p_question_source NOT IN ('mixed','curator_school','bank_kurasi') THEN
      RETURN jsonb_build_object('success',false,'message','Sumber soal tidak dikenali.');
    END IF;
    SELECT coalesce(array_agg(DISTINCT trim(x)),ARRAY[]::text[]) INTO v_elements
    FROM unnest(coalesce(p_selected_elements,ARRAY[]::text[])) x
    WHERE trim(x) <> '';
    SELECT coalesce(array_agg(DISTINCT trim(x)),ARRAY[]::text[]) INTO v_sub_elements
    FROM unnest(coalesce(p_selected_sub_elements,ARRAY[]::text[])) x
    WHERE trim(x) <> '';

    v_result := public.curator_manage_practice_schedule(
      v_school.npsn,'create',NULL,p_title,p_mapel,p_jenjang,p_question_count,
      p_duration_minutes,p_start_date,p_end_date,p_question_source,true
    );
    IF coalesce((v_result->>'success')::boolean,false) = false THEN
      RETURN v_result;
    END IF;
    v_schedule_id := (v_result->>'schedule_id')::uuid;
    UPDATE public.independent_practice_schedules
    SET selected_elements = v_elements,
        selected_sub_elements = v_sub_elements
    WHERE id = v_schedule_id AND school_id = v_school.id;
    RETURN v_result || jsonb_build_object('message','Jadwal latihan berhasil dibuat dengan filter kompetensi dan maksimal 30 soal.');
  ELSIF p_action = 'toggle' AND p_schedule_id IS NOT NULL THEN
    RETURN public.curator_manage_practice_schedule(
      v_school.npsn,'toggle',p_schedule_id,NULL,p_mapel,p_jenjang,
      p_question_count,p_duration_minutes,p_start_date,p_end_date,p_question_source,p_is_active
    );
  END IF;

  RETURN jsonb_build_object('success',false,'message','Aksi jadwal latihan tidak dikenali.');
END;
$$;

REVOKE ALL ON FUNCTION public.curator_manage_practice_schedule_v2(
  text,character varying,uuid,character varying,character varying,character varying,
  integer,integer,date,date,character varying,boolean,text[],text[]
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.curator_manage_practice_schedule_v2(
  text,character varying,uuid,character varying,character varying,character varying,
  integer,integer,date,date,character varying,boolean,text[],text[]
) TO service_role;

-- Apply element/sub-element selections to both the school's private question pool
-- and the shared question bank when the student package is assembled.
DO $migration$
DECLARE
  v_oid oid;
  v_definition text;
  v_updated text;
  v_old_private text := 'and upper(trim(coalesce(d.jenjang,''SEMUA''))) in (''SEMUA'',upper(trim(v_sched.jenjang)))';
  v_new_private text := 'and upper(trim(coalesce(d.jenjang,''SEMUA''))) in (''SEMUA'',upper(trim(v_sched.jenjang)))' ||
    E'\n      and (cardinality(coalesce(v_sched.selected_elements,ARRAY[]::text[]))=0 or d.elemen=any(v_sched.selected_elements))' ||
    E'\n      and (cardinality(coalesce(v_sched.selected_sub_elements,ARRAY[]::text[]))=0 or d.sub_elemen=any(v_sched.selected_sub_elements))';
  v_old_shared text := 'and upper(trim(coalesce(q.jenjang,''SEMUA''))) in (''SEMUA'',upper(trim(v_sched.jenjang)))';
  v_new_shared text := 'and upper(trim(coalesce(q.jenjang,''SEMUA''))) in (''SEMUA'',upper(trim(v_sched.jenjang)))' ||
    E'\n      and (cardinality(coalesce(v_sched.selected_elements,ARRAY[]::text[]))=0 or q.elemen=any(v_sched.selected_elements))' ||
    E'\n      and (cardinality(coalesce(v_sched.selected_sub_elements,ARRAY[]::text[]))=0 or q.sub_elemen=any(v_sched.selected_sub_elements))';
BEGIN
  v_oid := to_regprocedure('public.student_start_practice_questions_secure(text,uuid)');
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'student_start_practice_questions_secure(text,uuid) was not found.';
  END IF;
  v_definition := pg_get_functiondef(v_oid);
  IF position(v_old_private IN v_definition)=0 OR position(v_old_shared IN v_definition)=0 THEN
    RAISE EXCEPTION 'Practice question pool definition differs from the audited Preview version; migration aborted.';
  END IF;
  v_updated := replace(v_definition,v_old_private,v_new_private);
  v_updated := replace(v_updated,v_old_shared,v_new_shared);
  EXECUTE v_updated;
END;
$migration$;

COMMENT ON COLUMN public.independent_practice_schedules.selected_elements IS
  'Empty array means all elements; otherwise restrict this practice schedule to selected elements.';
COMMENT ON COLUMN public.independent_practice_schedules.selected_sub_elements IS
  'Empty array means all sub-elements within the selected elements; otherwise restrict to selected sub-elements.';
