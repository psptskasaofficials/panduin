-- V1.2 Preview: persist staff identities on school-owned Premium questions.
-- This migration is committed to the preview branch only and is NOT applied here.
-- The staff workflow writes these columns; the current hosted schema is missing them.
ALTER TABLE public.school_premium_questions
  ADD COLUMN IF NOT EXISTS created_by_staff_id uuid
    REFERENCES public.staff_accounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS school_review_staff_id uuid
    REFERENCES public.staff_accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_school_premium_questions_created_by_staff
  ON public.school_premium_questions(created_by_staff_id)
  WHERE created_by_staff_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_school_premium_questions_school_review_staff
  ON public.school_premium_questions(school_review_staff_id)
  WHERE school_review_staff_id IS NOT NULL;

COMMENT ON COLUMN public.school_premium_questions.created_by_staff_id IS
  'Guru staff account that submitted the school-owned question; separate from legacy curator PIN sessions.';
COMMENT ON COLUMN public.school_premium_questions.school_review_staff_id IS
  'Headmaster staff account that made the school approval/rejection decision.';
