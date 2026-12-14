# KITAPANDU Manage — authentication and Premium boundary

Status: design checkpoint for Preview only
Branch: feat/kitapandu-manage-preview
Base: feat/pandu-tka-v1-1

## Product boundary
- manage.kitapandu.id is a separate management surface.
- PANDU TKA V1.1 remains the school operations and assessment application.
- Manage owns Premium application review, activation, extension, cancellation, and termination.
- Only a validated super_admin may execute Premium administration.
- Pengawas may provision schools only within their existing jurisdiction; this does not grant Premium administration.
- Regular school access and exam workflows must remain independent of Premium status.
- Active Premium entitlement gates Studio Kurator and Tes Mandiri only.

## Session isolation
The existing Pages staff-session handler uses a host-only __Host- cookie with HttpOnly, Secure, SameSite=Lax, and a 12-hour maximum age. A host-only cookie is not shared between app.kitapandu.id and manage.kitapandu.id; this is desirable isolation.
Manage must issue and validate its own host-only cookie on its own origin. It must not read, copy, or depend on the PANDU TKA app cookie. It must not persist PINs or bearer tokens in browser storage.

## Authentication gate required before implementation
The current staff login contract is staff_login_with_pin(p_login_id, p_pin), returning a staff identity and session token. Manage may reuse credential verification only if the deployed V1.1 database contract is verified. After successful credential verification, the Manage server must independently validate the resulting session and require:
1. staff account exists and is active;
2. validated role is exactly super_admin;
3. session is unexpired and not revoked;
4. each Manage action revalidates the Manage session server-side.
Any non-super_admin session must be revoked and denied. Never trust a role, staff ID, or school ID supplied by the browser.

## Verified blocker
The checked-in migration inventory does not define the complete canonical staff-session baseline (staff_login_with_pin, session storage, validator, and revocation contract). Existing audit records explicitly identify this as a clean-database blocker. Therefore a new Manage login endpoint must not be wired to guessed RPCs or assumed columns.
Before implementing login, reconcile the actual V1.1 target schema and migration chain, then add a dedicated Manage session contract with hashed token storage, expiry, revocation, strict role validation, and tests. Do not apply migrations to any hosted database as part of this Preview work.

## Premium source of truth
school_premium_subscriptions is the only entitlement source. Entitlement is valid only when the school is active, subscription status is active, and starts_at <= now() AND now() < ends_at. The end timestamp must be non-null.
The legacy curator_access_active flag must not independently grant or deny entitlement once every Studio and Tes Mandiri server-side path has been migrated and tested. Do not remove or ignore the legacy flag prematurely.
Premium activation/extension/cancellation must be one database transaction, lock the target school/subscription rows as needed, and append an immutable audit event containing actor, action, school, timestamp, reason, and before/after state.

## No-regression boundary
Do not change student, teacher, headmaster, supervisor, or operational admin login; student exam tokens, exam schedules, start/confirmation, autosave, resume, submission, scoring, or reports; regular school operations for non-Premium schools; V1 database, main, production branch, DNS, or production deployment.
Question Generator remains inactive.

## Preview acceptance tests
- Only active super_admin can sign in to Manage.
- Teacher, headmaster, supervisor, operational admin, inactive staff, expired session, and revoked session are denied.
- Manage cookie is host-only and independent from the app cookie.
- Non-Premium active schools retain regular exam operations.
- Premium active schools can access Studio and Tes Mandiri.
- Expired, not-yet-started, cancelled, or inactive-school entitlements cannot access Studio or Tes Mandiri.
- Pengawas cannot activate Premium or manage schools outside their scope.
- Failed activation leaves the prior subscription state unchanged.
- All five existing role login flows and exam lifecycle tests pass unchanged.

## Preview implementation checkpoint — 2026-12-14

Implemented on the isolated branch:
- A Manage-only Pages session endpoint with a host-only HttpOnly cookie named __Host-kitapandu_manage_session.
- Login reuses the existing bcrypt-backed staff PIN verifier, then permits only an active super_admin. Other roles are immediately denied and the just-issued session is revoked.
- The Manage session endpoint validates the server-side session and supports revocation on logout.
- A server-side Premium read proxy validates the Manage cookie and allows only the read/list action. The browser never receives the bearer session token.
- A separate Manage React surface is selected only for /manage paths or the manage.kitapandu.id hostname. The existing PANDU TKA App component remains unchanged.
- Premium activation and all mutations intentionally remain disabled until an atomic transaction and immutable audit trail are implemented and tested.
- A dedicated GitHub Actions workflow validates this branch only and performs no deployment.

Database inspection was read-only against the dedicated V1.1 project. The active target contains staff login/session functions and the expected staff session table. The database migration ledger currently reports 29 applied entries; the actual catalog also contains the login/session functions. No database changes were made.

Current Preview scope is read-only Premium visibility. It is not yet connected to a custom domain or deployed. Do not treat the UI as production-ready until the branch validation workflow and browser-level role tests pass.


Security follow-up: Manage session lookup revokes a stale or role-ineligible session, and the Premium read proxy rejects cross-origin POST requests. These changes remain server-side and preserve the host-only cookie boundary.


## Premium application data finding

The live V1.1 target currently has no separate Premium application table. Its Premium-related tables are the subscription table and the separate school-question workflow tables. To preserve the agreed single source of truth, a school application should be represented as a pending row in school_premium_subscriptions (with school_id and application context in the appropriate fields), rather than introducing a second subscription/application ledger. The current Manage Preview lists the latest subscription state only; the school-side application submission workflow and the Manage decision workflow are not yet implemented.


## Admin Manager and Super Admin account management — Preview

Implemented on `feat/kitapandu-manage-preview`:
- `admin_manager` is an additional staff role, permitted to authenticate to the Manage surface only.
- The PANDU TKA `/api/staff-session` endpoint rejects and revokes Admin Manager sessions; the normal staff roles remain unchanged.
- Admin Manager may view Premium status and application information, but all Premium mutations remain Super Admin-only. Curator PIN reset remains Super Admin-only.
- Only an active Super Admin can list, create, edit, deactivate/reactivate, or reset the PIN of Admin Manager accounts.
- The same Super Admin-only provisioning flow can create an additional Super Admin account when explicitly selected. Existing Super Admin identities cannot be edited or deactivated through the Admin Manager controls; this preserves the last active Super Admin.
- Account PINs are generated with database cryptographic randomness, bcrypt-hashed before storage, and returned once to the Manage browser for secure handoff. PINs are not logged or persisted in browser storage.
- Deactivation and PIN reset revoke the target Admin Manager's existing sessions.
- An append-only `manage_staff_audit_events` table records account creation, edits, activation changes, and PIN resets. Direct table access is revoked and update/delete operations are blocked by a trigger.

Preview database migrations applied to `mpigeujogzqahwtwojiu`:
- `manage_admin_manager_accounts`
- `manage_admin_manager_session_revocation`

Read-only verification after migration:
- `staff_accounts_role_check` now includes `admin_manager`.
- The four Manage account RPCs exist.
- The immutable audit table and trigger exist.
- No `kitaadminin` account exists yet; no account row or initial PIN has been inserted directly.
- One active Super Admin remains.

The `kitaadminin` / **Admin Kita Pandu** Super Admin account must be created from the Manage account-creation UI after the Preview build is available. The UI generates its initial PIN once; save it securely at that time. Do not place the PIN in chat, source code, migration files, or logs.

No Production, `main`, DNS, V1 database, or Production deployment changes were made.


## Session isolation refinement — 2026-12-14

A security review identified that sharing the normal staff login session table with Admin Manager would allow a Manager token to be presented to unrelated staff RPCs. The Preview implementation now uses a separate `manage_admin_sessions` table for Admin Manager sessions.

- `manage_login_with_pin` authenticates active Super Admin and Admin Manager accounts with the same bcrypt credential verifier and shared login-attempt throttling.
- Super Admin Manage sessions are stored in `staff_monitoring_sessions` to remain compatible with the existing Super Admin-only Premium and curator PIN RPCs.
- Admin Manager Manage sessions are stored only in `manage_admin_sessions`; they cannot be validated by the normal PANDU TKA staff-session validator.
- The public `staff_login_with_pin` entry point now wraps the prior implementation and immediately revokes any just-created Admin Manager staff session, returning a Manage-only sign-in message. The renamed legacy function has execute privileges revoked from public, anon, and authenticated.
- Manage endpoints use `manage_validate_session` and `manage_revoke_session`.
- Admin Manager's school Premium overview uses a dedicated read-only RPC validated against Manage sessions. The KS application queue, Premium mutations, account administration, and curator PIN reset remain unavailable to Admin Manager.
- Deactivation and PIN reset revoke rows in `manage_admin_sessions`, not the normal staff session table.

Preview-only migrations applied:
- `manage_isolated_admin_sessions`
- `manage_readonly_premium_overview`

Read-only verification confirmed the separate session table and RPCs exist, the renamed legacy staff login function is not executable by anon, anon cannot read the Manager session table, invalid Manage sessions are rejected, and no Admin Manager or `kitaadminin` account has been inserted yet.
