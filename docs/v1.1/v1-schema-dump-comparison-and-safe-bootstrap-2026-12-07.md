# PANDU TKA V1.1 — V1 schema dump comparison and safe bootstrap assessment

Date: 2026-12-07  
Source: user-provided `pandu-v1-schema.sql` (schema-only PostgreSQL 17.12 dump; public schema; generated without privileges).  
Repository branch: `feat/pandu-tka-v1-1`.  
Scope: read-only source comparison and migration-readiness analysis. No database writes or deployments.

## Executive decision

The V1 dump is a valuable authoritative reference for the legacy public schema and the four session RPC definitions currently required by the readiness checker. It is **not approved for direct import** as `supabase/schema.sql`.

The dump was generated without privileges (`--no-privileges`): it contains no GRANT/REVOKE statements. PostgreSQL grants EXECUTE on newly created functions to PUBLIC by default unless revoked. The dump contains many legacy functions, including SECURITY DEFINER functions. Copying it wholesale into a clean V1.1 project without a separately reviewed privilege manifest would risk exposing privileged RPCs.

Use this dump to extract and review object definitions, dependencies, and compatibility. Build a curated, least-privilege bootstrap only after function-by-function privilege and RLS review.

## Dump inventory

- PostgreSQL server / pg_dump version: 17.12.
- Tables: 45.
- Functions: 144 definitions, 133 distinct function names (overloads included).
- Enum types: 7.
- Indexes: 35 (including 2 unique indexes).
- Constraints: 133 total: 45 primary keys, 71 foreign keys, 37 check constraints.
- Triggers: 11.
- RLS enabled: 28 tables.
- RLS policies: 7.
- No table data: no COPY or INSERT data statements.
- No GRANT or REVOKE statements.
- No CREATE EXTENSION statements. Function bodies reference objects under `extensions`, including pgcrypto and uuid helpers; extension provisioning/schema dependencies must be explicit in a clean bootstrap.
- No CREATE VIEW or CREATE SEQUENCE statements were detected in this dump.

The inventory shows 17 of the 45 tables do not have RLS enabled, and 28 RLS-enabled tables are covered by only 7 policies. This is not a release-ready authorization design. RLS must be assessed table-by-table against actual role and workflow requirements; do not enable it blindly or add broad policies to make tests pass.

## Required session RPC definitions found in V1 dump

All four names required by `scripts/check-v1-1-migration-readiness.mjs` have definitions in the dump:

1. `staff_login_with_pin(varchar, varchar)`
   - Creates a staff session token and stores its SHA-256 hash.
   - Applies failed-login throttling through `staff_login_attempts`.
   - Compares the submitted PIN directly with `staff_accounts.pin_code`; this is a legacy credential-storage contract and must not be copied into a new V1.1 auth design without a separate credential migration/security decision.

2. `staff_validate_monitoring_session(text)`
   - Validates the hashed session token, expiry, revocation state, and active staff account.
   - Returns staff and associated school context.
   - Depends on `staff_monitoring_sessions`, `staff_accounts`, and `schools`.

3. `curator_manage_practice_schedule(text, ...)`
   - The token-based overload validates the curator session hash, expiry, revocation state, and school access, then delegates to the legacy NPSN overload.
   - The dump also contains the legacy `curator_manage_practice_schedule(varchar, ...)` overload. It must not become a browser-callable authorization path; preserve the branch's explicit privilege revocation for legacy NPSN-only RPCs.

4. `curator_logout(text)`
   - Revokes the matching curator session by setting `revoked_at` after matching the stored token hash.

Presence in the V1 dump does **not** resolve the CI blocker: the checker requires definitions in the branch's migration chain or canonical baseline. As of branch head `05e2b77b0957aac875e0fe0629ddcb3be0c4960e`, the canonical `supabase/schema.sql` is absent, and these definitions are not present in the checked migration files. The dump definitions are reference material only until reviewed and ported into an approved baseline/migration design.

## Migration-chain state checked

- 42 SQL migration files in `supabase/migrations`.
- Duplicate version groups remain:
  - `20261202`: 4 files.
  - `20261203`: 4 files.
  - `20261204193000`: 2 files.
  - `20261204194500`: 2 files.
- `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` contains only a GRANT for `staff_validate_monitoring_session(text)`; a GRANT is not an implementation.
- The first migration assumes pre-existing V1 tables and is an upgrade migration, not a clean-database bootstrap.
- The readiness script correctly fails closed when the baseline is absent, migration versions collide, or required RPC definitions are missing.

Do not rename colliding versions mechanically. Resolve dependencies and data effects first, then produce a unique, deterministic migration order.

## Safe next steps

1. Create an object-level manifest comparing every V1 table, type, function, trigger, index, constraint, and policy against V1.1 needs.
2. Separate required V1.1 contracts from legacy V1-only objects; do not port every legacy SECURITY DEFINER function by default.
3. Define extension provisioning explicitly, including the required extension schema and function dependencies.
4. Produce a function privilege manifest: owner, SECURITY INVOKER/DEFINER, fixed search_path, PUBLIC/anon/authenticated/service_role EXECUTE privileges, and the validated server-side authorization contract.
5. Design RLS and grants table-by-table around the existing Admin → Pengawas → Sekolah → Guru → Murid workflow. Preserve V1 unchanged.
6. Resolve duplicate migration versions and seed/update dependencies with explicit row-count and identity assertions.
7. Build a curated schema-only V1.1 bootstrap; run two complete clean-room replays on fresh PostgreSQL 17 databases, then security tests and browser E2E.
8. Only after those checks pass, import the approved schema/migration chain into the dedicated V1.1 project `mpigeujogzqahwtwojiu`, using synthetic test data only.

## Change boundary

- V1 project `ylwvjdvteqsdudrhuosd`: read-only; no changes.
- V1.1 project `mpigeujogzqahwtwojiu`: no SQL applied in this assessment.
- No production student/staff data, credentials, sessions, or tokens were copied.
- No PR merge, main-branch change, production deployment, or app-domain change.
- AI question generation remains disabled; no provider calls were made.
