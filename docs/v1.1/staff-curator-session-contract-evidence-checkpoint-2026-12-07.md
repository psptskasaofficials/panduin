# Staff & Curator Session Contract — Evidence Checkpoint (2026-12-07)

Branch: `feat/pandu-tka-v1-1`  
Repository: `psptskasaofficials/panduin`  
Reviewed head before this checkpoint: `8126972c2410b5ce336f987dbae91f02b29b08f6`

## Verified target status

The dedicated V1.1 Supabase project `mpigeujogzqahwtwojiu` was checked read-only:
- Public tables: 0
- Applied migration ledger entries: 0

No SQL was applied. The V1 production project was not accessed or modified.

## Staff login/session contract

The active UI in `src/App.tsx` calls:

```ts
supabase.rpc('staff_login_with_pin', {
  p_login_id: cleanLoginId,
  p_pin: cleanPin,
})
```

On success it expects `data.staff`, optional `data.school`, `data.session_token`, and `data.session_expires_at`. The bearer token is held in React memory only; a reload requires fresh login. Logout currently clears browser state and does not call a server-side revocation RPC.

The migration inventory and prior definition-vs-callsite audit found no implementation of `staff_login_with_pin`, no canonical staff session table baseline, and no implementation of `staff_validate_monitoring_session(text)`. The migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` only grants execution to the validator; it does not define the function. This remains a clean-database blocker.

**Required before implementation:** reconstruct the canonical `staff_accounts` columns and existing credential verification contract from authoritative schema/source evidence; then design a server-managed session table with hashed bearer tokens, expiry, revocation, active-account and role checks. Privileged RPCs must derive actor identity and scope from the validated session, not accept browser-supplied actor IDs as authority. Do not add placeholder functions, permissive overloads, or broad grants.

## Curator session contract

The migration `20261204193000_curator_nip_or_one_time_pin_login.sql` defines `curator_login_with_access(p_npsn, p_credential, p_login_method, p_author_name)`. It issues a random bearer token, stores a SHA-256 digest in `curator_auth_sessions`, and sets an eight-hour expiry.

However, `20261202_curator_access_message_update.sql` defines `curator_get_workspace(p_npsn varchar)`, which authorizes workspace access using NPSN and school flags alone. The active UI calls `curator_get_workspace(p_session_token)`. This is a material security contract mismatch: NPSN is an identifier, not proof of an authenticated curator session.

The active UI also calls `curator_manage_practice_schedule` and `curator_logout` with the session token; their implementations were not found in the prior migration inventory. These functions must be aligned to the digest-backed session, expiry/revocation, active school/curator access, and school ownership before curator workflows are considered secure.

## Confirmed implementation constraints

1. Keep all changes isolated to `feat/pandu-tka-v1-1`.
2. Do not merge PR #11, alter `main`, deploy, or change the production domain.
3. Do not apply migrations to the target until a reproducible blank-database baseline and complete ordered replay are proven.
4. Do not copy student personal data/history into the V1.1 target.
5. Do not change V1 RPCs or weaken existing access controls.
6. AI Generator remains disabled.

## Next engineering sequence

1. Reconstruct exact staff credential/session schema from all available authoritative artifacts; do not infer missing columns.
2. Inventory every staff privileged RPC definition and active callsite, including argument and result contracts, role, and ownership scope.
3. Implement staff login, token validation, logout/revocation, and token-based privileged RPCs only after that contract is evidenced.
4. Align curator workspace, schedule management, and logout with the existing digest-backed token model.
5. Add SQL tests for malformed, expired, revoked, inactive, wrong-role, forged-actor, cross-school, and concurrent-session cases.
6. Resolve migration ordering and clean-room baseline separately; only then consider applying the complete migration set to `mpigeujogzqahwtwojiu`.

## Status

**Blocked — do not migrate yet.** The target remains empty by design. The primary blocker is not the frontend build; it is the missing/mismatched server-side authentication and authorization contract, compounded by the absence of a verified clean-database schema baseline.
