-- V1.2: allow staff-account submissions and Headmaster review while preserving legacy curator audit links.
BEGIN;

ALTER TABLE public.school_premium_questions
  ALTER COLUMN created_by_session_id DROP NOT NULL;

ALTER TABLE public.school_premium_questions
  ADD COLUMN IF NOT EXISTS created_by_staff_id uuid REFERENCES public.staff_accounts(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS school_review_staff_id uuid REFERENCES public.staff_accounts(id) ON DELETE RESTRICT;

DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.school_premium_questions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%school_review_session_id%'
  LOOP
    EXECUTE format('ALTER TABLE public.school_premium_questions DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.school_premium_questions
  ADD CONSTRAINT school_premium_questions_school_review_actor_check
  CHECK (
    school_status = 'pending_school_review'
    OR (
      school_reviewed_at IS NOT NULL
      AND length(coalesce(school_review_note, '')) >= 8
      AND (school_review_session_id IS NOT NULL OR school_review_staff_id IS NOT NULL)
    )
  );

COMMENT ON COLUMN public.school_premium_questions.created_by_staff_id IS
  'V1.2 staff account that submitted the question; legacy curator session remains supported.';
COMMENT ON COLUMN public.school_premium_questions.school_review_staff_id IS
  'V1.2 Headmaster staff account that approved or rejected the school question.';

COMMIT;
