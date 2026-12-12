# PANDU TKA V1.1 — execution checkpoint 2026-12-07

## Scope and safety lock

- Repository: `psptskasaofficials/panduin`.
- Working branch: `feat/pandu-tka-v1-1`.
- PR: #11, open and Draft; base `main`; do not merge.
- Dedicated V1.1 Supabase target: `mpigeujogzqahwtwojiu` (`pandutka1-1`).
- Production V1 project `ylwvjdvteqsdudrhuosd` is out of scope and must not be accessed or modified.
- Do not modify `main`, merge PR #11, deploy production, change DNS/domain, or activate the AI question generator.
- Do not change legacy V1 RPC behavior.
- No student data, credentials, PINs, tokens, or exam history may be copied into the V1.1 baseline.

## Repository recovery correction

The V1.1 source belongs to `psptskasaofficials/panduin`, not the KITAPANDU landing-page repository `psptskasaofficials/erha`.

Verified branch head at this checkpoint:
- Branch: `feat/pandu-tka-v1-1`
- Commit: `852ff36ed380c3b987307d21a858696eb89a8efb`
- PR #11: open, Draft, unmerged.

The branch contains 41 SQL migration files, V1.1 Edge Function source, application source, test suites, and the V1.1 audit documentation. Source is recovered; no source reconstruction from scratch is needed.

## Current target snapshot (read-only)

Project `mpigeujogzqahwtwojiu`:
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.12
- Region: `ap-northeast-1`
- Public tables: 0
- Migration ledger entries: 0
- Edge Functions deployed: 0

No DDL, DML, migration, seed, or function deployment was performed in this checkpoint.

## Current validation evidence

GitHub Actions on branch head `852ff36ed380c3b987307d21a858696eb89a8efb`:
- Run: `47688627372`
- Workflow: `Validate PANDU TKA V1.1 (no deployment)`
- Result: completed / success.

This workflow result proves only the checks currently configured in the workflow. It does **not** prove a complete replay of the bootstrap baseline plus all 41 migrations on a blank database.

## Blocking P0 findings

### P0.1 — Authoritative bootstrap schema is absent

The branch does not contain a complete canonical schema-only bootstrap for the operational tables on which the migration chain depends. The earliest migration alters existing operational tables; competency and diagnostic migrations also reference existing tables such as `question_bank`, `students`, `schools`, `exam_tokens`, and `school_exam_schedules`.

Do not invent a bootstrap by inferring DDL from UI call sites, foreign-key references, or partial migration fragments. The baseline must be an authoritative schema-only source with verified columns, types, constraints, indexes, triggers, views, functions, extensions, RLS policies, grants, and role/session contracts. It must contain no student rows or credentials.

### P0.2 — Migration version collisions remain

The 41 migration files contain four non-unique version groups:
- `20261202`: 4 files.
- `20261203`: 4 files.
- `20261204193000`: 2 files.
- `20261204194500`: 2 files.

Do not rename files mechanically. First establish deployment provenance and dependency order, then assign unique versions in a deterministic order. The target ledger is empty, but historical deployment provenance elsewhere is not fully established.

### P0.3 — Full migration replay has not been proven

Current CI tests selected migrations and SQL fixtures in isolation. It does not build the authoritative baseline and apply all 41 migration files sequentially twice from a genuinely empty PostgreSQL database.

Required evidence:
1. Baseline bootstrap succeeds on empty PostgreSQL 17.
2. All migration versions are unique and applied in dependency order.
3. First complete replay succeeds.
4. Second clean replay succeeds from a fresh empty database.
5. All SQL integration/security tests pass against the resulting schema.
6. Effective grants, RLS/FORCE RLS, SECURITY DEFINER search_path and execute privileges are inspected.

### P0.4 — Staff and curator authentication/RPC contracts remain blocked

The static audit documents mismatches between current token-based UI calls and legacy ID/NPSN-based SQL definitions. Several active call-site functions are absent from the tracked migration chain, while one migration grants EXECUTE to a validator function without defining it.

Do not add stub RPCs or rely only on Edge Function checks. Once the canonical schema is available, implement token-bound sessions, server-derived actor identity and scope, revocation, ownership checks, and negative tests. Do not alter V1 RPC behavior.

## Next execution sequence

1. Recover a legitimate schema-only baseline source for V1.1, excluding all personal/student data and credentials.
2. Inventory and verify all schema objects and RPC contracts against that source.
3. Produce a migration dependency DAG and reconcile all duplicate migration versions.
4. Implement missing token-bound staff/curator contracts and least-privilege grants/RLS in the isolated V1.1 branch.
5. Add CI that bootstraps empty PostgreSQL, replays all 41 migrations in order, repeats from a second empty database, and runs all integration/security tests.
6. Only after these gates pass, review a dry-run and apply the complete migration set to `mpigeujogzqahwtwojiu`.
7. Deploy V1.1 Edge Functions only after schema and security gates pass; perform synthetic end-to-end tests for Admin → Pengawas → Sekolah → Guru → Murid, exam scheduling/token, assessment, diagnostics, reporting, and school-level isolation.
8. Keep AI generation disabled. Framework/mapping approvals remain manual and evidence-based.

## Current decision

**BLOCKED — do not migrate the hosted V1.1 target yet.**

The correct source branch has been recovered and CI is green, but the missing authoritative bootstrap schema, migration version collisions, incomplete auth/RPC contracts, and absent full-chain replay are release blockers. The V1.1 database remains intentionally untouched and production V1 remains outside scope.
