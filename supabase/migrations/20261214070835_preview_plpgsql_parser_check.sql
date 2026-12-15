CREATE OR REPLACE FUNCTION public._preview_plpgsql_parser_check()
RETURNS boolean
LANGUAGE plpgsql
AS $fn$
BEGIN
  RETURN true;
END;
$fn$;
DROP FUNCTION public._preview_plpgsql_parser_check();
