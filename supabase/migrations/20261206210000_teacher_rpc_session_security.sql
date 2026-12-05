begin;

create or replace function public.staff_require_role_session(
  p_session_token text,
  p_expected_role text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session jsonb;
  v_staff_id uuid;
  v_role text;
begin
  v_session := public.staff_validate_monitoring_session(p_session_token);
  if coalesce((v_session->>'success')::boolean,false) is not true then
    raise exception 'Sesi staf tidak valid atau telah berakhir.';
  end if;
  v_staff_id := nullif(v_session->'staff'->>'id','')::uuid;
  v_role := lower(coalesce(v_session->'staff'->>'role',''));
  if v_staff_id is null or v_role<>lower(trim(p_expected_role)) then
    raise exception 'Akses ditolak: peran staf tidak sesuai.';
  end if;
  return v_staff_id;
end;
$$;
revoke all on function public.staff_require_role_session(text,text) from public,anon,authenticated;

create or replace function public.teacher_bulk_import_students_secure(p_session_token text,p_students_json jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_bulk_import_students(v_teacher_id,p_students_json);
end;
$$;

create or replace function public.teacher_create_journal_entry_secure(p_session_token text,p_student_id uuid,p_activity text,p_teacher_note text)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_create_journal_entry(v_teacher_id,p_student_id,p_activity,p_teacher_note);
end;
$$;

create or replace function public.teacher_delete_student_secure(p_session_token text,p_student_id uuid)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_delete_student(v_teacher_id,p_student_id);
end;
$$;

create or replace function public.teacher_generate_exam_token_secure(
  p_session_token text,p_schedule_id uuid,p_token_label varchar,p_mapel_scope varchar,p_duration_minutes integer
)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_generate_exam_token(v_teacher_id,p_schedule_id,p_token_label,p_mapel_scope,p_duration_minutes);
end;
$$;

create or replace function public.teacher_reply_checkin_secure(p_session_token text,p_checkin_id uuid,p_reply_text text)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_reply_checkin(v_teacher_id,p_checkin_id,p_reply_text);
end;
$$;

create or replace function public.teacher_toggle_exam_token_secure(p_session_token text,p_token_id uuid,p_is_open boolean)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_toggle_exam_token(v_teacher_id,p_token_id,p_is_open);
end;
$$;

create or replace function public.teacher_upsert_student_secure(
  p_session_token text,p_student_id uuid,p_nisn varchar,p_nama_siswa varchar,p_kelas varchar,
  p_nama_ortu varchar,p_no_hp_ortu varchar,p_kode_wali varchar
)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_teacher_id uuid;
begin
  v_teacher_id:=public.staff_require_role_session(p_session_token,'teacher');
  return public.teacher_upsert_student(
    v_teacher_id,p_student_id,p_nisn,p_nama_siswa,p_kelas,p_nama_ortu,p_no_hp_ortu,p_kode_wali
  );
end;
$$;

revoke all on function public.teacher_bulk_import_students(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.teacher_create_journal_entry(uuid,uuid,text,text) from public,anon,authenticated;
revoke all on function public.teacher_delete_student(uuid,uuid) from public,anon,authenticated;
revoke all on function public.teacher_generate_exam_token(uuid,uuid,varchar,varchar,integer) from public,anon,authenticated;
revoke all on function public.teacher_reply_checkin(uuid,uuid,text) from public,anon,authenticated;
revoke all on function public.teacher_toggle_exam_token(uuid,uuid,boolean) from public,anon,authenticated;
revoke all on function public.teacher_upsert_student(uuid,uuid,varchar,varchar,varchar,varchar,varchar,varchar) from public,anon,authenticated;

grant execute on function public.teacher_bulk_import_students_secure(text,jsonb) to anon,authenticated;
grant execute on function public.teacher_create_journal_entry_secure(text,uuid,text,text) to anon,authenticated;
grant execute on function public.teacher_delete_student_secure(text,uuid) to anon,authenticated;
grant execute on function public.teacher_generate_exam_token_secure(text,uuid,varchar,varchar,integer) to anon,authenticated;
grant execute on function public.teacher_reply_checkin_secure(text,uuid,text) to anon,authenticated;
grant execute on function public.teacher_toggle_exam_token_secure(text,uuid,boolean) to anon,authenticated;
grant execute on function public.teacher_upsert_student_secure(text,uuid,varchar,varchar,varchar,varchar,varchar,varchar) to anon,authenticated;

commit;
