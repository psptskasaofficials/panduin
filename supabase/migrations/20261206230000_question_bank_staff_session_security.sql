begin;

create or replace function public.staff_require_any_role_session(
  p_session_token text,
  p_allowed_roles text[]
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
  if v_staff_id is null or not (v_role = any(p_allowed_roles)) then
    raise exception 'Akses ditolak: peran staf tidak diizinkan.';
  end if;
  return v_staff_id;
end;
$$;
revoke all on function public.staff_require_any_role_session(text,text[]) from public,anon,authenticated;

create or replace function public.staff_get_questions_v2_secure(
  p_session_token text,p_mapel varchar,p_jenjang varchar
)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_staff_id uuid;
begin
  v_staff_id:=public.staff_require_any_role_session(
    p_session_token,array['teacher','headmaster','supervisor','super_admin']
  );
  return public.staff_get_questions_v2(v_staff_id,p_mapel,p_jenjang);
end;
$$;

create or replace function public.staff_upsert_question_v3_secure(
  p_session_token text,p_question_id uuid,p_mapel varchar,p_level_code varchar,p_question_type varchar,
  p_competency_indicator text,p_stimulus_type varchar,p_stimulus_data jsonb,p_question_text text,
  p_options_json jsonb,p_correct_answer jsonb,p_hint_text text,p_explanation_text text,
  p_is_official_exam boolean,p_is_drill_available boolean,p_elemen varchar,p_sub_elemen varchar,p_jenjang varchar
)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_staff_id uuid;
begin
  v_staff_id:=public.staff_require_any_role_session(
    p_session_token,array['teacher','headmaster','supervisor','super_admin']
  );
  return public.staff_upsert_question_v3(
    v_staff_id,p_question_id,p_mapel,p_level_code,p_question_type,p_competency_indicator,
    p_stimulus_type,p_stimulus_data,p_question_text,p_options_json,p_correct_answer,
    p_hint_text,p_explanation_text,p_is_official_exam,p_is_drill_available,
    p_elemen,p_sub_elemen,p_jenjang
  );
end;
$$;

create or replace function public.staff_delete_question_secure(p_session_token text,p_question_id uuid)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_staff_id uuid;
begin
  v_staff_id:=public.staff_require_any_role_session(
    p_session_token,array['super_admin','supervisor']
  );
  return public.staff_delete_question(v_staff_id,p_question_id);
end;
$$;

revoke all on function public.staff_get_questions(uuid,varchar) from public,anon,authenticated;
revoke all on function public.staff_get_questions_v2(uuid,varchar,varchar) from public,anon,authenticated;
revoke all on function public.staff_upsert_question(uuid,uuid,varchar,varchar,varchar,text,varchar,jsonb,text,jsonb,jsonb,text,text,boolean,boolean) from public,anon,authenticated;
revoke all on function public.staff_upsert_question_v2(uuid,uuid,varchar,varchar,varchar,text,varchar,jsonb,text,jsonb,jsonb,text,text,boolean,boolean,varchar,varchar) from public,anon,authenticated;
revoke all on function public.staff_upsert_question_v3(uuid,uuid,varchar,varchar,varchar,text,varchar,jsonb,text,jsonb,jsonb,text,text,boolean,boolean,varchar,varchar,varchar) from public,anon,authenticated;
revoke all on function public.staff_delete_question(uuid,uuid) from public,anon,authenticated;

grant execute on function public.staff_get_questions_v2_secure(text,varchar,varchar) to anon,authenticated;
grant execute on function public.staff_upsert_question_v3_secure(text,uuid,varchar,varchar,varchar,text,varchar,jsonb,text,jsonb,jsonb,text,text,boolean,boolean,varchar,varchar,varchar) to anon,authenticated;
grant execute on function public.staff_delete_question_secure(text,uuid) to anon,authenticated;

commit;
