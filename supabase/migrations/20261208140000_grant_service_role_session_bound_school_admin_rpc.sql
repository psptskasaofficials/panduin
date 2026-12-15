-- Permit the trusted Edge Function service role to use the session-bound school Admin RPC.
-- Browser roles continue to use the same wrapper; the legacy actor-ID RPC stays unavailable.
BEGIN;

REVOKE ALL ON FUNCTION public.admin_manage_school_npsn(
  uuid, character varying, uuid, character varying, character varying,
  character varying, character varying, character varying, character varying,
  character varying, uuid, boolean, boolean
) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.admin_manage_school_npsn_secure(
  text, character varying, uuid, character varying, character varying,
  character varying, character varying, character varying, character varying,
  character varying, uuid, boolean, boolean
) TO service_role;

COMMIT;
