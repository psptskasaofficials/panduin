# V1.1 student session boundary and persistence draft

Date: 6 December 2026  
Branch: `feat/pandu-tka-v1-1`

## Implemented in this branch

Added `supabase/functions/pandu-tka-v1-1-student-session/index.ts`.

The endpoint accepts the opaque `student_session_token` returned by the existing `student_login_and_profile` RPC and resolves it server-side through `student_session_student_id(text)`. It then checks the student's school is active and that the school level is SD or SMP.

Security properties:
- The token is never written to logs, returned to the browser, or stored by the Edge Function.
- The endpoint returns only the minimum student/school scope required by V1.1.
- The endpoint rejects malformed tokens, expired/revoked sessions, inactive schools, and out-of-scope levels.
- The service-role key is used only inside the Edge Function.
- It does not call or modify legacy exam RPCs and does not touch student history.
- If the required database permission is absent, the endpoint fails closed with `503 V11_SESSION_VALIDATION_NOT_READY`.

The endpoint is intentionally not wired into the V1 student portal. V1 remains unchanged.

## Database inspection

Read-only inspection of the connected Supabase project confirmed:
- `student_login_and_profile(varchar, varchar)` already issues a 32-byte random token as 64 hexadecimal characters and stores only its SHA-256 digest in `student_auth_sessions`.
- `student_session_student_id(text)` checks digest, revocation, and expiry.
- Its current EXECUTE ACL is limited to `postgres`; `service_role` cannot call it yet.
- The connected project has no Supabase development branches.
- No V1.1 student assessment/result tables currently exist.

No schema change was applied to the connected database.

## Pending isolated database migration

The accompanying SQL is a review draft only:
`student-diagnostic-persistence-schema-draft.sql`.

It defines isolated V1.1 tables for assessment sessions, server-held question snapshots/answer keys, responses, diagnostic results, and append-only events. All tables use RLS + FORCE RLS, with no direct grants to `anon` or `authenticated`; service-role access is server-only.

**Do not apply this draft to the shared active Supabase project.** First establish a dedicated V1.1 database environment and run the migration plus PostgreSQL security tests there. No paid Supabase branch was created.

## Required before enabling student diagnosis

1. Generate a proper migration from the SQL draft using the Supabase CLI in the V1.1 development environment.
2. Apply it only to the isolated V1.1 database.
3. Verify the service-role-only EXECUTE grant and all table grants/RLS policies.
4. Implement server-side start, question selection, response submission, answer-key evaluation, duplicate-submit protection, and result persistence.
5. Run PostgreSQL 17 migration/security tests and Edge Function type checks.
6. Wire the endpoint into a V1.1-only student route after the integration tests pass.
7. Keep the V1.1 diagnosis feature flag OFF until all gates pass.

## Verification status

- Edge Function source added to the feature branch.
- No deployment performed.
- No database migration applied.
- No V1 code, RPC, question content, answer key, or student history changed.
- CI/build status for this new commit has not yet been verified.
