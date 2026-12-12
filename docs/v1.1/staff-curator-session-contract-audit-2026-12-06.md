# Staff and curator session-contract audit — 2026-12-06

## Scope

Read-only comparison of the V1.1 branch UI/Edge Function callsites against SQL definitions in the checked-in migration chain. This is a source audit, not a live database penetration test. No SQL was applied.

## Findings

### 1. Staff monitoring RPC contract mismatch

Active UI callsites send a session token:
- `StaffHierarchyDashboard.tsx`: `staff_get_governance_data({ p_session_token })`, including its 60-second refresh.
- `MonitoringAnalyticsView.tsx`: `staff_get_monitoring_overview({ p_session_token })`.
- `MonitoringAnalyticsView.tsx`: `staff_get_question_preview({ p_session_token, p_question_ids })`.

The checked-in definitions instead accept caller-supplied staff IDs:
- `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql`: `staff_get_governance_data(p_staff_id uuid)`.
- Same migration: `staff_get_monitoring_overview(p_staff_id uuid)`.
- `20261202_question_bank_security_and_preview_rpc.sql`: `staff_get_question_preview(p_staff_id uuid, p_question_ids text[])`.

These are PostgREST signature mismatches. Do not resolve by changing the UI back to caller-supplied IDs: the SECURITY DEFINER functions select an active staff row by the supplied ID, but that alone does not authenticate the caller or bind the actor to a valid session. The correct V1.1 contract must accept the raw session token, hash it server-side, validate expiry/revocation and active staff, derive staff_id/role/school scope from the session, and then execute the query.

### 2. Staff session validator is referenced but not defined in migrations

- `panduin-api/index.ts` calls `staff_validate_monitoring_session(p_session_token)` before allowing Admin PIN generation.
- The migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` contains only a GRANT for `public.staff_validate_monitoring_session(text)`; it does not create the function.
- No `CREATE FUNCTION` definition for this validator was found in the checked-in migration chain.
- The PIN-generation migration `20261204194500_curator_pin_generation_requires_admin_session.sql` independently queries `staff_monitoring_sessions`, so the table and its constraints/indexes also need to be part of the verified clean-room baseline.

On a genuinely blank database without an externally provisioned baseline, the GRANT against a nonexistent function will fail and stop migration replay. Do not add a stub merely to make the migration pass. Reconstruct the real session schema, issuance, validation, revocation, expiry, role binding, and grants from verified application behavior before writing the migration.

### 3. Curator workspace still has an NPSN-only SQL definition

- `CuratorPortal.tsx` calls `curator_get_workspace({ p_session_token })`.
- The checked-in definition in `20261202_curator_access_message_update.sql` is `curator_get_workspace(p_npsn character varying)`.
- That SQL function selects a school from NPSN and returns curator drafts, practice schedules, and recent attempts without validating a curator session token.
- The UI's token-based request therefore does not match the SQL signature. The old NPSN-based SECURITY DEFINER function must not be treated as a safe fallback: NPSN is an identifier, not an authentication factor. If deployed with broad default execute privileges, the NPSN-only function could expose school workspace data to callers who know the NPSN.

The replacement must validate SHA-256 token digest against `curator_auth_sessions`, require unexpired and non-revoked session, bind the session to one active school with curator access enabled, and scope every returned row to that school. Revoke obsolete overload privileges explicitly.

### 4. Curator schedule management and logout are called but have no migration definitions

Active UI calls:
- `curator_manage_practice_schedule` with `p_session_token`, action, schedule fields or schedule ID.
- `curator_logout` with `p_session_token`.

No definitions for either RPC were found in the migration chain. Do not create placeholder RPCs. Reconstruct behavior and exact return shape from the UI and business rules, then implement server-side token validation and school ownership checks. Logout must revoke only the matching token digest, not all sessions for the school.

### 5. Curator login creates a token, but workspace access must consistently consume it

Migration `20261204193000_curator_nip_or_one_time_pin_login.sql` creates `curator_login_with_access`, hashes the generated token into `curator_auth_sessions`, and returns the raw token once. The Edge Function independently hashes and verifies the token against school ID, expiry, and revocation. That is a sounder pattern than the legacy NPSN-only workspace RPC and should become the shared contract for every curator action.

## Required remediation sequence

1. Define and test the staff session baseline: session table, token issuance/digest storage, validation, expiry, revocation, active-account and role checks, and minimal grants.
2. Replace the three staff RPC contracts with token-based signatures. Derive actor and scope only from the validated session. Ensure question preview applies the same school/role visibility rules.
3. Replace curator workspace access with token-based validation; explicitly revoke execution from obsolete NPSN-only overloads.
4. Implement curator schedule create/toggle and logout using the same token-validation helper; enforce school ownership for schedule IDs and revoke only the presented session.
5. Add PostgreSQL integration tests for missing, malformed, expired, revoked, inactive-account, wrong-role, cross-school, and valid-session cases. Test grants for anon/authenticated/service_role explicitly.
6. Replay the complete baseline plus all migrations from an empty PostgreSQL 17 database at least twice. Confirm failure-free replay and idempotency before any target migration.
7. Only after the disposable replay passes, inspect target-specific dry-run output. Do not apply migrations to the dedicated Supabase project while the baseline and RPC contracts remain unresolved.

## Safety and scope

- This audit made no database changes and did not access the V1 production project.
- Do not change V1 RPCs or shared production behavior without separate explicit approval.
- Do not merge PR #11, change `main`, deploy, or alter domains.
- Question Generator remains disabled.
- The dedicated V1.1 Supabase target remains isolated and must stay untouched until clean-room prerequisites pass.
