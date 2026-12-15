BEGIN;

ALTER TABLE public.tka_v1_1_student_responses
  ADD COLUMN IF NOT EXISTS is_flagged boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.tka_v1_1_save_student_assessment_responses(
  p_session_id uuid,
  p_student_id uuid,
  p_answers jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = 'pg_catalog'
AS $function$
DECLARE
  v_session public.tka_v1_1_student_assessment_sessions%ROWTYPE;
  v_answer jsonb;
  v_item_id uuid;
  v_answer_payload jsonb;
  v_is_flagged boolean;
  v_now timestamptz := clock_timestamp();
  v_saved integer := 0;
  v_input_count integer := 0;
  v_unique_count integer := 0;
BEGIN
  IF p_session_id IS NULL OR p_student_id IS NULL
     OR p_answers IS NULL OR jsonb_typeof(p_answers) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_answers) > 60 THEN
    RAISE EXCEPTION USING errcode = '22023', message = 'invalid_draft_payload';
  END IF;

  SELECT * INTO v_session
  FROM public.tka_v1_1_student_assessment_sessions
  WHERE id = p_session_id AND student_id = p_student_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING errcode = 'P0002', message = 'assessment_not_found'; END IF;
  IF v_session.status <> 'in_progress' THEN RAISE EXCEPTION USING errcode = '55000', message = 'assessment_not_in_progress'; END IF;
  IF v_session.expires_at <= v_now THEN
    UPDATE public.tka_v1_1_student_assessment_sessions
      SET status = 'expired', updated_at = v_now
      WHERE id = p_session_id AND student_id = p_student_id;
    INSERT INTO public.tka_v1_1_diagnostic_events(session_id, student_id, event_type, event_payload)
      VALUES (p_session_id, p_student_id, 'session_expired', '{}'::jsonb);
    RETURN jsonb_build_object('expired', true, 'savedCount', 0);
  END IF;

  SELECT count(*), count(DISTINCT lower(x.value->>'itemId'))
  INTO v_input_count, v_unique_count
  FROM jsonb_array_elements(p_answers) x(value);
  IF v_input_count <> v_unique_count THEN
    RAISE EXCEPTION USING errcode = '22023', message = 'duplicate_draft_item';
  END IF;

  FOR v_answer IN SELECT x.value FROM jsonb_array_elements(p_answers) x(value)
  LOOP
    IF jsonb_typeof(v_answer) <> 'object'
       OR coalesce(v_answer->>'itemId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       OR NOT (v_answer ? 'answer') THEN
      RAISE EXCEPTION USING errcode = '22023', message = 'malformed_draft_item';
    END IF;

    v_item_id := (v_answer->>'itemId')::uuid;
    IF NOT EXISTS (
      SELECT 1 FROM public.tka_v1_1_student_assessment_items
      WHERE id = v_item_id AND session_id = p_session_id
    ) THEN
      RAISE EXCEPTION USING errcode = '22023', message = 'draft_item_not_in_assessment';
    END IF;

    v_answer_payload := v_answer->'answer';
    v_is_flagged := coalesce((v_answer->>'isFlagged')::boolean, false);
    IF length(coalesce(v_answer_payload::text, 'null')) > 2000 THEN
      RAISE EXCEPTION USING errcode = '22023', message = 'draft_answer_too_large';
    END IF;

    INSERT INTO public.tka_v1_1_student_responses
      (session_id, assessment_item_id, answer_payload, is_correct, is_flagged, answered_at, updated_at)
    VALUES
      (p_session_id, v_item_id, nullif(v_answer_payload, 'null'::jsonb), null, v_is_flagged, v_now, v_now)
    ON CONFLICT (session_id, assessment_item_id) DO UPDATE
      SET answer_payload = excluded.answer_payload,
          is_correct = null,
          is_flagged = excluded.is_flagged,
          answered_at = excluded.answered_at,
          updated_at = excluded.updated_at;

    v_saved := v_saved + 1;
  END LOOP;

  RETURN jsonb_build_object('expired', false, 'savedCount', v_saved);
END;
$function$;

CREATE OR REPLACE FUNCTION public.tka_v1_1_reject_submission_with_doubt_flags()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'pg_catalog'
AS $function$
BEGIN
  IF NEW.status = 'submitted' AND OLD.status IS DISTINCT FROM NEW.status
     AND EXISTS (
       SELECT 1 FROM public.tka_v1_1_student_responses r
       WHERE r.session_id = NEW.id AND r.is_flagged IS TRUE
     ) THEN
    RAISE EXCEPTION USING errcode = '55000', message = 'unresolved_doubt_flags';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_v1_1_reject_submission_with_doubt_flags
  ON public.tka_v1_1_student_assessment_sessions;
CREATE TRIGGER trg_v1_1_reject_submission_with_doubt_flags
  BEFORE UPDATE OF status ON public.tka_v1_1_student_assessment_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.tka_v1_1_reject_submission_with_doubt_flags();

COMMIT;