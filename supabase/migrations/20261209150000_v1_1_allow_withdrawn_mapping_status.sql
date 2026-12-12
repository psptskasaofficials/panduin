-- V1.1: allow the existing soft-cancel workflow to record withdrawn mappings.
-- No rows are deleted; both current status and immutable audit history accept withdrawn.
ALTER TABLE public.tka_question_competency_mappings
  DROP CONSTRAINT IF EXISTS tka_question_competency_mappings_mapping_status_check;

ALTER TABLE public.tka_question_competency_mappings
  ADD CONSTRAINT tka_question_competency_mappings_mapping_status_check
  CHECK (mapping_status = ANY (ARRAY[
    'proposed'::text,
    'in_review'::text,
    'approved'::text,
    'rejected'::text,
    'withdrawn'::text
  ]));

ALTER TABLE public.tka_mapping_review_events
  DROP CONSTRAINT IF EXISTS tka_mapping_review_events_new_status_check;

ALTER TABLE public.tka_mapping_review_events
  ADD CONSTRAINT tka_mapping_review_events_new_status_check
  CHECK (new_status = ANY (ARRAY[
    'proposed'::text,
    'in_review'::text,
    'approved'::text,
    'rejected'::text,
    'withdrawn'::text
  ]));

ALTER TABLE public.tka_mapping_review_events
  DROP CONSTRAINT IF EXISTS tka_mapping_review_events_previous_status_check;

ALTER TABLE public.tka_mapping_review_events
  ADD CONSTRAINT tka_mapping_review_events_previous_status_check
  CHECK (
    previous_status IS NULL OR previous_status = ANY (ARRAY[
      'proposed'::text,
      'in_review'::text,
      'approved'::text,
      'rejected'::text,
      'withdrawn'::text
    ])
  );
