-- Revoke active staff sessions whenever a staff PIN is changed.
-- The PIN hashing trigger runs BEFORE UPDATE; this trigger runs AFTER the hash is stored.
BEGIN;

CREATE OR REPLACE FUNCTION public.revoke_staff_sessions_after_pin_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF OLD.pin_code IS DISTINCT FROM NEW.pin_code THEN
    UPDATE public.staff_monitoring_sessions
    SET revoked_at = COALESCE(revoked_at, now())
    WHERE staff_id = NEW.id
      AND revoked_at IS NULL;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.revoke_staff_sessions_after_pin_change()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS staff_accounts_revoke_sessions_after_pin_change
ON public.staff_accounts;

CREATE TRIGGER staff_accounts_revoke_sessions_after_pin_change
AFTER UPDATE OF pin_code ON public.staff_accounts
FOR EACH ROW
WHEN (OLD.pin_code IS DISTINCT FROM NEW.pin_code)
EXECUTE FUNCTION public.revoke_staff_sessions_after_pin_change();

-- The legacy profile-only login has no session contract and is not used by the app.
-- Keep it unavailable to browser roles; /api/staff-session uses staff_login_with_pin.
REVOKE ALL ON FUNCTION public.staff_login(character varying, character varying)
FROM PUBLIC, anon, authenticated;

COMMIT;
