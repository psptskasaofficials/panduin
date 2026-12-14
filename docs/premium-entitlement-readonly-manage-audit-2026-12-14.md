# Premium entitlement and Manage boundary audit — 2026-12-14

## Scope and safety
- Audit target: Supabase project `mpigeujogzqahwtwojiu` (`pandutka1-1`) and GitHub branch `feat/kitapandu-manage-preview`.
- Database inspection was read-only. No migration was applied and no database rows or functions were changed.
- No production branch, deployment, DNS, or V1 database was changed.
- Student, teacher, headmaster, Pengawas, and Admin login/exam flows remain outside the scope of changes.

## Confirmed current-state findings

### 1. The school checkbox is still an authorization dependency
The live database functions still check `schools.curator_access_active` for curator login, workspace access, practice scheduling, draft saving, and PIN generation. The current `admin_generate_curator_pin` function also refuses to generate a PIN when this legacy flag is false.

In the Preview branch, `StaffHierarchyDashboard.tsx` still:
- renders an editable checkbox in the NPSN school table;
- has a separate checkbox in the school create/edit form;
- calls `panduin-api` with `schoolAction: 'toggle_curator_access'`;
- exposes “Buat/Reset PIN” in the school table;
- calls `admin_generate_curator_pin` from the PANDU TKA dashboard.

Therefore the requested read-only Manage boundary is not implemented yet.

### 2. The Premium gate is incomplete
The current `require_premium_for_curator_studio` migration does not fully establish the intended entitlement rule. Remaining dependencies include the legacy checkbox and treatment of `ends_at IS NULL` as unlimited. The intended rule must instead require:
- an active school;
- a subscription with `status = 'active'`;
- non-null `starts_at` and `ends_at`;
- `starts_at <= now() AND now() < ends_at`.

### 3. Practice endpoints need a client/server contract reconciliation
The Preview frontend's `StudentIndependentPractice.tsx` calls:
- `student_get_practice_schedules(p_npsn, p_student_nisn)`;
- `student_start_practice_questions(p_npsn, p_schedule_id)`;
- `student_submit_practice_attempt(...)`.

The live database ACLs retrieved for these legacy functions show execution only for `postgres` and `service_role`. Newer `*_secure` functions are granted to `anon` and `authenticated`, but the current Preview component does not call those secure functions. Their signatures and session behavior are not drop-in compatible with the current component.

The secure practice functions also currently check school activity but do not check Premium. The public practice portal similarly checks school activity only.

**Do not simply revoke legacy functions or switch the frontend to the secure variants.** First reconcile the actual student session lifecycle and data contract, then test the transition without affecting the normal TKA exam login or token flow.

### 4. Curator endpoints need a consistent gate
The live definitions show public/token-backed curator login and workspace/schedule RPCs still relying on `curator_access_active`. Draft submission has service-role-only overloads; verify the exact Edge Function/API caller before changing grants or wrappers. Do not broaden public execution privileges.

### 5. Manage is currently read-only
The Preview Manage app supports super_admin-only login, listing Premium status, and reading KS applications. Premium mutations are deliberately blocked. Reset PIN is not yet implemented in Manage. This is correct as a safety hold until atomic subscription mutation, audit logging, and the entitlement gate are ready.

## Required implementation sequence

1. Inventory every browser and Edge Function caller for curator and practice RPCs, including overloads and exact argument contracts.
2. Implement and test one strict `school_has_active_premium(school_id)` helper with the rule above.
3. Apply the helper to curator login, workspace, scheduling, draft submission, and student/public practice endpoints. Ensure inactive schools and expired/pending subscriptions are denied server-side.
4. Preserve student exam login, exam token, scheduling, autosave, scoring, and reporting paths unchanged.
5. Implement a Manage-only Reset PIN endpoint. It must validate the HttpOnly Manage session as active `super_admin`, require strict Premium entitlement, hash the new PIN server-side, revoke prior curator sessions, and display the new PIN once.
6. Change PANDU TKA school management to show a disabled/read-only status indicator and a “Dikelola melalui KITAPANDU Manage” note. Remove the school-form checkbox, toggle handler, and PANDU-side Reset PIN action only after the new server-side entitlement and Manage actions are in place.
7. Add regression tests for the strict entitlement rule, protected RPCs, Manage-only PIN reset, and unchanged regular TKA flows.
8. Run Preview CI and test against the isolated V1.1 Preview database before any hosted migration or deployment.

## Release gate
Until steps 1–8 pass, keep the legacy checkbox and PIN behavior unchanged rather than presenting a misleading Premium indicator or locking out existing curator access. No hosted migration, production deployment, or V1 change is authorized by this audit.
