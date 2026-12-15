# V1.1 browser bearer-token persistence remediation — 2026-12-07

## Changes committed on the V1.1 branch

Repository: `psptskasaofficials/panduin`
Branch: `feat/pandu-tka-v1-1`

- Staff credential persistence fix: commit `62fbaf5cefa2556eda289c9a00b39c1d1e41ce83`
- Curator token persistence fix: commit `68a1912b449db1ab9c288b7bc5366a883e854721`

## Staff changes in `src/App.tsx`

- Removed `staffCreds` and `staffSession` from the persisted auth payload type.
- Removed automatic page-reload login using a PIN read from localStorage.
- When an older stored payload has role `staff`, the app now clears the complete legacy auth payload rather than reading or replaying the PIN/token.
- Successful staff login keeps the returned bearer token only in React component state; the auth localStorage key is cleared.
- Staff users must sign in again after a page reload until a reviewed server-managed refresh/session-cookie design exists.

## Curator changes in `src/components/CuratorPortal.tsx`

- Curator bearer token is initialized as an empty in-memory state; it is no longer restored from sessionStorage.
- Successful login retains the token only in component state and no longer writes it to sessionStorage.
- On mount, the component removes the legacy `panduin_curator_session_token` value from sessionStorage.
- Curator users must sign in again after a page reload.

## Security effect and limitations

These changes remove the two confirmed browser-persistence paths for staff and curator bearer credentials. They reduce exposure to persistent browser storage but do not prevent same-origin script access while the application is running (for example, during an XSS incident).

These changes do **not** complete server-side session lifecycle security:
- Staff logout still needs a real per-session server revocation function and callsite.
- Curator logout is still called by the UI, but its implementation was not found in the migration chain; it must be verified/implemented before relying on server revocation.
- The staff session table, login function, canonical validator, expiry/revocation checks and role binding remain unresolved in the clean-room migration baseline.
- Staff privileged RPCs still need to stop trusting browser-supplied actor IDs.
- Curator workspace/schedule functions still need one consistent token-validation and school-ownership contract.

## Verification and release boundary

- Source recheck confirms no staff PIN/session object is written to the auth localStorage payload.
- Source recheck confirms curator token writes/restores from sessionStorage are removed; only legacy-key removal remains.
- GitHub Actions validation for the latest commit must complete successfully before considering these source changes validated.
- No SQL or Supabase project changes were made.
- The dedicated V1.1 Supabase target remains empty until the full clean-room replay gate passes.
- V1 production, `main`, PR merge, deployment, domains and generator state remain untouched.

## Additional finding and remediation — student password persistence

A follow-up source scan found a separate persistence path not covered by the staff/curator remediation above: `studentData.activePassword` was included in the object written to `pandu_tka_auth_v1` localStorage.

Changes on the V1.1 branch:

- Commit `e69cd6f62d9ec261d61e62589abdd1e3c30dd3e8`: added a single sanitization function used by both auth restoration and auth persistence. It removes `activePassword` from student data before writing and rewrites legacy stored student records without that field when they are read.
- Commit `a9ebfbafbc5c71b43b3e845aaf896a8382c8fab7`: added regression checks for student password stripping, legacy-record cleanup, staff credential exclusion, and curator memory-only token handling.
- Commit `9b36b4f2920ef41ca4468c77ffb4c9f11b7a218e`: added the new regression test to `npm run test:v1.1`.

The student's password remains available only in React memory for the current login. After a page reload, the saved student profile may still render, but an official exam requiring a refreshed session will ask the student to sign in again. This is intentional: the application must not recover a reusable password from browser storage.

**Verification status:** source changes and test wiring were re-read from the branch. A GitHub Actions run for the latest commit was not yet returned at the time of this update, so this remediation is not marked CI-verified. Do not treat static regression checks as a substitute for browser/XSS review or server-side session hardening.
## Additional finding and remediation — parent access-code persistence

A second credential audit found that the parent portal's reusable access code was also being persisted in two places: `parentCreds` and `parentSession.student.parent_access_code`.

- Commit `1d2bae900f0a4f271942953a6dae8b30f59e5fd1` first removed the reusable parent access-code fields from persisted data.
- Follow-up commit `d6d4d94f7d5518f0c5e6f4d7cb65ef1111002a00` makes the entire parent dashboard session memory-only. This also avoids persisting private student dashboard details.
- Commit `ffbfff145dc2003d98ceeb3f874bab3dd4b48f4d` updates the regression test to require parent sessions and access codes to remain memory-only. The existing `test:v1.1` script already includes this test file.

After reload, parents must sign in again. No parent dashboard snapshot or reusable access code is restored from browser storage.

CI verification for the follow-up commit is pending as workflow run #814. This is a source-level persistence fix, not a substitute for reviewing the parent RPC's server-side authorization and rate limiting.