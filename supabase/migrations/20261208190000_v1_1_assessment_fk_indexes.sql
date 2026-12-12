-- Cover V1.1 assessment foreign-key joins and parent-side referential checks.
-- These indexes target the assessment hot path; no legacy V1 tables are modified.
CREATE INDEX IF NOT EXISTS idx_tka_v1_1_diagnostic_events_session_id
  ON public.tka_v1_1_diagnostic_events (session_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_diagnostic_events_student_id
  ON public.tka_v1_1_diagnostic_events (student_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_items_competency_node_id
  ON public.tka_v1_1_student_assessment_items (competency_node_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_items_mapping_id
  ON public.tka_v1_1_student_assessment_items (mapping_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_items_question_id
  ON public.tka_v1_1_student_assessment_items (question_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_sessions_cycle_id
  ON public.tka_v1_1_student_assessment_sessions (cycle_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_sessions_exam_token_id
  ON public.tka_v1_1_student_assessment_sessions (exam_token_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_sessions_framework_version_id
  ON public.tka_v1_1_student_assessment_sessions (framework_version_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_sessions_schedule_id
  ON public.tka_v1_1_student_assessment_sessions (schedule_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_assessment_sessions_school_id
  ON public.tka_v1_1_student_assessment_sessions (school_id);

CREATE INDEX IF NOT EXISTS idx_tka_v1_1_student_responses_assessment_item_id
  ON public.tka_v1_1_student_responses (assessment_item_id);
