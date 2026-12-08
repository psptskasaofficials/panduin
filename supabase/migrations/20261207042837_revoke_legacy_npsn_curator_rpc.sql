-- Retire legacy NPSN-only curator RPCs.
-- The V1.1 UI authenticates with curator_login_with_access and must use a
-- digest-backed session token for workspace access. NPSN is an identifier,
-- not an authentication factor. These SECURITY DEFINER functions must not
-- remain executable by browser roles.
revoke all privileges on function public.curator_get_workspace(character varying)
  from public, anon, authenticated;

-- The current UI uses curator_login_with_access; this legacy NPSN-only
-- login helper is not an authenticated session issuer.
revoke all privileges on function public.curator_login_by_npsn(character varying, character varying)
  from public, anon, authenticated;

-- The legacy NPSN overload is not a session-authenticated entry point.
-- The token overload above is the only supported browser-facing contract.
revoke all privileges on function public.curator_manage_practice_schedule(
  character varying, character varying, uuid, character varying, character varying,
  character varying, integer, integer, date, date, character varying, boolean
) from public, anon, authenticated;

-- Retire the older NPSN + NIP login overload; V1.1 uses the current
-- login_with_access flow and digest-backed session tokens.
revoke all privileges on function public.curator_login_by_npsn(
  character varying, text, character varying
) from public, anon, authenticated;

-- The browser-facing draft submission must use the session-token overload.
revoke all privileges on function public.curator_submit_draft(
  character varying, uuid, character varying, character varying, character varying,
  character varying, character varying, character varying, character varying,
  character varying, character varying, text, character varying, jsonb, text,
  jsonb, jsonb, text, text, uuid, integer, jsonb, integer, character varying, jsonb
) from public, anon, authenticated;
