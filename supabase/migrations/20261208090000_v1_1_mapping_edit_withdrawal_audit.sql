-- V1.1 mapping maintenance: auditable content edits and reversible withdrawal.
-- This migration is committed for review only; it is not applied to any database.

ALTER TABLE public.tka_question_competency_mappings
  DROP CONSTRAINT IF EXISTS tka_question_competency_mappings_mapping_status_check;
ALTER TABLE public.tka_question_competency_mappings
  ADD CONSTRAINT tka_question_competency_mappings_mapping_status_check
  CHECK (mapping_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text, 'withdrawn'::text]));

ALTER TABLE public.tka_mapping_review_events
  DROP CONSTRAINT IF EXISTS tka_mapping_review_events_new_status_check;
ALTER TABLE public.tka_mapping_review_events
  ADD CONSTRAINT tka_mapping_review_events_new_status_check
  CHECK (new_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text, 'withdrawn'::text]));

ALTER TABLE public.tka_mapping_review_events
  DROP CONSTRAINT IF EXISTS tka_mapping_review_events_previous_status_check;
ALTER TABLE public.tka_mapping_review_events
  ADD CONSTRAINT tka_mapping_review_events_previous_status_check
  CHECK (previous_status IS NULL OR previous_status = ANY (ARRAY['proposed'::text, 'in_review'::text, 'approved'::text, 'rejected'::text, 'withdrawn'::text]));

CREATE TABLE public.tka_mapping_content_edit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mapping_id uuid NOT NULL REFERENCES public.tka_question_competency_mappings(id) ON DELETE RESTRICT,
  previous_competency_node_id uuid NOT NULL REFERENCES public.tka_competency_nodes(id) ON DELETE RESTRICT,
  new_competency_node_id uuid NOT NULL REFERENCES public.tka_competency_nodes(id) ON DELETE RESTRICT,
  previous_rationale text,
  new_rationale text,
  previous_evidence_note text,
  new_evidence_note text,
  reviewer_ref text NOT NULL,
  edit_note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tka_mapping_content_edit_events_note_check CHECK (length(trim(edit_note)) >= 8)
);

COMMENT ON TABLE public.tka_mapping_content_edit_events IS
  'Append-only audit trail for Admin edits to proposed V1.1 competency mappings.';

ALTER TABLE public.tka_mapping_content_edit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tka_mapping_content_edit_events FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.tka_mapping_content_edit_events FROM PUBLIC, anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.tka_mapping_content_edit_events TO service_role;

CREATE OR REPLACE FUNCTION public.tka_log_mapping_content_edit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF OLD.competency_node_id IS NOT DISTINCT FROM NEW.competency_node_id
     AND OLD.rationale IS NOT DISTINCT FROM NEW.rationale
     AND OLD.evidence_note IS NOT DISTINCT FROM NEW.evidence_note THEN
    RETURN NEW;
  END IF;

  IF OLD.mapping_status <> 'proposed' OR NEW.mapping_status <> 'proposed' THEN
    RAISE EXCEPTION 'Only a proposed mapping can be edited; reviewed mappings are immutable.';
  END IF;

  IF NULLIF(trim(coalesce(NEW.reviewer_ref, '')), '') IS NULL
     OR length(trim(coalesce(NEW.review_note, ''))) < 8 THEN
    RAISE EXCEPTION 'Mapping content edits require an Admin reference and an audit note of at least 8 characters.';
  END IF;

  INSERT INTO public.tka_mapping_content_edit_events (
    mapping_id, previous_competency_node_id, new_competency_node_id,
    previous_rationale, new_rationale, previous_evidence_note, new_evidence_note,
    reviewer_ref, edit_note
  ) VALUES (
    NEW.id, OLD.competency_node_id, NEW.competency_node_id,
    OLD.rationale, NEW.rationale, OLD.evidence_note, NEW.evidence_note,
    NEW.reviewer_ref, NEW.review_note
  );

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_tka_log_mapping_content_edit
  ON public.tka_question_competency_mappings;
CREATE TRIGGER trg_tka_log_mapping_content_edit
AFTER UPDATE OF competency_node_id, rationale, evidence_note
ON public.tka_question_competency_mappings
FOR EACH ROW
WHEN (
  OLD.competency_node_id IS DISTINCT FROM NEW.competency_node_id
  OR OLD.rationale IS DISTINCT FROM NEW.rationale
  OR OLD.evidence_note IS DISTINCT FROM NEW.evidence_note
)
EXECUTE FUNCTION public.tka_log_mapping_content_edit();

REVOKE ALL ON FUNCTION public.tka_log_mapping_content_edit() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tka_log_mapping_content_edit() TO service_role;

DROP TRIGGER IF EXISTS trg_tka_mapping_content_edit_events_immutable
  ON public.tka_mapping_content_edit_events;
CREATE TRIGGER trg_tka_mapping_content_edit_events_immutable
BEFORE UPDATE OR DELETE ON public.tka_mapping_content_edit_events
FOR EACH ROW
EXECUTE FUNCTION public.tka_prevent_review_event_mutation();
