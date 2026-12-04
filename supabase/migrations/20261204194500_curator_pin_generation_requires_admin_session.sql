drop function if exists public.admin_generate_curator_pin(uuid, uuid);

create or replace function public.admin_generate_curator_pin(
  p_admin_session_token text,
  p_school_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_pin text;
  v_random bytea;
  v_school record;
  v_admin_role text;
  v_admin_id uuid;
begin
  if p_admin_session_token is null or length(p_admin_session_token) < 40 then
    return jsonb_build_object('success', false, 'message', 'Sesi Admin tidak valid. Silakan masuk kembali.');
  end if;

  select sa.id, sa.role into v_admin_id, v_admin_role
  from public.staff_monitoring_sessions ms
  join public.staff_accounts sa on sa.id = ms.staff_id
  where ms.token_hash = extensions.digest(convert_to(p_admin_session_token, 'UTF8'), 'sha256')
    and ms.expires_at > now()
    and ms.revoked_at is null
    and sa.is_active = true
  limit 1;

  if v_admin_role is distinct from 'super_admin' then
    return jsonb_build_object('success', false, 'message', 'Akses ditolak: hanya Admin Dinas dengan sesi aktif yang dapat membuat PIN kurator.');
  end if;

  select id, npsn, nama_sekolah, curator_access_active
  into v_school
  from public.schools
  where id = p_school_id
  limit 1;

  if not found then
    return jsonb_build_object('success', false, 'message', 'Sekolah tidak ditemukan.');
  end if;

  if coalesce(v_school.curator_access_active, false) = false then
    return jsonb_build_object('success', false, 'message', 'Aktifkan akses kurator sekolah terlebih dahulu.');
  end if;

  v_random := extensions.gen_random_bytes(4);
  v_pin := lpad((
    (
      get_byte(v_random, 0)::bigint * 16777216 +
      get_byte(v_random, 1)::bigint * 65536 +
      get_byte(v_random, 2)::bigint * 256 +
      get_byte(v_random, 3)::bigint
    ) % 900000 + 100000
  )::text, 6, '0');

  insert into public.curator_access_credentials(school_id, pin_hash, updated_at, updated_by)
  values (v_school.id, extensions.crypt(v_pin, extensions.gen_salt('bf', 12)), now(), v_admin_id)
  on conflict (school_id) do update
    set pin_hash = excluded.pin_hash,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by;

  update public.curator_auth_sessions
  set revoked_at = now()
  where school_id = v_school.id and revoked_at is null;

  return jsonb_build_object(
    'success', true,
    'pin', v_pin,
    'school_name', v_school.nama_sekolah,
    'npsn', v_school.npsn,
    'message', 'PIN baru berhasil dibuat. Catat dan sampaikan kepada Kepala Sekolah; PIN hanya ditampilkan satu kali.'
  );
end;
$function$;

revoke all on function public.admin_generate_curator_pin(text, uuid) from public;
grant execute on function public.admin_generate_curator_pin(text, uuid) to anon, authenticated;
