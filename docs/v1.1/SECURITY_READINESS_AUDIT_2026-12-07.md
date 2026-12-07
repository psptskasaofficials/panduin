# PANDU TKA V1.1 — Security Readiness Audit
**Date:** 2026-12-07  
**Scope:** Dedicated test project `mpigeujogzqahwtwojiu` (`pandutka1-1`) and branch `feat/pandu-tka-v1-1`.  
**Production boundary:** V1 project `ylwvjdvteqsdudrhuosd`, GitHub `main`, and `app.kitapandu.id` were not modified.

## Verified baseline state

- PostgreSQL 17.12; project status `ACTIVE_HEALTHY`.
- 53 public tables; RLS enabled on all 53; zero public tables without RLS.
- Zero direct table-level grants to `anon` or `authenticated`.
- Zero direct sequence grants to `anon` or `authenticated`.
- The only retained column-level browser read is `landing_editor_packages.published_packages`.
- Session-bound student password-change RPC is callable; legacy NISN-only password-change overload is not.
- Legacy NPSN-only curator login RPC is not browser-callable.
- 388 official shared questions, 6 framework versions, 82 competency nodes, 392 mappings, and 304 release gates imported.
- All 392 mappings are `proposed`; all 304 release gates are `pending_review`.
- 392 initial mapping audit events and 304 initial gate audit events were created by database triggers.
- No students, staff accounts, student sessions, curator sessions, exam tokens, Premium questions, or diagnostic sessions were imported.
- GitHub CI passed the complete migration chain twice on fresh PostgreSQL 17 databases, including a fixture that simulates Supabase's broad default ACLs.

## Remaining security review items — release blockers

### 1. Student first-login bootstrap

`student_login_and_profile_legacy` currently falls back to the student's NISN when `student_password` is blank. On successful login it upgrades that value to bcrypt and the wrapper returns `must_change_password`. The login wrapper also rate-limits failed attempts (5 attempts per 15-minute window).

The flag does not prevent the first login itself. Because NISN is an identifier that may be known to others, the default-password bootstrap can permit account takeover before the student changes it.

**Required design decision:** replace NISN-as-password with a controlled first-login bootstrap, such as an Admin/teacher-issued one-time credential or another verified channel. Do not simply remove the fallback without providing a usable initial credential process.

### 2. Staff PIN storage

`staff_login_with_pin` currently compares the supplied PIN directly with `staff_accounts.pin_code`. This indicates plaintext PIN storage. V1.1 currently has no staff records, so this can be corrected before accounts are provisioned.

**Required change:** store a bcrypt hash at every PIN creation/update path and verify using `extensions.crypt`. Review the Admin and Supervisor upsert RPCs together so no write path continues storing plaintext.

### 3. Curator NIP login mode

`curator_login_with_access` supports both `nip` and `pin` modes. The PIN path uses bcrypt and a five-attempt lockout; the NIP path compares the supplied credential directly with the stored NIP. NIP is an identifier, not a strong secret.

**Required decision:** disable NIP as a standalone authentication secret or require an additional verified factor. Preserve the existing PIN path only after confirming its provisioning and rotation flow.

## Advisor findings and interpretation

- Security Advisor: 42 `rls_enabled_no_policy` informational findings. These tables are intentionally accessed through server-validated RPCs; browser table/sequence grants are zero.
- Security Advisor: 56 anon and 58 authenticated SECURITY DEFINER function warnings. The callable set includes 51 token-argument RPCs, 4 login entrypoints, 1 public announcement read, and 2 authenticated RLS helper functions. Token-argument RPCs still require individual body-level review; a token-shaped argument alone is not proof of authorization.
- Performance Advisor: 59 unindexed foreign keys and 40 unused-index findings. The database is newly seeded with reference data but has no representative operational workload, so indexes should not be added or dropped solely from these counters. Prioritize hot-path foreign keys after synthetic workload/query-plan review.

## Release posture

**Database bootstrap and sanitized reference-data migration: complete on the dedicated V1.1 test project.**  
**Production release: not approved.** Resolve the three authentication items above, review SECURITY DEFINER function bodies, run browser E2E and representative performance tests, then reassess readiness.

No production deploy, merge, or domain switch is authorized by this audit.
