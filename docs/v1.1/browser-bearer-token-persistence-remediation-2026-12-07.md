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
