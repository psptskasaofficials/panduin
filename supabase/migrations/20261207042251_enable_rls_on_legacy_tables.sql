-- Enable RLS on legacy public tables that are reachable only through
-- server-validated SECURITY DEFINER RPCs. No browser table policies are added:
-- direct anon/authenticated table access remains closed by design.
ALTER TABLE public.curator_auth_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mapping_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_exam_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curator_auth_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curator_question_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_token_usages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.independent_practice_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.independent_practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_monitoring_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_drill_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_exam_monitoring_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_exam_presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supervisor_reports ENABLE ROW LEVEL SECURITY;
