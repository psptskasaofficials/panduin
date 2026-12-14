# Audit: Premium entitlement enforcement (Preview)

Date: 2026-12-14  
Repository: `psptskasaofficials/panduin`  
Branch: `feat/kitapandu-manage-preview`  
Target database inspected read-only: V1.1 project `mpigeujogzqahwtwojiu`

## Scope and safety

This is a read-only audit record. No SQL was applied to the hosted database, no production branch or deployment was changed, and the V1 database was not accessed or modified. Existing login and exam flows remain untouched.

## Findings

The current draft migration `20261213120000_require_premium_for_curator_studio.sql` adds Premium checks to:
- `curator_login_with_access`
- token-backed `curator_get_workspace`
- token-backed `curator_manage_practice_schedule`

However, the migration currently:
- still requires `schools.curator_access_active = true`, so the old checkbox remains an authorization dependency;
- treats `ends_at IS NULL` as unlimited, whereas the intended entitlement rule requires a non-null end time and `starts_at <= now() < ends_at`;
- does not add the same token-backed guard to `curator_submit_draft`.

The live V1.1 database read-only inventory also found:
- `student_get_practice_schedules_secure` does not check Premium;
- `student_start_practice_questions_secure` does not check Premium;
- `student_submit_practice_attempt_secure` does not check Premium;
- `public_get_school_practice_portal` checks school active status but not Premium.
- `admin_generate_curator_pin` currently depends on the legacy curator flag.

The direct NPSN overloads for curator operations are service-role-only in the inspected ACLs; the token-backed public RPCs still need consistent checks. The old admin school-management and PIN reset path must not be exposed from Manage until a dedicated secure server endpoint/RPC exists.

## Required implementation before UI removal

1. Add one central helper for a current Premium entitlement:
   - school must be active;
   - subscription status must be `active`;
   - `starts_at IS NOT NULL AND starts_at <= now()`;
   - `ends_at IS NOT NULL AND ends_at > now()`.
2. Apply the helper to curator login, workspace, draft submission, and schedule management.
3. Apply the helper to all student practice read/start/submit endpoints and the public practice portal. This gates only Tes Mandiri, not ordinary TKA exams or login.
4. Create a dedicated Manage-only PIN reset operation:
   - validated active `super_admin` session;
   - active school with current Premium;
   - hash the new PIN server-side;
   - revoke all existing curator sessions;
   - return the new PIN only once.
5. Add regression tests for Premium expired/not-started/inactive school, plus positive current entitlement.
6. Only after the migration and tests pass: remove the old checkbox and PIN reset action from Data Sekolah.

## Release gate

Do not remove the checkbox or move PIN reset to Manage yet. Do not apply the migration to hosted Supabase until explicitly approved. Do not change any login, exam, student session, token, autosave, or regular reporting flow.
