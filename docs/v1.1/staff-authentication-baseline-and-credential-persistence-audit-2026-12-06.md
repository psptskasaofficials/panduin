# Staff authentication baseline and credential-persistence audit — 2026-12-06

## Scope
Read-only source and migration-chain audit on branch `feat/pandu-tka-v1-1`, head before this audit commit `dc9e0ce626a73432546678980645c3b3030b43aa`. This note records additional blockers discovered while reconstructing the staff/curator session contract. No database, production, or application behavior was changed by this audit.

## Findings

### 1. Staff login issues a session token, but its SQL implementation is absent from the checked-in migration chain
- `src/App.tsx` calls `staff_login_with_pin(p_login_id, p_pin)` during interactive login and during startup restoration.
- On success, the UI expects `success`, `staff`, optional `school`, `session_token`, and `session_expires_at`.
- The UI passes `session_token` to multiple session-aware RPCs and the `panduin-api` Edge Function.
- Repository migration scan found no `CREATE FUNCTION` / `CREATE OR REPLACE FUNCTION` definition for `staff_login_with_pin`, no staff session table definition, and no definition for `staff_validate_monitoring_session(text)`.
- Migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` only grants EXECUTE on the validator; it does not create it. On a genuinely empty database, the grant itself fails if the function is absent.
- Therefore the checked-in migration chain does not establish the staff login/session baseline required by the UI and Edge Function. Do not infer that a function/table exists merely because it may exist in a previously provisioned database.

### 2. Staff PIN is persisted in browser localStorage
- `StoredAuthPayload` in `src/App.tsx` includes `staffCreds: { loginId, pin }`.
- Interactive staff login writes the raw PIN into `pandu_tka_auth_v1` via `localStorage`.
- Startup restoration reads that stored PIN and calls `staff_login_with_pin` again to mint a fresh session.
- This means the credential is recoverable by JavaScript executing in the same origin and can be exposed by XSS, malicious browser extensions, shared-device access, or accidental local profile disclosure. It also leaves a reusable credential after the user closes the tab/browser.
- The session token itself is also placed inside the serialized `staffSession` object in localStorage, although the code comment specifically describes only the student token as memory-only.
- Recommended direction: do not persist staff PIN or raw staff session token in localStorage. Prefer an appropriately secured server-managed session cookie where architecture permits; otherwise keep the token in memory and require re-authentication after reload. If a refresh mechanism is required, use a narrowly scoped, revocable refresh credential with explicit threat-model review. Clear legacy persisted credential fields on successful upgrade/logout. Never log PINs or tokens.

### 3. Legacy staff RPCs still trust caller-supplied actor IDs
Active UI callsites in `StaffHierarchyDashboard.tsx` and `QuestionBankManager.tsx` pass identifiers such as:
- `p_admin_id: staff.id`
- `p_supervisor_id: staff.id`
- `p_ks_id: staff.id`
- `p_teacher_id: staff.id`
- `p_staff_id: staff.id`

Examples include supervisor and school administration, teacher/student management, cycles, exam schedules, exam tokens, check-ins, journal entries, and question-bank operations. Several SQL definitions accept these IDs and look up an active row, but a browser-supplied UUID is not proof that the caller owns that identity. The question-bank functions in `20261202_question_bank_security_and_preview_rpc.sql` are explicit examples: `staff_get_questions_v2`, `staff_upsert_question_v3`, and `staff_delete_question` accept `p_staff_id`.

The monitoring UI already sends `p_session_token` for some operations, so the app has mixed authentication contracts. Do not fix this by merely changing one RPC or by trusting the staff object in browser memory. All privileged staff RPCs must authenticate the presented session server-side, derive the actor ID and role from that validated session, and enforce hierarchy/school ownership on every operation.

### 4. Logout does not visibly revoke the server-side staff session
- `handleLogout` in `src/App.tsx` clears local persisted auth and in-memory UI state.
- The inspected handler does not call a server-side staff logout/revocation RPC.
- Until a server-side revocation contract exists and is invoked, logout is client-side cleanup only; an already-issued token may remain valid until expiry or administrative revocation.
- Add a server-side staff logout/revoke action that revokes only the presented session, then clear local state regardless of network outcome. Define behavior for expired, malformed, and already-revoked tokens.

### 5. Additional session-aware calls require exact contract inventory
- `staff_get_hierarchy_data` and `staff_get_supervisor_reports` are called with `p_session_token`; their migration definitions and return shapes must be included in the same signature/security matrix as monitoring RPCs.
- `staff_get_student_diagnostic_report` is called with `p_session_token` and `p_student_id`; verify that the validated actor's scope authorizes the requested student.
- Curator workspace, schedule management, and logout have the previously documented missing/mismatched contracts. Curator session creation in `curator_login_with_access` stores a SHA-256 token digest and an 8-hour expiry; all curator actions should use one consistent validator and school ownership checks.

## Required remediation sequence
1. Reconstruct the canonical staff session schema and login flow from verified source behavior: random token generation, SHA-256 digest storage, expiry, revocation, active-account checks, role binding, one-session/multi-session policy, and exact response JSON. Do not invent columns or assume an external baseline.
2. Implement one canonical staff session validator. It must reject missing, malformed, expired, revoked, inactive-account, and role-ineligible sessions; return actor identity/role/scope only after validation.
3. Migrate every privileged staff RPC to token-based authorization and derive actor IDs server-side. Re-check cross-school, hierarchy, role, and record ownership for both reads and writes. Revoke obsolete insecure overloads and grants.
4. Add staff logout/revocation and curator logout with per-session revocation.
5. Remove PIN/session-token persistence from localStorage; plan safe migration/cleanup for existing stored payloads.
6. Add PostgreSQL integration tests for login, expiry, revocation, inactive accounts, wrong roles, forged actor IDs, cross-school access, unauthorized student IDs, logout, and concurrent sessions.
7. Replay the complete migration chain from empty PostgreSQL 17 at least twice and run all relevant tests before considering any target-project migration.

## Safety and project boundaries
- This is a source audit only. No SQL was applied.
- Do not access or modify V1 production project `ylwvjdvteqsdudrhuosd`.
- Dedicated V1.1 target `mpigeujogzqahwtwojiu` remains isolated and empty until clean-room prerequisites pass.
- Do not merge PR #11, change `main`, deploy, change domains, or alter production RPC behavior without separate explicit approval.
- Question Generator remains disabled.
