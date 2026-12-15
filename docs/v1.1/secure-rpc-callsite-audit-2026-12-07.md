# Secure RPC call-site audit — 2026-12-07

## Scope and method

Reviewed the active React call sites in `src/App.tsx` and the dashboard components, then scanned all 41 SQL migration files in `supabase/migrations/` for secure RPC implementations and matching function signatures.

## Findings

- The frontend contains **55 RPC invocations across 42 unique RPC names** in the reviewed files.
- No `*_secure` RPC call site was found in the active frontend.
- No `*_secure` SQL function definition was found in the 41 migration files.
- Therefore the reported request to “port 42 call-sites to `*_secure`” is not currently an executable rename task: the destination functions are absent. Replacing names now would create guaranteed missing-function errors, not remediate permissions.
- Several current call sites already show token/actor contract mismatch with SQL definitions. For example, the Monitoring UI calls `staff_get_monitoring_overview(p_session_token)`, while the existing migration defines `staff_get_monitoring_overview(p_staff_id uuid)`. The hierarchy UI similarly calls `staff_get_governance_data(p_session_token)`, while the migration defines the `p_staff_id uuid` signature.
- The parent dashboard calls `parent_get_dashboard` directly with NISN and access code. The supplied permission-denied evidence indicates the role executing the call lacks EXECUTE permission or the deployed signature/privilege differs from the expected contract. Do not solve this by granting broad access or adding SECURITY DEFINER without a complete ownership/authentication review.

## Inventory — 42 unique RPC names / 55 invocations

```text
public_get_hero_announcements
parent_get_dashboard
student_login_and_profile
student_change_password
student_verify_exam_token
staff_login_with_pin
parent_submit_checkin
staff_get_monitoring_overview
staff_get_student_diagnostic_report
staff_get_question_preview
staff_get_questions_v2
staff_upsert_question_v3
staff_delete_question
staff_get_hierarchy_data
staff_get_governance_data
staff_get_supervisor_reports
admin_upsert_supervisor
admin_delete_supervisor
admin_manage_school_npsn
admin_upsert_announcement_v2
admin_delete_announcement
supervisor_upsert_school_ks
supervisor_delete_school_ks
ks_upsert_teacher
ks_delete_teacher
teacher_upsert_student
teacher_delete_student
teacher_bulk_import_students
supervisor_manage_cycle
ks_create_exam_schedule_v2
ks_manage_exam_schedule
teacher_generate_exam_token
teacher_toggle_exam_token
teacher_reply_checkin
teacher_create_journal_entry
supervisor_submit_report
admin_review_supervisor_report
staff_get_scoped_report
curator_get_workspace
curator_login_with_access
curator_manage_practice_schedule
curator_logout
```

## Demo credential observation

- The literal `PANDU26` does not appear in the reviewed active source files.
- The student login UI currently labels the initial password as NISN and uses the NISN as the password placeholder.
- This matches the reported intended demo behavior (“use NISN”), but the source alone does not prove a particular demo account exists or is active in the target environment. Verify against an approved demo account/seed, not by weakening production authentication.

## Safe remediation path

1. Reconstruct the canonical parent authentication contract and fix the parent permission failure through a narrow authenticated function with ownership checks for the linked student; do not expose a raw direct dashboard function to broader roles.
2. Reconstruct the staff session table, login issuer, token digest validation, expiry, revocation and role/school scope before creating token-based secure RPCs.
3. For each privileged operation, derive actor identity and scope from the validated server session. Do not trust browser-supplied `p_staff_id`, `p_admin_id`, `p_supervisor_id`, `p_ks_id`, or `p_teacher_id`.
4. Create matching SQL functions, grants, and PostgreSQL tests before changing the corresponding UI call site.
5. Revoke obsolete broad grants only after replacement functions and tests are in place.
6. Keep V1 production and its RPC contracts unchanged unless explicitly authorized.

## UI changes already made while the contract work remains blocked

- Technical backend errors are normalized before display in the login and parent flows.
- Monitoring and Question Bank loading now have a 15-second timeout, skeleton state, explicit error state, and retry action.
- Monitoring now deduplicates concurrent overview requests from repeated effect execution.
- Successful empty monitoring results now have a specific empty-state message; failed requests no longer appear as zero data.
- No database function, grant, or production schema was changed by this audit.
