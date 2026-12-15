# V1.1 staff and curator authentication contract checkpoint — 2026-12-07

## Scope

Read-only source and migration contract review on `feat/pandu-tka-v1-1`, following the browser token persistence remediation. This checkpoint records exact behavior visible in the current branch and does not create or alter database objects.

## Staff authentication: verified application contract

### Login

`src/App.tsx` calls:

```ts
supabase.rpc('staff_login_with_pin', {
  p_login_id: cleanLoginId,
  p_pin: cleanPin,
})
```

On success, the UI reads these fields:

- `data.staff`
- `data.school` (optional)
- `data.session_token`
- `data.session_expires_at`

The returned session is held in React state only. The UI clears the persisted auth payload rather than storing staff credentials or the bearer token. A reload therefore requires a fresh staff login.

### Logout

The current `handleLogout` performs browser cleanup only:

- removes the persisted auth payload and student menu key;
- clears student and parent state;
- clears `staffSession` in React state;
- resets exam UI state.

It does not call a staff server-side logout/revocation function. This is a confirmed session lifecycle gap. Do not add a guessed RPC name or argument contract until the staff session table and issuer/validator implementation are found or a complete canonical design is approved.

### Migration evidence

`20261204200000_allow_edge_service_role_to_validate_staff_session.sql` contains only:

```sql
grant execute on function public.staff_validate_monitoring_session(text) to service_role;
```

It does not define the function. The previously completed migration-chain inventory found no definition of `staff_login_with_pin`, no staff session table baseline, and no implementation of `staff_validate_monitoring_session(text)`. This grant-only migration cannot establish a clean-room staff-auth baseline and will fail on a genuinely empty schema if the function has not been created earlier.

## Curator authentication: verified SQL behavior

Migration `20261204193000_curator_nip_or_one_time_pin_login.sql` defines `curator_login_with_access(p_npsn, p_credential, p_login_method, p_author_name)`.

Verified behavior:

- accepts login method `nip` or `pin`;
- requires a school with `curator_access_active = true`;
- NIP mode compares the submitted credential with `schools.nip_kepsek`;
- PIN mode checks a six-digit value against the stored bcrypt hash in `curator_access_credentials.pin_hash`;
- tracks failed attempts in `curator_auth_attempts` and locks after five failures for 15 minutes;
- issues a 32-byte random token encoded as hex;
- stores only its SHA-256 digest in `curator_auth_sessions.token_hash`;
- returns the raw token once and an eight-hour expiry.

The raw token is now memory-only in `CuratorPortal.tsx`; legacy sessionStorage values are cleared. This reduces persistence exposure but does not provide an HttpOnly-cookie/XSS boundary.

## Curator RPC contract gap remains

The active UI expects token-based workspace access and calls:

- `curator_get_workspace(p_session_token)`
- `curator_manage_practice_schedule(p_session_token, ...)`
- `curator_logout(p_session_token)`

The existing legacy workspace migration defines `curator_get_workspace(p_npsn varchar)`, which is not an authenticated session contract. The current migration-chain scan has not found matching implementations for the schedule-management and logout RPCs. Do not restore the NPSN-only workspace path as a workaround, and do not add success-shaped stubs.

A correct replacement must validate the digest, expiry and revocation state and bind all reads/writes to the school attached to the authenticated session. The legacy NPSN-only execution grant should be removed only after the replacement is installed and tested.

## Clean-room and release gate

- No staff or curator SQL was applied by this checkpoint.
- The dedicated V1.1 Supabase project remains the only permitted migration target; its baseline remains empty pending a complete clean-room migration.
- Existing V1 production, student personal data/history, and V1 RPCs remain untouched.
- PR #11 remains Draft and unmerged. No deployment, domain change, or generator activation is authorized by this checkpoint.

## Next safe work

1. Locate or reconstruct authoritative staff schema and login implementation evidence before designing a staff session migration.
2. Inventory every privileged staff RPC signature and browser callsite; replace browser-supplied actor IDs with server-derived actor/scope only as a complete tested boundary.
3. Implement per-session staff revocation only after the canonical session contract exists.
4. Align curator workspace, schedule, and logout functions on the existing digest-based session model.
5. Add PostgreSQL tests for expiry, revocation, inactive accounts, wrong roles, forged actor IDs, cross-school access, and session-specific logout.
6. Replay the complete schema baseline and all migrations from an empty PostgreSQL 17 database at least twice before applying anything to the dedicated Supabase target.
