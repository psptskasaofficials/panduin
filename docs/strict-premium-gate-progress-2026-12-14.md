# Strict Premium gate implementation progress — 2026-12-14

Branch: `feat/kitapandu-manage-preview`

## Changes committed to Preview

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
- `supabase/migrations/20261214153000_strict_premium_gate_curator_studio.sql`
  - Replaces the legacy checkbox authorization predicate with the strict Premium helper in audited Studio paths: curator login variants, workspace, schedule management, draft submission, curator password change, and curator PIN generation.
  - Fails closed if an expected live predicate or function signature is absent.
  - Does not change regular student/staff login or official TKA exam functions.
- Manage-only Reset PIN:
  - Adds `functions/api/manage-curator-pin.ts`, which accepts only the Manage HttpOnly cookie and validates an active `super_admin` session before proxying the request server-to-server.
  - Uses the existing server-side bcrypt PIN generation and session revocation function.
  - Shows the PIN once in Manage; the UI does not persist it.
  - Removes the old Reset PIN button and PIN display modal from `StaffHierarchyDashboard`.
  - The `panduin-api` Edge Function rejects browser-origin requests for the PIN-generation action.
- `tests/unit/manage-auth-contract.test.mjs`
  - Covers strict entitlement boundaries, protected practice and curator RPC paths, unchanged regular TKA login, Manage-only PIN reset, and removal of the PANDU dashboard PIN action.

## Validation

GitHub Actions validation run for commit `2bbf89f2cc727be5f14f6dcf47641e63f009eea9` completed successfully:
- TypeScript and production build: success
- Lint: success
- Regression tests: success
- Manage server endpoint type-check: success

Run URL: https://github.com/psptskasaofficials/panduin/actions/runs/49215091857

## Additional Preview hardening

- Static review found the legacy `admin_set_school_premium_subscription` mutation still listed in the PANDU Edge Function allowlist.
- The action is now explicitly rejected with HTTP 409 and removed from the Admin mapping-action allowlist. The read-only `admin_list_school_premium_subscriptions` path remains available to the Manage proxy.
- Added a contract test to prevent the legacy activation path from being re-enabled accidentally.
- This closes the old API path; atomic activation/extension/cancellation is still not implemented in Manage.

## Still pending

- The migrations have NOT been applied to the Supabase Preview database.
- The school NPSN checkbox is not yet read-only. Keep it unchanged until the migration is applied and Studio access is tested end-to-end.
- Premium activation, extension, and cancellation in Manage remain disabled until atomic transaction and audit-log functions are implemented and tested.
- The Preview site deployment and live UI smoke test have not been verified in this step.

## Safety

No hosted database migration was run. No V1 database, `main`, Production branch, production deployment, DNS, or domain configuration was changed. Existing Murid/Guru/KS/Pengawas/Admin authentication and regular TKA exam workflows were not modified by these changes.
