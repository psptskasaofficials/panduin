-- panduin-api validates the signed-in Admin's staff session using the service-role client.
-- Keep existing anon/authenticated grants for current client-side monitoring flows.
grant execute on function public.staff_validate_monitoring_session(text) to service_role;
