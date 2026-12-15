-- Permanently revoke sessions when staff account activation or scope changes.
-- Re-activation or reassignment must require a fresh login.
BEGIN;

CREATE OR REPLACE FUNCTION public.revoke_staff_sessions_after_account_access_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF OLD.is_active IS DISTINCT FROM NEW.is_active
     OR OLD.role IS DISTINCT FROM NEW.role
     OR OLD.school_id IS DISTINCT FROM NEW.school_id THEN
    UPDATE public.staff_monitoring_sessions
    SET revoked_at = COALESCE(revoked_at, now())
    WHERE staff_id = NEW.id
      AND revoked_at IS NULL;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.revoke_staff_sessions_after_account_access_change()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS staff_accounts_revoke_sessions_after_access_change
ON public.staff_accounts;

CREATE TRIGGER staff_accounts_revoke_sessions_after_access_change
AFTER UPDATE OF is_active, role, school_id ON public.staff_accounts
FOR EACH ROW
WHEN (
  OLD.is_active IS DISTINCT FROM NEW.is_active
  OR OLD.role IS DISTINCT FROM NEW.role
  OR OLD.school_id IS DISTINCT FROM NEW.school_id
)
EXECUTE FUNCTION public.revoke_staff_sessions_after_account_access_change();

COMMIT;
