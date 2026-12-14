# Strict Premium gate implementation progress — 2026-12-14

Branch: `feat/kitapandu-manage-preview`

## Changes committed

- `supabase/migrations/20261214143000_strict_premium_gate_independent_practice.sql`
  - Adds `public.school_has_active_premium(uuid)`.
  - Strict entitlement requires an active school, `status='active'`, non-null `starts_at <= now()`, and non-null `ends_at > now()`.
  - Null `ends_at` is not treated as unlimited.
  - Applies the helper to:
    - `student_get_practice_schedules_secure`
    - `student_start_practice_questions_secure`
    - `student_submit_practice_attempt_secure`
    - `public_get_school_practice_portal`
  - Existing student session validation, practice session handling, question selection, answer validation and scoring logic are retained from the live definitions; only the Premium gate is added.
- `tests/unit/manage-auth-contract.test.mjs`
  - Adds static contract checks for the strict entitlement date boundaries, all four protected practice entry points, and non-modification of regular TKA login functions.

## Not yet complete

This is one bounded stage, not the full Premium security migration:
- Curator Studio login/workspace/schedule/draft paths still need one consistent strict predicate.
- Legacy NPSN overloads and the old `curator_access_active` dependency still need to be removed or safely isolated.
- Manage-only Premium mutations and Reset PIN are not implemented.
- The school NPSN checkbox and Reset PIN UI have deliberately not been changed yet.
- No test suite or build result is claimed; the GitHub workflow lookup returned no run for the latest commit.

## Safety

The migration file is committed to Preview only. It has NOT been applied to Supabase. No hosted database, V1 project, production branch, deployment, DNS, or domain configuration was changed. Existing Murid/Guru/KS/Pengawas/Admin authentication and regular TKA exam workflows were not modified by this migration.
