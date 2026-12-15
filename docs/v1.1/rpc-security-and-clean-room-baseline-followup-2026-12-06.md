# V1.1 RPC and migration security follow-up — 2026-12-06

## Scope and method

Read-only review of branch `feat/pandu-tka-v1-1` in `psptskasaofficials/panduin`. Reviewed the application RPC inventory, the full migration path list (41 files), and representative SQL definitions for the legacy assessment, reporting, question-bank, curator, Admin mapping guard, and V1.1 diagnostic persistence paths.

This is a static source review, not a live production security test. No production V1 project was queried or changed. No schema, data, migration, function, deployment, or domain changes were made as part of this review.

## Validation update

- Commit `7a4a2ed9285f84b001eb457e5a528735691f308a`, workflow run `47651653588`: **success**.
- Job `validate`: all steps completed successfully, including TypeScript/build, lint, Deno type-check, V1.1 feature-flag and auth tests, AI mapping/provider tests (mock/no live API), concurrency tests, answer serialization, diagnostic rules, and selected PostgreSQL 17 migration tests.
- This does **not** prove that all 41 migrations apply sequentially from a clean database. The current workflow tests selected migration files against disposable PostgreSQL, not a complete baseline-to-head migration replay.
- PR #11 remains open, Draft, unmerged; base `main`, head `feat/pandu-tka-v1-1`.

## Dedicated V1.1 database state

Project `mpigeujogzqahwtwojiu` (`pandutka1-1`) rechecked as `ACTIVE_HEALTHY`, PostgreSQL 17.12, region `ap-northeast-1`. The public schema currently has **zero tables** and the migration ledger has **zero entries**. This confirms the dedicated target remains uninitialized. No SQL was executed against it.

The V1 production project remains out of scope and untouched.

## Findings

### 1. Legacy exam completion RPC still trusts client-supplied outcome fields

File: `supabase/migrations/20261201_hierarchical_reporting_monitoring_schedule_alignment.sql`, function `public.student_complete_official_exam(...)`.

The function is `SECURITY DEFINER` and accepts NISN, subject, token code, final level, percentage score, and answer-audit JSON from its caller. The inspected implementation:
- looks up the student by supplied NISN;
- looks up a token by supplied token text, without binding that lookup to the student's school, an active schedule, or a validated server-side student session in the shown path;
- derives domain/level statistics directly from the caller-provided answer-audit JSON;
- consumes the caller-provided final level and score when composing the result.

This is a high-priority integrity issue: a caller may be able to submit an outcome not independently reconstructed from authoritative question/answer records. A NISN and token string are not proof of an authenticated student session or of token eligibility. Do not use this RPC's legacy result as V1.1 diagnostic evidence.

**Boundary:** do not patch this V1 RPC without explicit approval. V1.1 must use its isolated authenticated assessment endpoint and server-side scoring/persistence path.

### 2. Legacy SECURITY DEFINER functions need a complete privilege and caller audit

The reviewed migration defines several privileged functions, including `student_complete_official_exam`, `supervisor_manage_cycle`, `staff_get_governance_data`, `staff_get_monitoring_overview`, `staff_get_scoped_report`, question-bank CRUD/preview functions, and curator draft submission. Most inspected functions use `SECURITY DEFINER` and a `public, pg_temp` search path.

The curator PIN migrations show a useful later hardening pattern: revoke execute from public/anon/authenticated and grant only to `service_role` for the PIN-generation function. However, the earlier curator login function is intentionally granted to anon/authenticated and must be treated as a public authentication endpoint with strict rate limiting, credential handling, and response review.

A full per-function matrix remains outstanding: exact argument/return contracts, all caller roles, execute grants after the entire migration chain, ownership checks, row scope, `search_path`, and RLS bypass implications. A function declaration alone does not establish its effective grants because later migrations can replace them.

### 3. Migration chain cannot bootstrap an empty project

The migration set assumes core V1 tables and functions already exist. The first migration alters `assessment_sessions` and references `students`, `exam_tokens`, `exam_token_usages`, and `school_exam_schedules`. The V1.1 competency and diagnostic migrations also reference `question_bank`, `schools`, `students`, `mapping_cycles`, and staff/session structures.

The dedicated V1.1 project has none of these tables. Applying the 41 files directly to it would fail or produce an incomplete/unsafe database. A reviewed, minimal, V1.1-owned baseline must be authored from authoritative contracts; do not copy student data or blindly import V1 production schema/data.

### 4. V1.1 diagnostic persistence is deliberately server-only, but depends on missing core schema

The diagnostic persistence migration creates V1.1-specific tables and uses `SECURITY INVOKER` functions with `search_path = pg_catalog`, revoking execution from public/anon/authenticated and granting it to `service_role`. It enables and forces RLS on its new tables and revokes direct table access from public/anon/authenticated.

This is directionally sound for server-mediated writes. However, its foreign keys depend on core tables absent from the empty target. It is not independently deployable until the baseline is designed and the complete migration sequence is tested.

### 5. Admin mapping approval guard needs terminology and authorization review

The trigger in `20261206120000_pandu_tka_v1_1_admin_mapping_approval_guard.sql` checks an active staff account with internal role `super_admin`, a primary proposed mapping, active in-scope question, `content_pass` gate, and matching verified SD/SMP framework. It records the reviewer identity through `reviewer_ref`.

The UI and documentation should use the agreed product role name **Admin PANDU TKA**, not “Admin Dinas”. The internal database role value `super_admin` may remain if that is the canonical schema role, but user-facing labels and policy documentation must be consistent. Also verify that the Edge Function authenticates the staff session and derives the staff ID server-side; the trigger's text-form `reviewer_ref` must never be treated as authentication by itself.

### 6. RPC callsite inventory is not yet a complete contract map

The app calls a broad set of RPCs across Admin, Pengawas, Kepala Sekolah, Guru, Murid, Kurator, reporting, and practice flows. The repository does not currently expose generated Supabase database types. The next audit pass must pair every callsite with:
- SQL definition and migration provenance;
- exact argument keys/types and returned JSON/row shape;
- server-side role and ownership checks;
- effective execute grants and RLS policy dependencies;
- UI fields actually consumed and error handling;
- tests covering both allowed and denied access.

Where a function is absent from the branch's migration source, it must be marked as an external baseline dependency—not recreated as a stub.

### 7. Migration version collisions remain a sequencing risk

The inventory identified duplicate timestamp prefixes, including `20261202`, `20261203`, `20261204193000`, and `20261204194500`. Filenames must not be renamed mechanically. Resolve ordering only after dependency edges and intended migration history are documented, then validate the entire sequence on a clean disposable PostgreSQL database.

## Release blockers carried forward

1. Produce an authoritative minimal V1.1 baseline and complete clean-room migration replay.
2. Complete the per-RPC contract/security matrix and resolve all missing baseline dependencies.
3. Finish browser E2E for Admin PANDU TKA, Pengawas, Kepala Sekolah, Guru, and Murid, including the end-to-end exam-to-diagnostic path.
4. Keep diagnostic eligibility fail-closed while approved primary mappings remain zero.
5. Keep the question generator disabled.
6. Keep PR #11 Draft and do not merge, deploy, alter `main`, change domains, or touch V1 production without explicit approval.

## Next safe engineering step

Continue repository-only work: build the per-RPC contract matrix from actual UI callsites and SQL definitions, then design the minimal V1.1 baseline as a reviewed proposal. Do not apply DDL to `mpigeujogzqahwtwojiu` until the baseline, migration order, grants, RLS, and full clean-room replay are verified.
