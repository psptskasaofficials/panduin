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


## Preview completion update

### Database changes applied to PANDU TKA V1.1 Preview only

Target project: `mpigeujogzqahwtwojiu`.

Applied in order:
- `preview_premium_scope_backup_20261214` — private, non-exposed scoped snapshot of 4 existing Premium subscription rows, school access flags, the practice-session table (0 rows), and 18 affected function definitions. This is a scoped rollback aid, not a full project backup.
- `school_premium_application_ks_only_20261214` — KS-only Premium application flow.
- `strict_premium_gate_independent_practice_20261214` — strict entitlement gate for Tes Mandiri; session start records `premium_authorized_at_start`, allowing an already-started attempt to be submitted after Premium expires.
- `strict_premium_gate_curator_studio_20261214` — strict entitlement checks for audited Studio RPC entry points.
- `manage_premium_atomic_audit_20261214` — atomic Premium lifecycle RPC, append-only audit table, one-active-row-per-school index, and read-only school entitlement indicator.
- `preserve_premium_grantor_history_20261214` — keeps the original activation grantor while later operators are captured in audit events.

### Additional UI/API hardening

- Removed the duplicate `Manage Paket Premium` activation/deactivation panel from the PANDU Admin dashboard.
- The school Premium checkbox is readonly; its value is now derived from the live entitlement in hierarchy data.
- The secure school-management RPC is no longer callable by anon/authenticated clients; only the trusted Edge Function service role can call it.
- Removed the legacy curator Premium request path. The API now directs Premium applications to the KS dashboard tab.
- Studio Premium endpoints require an active school and non-null, valid start/end dates. Legacy manual pending rows are excluded from the KS application queue.
- Manage now supports activation, extension, cancellation, KS application rejection, and per-school audit history. Mutations require an active `super_admin` session and are performed in one database transaction.
- PIN reset remains Manage-only and is gated by the current Premium entitlement.

### Live Preview backend verification

- Supabase Edge Function `panduin-api` deployed to Preview as version 14; `verify_jwt=true`.
- Retrieved deployed source confirms the KS-only application redirect, strict end-date check, legacy pending filter, and blocked legacy mutation.
- Invalid-session smoke checks returned `ROLE_FORBIDDEN` / `SESSION_INVALID`; no mutation occurred.
- Audit table has RLS enabled and no direct SELECT privilege for anon/authenticated.
- One of two Preview schools currently has a valid Premium entitlement; there are zero open practice sessions.
- Original grantor assignment remains only on activation; extension/cancellation/rejection actors are recorded in audit events.

### Validation

GitHub Actions run 82 completed successfully for commit `ad80ecd35b77436196b5f04314275c56f9b2cf66`:
- TypeScript and production build: success
- Lint: success
- Regression tests: success
- Manage server endpoint type-check: success

Run URL: https://github.com/psptskasaofficials/panduin/actions/runs/49221691285

### Remaining release checks

- Cloudflare Pages Preview deployment and browser smoke test are not verified from the available connection. Do not claim the Manage Preview URL is live until checked in Cloudflare Pages.
- A positive end-to-end activation test still requires a real active super_admin Manage session. No PIN or credential was accessed or changed during this work.
- Do not switch Production, configure DNS/custom domains, merge to `main`, or touch the V1 database without separate authorization.
