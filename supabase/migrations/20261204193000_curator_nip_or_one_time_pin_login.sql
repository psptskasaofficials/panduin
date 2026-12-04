-- Separate, one-time issued PIN credentials for schools without a headmaster NIP.
create table if not exists public.curator_access_credentials (
  school_id uuid primary key references public.schools(id) on delete cascade,
  pin_hash text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.staff_accounts(id)
);

alter table public.curator_access_credentials enable row level security;
revoke all on table public.curator_access_credentials from public, anon, authenticated;

create or replace function public.admin_generate_curator_pin(
  p_admin_id uuid,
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
begin
  if not exists (
    select 1 from public.staff_accounts
    where id = p_admin_id and role = 'super_admin' and is_active = true
  ) then
    return jsonb_build_object('success', false, 'message', 'Akses ditolak: hanya Admin Dinas yang dapat membuat PIN kurator.');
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
  values (v_school.id, extensions.crypt(v_pin, extensions.gen_salt('bf', 12)), now(), p_admin_id)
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

revoke all on function public.admin_generate_curator_pin(uuid, uuid) from public;
grant execute on function public.admin_generate_curator_pin(uuid, uuid) to anon, authenticated;

create or replace function public.curator_login_with_access(
  p_npsn varchar,
  p_credential text,
  p_login_method varchar,
  p_author_name varchar default 'Pendidik Sekolah'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_school public.schools%rowtype;
  v_npsn text := trim(coalesce(p_npsn, ''));
  v_credential text := coalesce(p_credential, '');
  v_method text := lower(trim(coalesce(p_login_method, '')));
  v_pin_hash text;
  v_token text;
  v_locked_until timestamptz;
  v_failed integer;
  v_valid boolean := false;
begin
  if v_npsn = '' or v_credential = '' or v_method not in ('nip', 'pin') then
    return jsonb_build_object('success', false, 'message', 'NPSN dan kredensial login wajib diisi.');
  end if;

  select locked_until into v_locked_until
  from public.curator_auth_attempts where npsn = v_npsn;

  if v_locked_until is not null and v_locked_until > now() then
    return jsonb_build_object('success', false, 'message', 'Terlalu banyak percobaan login. Coba kembali setelah 15 menit.');
  end if;

  select * into v_school
  from public.schools
  where trim(npsn) = v_npsn
  limit 1;

  if found and coalesce(v_school.curator_access_active, false) then
    if v_method = 'nip' then
      v_valid := coalesce(v_school.nip_kepsek, '') <> '' and v_credential = v_school.nip_kepsek;
    elsif v_method = 'pin' then
      select pin_hash into v_pin_hash
      from public.curator_access_credentials
      where school_id = v_school.id;
      v_valid := v_pin_hash is not null
        and extensions.crypt(v_credential, v_pin_hash) = v_pin_hash
        and v_credential ~ '^[0-9]{6}$';
    end if;
  end if;

  if not v_valid then
    insert into public.curator_auth_attempts(npsn, failed_attempts, locked_until, updated_at)
    values (v_npsn, 1, null, now())
    on conflict (npsn) do update
      set failed_attempts = case
            when public.curator_auth_attempts.locked_until is not null
                 and public.curator_auth_attempts.locked_until <= now() then 1
            else public.curator_auth_attempts.failed_attempts + 1
          end,
          locked_until = case
            when (case
              when public.curator_auth_attempts.locked_until is not null
                   and public.curator_auth_attempts.locked_until <= now() then 1
              else public.curator_auth_attempts.failed_attempts + 1
            end) >= 5 then now() + interval '15 minutes'
            else null
          end,
          updated_at = now()
    returning failed_attempts into v_failed;

    return jsonb_build_object('success', false, 'message', 'NPSN atau kredensial login tidak sesuai, atau akses kurator belum diaktifkan.');
  end if;

  delete from public.curator_auth_attempts where npsn = v_npsn;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.curator_auth_sessions(school_id, token_hash, expires_at)
  values (
    v_school.id,
    encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex'),
    now() + interval '8 hours'
  );

  return jsonb_build_object(
    'success', true,
    'session_token', v_token,
    'session_expires_at', now() + interval '8 hours',
    'must_change_password', false,
    'school', jsonb_build_object(
      'id', v_school.id,
      'npsn', v_school.npsn,
      'nama_sekolah', v_school.nama_sekolah,
      'jenjang', coalesce(v_school.jenjang, 'SD'),
      'kecamatan', v_school.kecamatan,
      'kabupaten', v_school.kabupaten,
      'curator_access_active', v_school.curator_access_active
    ),
    'author_name', coalesce(nullif(trim(p_author_name), ''), 'Pendidik ' || v_school.nama_sekolah)
  );
end;
$function$;

revoke all on function public.curator_login_with_access(varchar, text, varchar, varchar) from public;
grant execute on function public.curator_login_with_access(varchar, text, varchar, varchar) to anon, authenticated;
