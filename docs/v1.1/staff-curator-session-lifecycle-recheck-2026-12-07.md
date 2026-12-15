# V1.1 staff and curator session lifecycle recheck — 2026-12-07

## Scope and source revision

Read-only recheck of the V1.1 branch after the prior staff/curator RPC audits.

- Repository: `psptskasaofficials/panduin`
- Branch: `feat/pandu-tka-v1-1`
- Audited head: `f641a24f6295531de46c0133645d374ec128725c`
- PR #11 remains Draft, open, unmerged, based on `main`.
- No application code, SQL, database, production project, deployment, or feature flag was changed during this recheck.

## Confirmed staff lifecycle

### Login and browser persistence

In `src/App.tsx`:

- `StoredAuthPayload` includes `staffSession` and `staffCreds: { loginId, pin }` (lines 61–68).
- Startup restoration reads the stored login ID and PIN and calls `staff_login_with_pin` again (lines 273–287).
- Interactive login calls the same RPC (lines 540–543), then persists both the returned session object and the raw PIN (lines 552–562).
- The returned `staffSession` contains `session_token` and `session_expires_at`; it is serialized through the same localStorage helper. Thus both the reusable PIN and bearer session token are accessible to same-origin JavaScript and browser extensions with access to the profile.
- The source comment at line 136 says the student login token is memory-only; it does not establish the same protection for staff credentials.

This confirms a credential-persistence defect, not merely a theoretical possibility. A remediation must remove both staff PIN and staff bearer token from persistent browser storage. If there is no approved secure server-managed cookie/refresh design, the safe fallback is memory-only staff session state and re-authentication after reload. A compatibility cleanup must delete legacy `staffCreds` and `staffSession` fields without reusing their contents.

### Logout

`handleLogout` in `src/App.tsx` (lines 576–598) clears local storage and React state. It does not call a server-side staff logout/revocation RPC. Staff logout is therefore local client cleanup only in the inspected implementation; it does not prove that an issued server token is revoked.

Required behavior:
1. Add a server-side action that revokes only the presented staff session.
2. Call it before local cleanup when possible; always complete local cleanup even if the network request fails.
3. Make the server reject the token after successful revocation.
4. Ensure logout does not revoke other active sessions for the same staff account unless an explicit “log out all devices” policy is designed.

The checked-in migration chain previously audited contains no staff session baseline or `staff_validate_monitoring_session(text)` implementation. The GRANT-only migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` still does not create the validator.

## Confirmed curator lifecycle

### Login and token persistence

In `src/components/CuratorPortal.tsx`:

- Login calls `curator_login_with_access(p_npsn, p_credential, p_login_method, p_author_name)` (lines 249–254).
- On success, the raw `session_token` is stored in React state and also in `sessionStorage` (lines 261–267).
- Workspace loading passes the token to `curator_get_workspace(p_session_token)` (lines 165–171).
- Schedule create/toggle operations pass the token to `curator_manage_practice_schedule` (lines 491–499 and 515–522).
- Logout calls `curator_logout(p_session_token)` and then clears local state/sessionStorage (lines 564–573).

The SQL migration `20261204193000_curator_nip_or_one_time_pin_login.sql` creates `curator_login_with_access`, stores a SHA-256 digest of the issued token in `curator_auth_sessions` (lines 158–161), and returns an eight-hour expiry (line 168). The digest-at-rest design is appropriate, but storing the raw bearer token in sessionStorage still exposes it to same-origin JavaScript. SessionStorage is shorter-lived than localStorage but is not an XSS boundary.

### Workspace and logout contract gap

- `20261202_curator_access_message_update.sql` defines `curator_get_workspace(p_npsn varchar)`, not the token-based argument used by the UI and Edge Function.
- The existing NPSN-only workspace contract is not equivalent to session authentication. NPSN is a school identifier, not proof of possession of an authenticated curator session.
- The active UI calls `curator_manage_practice_schedule` and `curator_logout`; implementations were not found in the previously completed migration-chain scan.
- Do not add success-shaped stubs or retain an executable NPSN-only SECURITY DEFINER workspace path as a compatibility workaround.

The replacement workspace, schedule, and logout functions must all validate the same token digest, expiry and revocation state; bind the session to the active school and curator-access state; and constrain every returned or modified row to that school.

## Current callsite surface to remediate

The active staff dashboard has session-token reads for hierarchy, governance, and supervisor reports, but its write paths still send browser-supplied actor IDs. The source recheck confirmed these groups:

- Admin: supervisor CRUD, school/NPSN management, announcement CRUD, supervisor-report review.
- Supervisor: school/Headmaster management, cycle create/update/close/reopen/delete, report submission.
- Headmaster: teacher CRUD and exam-schedule create/manage.
- Teacher: student CRUD/import, exam-token create/toggle, check-in replies, journal creation.

These callsites must be converted as a coherent authorization boundary. The SQL functions must derive actor ID, role, and school/hierarchy scope from a validated session rather than trusting `p_admin_id`, `p_supervisor_id`, `p_ks_id`, `p_teacher_id`, or `p_staff_id` supplied by the browser. Every read and write must independently enforce record ownership and scope. Legacy overload grants must be revoked only after replacement functions and tests exist.

## Implementation sequence

1. Reconstruct the staff session schema and login contract from verified source and existing schema evidence; do not guess columns or assume an external database baseline.
2. Implement one canonical staff validator with token digest, expiry, revocation, active-account and role checks, returning a minimal trusted actor/scope object.
3. Add per-session staff logout/revocation and migrate every privileged staff RPC/callsite to the session-token contract.
4. Remove staff PIN/session-token persistence from localStorage and clear legacy stored fields safely.
5. Align curator workspace, schedule management and logout on the existing digest-based curator session model; revoke obsolete NPSN-only execution grants.
6. Remove raw curator bearer-token persistence from sessionStorage unless a reviewed secure cookie design is implemented; otherwise keep it memory-only and require re-authentication after reload.
7. Add PostgreSQL integration tests for valid/invalid/expired/revoked/inactive/wrong-role sessions, forged actor IDs, cross-school access, unauthorized student access, session-specific logout, and concurrent sessions.
8. Replay the full baseline and all migrations from a genuinely empty PostgreSQL 17 database at least twice. Only after this gate passes may the dedicated V1.1 target be considered for a complete migration.

## Safety and release boundary

- This report is source inspection and documentation only.
- No SQL was applied to `mpigeujogzqahwtwojiu`; the dedicated V1.1 target remains isolated pending the clean-room gate.
- Existing V1 production project `ylwvjdvteqsdudrhuosd` remains out of scope and untouched.
- Do not merge PR #11, change `main`, deploy, change domains, modify V1 RPCs, or activate the question generator without separate explicit approval.
