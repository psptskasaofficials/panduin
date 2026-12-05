begin;

create or replace function public.admin_delete_announcement_secure(p_session_token text,p_announcement_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_delete_announcement(v_id,p_announcement_id);
end; $$;

create or replace function public.admin_delete_supervisor_secure(p_session_token text,p_supervisor_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_delete_supervisor(v_id,p_supervisor_id);
end; $$;

create or replace function public.admin_manage_school_npsn_secure(
  p_session_token text,p_action varchar,p_school_id uuid,p_npsn varchar,p_nama_sekolah varchar,
  p_jenjang varchar,p_kecamatan varchar,p_kabupaten varchar,p_nama_kepsek varchar,p_nip_kepsek varchar,
  p_supervisor_id uuid,p_is_active boolean,p_curator_access_active boolean
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_manage_school_npsn(
    v_id,p_action,p_school_id,p_npsn,p_nama_sekolah,p_jenjang,p_kecamatan,p_kabupaten,
    p_nama_kepsek,p_nip_kepsek,p_supervisor_id,p_is_active,p_curator_access_active
  );
end; $$;

create or replace function public.admin_review_supervisor_report_secure(
  p_session_token text,p_report_id uuid,p_status varchar,p_admin_feedback text
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_review_supervisor_report(v_id,p_report_id,p_status,p_admin_feedback);
end; $$;

create or replace function public.admin_upsert_announcement_v2_secure(
  p_session_token text,p_announcement_id uuid,p_title varchar,p_subtitle text,p_cta_label varchar,
  p_target_role varchar,p_theme_style varchar,p_sort_order integer,p_image_url text,p_cta_url text
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_upsert_announcement_v2(
    v_id,p_announcement_id,p_title,p_subtitle,p_cta_label,p_target_role,p_theme_style,p_sort_order,p_image_url,p_cta_url
  );
end; $$;

create or replace function public.admin_upsert_supervisor_secure(
  p_session_token text,p_supervisor_id uuid,p_nip varchar,p_nama_lengkap varchar,p_jabatan varchar,p_pin varchar
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'super_admin');
  return public.admin_upsert_supervisor(v_id,p_supervisor_id,p_nip,p_nama_lengkap,p_jabatan,p_pin);
end; $$;

create or replace function public.ks_create_exam_schedule_v2_secure(
  p_session_token text,p_cycle_id uuid,p_session_label varchar,p_exam_date date,
  p_start_time time,p_end_time time,p_mapel_list jsonb
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_create_exam_schedule_v2(v_id,p_cycle_id,p_session_label,p_exam_date,p_start_time,p_end_time,p_mapel_list);
end; $$;

create or replace function public.ks_delete_teacher_secure(p_session_token text,p_teacher_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_delete_teacher(v_id,p_teacher_id);
end; $$;

create or replace function public.ks_manage_exam_schedule_secure(p_session_token text,p_schedule_id uuid,p_action varchar)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_manage_exam_schedule(v_id,p_schedule_id,p_action);
end; $$;

create or replace function public.ks_upsert_teacher_secure(
  p_session_token text,p_teacher_id uuid,p_nuptk varchar,p_nama_guru varchar,p_kelas_binaan varchar,p_pin_guru varchar
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'headmaster');
  return public.ks_upsert_teacher(v_id,p_teacher_id,p_nuptk,p_nama_guru,p_kelas_binaan,p_pin_guru);
end; $$;

create or replace function public.supervisor_delete_school_ks_secure(p_session_token text,p_school_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_delete_school_ks(v_id,p_school_id);
end; $$;

create or replace function public.supervisor_manage_cycle_secure(
  p_session_token text,p_action varchar,p_cycle_name varchar,p_start_date date,p_end_date date,p_notes text,p_cycle_id uuid
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_manage_cycle(v_id,p_action,p_cycle_name,p_start_date,p_end_date,p_notes,p_cycle_id);
end; $$;

create or replace function public.supervisor_submit_report_secure(
  p_session_token text,p_school_id uuid,p_cycle_id uuid,p_report_title text,p_report_period text,
  p_summary_findings text,p_follow_up_plan text
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_submit_report(v_id,p_school_id,p_cycle_id,p_report_title,p_report_period,p_summary_findings,p_follow_up_plan);
end; $$;

create or replace function public.supervisor_upsert_school_ks_secure(
  p_session_token text,p_school_id uuid,p_npsn varchar,p_nama_sekolah varchar,p_jenjang varchar,
  p_kecamatan varchar,p_nama_ks varchar,p_nip_ks varchar,p_pin_ks varchar
)
returns jsonb language plpgsql security definer set search_path=''
as $$ declare v_id uuid; begin
  v_id:=public.staff_require_role_session(p_session_token,'supervisor');
  return public.supervisor_upsert_school_ks(v_id,p_school_id,p_npsn,p_nama_sekolah,p_jenjang,p_kecamatan,p_nama_ks,p_nip_ks,p_pin_ks);
end; $$;

revoke all on function public.admin_delete_announcement(uuid,uuid) from public,anon,authenticated;
revoke all on function public.admin_delete_supervisor(uuid,uuid) from public,anon,authenticated;
revoke all on function public.admin_manage_school_npsn(uuid,varchar,uuid,varchar,varchar,varchar,varchar,varchar,varchar,varchar,uuid,boolean,boolean) from public,anon,authenticated;
revoke all on function public.admin_review_supervisor_report(uuid,uuid,varchar,text) from public,anon,authenticated;
revoke all on function public.admin_upsert_announcement_v2(uuid,uuid,varchar,text,varchar,varchar,varchar,integer,text,text) from public,anon,authenticated;
revoke all on function public.admin_upsert_supervisor(uuid,uuid,varchar,varchar,varchar,varchar) from public,anon,authenticated;
revoke all on function public.ks_create_exam_schedule_v2(uuid,uuid,varchar,date,time,time,jsonb) from public,anon,authenticated;
revoke all on function public.ks_delete_teacher(uuid,uuid) from public,anon,authenticated;
revoke all on function public.ks_manage_exam_schedule(uuid,uuid,varchar) from public,anon,authenticated;
revoke all on function public.ks_upsert_teacher(uuid,uuid,varchar,varchar,varchar,varchar) from public,anon,authenticated;
revoke all on function public.supervisor_delete_school_ks(uuid,uuid) from public,anon,authenticated;
revoke all on function public.supervisor_manage_cycle(uuid,varchar,varchar,date,date,text,uuid) from public,anon,authenticated;
revoke all on function public.supervisor_submit_report(uuid,uuid,uuid,text,text,text,text) from public,anon,authenticated;
revoke all on function public.supervisor_upsert_school_ks(uuid,uuid,varchar,varchar,varchar,varchar,varchar,varchar,varchar) from public,anon,authenticated;

grant execute on function public.admin_delete_announcement_secure(text,uuid) to anon,authenticated;
grant execute on function public.admin_delete_supervisor_secure(text,uuid) to anon,authenticated;
grant execute on function public.admin_manage_school_npsn_secure(text,varchar,uuid,varchar,varchar,varchar,varchar,varchar,varchar,varchar,uuid,boolean,boolean) to anon,authenticated;
grant execute on function public.admin_review_supervisor_report_secure(text,uuid,varchar,text) to anon,authenticated;
grant execute on function public.admin_upsert_announcement_v2_secure(text,uuid,varchar,text,varchar,varchar,varchar,integer,text,text) to anon,authenticated;
grant execute on function public.admin_upsert_supervisor_secure(text,uuid,varchar,varchar,varchar,varchar) to anon,authenticated;
grant execute on function public.ks_create_exam_schedule_v2_secure(text,uuid,varchar,date,time,time,jsonb) to anon,authenticated;
grant execute on function public.ks_delete_teacher_secure(text,uuid) to anon,authenticated;
grant execute on function public.ks_manage_exam_schedule_secure(text,uuid,varchar) to anon,authenticated;
grant execute on function public.ks_upsert_teacher_secure(text,uuid,varchar,varchar,varchar,varchar) to anon,authenticated;
grant execute on function public.supervisor_delete_school_ks_secure(text,uuid) to anon,authenticated;
grant execute on function public.supervisor_manage_cycle_secure(text,varchar,varchar,date,date,text,uuid) to anon,authenticated;
grant execute on function public.supervisor_submit_report_secure(text,uuid,uuid,text,text,text,text) to anon,authenticated;
grant execute on function public.supervisor_upsert_school_ks_secure(text,uuid,varchar,varchar,varchar,varchar,varchar,varchar,varchar) to anon,authenticated;

commit;
