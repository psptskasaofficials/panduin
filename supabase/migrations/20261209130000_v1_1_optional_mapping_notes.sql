-- V1.1: mapping rationale/evidence and edit notes are optional free-text fields.
-- Approval/rejection and withdrawal keep their own explicit Admin-note validation in the API and DB.
ALTER TABLE public.tka_mapping_content_edit_events
  DROP CONSTRAINT IF EXISTS tka_mapping_content_edit_events_note_check;

CREATE OR REPLACE FUNCTION public.tka_log_mapping_content_edit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_admin_id uuid;
  v_is_active_admin boolean := false;
BEGIN
  IF OLD.competency_node_id IS NOT DISTINCT FROM NEW.competency_node_id
     AND OLD.rationale IS NOT DISTINCT FROM NEW.rationale
     AND OLD.evidence_note IS NOT DISTINCT FROM NEW.evidence_note THEN
    RETURN NEW;
  END IF;

  IF OLD.mapping_role <> 'primary' OR NEW.mapping_role <> 'primary'
     OR OLD.mapping_status <> 'proposed' OR NEW.mapping_status <> 'proposed' THEN
    RAISE EXCEPTION 'Only a proposed primary mapping can be edited; reviewed mappings are immutable.';
  END IF;

  IF coalesce(NEW.reviewer_ref, '') !~ '^admin:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'Mapping content edits require an Admin reference.';
  END IF;

  v_admin_id := substring(NEW.reviewer_ref from 7)::uuid;
  SELECT EXISTS (
    SELECT 1 FROM public.staff_accounts s
    WHERE s.id = v_admin_id AND s.role = 'super_admin' AND s.is_active = true
  ) INTO v_is_active_admin;
  IF NOT v_is_active_admin THEN
    RAISE EXCEPTION 'Only an active Admin can edit a mapping.';
  END IF;

  INSERT INTO public.tka_mapping_content_edit_events (
    mapping_id, previous_competency_node_id, new_competency_node_id,
    previous_rationale, new_rationale, previous_evidence_note, new_evidence_note,
    reviewer_ref, edit_note
  ) VALUES (
    NEW.id, OLD.competency_node_id, NEW.competency_node_id,
    OLD.rationale, NEW.rationale, OLD.evidence_note, NEW.evidence_note,
    NEW.reviewer_ref, coalesce(NEW.review_note, '')
  );

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.tka_log_mapping_content_edit() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tka_log_mapping_content_edit() TO service_role;
