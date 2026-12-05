begin;

revoke references, trigger, truncate on table
  public.curator_question_drafts,
  public.diagnostic_sessions,
  public.exam_token_usages,
  public.exam_tokens,
  public.hero_announcements,
  public.independent_practice_attempts,
  public.independent_practice_schedules,
  public.mapping_cycles,
  public.school_exam_schedules,
  public.staff_accounts,
  public.student_drill_logs,
  public.supervisor_reports
from anon, authenticated;

commit;
