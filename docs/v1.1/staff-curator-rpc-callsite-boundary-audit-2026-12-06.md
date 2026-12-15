# V1.1 staff and curator RPC callsite boundary audit — 2026-12-06

## Scope

Read-only source audit on branch `feat/pandu-tka-v1-1`. This document records the concrete UI/Edge Function contracts observed for the staff monitoring and curator flows, and separates session-token RPCs from legacy caller-ID RPCs. No SQL or application behavior was changed as part of this audit.

## Verified callsite contracts

### Staff session-token RPCs

| Caller | RPC | Arguments observed |
|---|---|---|
| `src/components/StaffHierarchyDashboard.tsx` | `staff_get_hierarchy_data` | `p_session_token` |
| `src/components/StaffHierarchyDashboard.tsx` | `staff_get_governance_data` | `p_session_token` |
| `src/components/StaffHierarchyDashboard.tsx` | `staff_get_supervisor_reports` | `p_session_token` |
| `src/components/MonitoringAnalyticsView.tsx` | `staff_get_monitoring_overview` | `p_session_token` |
| `src/components/MonitoringAnalyticsView.tsx` | `staff_get_student_diagnostic_report` | `p_session_token, p_student_id` |
| `src/components/MonitoringAnalyticsView.tsx` | `staff_get_question_preview` | `p_session_token, p_question_ids` |

### Curator session-token RPCs

| Caller | RPC | Arguments observed |
|---|---|---|
| `src/components/CuratorPortal.tsx` | `curator_get_workspace` | `p_session_token` |
| `src/components/CuratorPortal.tsx` | `curator_manage_practice_schedule` | `p_session_token, p_action` plus schedule fields |
| `src/components/CuratorPortal.tsx` | `curator_logout` | `p_session_token` |
| `src/components/CuratorPortal.tsx` | `curator_login_with_access` | `p_npsn, p_credential, p_login_method, p_author_name` |

### Edge Function consumers

`supabase/functions/panduin-api/index.ts` calls `staff_validate_monitoring_session(p_session_token)` before Admin-only PIN generation and mapping approval. The same Edge Function calls `curator_get_workspace(p_session_token)` to validate curator access and resolve the school scope before handling curator actions.

## SQL contract mismatches reconfirmed

1. Migration `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql` defines `staff_get_governance_data(p_staff_id uuid)` and `staff_get_monitoring_overview(p_staff_id uuid)`, while the active UI passes `p_session_token`.
2. Migration `20261202_question_bank_security_and_preview_rpc.sql` defines `staff_get_question_preview(p_staff_id uuid, p_question_ids text[])`, while the active UI passes `p_session_token`.
3. Migration `20261202_curator_access_message_update.sql` defines `curator_get_workspace(p_npsn varchar)`, while both the active UI and Edge Function pass `p_session_token`.
4. The inspected migration chain still has no implementation of `staff_validate_monitoring_session(text)`; the migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` is a GRANT-only migration.
5. The active CuratorPortal calls `curator_manage_practice_schedule` and `curator_logout`; implementations were not found in the inspected migration chain. They must not be replaced by success-shaped stubs.
6. The existing `curator_get_workspace(p_npsn)` implementation resolves and returns school-scoped drafts, schedules, and attempts using NPSN only. NPSN is an identifier, not an authenticated session. This overload must not remain executable by untrusted browser roles once the token-based replacement is ready.

## Legacy caller-ID RPC surface requiring migration

The active `StaffHierarchyDashboard.tsx` still sends browser-provided actor IDs to privileged RPCs. The inspected callsites include:

- Admin: `admin_upsert_supervisor(p_admin_id)`, `admin_delete_supervisor(p_admin_id)`, `admin_manage_school_npsn(p_admin_id)`, announcement create/update/delete calls using `p_admin_id`.
- Supervisor: school/Headmaster management and cycle/report operations using `p_supervisor_id`.
- Headmaster: teacher and exam-schedule operations using `p_ks_id`.
- Teacher: student management/import, exam-token, check-in, and journal operations using `p_teacher_id`.

These identifiers are client input and must not be treated as proof of identity. The migration plan must inventory every such RPC, add server-side session validation, derive the actor and role from the validated session, enforce hierarchy/school/record ownership, and revoke obsolete caller-ID overload grants. This audit does not assert that every listed function has identical SQL vulnerabilities; each function body and its grants require individual review.

## Required implementation sequence

1. Establish the canonical staff session table and lifecycle from verified login behavior: high-entropy raw token issued once, only a digest stored, explicit expiry and revocation, active staff check, role binding, and one validator with a stable JSON contract.
2. Convert all staff read and write RPCs to session-token authorization. Derive actor ID, role, and scope inside PostgreSQL; do not trust browser-supplied actor IDs.
3. Bind `staff_get_student_diagnostic_report` to the validated staff scope and verify the requested student belongs to that scope.
4. Replace curator workspace and schedule-management RPCs with token-validated, school-bound contracts. Implement per-session logout/revocation.
5. Remove insecure overload execution grants, including the NPSN-only workspace function, after replacement functions and tests are in place.
6. Add PostgreSQL integration tests for invalid, expired, revoked, inactive, and wrong-role sessions; forged actor IDs; cross-school reads/writes; student ownership; and logout revocation.
7. Replay the complete migration chain from a genuinely empty PostgreSQL 17 database at least twice before any target migration.

## Validation status

- GitHub Actions run `47658018863` for commit `695f48c0a85fca76ea669fce9d9358feeabf62e0` completed successfully. It passed TypeScript/production build, lint, Edge Function type-checking, V1.1 feature tests, and the listed isolated PostgreSQL migration tests.
- This workflow does **not** establish that all 41 migrations replay sequentially from an empty database.
- PR #11 remains Draft, open, and unmerged.
- The dedicated V1.1 Supabase target `mpigeujogzqahwtwojiu` remains isolated and must not receive partial/stub migrations before clean-room validation.
- Existing V1 production project `ylwvjdvteqsdudrhuosd` remains out of scope and untouched.
- No production merge, deployment, domain cutover, or generator activation is authorized by this audit.

## Safety boundary

Source inspection and documentation only. Do not apply these findings directly to V1 production. Do not merge PR #11, change `main`, deploy, change DNS/domain, or activate the generator without separate explicit approval.
