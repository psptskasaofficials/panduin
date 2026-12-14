# Premium entitlement and Manage boundary — follow-up audit (2026-12-14)

## Scope

Read-only audit of the V1.1 target project `mpigeujogzqahwtwojiu` and branch `feat/kitapandu-manage-preview`. No hosted migration, database mutation, deployment, DNS change, production-branch change, or V1 database access was performed.

## Confirmed findings

### 1. The legacy checkbox is still an authorization dependency

The current school-management UI in `src/components/StaffHierarchyDashboard.tsx` still:
- stores `admSchoolCuratorActive` from `schools.curator_access_active`;
- exposes a mutable checkbox in the school edit form;
- invokes `panduin-api` with `toggle_curator_access`;
- exposes Reset PIN through `admin_generate_curator_pin`.

The live database still checks `curator_access_active` in curator access paths. Therefore, making the checkbox read-only or removing its mutation now would not complete the security migration; it would leave a legacy authorization switch in the backend.

### 2. Practice/Studio endpoints do not consistently enforce Premium

Live definitions inspected:
- `student_get_practice_schedules_secure(text)`: checks student session and active school, but no Premium entitlement.
- `student_start_practice_questions_secure(text,uuid)`: checks student session, active school and schedule, but no Premium entitlement.
- `student_submit_practice_attempt_secure(text,text,jsonb)`: checks student session, active school, practice session and schedule, but no Premium entitlement.
- `public_get_school_practice_portal(varchar)`: checks active school only; no Premium entitlement.

The three student RPCs are executable by `anon` and `authenticated` in the current ACL. They must be guarded server-side before the UI is treated as Premium-only.

### 3. Curator access paths still rely on the checkbox

Live definitions inspected:
- `admin_generate_curator_pin(text,uuid)`: service-role only; requires `curator_access_active=true`, checks an active super_admin staff session, hashes the PIN with bcrypt and revokes old curator sessions.
- `curator_change_password(text,text,text)`: service-role only; requires `curator_access_active=true`.
- `curator_login_by_npsn(varchar,varchar)` and `curator_login_by_npsn(varchar,text,varchar)`: service-role only; both rely on `curator_access_active`; the password overload creates a curator session.
- Previously inspected token-backed `curator_login_with_access`, `curator_get_workspace`, and `curator_manage_practice_schedule` also rely on the legacy checkbox. The token-backed workspace/schedule and login functions have public-facing execution grants.
- Both `curator_submit_draft` overloads rely on the legacy checkbox; the token overload is service-role only in the live ACL observed.

### 4. Manage is not yet ready to own mutations

The Preview Manage API currently supports read-only application listing. Activation/extension/cancellation are intentionally blocked pending an atomic transaction and audit design. A Manage-only Reset PIN endpoint and database RPC are not yet implemented.

## Required implementation order

1. Add one canonical database entitlement predicate:
   - school exists and is active;
   - a subscription row has `status='active'`;
   - `starts_at IS NOT NULL AND starts_at <= now()`;
   - `ends_at IS NOT NULL AND ends_at > now()`.
   No null end date is treated as unlimited.
2. Guard every curator/Studio/independent-practice server entry point, including student schedules, start and submit, public practice portal, curator login, workspace, schedule management, draft submission, password/session paths, and PIN generation.
3. Close or preserve service-role-only status for legacy NPSN overloads; do not introduce public access to them. Ensure all public-facing token RPCs use the same entitlement predicate.
4. Implement Manage-only server actions for Premium activation/extension/cancellation and Reset PIN. Every action must validate the HttpOnly Manage session as an active `super_admin`; mutation and audit logging must be atomic. Reset PIN must hash server-side and revoke existing curator sessions, returning the new PIN only once.
5. Change the PANDU school NPSN UI only after the backend guards and Manage actions are complete:
   - checkbox becomes a non-editable entitlement indicator, not a control;
   - remove the PANDU Reset PIN action;
   - show that Premium and PIN are managed in KITAPANDU Manage.
6. Add regression tests covering each protected RPC, strict date boundaries, unauthorized roles, Manage mutation authorization, PIN session revocation, and unchanged regular TKA login/exam flows.
7. Run CI on the final Preview commit and verify the Preview deployment separately before any release decision.

## Explicit non-regression boundaries

Do not change student, teacher, headmaster, supervisor, or operational-admin login; student exam token lifecycle; exam scheduling/launch; autosave/resume/submission/scoring/reporting; or regular non-Premium school operations. Do not activate the AI question generator. Do not touch V1 project `ylwvjdvteqsdudrhuosd`, `main`, production, domains, DNS, or hosted migrations without separate explicit approval.

## Current status

This audit is documentation only. The UI has deliberately not been changed to read-only yet because that would be premature while the database still treats the checkbox as an authorization dependency and Manage mutation/Reset PIN actions are not implemented.
