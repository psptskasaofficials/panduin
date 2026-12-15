-- V1.2: DOCX import is deterministic and intentionally does not run an AI evaluation.
BEGIN;

ALTER TABLE public.school_premium_questions
  ALTER COLUMN ai_evaluation DROP NOT NULL;

DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.school_premium_questions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%ai_status%'
  LOOP
    EXECUTE format('ALTER TABLE public.school_premium_questions DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.school_premium_questions
  ALTER COLUMN ai_status SET DEFAULT 'not_evaluated',
  ADD CONSTRAINT school_premium_questions_ai_status_check
    CHECK (ai_status IN ('reviewed', 'needs_revision', 'not_eligible', 'not_evaluated'));

COMMENT ON COLUMN public.school_premium_questions.ai_evaluation IS
  'Nullable when a school question is imported without AI evaluation; human school review remains required.';
COMMENT ON COLUMN public.school_premium_questions.ai_status IS
  'not_evaluated indicates deterministic DOCX import without AI evaluation.';

COMMIT;