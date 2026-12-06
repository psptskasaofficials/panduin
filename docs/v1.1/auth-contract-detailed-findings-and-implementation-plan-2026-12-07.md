# V1.1 Auth Contract — Detailed Findings and Safe Implementation Plan

Date: 2026-12-07  
Repository: `psptskasaofficials/panduin`  
Branch: `feat/pandu-tka-v1-1`

## 1. Evidence checked in this pass

Reviewed the current branch's complete tracked SQL/schema-like file inventory. It contains:
- 41 files under `supabase/migrations/`;
- two draft SQL files under `docs/v1.1/`;
- eight SQL test files under `tests/sql/`;
- no standalone bootstrap schema dump, schema snapshot, ORM schema, or canonical initial-schema SQL file.

This means the repository does not currently provide a complete, authoritative blank-database definition of legacy tables such as `staff_accounts`, `schools`, and `students`. The first migration assumes several of those objects already exist; it is not a bootstrap migration.

## 2. Exact staff RPC mismatch

The first migration defines these legacy staff-facing functions with caller-supplied identity arguments:

| Function | Existing SQL signature |
|---|---|
| `staff_get_governance_data` | `(p_staff_id uuid)` |
| `staff_get_monitoring_overview` | `(p_staff_id uuid)` |
| `staff_get_scoped_report` | `(p_staff_id uuid, p_cycle_id uuid default null, p_supervisor_id uuid default null, p_school_id uuid default null, p_schedule_id uuid default null)` |

The current staff UI instead sends `p_session_token` to `staff_get_governance_data` and `staff_get_monitoring_overview`. These are not compatible overloads. The SQL definitions also query `staff_accounts` using the supplied ID; the browser-supplied ID must not be treated as proof of identity.

Other active staff UI calls use token-shaped contracts, including `staff_get_hierarchy_data`, `staff_get_supervisor_reports`, `staff_get_student_diagnostic_report`, and `staff_get_question_preview`. Their complete server definitions and authorization rules must be inventoried before any replacement is written.

## 3. Exact curator contract mismatch

### Login

`curator_login_with_access(varchar, text, varchar, varchar)`:
- checks a school and active curator access;
- verifies a PIN/access credential;
- stores a digest in `curator_auth_sessions.token_hash`;
- stores an eight-hour expiry;
- returns a raw `session_token` and `session_expires_at` to the client.

The access credential table is RLS-enabled and its table privileges are revoked from `public`, `anon`, and `authenticated`.

### Workspace

The currently defined `curator_get_workspace(character varying)` accepts `p_npsn`, selects a school by NPSN, checks `is_active` and `curator_access_active`, then returns drafts, schedules, and recent attempts for that school. It is declared `SECURITY DEFINER`. NPSN is not a session secret and cannot prove that the caller completed curator login.

The active UI passes `p_session_token`, so the client and migration disagree on the function contract. Do not resolve this by adding an NPSN fallback or by exposing workspace data to unauthenticated callers.

The active UI also invokes token-based `curator_manage_practice_schedule` and `curator_logout`; their definitions were not found in the reviewed migration inventory. They need an explicit token-validation and school-ownership contract.

## 4. Safe target contract (design, not yet implemented)

Before writing SQL, recover the real staff account schema and PIN/password verification mechanism from an authoritative V1 schema snapshot or a controlled schema export. Do not infer table columns or password hashing from UI code.

Once the schema is known, the target contract should have these properties:

1. **Opaque random bearer tokens:** generate cryptographically strong random tokens server-side; persist only a one-way digest.
2. **Bound identity:** each session references one existing staff/curator identity and its role/school scope. Never accept actor IDs from browser parameters as authority.
3. **Validation on every privileged operation:** require a live, unrevoked, unexpired session and re-check the account's active state and current role/scope.
4. **Ownership checks:** derive school/supervisor/headmaster/teacher scope from the validated session; check each requested record belongs to that scope.
5. **Least privilege:** revoke legacy insecure function execution grants only after secure replacements and tests exist. Do not use blanket grants or anonymous execution for privileged actions.
6. **Logout/revocation:** invalidate the server-side session, then clear in-memory browser state. Client-only logout is not session revocation.
7. **No token persistence in browser storage:** retain the existing memory-only bearer-token behavior until a reviewed refresh design exists.
8. **Fail closed:** malformed, unknown, expired, revoked, inactive, wrong-role, or out-of-scope sessions must not return protected data or mutate state.

## 5. Required verification matrix

Add database tests for:
- valid session, correct role and scope;
- malformed, unknown, expired, and revoked token;
- inactive staff account or school;
- wrong role;
- forged actor ID and forged school/supervisor IDs;
- cross-school read and write attempts;
- logout followed by attempted reuse;
- concurrent sessions and revocation behavior;
- privilege checks for `anon`, `authenticated`, and `service_role` as appropriate.

Also run a full clean-room replay of the complete migration chain from a genuinely empty PostgreSQL database. The existing CI checks selected isolated migrations and does not prove sequential replay of all 41 migrations.

## 6. Current action

No production or target SQL has been changed. The V1.1 target `mpigeujogzqahwtwojiu` remains empty (zero public tables and zero migration ledger entries at the last read-only check). This is intentional until the authoritative legacy schema and migration replay order are available.

**Gate: BLOCKED.** The next safe prerequisite is obtaining an authoritative schema-only export of the V1 database (no student rows, credentials, or personal data), or equivalent canonical schema source. Do not copy production data. Do not run migrations against V1 production.

## 7. Expanded call-site and full migration-definition recheck

A second pass scanned all 41 SQL migrations on this branch and the active UI/Edge Function call sites. This confirms the following exact gaps in the tracked migration chain:

| Active call / function | Evidence in tracked migrations | Finding |
|---|---|---|
| `staff_login_with_pin(p_login_id, p_pin)` | No function definition found | Staff login contract and token issuance are not reconstructable from this migration chain. |
| `staff_validate_monitoring_session(p_session_token)` | Only an EXECUTE grant to `service_role` in `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` | The grant references a function whose implementation is absent from the tracked migrations. |
| `staff_get_hierarchy_data(p_session_token)` | No function definition found | Active staff UI has no matching tracked SQL definition. |
| `staff_get_supervisor_reports(p_session_token)` | No function definition found | Active staff UI has no matching tracked SQL definition. |
| `staff_get_student_diagnostic_report(p_session_token, ...)` | No function definition found | Active staff UI has no matching tracked SQL definition. |
| `staff_get_governance_data(p_session_token)` | Only `(p_staff_id uuid)` is defined | Argument/signature mismatch; legacy function is `SECURITY DEFINER` and trusts the supplied staff ID. |
| `staff_get_monitoring_overview(p_session_token)` | Only `(p_staff_id uuid)` is defined | Argument/signature mismatch; legacy function is `SECURITY DEFINER` and trusts the supplied staff ID. |
| `staff_get_question_preview(p_session_token, ...)` | A legacy definition exists with `(p_staff_id uuid, p_question_ids text[])` | Not a token contract; legacy function is `SECURITY DEFINER` and resolves the supplied staff ID. |
| `curator_manage_practice_schedule(p_session_token, ...)` | No function definition found | Schedule create/toggle cannot be validated or replayed from this migration chain. |
| `curator_logout(p_session_token)` | No function definition found | UI attempts server logout, but no matching function definition exists in tracked migrations. |

The above is a static scan of the current branch's 41 migration files, not a claim that the live V1 database has no such functions. Some functions may exist only in the pre-existing database baseline; that is precisely why the authoritative schema-only baseline is required.

### Additional curator boundary finding

Two older `SECURITY DEFINER` functions still use NPSN as the school selector rather than validating a curator session:

- `curator_get_workspace(p_npsn varchar)`;
- `curator_submit_draft(p_npsn varchar, ...)`.

The current UI uses the token-shaped workspace call. The Edge Function path also validates a curator token before it invokes `curator_submit_draft`, but the SQL function itself accepts only NPSN and has no token parameter. The migration defining `curator_submit_draft` does not revoke its default function EXECUTE privilege or replace it with a token-bound signature. Consequently, the Edge Function's validation must not be treated as proof that direct RPC execution is protected. Before release, inspect effective grants on the real baseline and make the database function independently enforce session identity and school ownership; do not rely on the Edge Function as the only guard.

### Additional staff write boundary finding

The active staff UI sends browser-held actor identifiers to privileged RPCs, including `p_admin_id`, `p_supervisor_id`, `p_ks_id`, `p_teacher_id`, and `p_staff_id` across supervisor, school, teacher, student, schedule, and reporting operations. These parameters are caller claims, not authentication. Every privileged function must derive the actor and current role/scope from a validated server-side session and separately validate ownership of the target record. The relevant legacy function bodies and effective grants are not fully represented by the tracked migrations.

### Corrective implementation order

1. Recover the authoritative schema-only baseline and effective function grants for V1; exclude all student rows, credentials, PINs, access tokens, and personal data.
2. Reconstruct the actual staff and curator session tables, credential verification, expiry, revocation, and account/school active-state rules from that baseline.
3. Define one token-bound server contract for staff read/write RPCs and curator workspace, draft, schedule, and logout operations. Derive actor identity/scope inside SQL or a trusted server boundary; do not accept browser actor IDs as authority.
4. Revoke direct execution of legacy NPSN/ID-trusting `SECURITY DEFINER` functions only in the isolated V1.1 migration set, after secure replacements and regression tests exist.
5. Add negative tests proving direct anonymous/authenticated RPC calls cannot bypass the session checks, including forged NPSN, staff ID, school ID, and cross-school schedule IDs.
6. Replay the complete migration set twice from a blank PostgreSQL database and verify grants, RLS, function signatures, and idempotency before any migration is applied to the dedicated V1.1 Supabase target.

No SQL or production database changes were made during this recheck. The target remains intentionally empty.
