-- V1.2 Preview: make KS-approved Premium school questions usable in school practice.
-- This migration is intentionally not applied to any hosted database.
-- It patches the audited secure package/grading functions and adds a session-bound
-- metadata RPC for competency checkbox options.

DO $migration$
DECLARE
  v_oid oid;
  v_definition text;
  v_updated text;
  v_anchor text;
  v_insert text;
BEGIN
  v_oid := to_regprocedure('public.student_start_practice_questions_secure(text,uuid)');
  IF v_oid IS NULL THEN RAISE EXCEPTION 'Secure practice package function not found.'; END IF;
  v_definition := pg_get_functiondef(v_oid);

  v_anchor := '  official_pool as (';
  v_insert := $fragment$  school_approved_pool as (
    select sp.id,sp.mapel,sp.jenjang,
      nullif(trim(sp.question_payload->>'elemen'),'') as elemen,
      nullif(trim(sp.question_payload->>'subElemen'),'') as sub_elemen,
      coalesce(nullif(sp.question_payload->>'targetLevel',''),'level_0') as level_code,
      coalesce(nullif(sp.question_payload->>'questionType',''),'pg_tunggal') as question_type,
      nullif(sp.question_payload->>'competencyIndicator','') as competency_indicator,
      coalesce(nullif(sp.question_payload->>'stimulusType',''),'none') as stimulus_type,
      sp.question_payload->'stimulusData' as stimulus_content,
      coalesce(sp.question_payload->>'questionText','') as question_text,
      coalesce(sp.question_payload->'options','[]'::jsonb) as options_json,
      coalesce(sp.question_payload->'correctAnswer','0'::jsonb) as correct_answer,
      nullif(sp.question_payload->>'hintText','') as hint_text,
      nullif(sp.question_payload->>'explanationText','') as explanation_text,
      nullif(sp.question_payload->>'linkedGroupId','')::uuid as linked_group_id,
      coalesce(nullif(sp.question_payload->>'linkedOrder','')::integer,1) as linked_order,
      0 as source_priority
    from public.school_premium_questions sp
    where sp.school_id=v_school_id and sp.school_status='school_approved'
      and v_sched.question_source in ('mixed','curator_school')
      and lower(trim(sp.mapel))=lower(trim(v_sched.mapel))
      and upper(trim(coalesce(sp.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
      and (cardinality(coalesce(v_sched.selected_elements,ARRAY[]::text[]))=0
        or nullif(trim(sp.question_payload->>'elemen'),'')=any(v_sched.selected_elements))
      and (cardinality(coalesce(v_sched.selected_sub_elements,ARRAY[]::text[]))=0
        or nullif(trim(sp.question_payload->>'subElemen'),'')=any(v_sched.selected_sub_elements))
  ),
  official_pool as ($fragment$;
  IF position(v_anchor IN v_definition)=0 THEN
    RAISE EXCEPTION 'Expected package CTE anchor not found; migration aborted.';
  END IF;
  v_updated := replace(v_definition,v_anchor,v_insert);
  v_anchor := '    where d.school_id=v_school_id and d.is_active=true and d.is_in_practice_bank=true';
  IF position(v_anchor IN v_updated)=0 THEN RAISE EXCEPTION 'Private pool filter anchor not found.'; END IF;
  v_updated := replace(v_updated,v_anchor,
    '    where v_sched.question_source in (''mixed'',''curator_school'')' || E'\n      and d.school_id=v_school_id and d.is_active=true and d.is_in_practice_bank=true');
  v_anchor := '    select * from curator_pool' || E'\n    union all' || E'\n    select * from official_pool where v_sched.question_source<>''curator_school''';
  IF position(v_anchor IN v_updated)=0 THEN RAISE EXCEPTION 'Combined pool anchor not found.'; END IF;
  v_updated := replace(v_updated,
    v_anchor,
    '    select * from curator_pool' || E'\n    union all' || E'\n    select * from school_approved_pool' || E'\n    union all' || E'\n    select * from official_pool where v_sched.question_source<>''curator_school''');
  v_anchor := 'limit greatest(1,least(coalesce(v_sched.question_count,10),50))';
  IF position(v_anchor IN v_updated)=0 THEN RAISE EXCEPTION 'Package question limit anchor not found.'; END IF;
  v_updated := replace(v_updated,v_anchor,'limit greatest(1,least(coalesce(v_sched.question_count,10),30))');
  EXECUTE v_updated;
END;
$migration$;

DO $migration$
DECLARE
  v_oid oid;
  v_definition text;
  v_updated text;
  v_anchor text;
  v_insert text;
BEGIN
  v_oid := to_regprocedure('public.student_submit_practice_attempt_secure(text,text,jsonb)');
  IF v_oid IS NULL THEN RAISE EXCEPTION 'Secure practice grading function not found.'; END IF;
  v_definition := pg_get_functiondef(v_oid);
  v_anchor := '    if not found and v_sched.question_source in (''mixed'',''bank_kurasi'') then';
  v_insert := $fragment$    if not found and v_sched.question_source in ('mixed','curator_school') then
      select sp.id,
        coalesce(nullif(sp.question_payload->>'questionType',''),'pg_tunggal') as question_type,
        coalesce(sp.question_payload->'correctAnswer','0'::jsonb) as correct_answer,
        coalesce(nullif(sp.question_payload->>'targetLevel',''),'level_0') as level_code
      into v_question
      from public.school_premium_questions sp
      where sp.id=(v_item->>'question_id')::uuid
        and sp.school_id=v_student.school_id
        and sp.school_status='school_approved'
        and lower(trim(sp.mapel))=lower(trim(v_sched.mapel))
        and upper(trim(coalesce(sp.jenjang,'SEMUA'))) in ('SEMUA',upper(trim(v_sched.jenjang)))
      limit 1;
    end if;

    if not found and v_sched.question_source in ('mixed','bank_kurasi') then$fragment$;
  IF position(v_anchor IN v_definition)=0 THEN
    RAISE EXCEPTION 'Grading source fallback anchor not found; migration aborted.';
  END IF;
  v_updated := replace(v_definition,v_anchor,v_insert);
  EXECUTE v_updated;
END;
$migration$;

CREATE OR REPLACE FUNCTION public.curator_get_school_practice_competencies(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_school_id uuid;
  v_rows jsonb;
BEGIN
  SELECT cs.school_id INTO v_school_id
  FROM public.curator_auth_sessions cs
  JOIN public.schools sc ON sc.id=cs.school_id
  WHERE cs.token_hash=encode(extensions.digest(convert_to(coalesce(p_session_token,''),'UTF8'),'sha256'),'hex')
    AND cs.revoked_at IS NULL AND cs.expires_at>now()
    AND coalesce(sc.is_active,false)=true
    AND public.school_has_active_premium(sc.id)
  LIMIT 1;
  IF v_school_id IS NULL THEN
    RETURN jsonb_build_object('success',false,'message','Sesi sekolah tidak valid atau Premium tidak aktif.');
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'mapel',sp.mapel,
    'elemen',nullif(trim(sp.question_payload->>'elemen'),''),
    'sub_elemen',nullif(trim(sp.question_payload->>'subElemen'),'')
  )),'[]'::jsonb)
  INTO v_rows
  FROM public.school_premium_questions sp
  WHERE sp.school_id=v_school_id AND sp.school_status='school_approved'
    AND (nullif(trim(sp.question_payload->>'elemen'),'') IS NOT NULL
      OR nullif(trim(sp.question_payload->>'subElemen'),'') IS NOT NULL);

  RETURN jsonb_build_object('success',true,'questions',v_rows);
END;
$$;

REVOKE ALL ON FUNCTION public.curator_get_school_practice_competencies(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.curator_get_school_practice_competencies(text) TO anon, authenticated, service_role;

COMMENT ON FUNCTION public.curator_get_school_practice_competencies(text) IS
'Returns only competency labels from KS-approved private Premium questions for the authenticated school session.';
