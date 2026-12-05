begin;

-- These NISN/token-only exam endpoints are obsolete. The current portal
-- validates tokens and creates exam monitoring sessions through the
-- session-bound RPCs instead.
revoke all on function public.student_start_exam(character varying,character varying,character varying) from public,anon,authenticated;
revoke all on function public.student_submit_exam(uuid,uuid,character varying,jsonb) from public,anon,authenticated;
revoke all on function public.student_verify_exam_token(character varying,character varying,character varying) from public,anon,authenticated;

commit;
