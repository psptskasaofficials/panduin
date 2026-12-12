-- V1.1: require a valid server-issued student session to change a password.
-- The legacy NISN-only entry points remain unavailable to browser roles.

create or replace function public.student_change_password(
  p_student_session_token text,
  p_old_password text,
  p_new_password text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_student public.students%rowtype;
  v_old text := pg_catalog.btrim(coalesce(p_old_password, ''));
  v_new text := pg_catalog.btrim(coalesce(p_new_password, ''));
  v_saved text;
begin
  if coalesce(pg_catalog.btrim(p_student_session_token), '') = '' then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'Sesi murid tidak valid. Silakan masuk kembali.');
  end if;

  -- Lock the matching session row so concurrent revocation cannot race this change.
  select s.student_id into v_student_id
  from public.student_auth_sessions s
  where s.token_hash = extensions.digest(
      pg_catalog.convert_to(p_student_session_token, 'UTF8'), 'sha256'
    )
    and s.revoked_at is null
    and s.expires_at > pg_catalog.now()
  limit 1
  for update;

  if v_student_id is null then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'Sesi murid telah berakhir. Silakan masuk kembali.');
  end if;

  select * into v_student
  from public.students
  where id = v_student_id
  for update;

  if not found then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'Data murid tidak ditemukan.');
  end if;

  v_saved := coalesce(nullif(pg_catalog.btrim(v_student.student_password), ''), pg_catalog.btrim(v_student.nisn));
  if v_saved ~ '^\$2[aby]\$' then
    if extensions.crypt(v_old, v_saved) is distinct from v_saved then
      return pg_catalog.jsonb_build_object('success', false, 'message', 'Password lama tidak sesuai.');
    end if;
  elsif v_saved is distinct from v_old then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'Password lama tidak sesuai.');
  end if;

  if pg_catalog.length(v_new) < 8 then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'Password baru minimal 8 karakter.');
  end if;

  update public.students
  set student_password = extensions.crypt(v_new, extensions.gen_salt('bf', 12)),
      must_change_password = false
  where id = v_student.id;

  -- Password rotation invalidates every prior student and monitoring session.
  update public.student_auth_sessions
  set revoked_at = pg_catalog.now()
  where student_id = v_student.id and revoked_at is null;

  update public.student_exam_monitoring_sessions
  set revoked_at = pg_catalog.now()
  where student_id = v_student.id and revoked_at is null;

  return pg_catalog.jsonb_build_object('success', true, 'message', 'Password murid berhasil diperbarui. Silakan masuk kembali.');
end;
$function$;

revoke all on function public.student_change_password(character varying, character varying, character varying) from public, anon, authenticated;
revoke all on function public.student_change_password_legacy(character varying, character varying, character varying) from public, anon, authenticated;
revoke all on function public.student_change_password(text, text, text) from public;
grant execute on function public.student_change_password(text, text, text) to anon, authenticated;
