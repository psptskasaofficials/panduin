begin;

-- These UUID-based functions are superseded by the session-bound RPCs
-- currently used by StaffHierarchyDashboard.tsx.
revoke all on function public.teacher_add_student_parent(uuid,character varying,character varying,character varying,character varying,character varying,character varying) from public,anon,authenticated;
revoke all on function public.ks_add_teacher(uuid,character varying,character varying,character varying,character varying) from public,anon,authenticated;
revoke all on function public.ks_create_exam_schedule(uuid,uuid,character varying,date,time without time zone,time without time zone) from public,anon,authenticated;
revoke all on function public.supervisor_add_school_ks(uuid,character varying,character varying,character varying,character varying,character varying,character varying,character varying) from public,anon,authenticated;
revoke all on function public.supervisor_delete_announcement(uuid,uuid) from public,anon,authenticated;
revoke all on function public.supervisor_upsert_announcement(uuid,uuid,character varying,text,character varying,character varying,character varying,integer) from public,anon,authenticated;
revoke all on function public.admin_upsert_announcement(uuid,uuid,character varying,text,character varying,character varying,character varying,integer) from public,anon,authenticated;

commit;
