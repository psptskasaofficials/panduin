-- Keep school-origin questions out of legacy exam/drill pools unless BOTH gates pass.
CREATE OR REPLACE FUNCTION public.tka_sync_school_question_release_flags(p_question_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_ready boolean;
BEGIN
  SELECT
    EXISTS (
      SELECT 1 FROM public.tka_v1_1_question_release_gate g
      WHERE g.question_id = p_question_id AND g.review_status = 'content_pass'
    )
    AND EXISTS (
      SELECT 1 FROM public.tka_question_competency_mappings m
      WHERE m.question_id = p_question_id
        AND m.mapping_role = 'primary'
        AND m.mapping_status = 'approved'
    )
  INTO v_ready;

  UPDATE public.question_bank q
  SET is_official_exam = v_ready,
      is_drill_available = v_ready
  WHERE q.id = p_question_id
    AND q.origin_school_id IS NOT NULL;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.tka_sync_school_question_after_mapping_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_question_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_question_id := OLD.question_id;
  ELSE
    v_question_id := NEW.question_id;
  END IF;
  PERFORM public.tka_sync_school_question_release_flags(v_question_id);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.tka_sync_school_question_after_content_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
BEGIN
  PERFORM public.tka_sync_school_question_release_flags(NEW.question_id);
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_tka_publish_school_question_after_mapping_approval
  ON public.tka_question_competency_mappings;
CREATE TRIGGER trg_tka_sync_school_question_after_mapping_change
AFTER INSERT OR UPDATE OR DELETE
ON public.tka_question_competency_mappings
FOR EACH ROW
EXECUTE FUNCTION public.tka_sync_school_question_after_mapping_change();

DROP TRIGGER IF EXISTS trg_tka_sync_school_question_after_content_change
  ON public.tka_v1_1_question_release_gate;
CREATE TRIGGER trg_tka_sync_school_question_after_content_change
AFTER UPDATE OF review_status
ON public.tka_v1_1_question_release_gate
FOR EACH ROW
WHEN (OLD.review_status IS DISTINCT FROM NEW.review_status)
EXECUTE FUNCTION public.tka_sync_school_question_after_content_change();

REVOKE ALL ON FUNCTION public.tka_sync_school_question_release_flags(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tka_sync_school_question_after_mapping_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tka_sync_school_question_after_content_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tka_sync_school_question_release_flags(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.tka_sync_school_question_after_mapping_change() TO service_role;
GRANT EXECUTE ON FUNCTION public.tka_sync_school_question_after_content_change() TO service_role;
