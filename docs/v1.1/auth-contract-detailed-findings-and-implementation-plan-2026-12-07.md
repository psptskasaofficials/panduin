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
