# PANDU TKA V1.1 — Security Readiness Audit
**Date:** 2026-12-07  
**Scope:** Dedicated test project `mpigeujogzqahwtwojiu` (`pandutka1-1`) and branch `feat/pandu-tka-v1-1`.  
**Production boundary:** V1 project `ylwvjdvteqsdudrhuosd`, GitHub `main`, and `app.kitapandu.id` were not modified.

## Verified baseline state

- PostgreSQL 17.12; project status `ACTIVE_HEALTHY`.
- 53 public tables; RLS enabled on all 53; zero public tables without RLS.
- Zero direct table-level grants to `anon` or `authenticated`.
- Zero direct sequence grants to `anon` or `authenticated` (baseline audit).
- The only retained column-level browser read is `landing_editor_packages.published_packages` (baseline audit).
- Session-bound student password-change RPC is callable; legacy NISN-only password-change overload is not browser-callable.
- Legacy NPSN-only curator workspace access is not browser-callable; token-based workspace RPC is present.
- 388 official shared questions, 6 framework versions, 82 competency nodes, 392 mappings, and 304 release gates imported.
- All 392 mappings are `proposed`; all 304 release gates are `pending_review`.
- 392 initial mapping audit events and 304 initial gate audit events were created by database triggers.
- No students, staff accounts, student sessions, curator sessions, exam tokens, Premium questions, or diagnostic sessions were imported.
- GitHub Actions run #1013 on commit `9645350d96e63ded5f846c49046fc4834a308713` passed all 31 validation steps, including full migration-chain replay twice on fresh PostgreSQL 17 databases.

## Remaining security review items — release blockers

### 1. Student first-login bootstrap

`student_login_and_profile_legacy` currently falls back to the student's NISN when `student_password` is blank. On successful login it upgrades that value to bcrypt and the wrapper returns `must_change_password`. The login wrapper also rate-limits failed attempts (5 attempts per 15-minute window).

The flag does not prevent the first login itself. Because NISN is an identifier that may be known to others, the default-password bootstrap can permit account takeover before the student changes it.

**Required design decision:** replace NISN-as-password with a controlled first-login bootstrap, such as an Admin/teacher-issued one-time credential or another verified channel. Do not simply remove the fallback without providing a usable initial credential process.

### 2. Staff PIN provisioning and credential exposure

A correction to the earlier static interpretation: `staff_login_with_pin` verifies the supplied PIN using `extensions.crypt(trim(p_pin), pin_code) = pin_code`; the login function expects a bcrypt-compatible stored hash. It does **not** compare plaintext directly.

However, a read-only inspection of the live V1.1 database found legacy provisioning functions that write the supplied PIN directly into `staff_accounts.pin_code`, without hashing:
- `admin_upsert_supervisor`;
- `ks_add_teacher`;
- `ks_upsert_teacher`;
- `supervisor_add_school_ks`;
- `supervisor_upsert_school_ks`.

The inspected `staff_get_hierarchy_data` response also includes `pin_code` in the supervisor summary. Credential hashes must never be returned to the browser. These are concrete storage/read-path defects even though the login verifier itself uses bcrypt.

**Required change:** hash PINs with `extensions.crypt(..., extensions.gen_salt('bf', 12))` in every active creation/update path; ensure update-with-empty-PIN preserves the existing hash; remove `pin_code` from all read payloads; and add tests proving both the write and read contracts. Reconcile/revoke legacy overloads only after the active UI callsites and secure replacements are confirmed. Do not change the V1 production RPCs as part of this V1.1 work.

### 3. Curator NIP login mode

`curator_login_with_access` supports both `nip` and `pin` modes. The PIN path uses bcrypt and a five-attempt lockout; the NIP path compares the supplied credential directly with the stored NIP. NIP is an identifier, not a strong secret.

**Required decision:** disable NIP as a standalone authentication secret or require an additional verified factor. Preserve the existing PIN path only after confirming its provisioning and rotation flow.

## Current Security Advisor snapshot

Read-only checks at 2026-12-07 10:50 UTC:
- 53 public tables have RLS enabled; zero public tables lack RLS.
- Zero direct table-level grant rows exist for `anon` or `authenticated`.
- 42 `rls_enabled_no_policy` informational findings. These tables are intended to be accessed through server-validated RPCs; absence of table policies is only safe while direct table grants remain absent and RPC authorization is correct.
- 57 SECURITY DEFINER functions are executable by `anon`; 59 are executable by `authenticated`. This is an inventory warning, not proof that all 116 functions are exploitable. Every callable function must be checked for session validation, role/scope derivation, ownership checks, safe search_path, and least-privilege execution grants. A token-shaped argument alone is not proof of authorization.
- Performance Advisor findings previously recorded: 59 unindexed foreign keys and 40 unused-index findings. The database is newly seeded without representative operational workload; do not add/drop indexes solely from these counters. Prioritize hot-path foreign keys after synthetic workload/query-plan review.

## Release posture

**Database bootstrap and sanitized reference-data migration: complete on the dedicated V1.1 test project.**  
**Production release: not approved.** Resolve the student first-login, staff PIN provisioning/read exposure, and curator NIP authentication items; review callable SECURITY DEFINER function bodies; run browser E2E and representative performance tests; then reassess readiness.

No production deploy, merge, or domain switch is authorized by this audit.
