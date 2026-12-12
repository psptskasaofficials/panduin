-- Enforce RLS for the V1.1 content-review audit table, including table-owner access.
-- Browser roles retain no direct grants; service_role is the only application access path.
ALTER TABLE public.tka_v1_1_question_review_audit
  FORCE ROW LEVEL SECURITY;
