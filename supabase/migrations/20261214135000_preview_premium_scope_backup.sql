-- Scoped pre-migration snapshot for the KITAPANDU Premium entitlement changes.
-- This is not a full project backup; it preserves only the rows and function definitions
-- that the following Preview migrations may alter. Stored in a non-exposed private schema.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE private.kitapandu_school_premium_subscriptions_backup_20261214 AS
SELECT * FROM public.school_premium_subscriptions;

CREATE TABLE private.kitapandu_school_access_flags_backup_20261214 AS
SELECT id, is_active, curator_access_active, updated_at
FROM public.schools;

CREATE TABLE private.kitapandu_independent_practice_sessions_backup_20261214 AS
SELECT * FROM public.independent_practice_sessions;

CREATE TABLE private.kitapandu_premium_functions_backup_20261214 AS
SELECT
  p.oid::regprocedure::text AS signature,
  pg_get_functiondef(p.oid) AS definition,
  p.proacl AS acl
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
  AND p.proname = ANY (ARRAY[
    'student_get_practice_schedules_secure',
    'student_start_practice_questions_secure',
    'student_submit_practice_attempt_secure',
    'public_get_school_practice_portal',
    'curator_login_with_access',
    'curator_login_by_npsn',
    'curator_get_workspace',
    'curator_manage_practice_schedule',
    'curator_submit_draft',
    'curator_change_password',
    'admin_generate_curator_pin',
    'admin_manage_school_npsn_secure',
    'staff_get_hierarchy_data'
  ]);

REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated;

COMMENT ON SCHEMA private IS
'Non-exposed scoped snapshots for KITAPANDU Preview Premium migration safety, 2026-12-14.';
