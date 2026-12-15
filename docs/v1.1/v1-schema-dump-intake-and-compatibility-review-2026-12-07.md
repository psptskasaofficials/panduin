# V1 schema dump intake and compatibility review — 7 December 2026

## Scope and provenance

Reviewed the user-supplied `pandu-v1-schema.sql` schema-only PostgreSQL 17.12 dump (430,653 bytes; 10,738 lines). The artifact contains DDL only: no `COPY` or `INSERT` statements were found. It contains no `GRANT`/`REVOKE` statements and no `CREATE EXTENSION` statements. It is therefore not a complete portable Supabase bootstrap by itself.

This review is static. The dump was not applied to either Supabase project. V1 production was not modified.

## Inventory

| Object | Count |
|---|---:|
| Public tables | 45 |
| Functions | 144 definitions (133 distinct names, including overloads) |
| Public enum types | 7 |
| Index definitions | 35 |
| Constraints | 133 |
| Foreign keys | 71 |
| Triggers | 11 |
| RLS-enabled tables | 28 |
| FORCE RLS tables | 10 |
| Policies | 7 |
| COPY / INSERT data statements | 0 |
| GRANT / REVOKE statements | 0 |
| CREATE EXTENSION statements | 0 |

The dump references objects under the `extensions` schema (including pgcrypto and UUID helpers) without declaring extension installation. A clean bootstrap must explicitly verify/install required extensions and roles before dependent functions are created.

## Critical RPC definitions present in this reference

The dump contains actual definitions for:
- `staff_login_with_pin(varchar, varchar)`
- `staff_validate_monitoring_session(text)`
- `curator_manage_practice_schedule(text, ...)`
- `curator_manage_practice_schedule(varchar, ...)` (legacy NPSN overload)
- `curator_logout(text)`
- `staff_require_role_session(text, text)`

This confirms that the dump can be used as a source for semantic review, but does **not** resolve the CI gate: CI requires implementations in the branch's canonical bootstrap or migration chain, not merely in an external reference file.

## Security and compatibility blockers before canonicalization

1. **Staff PIN verification is legacy/plaintext.** The reference `staff_login_with_pin` compares `staff_accounts.pin_code` directly with the supplied PIN. Do not transplant this function or preserve plaintext PIN storage in V1.1. Define a hash-backed credential contract and test lockout, session expiry, revocation, and role/scope enforcement.
2. **Legacy curator NPSN overload exists.** The reference includes both a session-token overload and an NPSN-only overload. The latter is an identifier-based legacy entry point, not proof of authentication. Keep browser roles revoked from the legacy overload; do not reintroduce it as a permissive compatibility path.
3. **RLS coverage is incomplete for a public-schema bootstrap.** 28 of 45 tables have RLS enabled, only 7 policies exist, and 10 tables are FORCE RLS. The remaining tables and all enabled tables need a table-by-table access matrix. Do not bulk-enable RLS without policies, and do not bulk-copy policies without verifying V1.1 ownership/session semantics.
4. **Privileges are absent.** Because the dump was generated without privileges, final role grants and function EXECUTE privileges must be reconstructed and tested explicitly. In particular, SECURITY DEFINER functions must not inherit unintended PUBLIC execution.
5. **Extension setup is absent.** Declare the exact required extension versions/schemas and verify the functions' search_path assumptions in clean PostgreSQL 17 replays.
6. **The dump contains V1.1-named objects** (for example `tka_competency_nodes`, `tka_framework_versions`, `tka_question_competency_mappings`, and `tka_ai_question_drafts`). Before calling it a pure V1 baseline, compare these objects and their definitions with the V1.1 migration chain and establish their actual source/provenance. Avoid duplicating or overwriting them in a bootstrap.

## Decision

**Do not copy this dump verbatim to `supabase/schema.sql` and do not apply it to the hosted V1.1 project yet.** It is a valuable schema reference, but not yet an approved canonical bootstrap. The next step is an object-level diff against the V1.1 branch migrations, including table/column/type/function signatures, trigger/index/constraint dependencies, RLS policies, grants, and extension setup. Any canonical bootstrap must be assembled from reviewed, compatible definitions and followed by two independent PostgreSQL 17 clean-room replays.

## Safety boundaries

- V1 production remains untouched.
- The hosted V1.1 project remains untouched until bootstrap and migration gates pass.
- No production rows, credentials, PINs, tokens, sessions, or exam history are to be copied.
- No PR merge, change to `main`, production deployment, or domain change is authorized by this review.
- AI question generation remains disabled; generated drafts stay isolated and unapproved.
