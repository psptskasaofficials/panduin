# Student RPC Session Security Audit #12

Date: 2026-12-06  
Branch: `fix/student-rpc-session-security`  
PR: #12 (draft; target `main`)

## Scope

This is a separate V1 security patch. It does not alter V1.1 framework/mapping work or question-bank content. The intent is to preserve the existing login and exam experience while replacing NISN-only write authorization and client-trusted scoring with server-issued sessions and server-side validation.

## Findings addressed

1. `student_submit_drill_attempt` previously accepted NISN plus client-supplied `is_correct`; a caller could submit an attempt for another student or forge correctness.
2. `student_complete_official_exam` previously accepted NISN, token code, score, level, and client-provided answer audit without independently checking the answers against the answer key.
3. Student question retrieval returned `q.*`, including `correct_answer` and `opsi_kunci_json`, to the browser.
4. `student_login_and_profile` returned the full student row, including `student_password`; the browser also persisted the password in localStorage to refresh the login.
5. Exam start, question retrieval, and completion were not consistently bound to a server-issued student session.

## Implementation

- Added `student_auth_sessions`; 256-bit random bearer tokens are returned at login, SHA-256 hashes only are stored, and sessions expire after 12 hours.
- Added a session-backed profile refresh RPC. Student profile JSON removes `student_password`.
- New browser sessions store the session token, not the password. A one-time compatibility fallback reads the old stored password only to exchange it for a new server session, then writes a password-free session object.
- Password change revokes the student's existing sessions and active exam-monitoring sessions, then the UI obtains a fresh session.
- Logout revokes the current student session and all active exam-monitoring sessions for that student.
- Drill question retrieval and answer submission derive the student from the session token. The server validates the question against the student's school jenjang, mapel, active state, and drill availability.
- Drill question responses strip `correct_answer` and `opsi_kunci_json`; server-side grading checks single choice, MCMA, and category answers.
- Official exam start requires the student session and creates a separate exam-monitoring token.
- Official exam question retrieval requires both session tokens and strips answer keys.
- Official exam packages now contain exactly 30 database-backed questions; local/curated substitutions and client option permutation are disabled for official exams so server answer indexes remain canonical.
- Exam completion validates the exam session and active token again, requires 30 unique active official question IDs valid for the student's jenjang/mapel, recomputes all three answer types, score, and sequential mastery level on the server, then passes only the verified audit to the legacy persistence routine.
- Exam completion is serialized by student + mapel and the exam session is revoked after successful completion.
- Old NISN-only RPCs are retained under legacy names for server-side compatibility, but PUBLIC/anon/authenticated execution is revoked. The new secure RPCs are the only browser-facing write/read paths for these flows.

## Tests executed

### Rollback-only production-schema integration test

The migration and regression test were executed in a single explicit transaction against the current Supabase schema, followed by `ROLLBACK`. This checks real table/function names and PL/pgSQL runtime behavior without persisting the migration or test rows.

Passed:
- Session-backed profile refresh works and does not expose `student_password`.
- Session-backed drill question retrieval works.
- Drill response JSON does not contain `correct_answer` or `opsi_kunci_json`.
- Server-side grading accepts correct answers and rejects incorrect answers for all three question types: `pg_tunggal`, `pgk_mcma`, and `pgk_kategori`.
- Invalid student sessions are rejected.
- Logout revokes the bearer token; the revoked token is rejected on subsequent RPC calls.
- Invalid exam/student sessions cannot retrieve official questions or complete an exam.
- anon/authenticated cannot directly SELECT the student session table.
- anon/authenticated cannot execute the renamed NISN-only drill submission RPC.
- Follow-up catalog query confirmed rollback: `student_auth_sessions` does not exist in production, and original public RPC names remain unchanged.

### GitHub Actions

Latest validated head before the final small logout/session invalidation refinement:
- Student RPC security workflow: run `47557003511` — success (build, lint, static legacy-RPC guard).
- Question-bank workflow: run `47557003528` — success.

A new run is in progress for the latest head after the session revocation refinements; do not treat it as passed until it completes.

## Remaining risks and release gates

1. **Official exam end-to-end:** production currently has zero rows in `exam_tokens`, so a valid active token could not be used for a full start → fetch → answer → completion browser test. The secure SQL path rejects invalid sessions, but a test token fixture or staging token is needed to exercise the complete flow.
2. **Password storage at rest:** the existing `students.student_password` column and legacy password comparison remain plaintext. This patch stops returning the password to the browser and stops persisting it in new localStorage sessions, but does not migrate password storage to hashes. A separate backwards-compatible credential migration is still required.
3. **Other public SECURITY DEFINER RPCs and RLS-disabled tables:** this patch deliberately limits changes to the student login/drill/exam path. The broader 17-table / SECURITY DEFINER audit remains open; unrelated RPCs should be reviewed and patched with their own regression coverage.
4. Browser visual/regression testing on the deployed V1 app remains outstanding.

## Production impact and release result

- Student RPC migration applied successfully to Supabase production and recorded as `20261205190516_student_rpc_session_security`.
- Follow-up table privilege migration applied as `20261205190707_revoke_unsafe_noncrud_table_grants`; post-migration catalog query returned zero direct table grants for anon/authenticated across all 17 audited RLS-disabled tables.
- Teacher RPC migration applied as `20261205190930_teacher_rpc_session_security`; the post-apply SQL regression test confirmed valid teacher-session identity, wrong-role rejection, invalid-session rejection, and revocation of the old token-creation RPC.
- Management RPC migration applied as `20261205191110_management_rpc_session_security`; SQL tests confirmed super-admin/headmaster/supervisor role binding, wrong-role rejection, and legacy RPC revocation.
- Question-bank RPC migration applied as `20261205191227_question_bank_staff_session_security`; SQL tests confirmed staff session reads, test-question insert, teacher delete rejection, super-admin test-question delete, and legacy RPC revocation. The entire test transaction rolled back.
- GitHub Pages deployment run `47558251706` completed successfully; question-bank build workflow `47558251747` also completed successfully.
- Post-apply SQL regression suite was run again against production and completed successfully inside a transaction followed by `ROLLBACK`; temporary student sessions, exam token, and assessment result did not persist.
- Production verification: session table exists with RLS + FORCE RLS; anon/authenticated direct SELECT denied; legacy drill RPC execute denied; secure drill/exam RPCs exist; active student/exam test sessions = 0.
- PR #12 merged into `main` with merge commit `116fc925af8c2d18dae102bb562e967ded83786b`.
- GitHub Pages deployment workflow `47557556378` completed successfully. The deployment job reported success for `https://app.kitapandu.id/`.
- No question-bank rows or existing assessment results were changed by this migration.

**Status: MERGED AND DEPLOYED.** Browser regression on a real school-created token and the residual risks listed above remain open.


---

## Follow-up security iterations — 6 December 2026

The following follow-up work supersedes the earlier open findings where noted.

### Independent-practice session security

- Added session-bound schedule listing and question retrieval; browser calls must present the existing student session.
- Added a short-lived, single-use practice session bound to the student, schedule, and exact question IDs.
- Question payloads no longer contain answer keys.
- Submission accepts only question IDs and student answers. Postgres validates the session and schedule, checks answers against stored question keys, computes the score, persists the result, and prevents replay.
- Revoked browser execution on the legacy NPSN/NISN-based practice RPCs.
- Production SQL regression test passed in a transaction and rolled back. It covered session validation, answer-key stripping, server grading, replay rejection, and old RPC privilege removal.
- PR #13 merged; GitHub Pages deployment run `47574885694` completed successfully.

### Legacy staff RPC revocation

- Revoked anon/authenticated execution on seven obsolete UUID-based SECURITY DEFINER functions: `teacher_add_student_parent`, `ks_add_teacher`, `ks_create_exam_schedule`, `supervisor_add_school_ks`, `supervisor_delete_announcement`, `supervisor_upsert_announcement`, and `admin_upsert_announcement`.
- Confirmed the current staff dashboard uses session-bound replacement RPCs for the corresponding active workflows.
- Production privilege regression test passed; all seven legacy functions now deny browser-role execution while the active session-bound replacements retain their grants.
- PR #14 merged. The Pages deployment workflow completed successfully after the merge.

### Student password storage

- Converted all 96 existing student credentials to bcrypt hashes using the existing Supabase pgcrypto extension; no paid service or external identity provider was added.
- Login verifies bcrypt hashes. The compatibility path upgrades any remaining legacy plaintext credential on successful login.
- Password changes now write bcrypt hashes and continue to revoke existing student and exam-monitoring sessions.
- The browser-facing profile wrapper continues to remove the password field from returned student JSON.
- A pre-apply transaction test passed for correct/incorrect login, password change, rejection of the old password, acceptance of the new password, and session revocation. The test transaction rolled back.
- Production verification: 96/96 student rows have bcrypt hashes; zero plaintext or null password rows remain.
- PR #15 merged.

### Legacy student exam RPC revocation

- Revoked browser execution on obsolete `student_start_exam`, `student_submit_exam`, and `student_verify_exam_token` endpoints.
- Confirmed the current student portal does not call those obsolete functions and retains the session-bound exam monitoring, question retrieval, and completion RPCs.
- Transaction-only SQL privilege regression test passed; current session-bound exam RPC grants remain available.
- PR #16 merged.

### Remaining security work

1. Parent portal still uses the public SECURITY DEFINER `parent_get_dashboard(nisn, access_code)` endpoint. Its access code remains stored in plaintext and the endpoint has no session-bound parent token or robust rate limiting. This is now the next priority.
2. The broader SECURITY DEFINER inventory and the 17 legacy RLS-disabled tables still require a full function-by-function and policy review. Direct anon/authenticated CRUD grants were removed from the audited RLS-disabled tables, but that does not replace proper RLS policies.
3. Browser end-to-end testing with real school-issued staff/student/parent accounts remains outstanding. SQL tests and CI do not replace that acceptance test.
4. Student password policy still preserves the existing four-character minimum for compatibility; raising the minimum should be a separately planned UX migration.

**Updated status:** student session security, independent-practice grading, legacy staff/student-exam RPC revocations, and bcrypt password-at-rest migration are applied to production and merged to `main`. Parent portal hardening and the wider RLS/SECURITY DEFINER audit remain open.


### Parent portal session security — follow-up

- Added 12-hour parent bearer sessions stored only as SHA-256 token hashes in a forced-RLS table with no browser table grants.
- Parent dashboard refresh and home check-in submission now require the parent session token.
- Logout revokes the parent session.
- Parent dashboard JSON no longer returns `parent_access_code` or `student_password`.
- Added per-NISN login throttling: five failed attempts in a 15-minute window trigger a 15-minute cooldown.
- Revoked browser execution on the legacy `parent_get_dashboard`, `parent_login_with_code`, and `parent_submit_checkin` functions.
- New browser sessions store only the session token. Existing localStorage credentials are accepted once during refresh and exchanged for a session; the refreshed payload no longer persists the access code.
- Transaction-only production-schema test passed for login, secret stripping, dashboard refresh, check-in, logout revocation, throttling, and legacy RPC revocation. Test session and attempt rows rolled back; both production counts were zero after the test.
- PR #17 merged. Student/session security workflow and question-bank build succeeded; Pages deployment run `47576607759` completed successfully.

**Remaining parent credential risk:** `students.parent_access_code` is still stored in plaintext and older/default codes may be predictable. Parent sessions and login throttling reduce exposure, but access-code hashing and stronger code issuance are still required as a separate compatibility-safe migration.


### Parent access-code residual finding

A production-only aggregate check after the parent-session migration found that 95 of 96 existing parent access codes still follow the legacy `WALI####` pattern. They remain stored in plaintext so current printed/distributed access cards and teacher workflows are not silently invalidated. The new per-NISN rate limit reduces online guessing, but it does not make those legacy codes strong. A separate teacher-facing code-rotation and one-time-distribution workflow is required before replacing these codes or hashing them at rest.

The catalog also reports 64 anon-executable SECURITY DEFINER functions in total; this count includes intentional session-bound endpoints and public/login RPCs, not only unsafe legacy functions. The remaining audit must classify each function by purpose and verify that any public execution is intentional. The 17 RLS-disabled public tables remain a separate policy review item.


### Staff login and legacy endpoint hardening

- Added a forced-RLS staff login-attempt table keyed by a SHA-256 login identifier.
- `staff_login_with_pin` now allows five failed attempts per 15-minute window, then applies a 15-minute cooldown while preserving the existing 12-hour staff session token contract.
- Revoked browser execution on unused legacy `staff_get_scoped_report`, `staff_login`, both `curator_login_by_npsn` overloads, and the trigger/maintenance functions `trg_cleanup_tokens_on_schedule_change` and `cleanup_out_of_schedule_exam_tokens`. The maintenance function remains executable by `service_role`.
- Production transaction test passed for successful staff login, session revocation, failed-login throttling, and the old/new RPC privilege boundary. All test changes rolled back.
- PR #18 merged; the security workflow passed.

### Student login throttling and forced password change

- Added a forced-RLS student login-attempt table keyed by a SHA-256 hash of NISN.
- Student login now allows five failed attempts per 15-minute window, then applies a 15-minute cooldown.
- Production aggregate verification found 96/96 student accounts still used NISN as their initial password (stored as bcrypt after the prior migration).
- Added `must_change_password`; all 96 accounts were marked for a required password change. New student records default to requiring the initial change.
- The student portal now opens a non-dismissible password-change prompt for those accounts. A successful password change clears the flag and issues a fresh session; minimum new-password length is now eight characters.
- The pre-apply transaction regression test passed for login, forced-change flag, password change, new-password login, and five-failure lockout. Production aggregate verification after apply: 96 flagged, 0 changed yet, and 0 persisted login-attempt rows.
- PR #19 merged. TypeScript/build, lint, security workflow, and Pages deployment run `47577461788` completed successfully.

**Operational note:** students will need to sign in with their current NISN default password once, then choose a new password of at least eight characters before continuing to use PANDU TKA.
