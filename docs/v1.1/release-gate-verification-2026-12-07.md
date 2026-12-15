# V1.1 release-gate verification — 7 December 2026

## Executive decision

**V1.1 is not ready for hosted migration.** This is a read-only verification checkpoint. The dedicated target remains empty and healthy; the repository has no complete schema-only bootstrap; migration versions still collide; and CI does not replay the complete migration chain.

No hosted database changes, migration applications, Edge Function deployments, production changes, merges, or branch rebases were performed.

## 1. Verified target state

Project: `pandutka1-1`  
Project ref: `mpigeujogzqahwtwojiu`  
Region: `ap-northeast-1`  
PostgreSQL: `17.12.0.002`  
Status: `ACTIVE_HEALTHY`

Direct read-only checks on 7 December 2026 returned:

| Check | Result |
|---|---:|
| Public tables | 0 |
| Recorded migrations | 0 |
| Deployed Edge Functions | 0 |

The project was obtained from the Supabase account explicitly listing this exact project ref. The separate production project was not queried.

## 2. Repository and PR state

- Repository: `psptskasaofficials/panduin`
- Branch: `feat/pandu-tka-v1-1`
- PR #11: open, Draft, unmerged; mergeable reported false.
- Latest checked branch head before this document: `03a761db1330009126cdc4459361356e8a63761f`.
- The migration directory contains 41 SQL files.
- Four duplicate version groups remain: `20261202` (4 files), `20261203` (4 files), `20261204193000` (2 files), and `20261204194500` (2 files).

No migration filenames were changed. The collision triage remains a partial dependency order, not a complete topological sort.

## 3. Latest CI — successful, but bounded

Workflow run [47689617388](https://github.com/psptskasaofficials/panduin/actions/runs/47689617388) for commit `03a761db1330009126cdc4459361356e8a63761f` completed with conclusion **success**.

The job passed:
- TypeScript production build and lint;
- Deno dependency setup and Edge Function type-check;
- V1.1 scope/generator flags and mapping-assistant/provider tests (without live API calls);
- endpoint authentication/result ownership and concurrency smoke tests;
- answer serialization and diagnostic rule tests;
- selected SQL tests for framework provenance, isolated AI drafts, question release gate, framework verification, Admin mapping approval, transactional student submit, student login guard, and Premium school workflow.

**What this CI does not prove:** the workflow file creates a PostgreSQL 17 service, but it does not apply a canonical bootstrap schema followed by all 41 files in `supabase/migrations/` in one deterministic sequence. The SQL tests are selected isolated fixtures/tests. There is no full-chain clean-room replay and no second independent replay.

## 4. Baseline evidence

The first migration alters `public.assessment_sessions` and relies on existing operational objects including schedules, students, and exam tokens. The competency foundation migration has foreign keys to `public.question_bank`. Later diagnostic and Premium workflow migrations depend on existing school, student, schedule, token, question-bank, and curator-session structures.

The repository contains design drafts and SQL test fixtures, but no complete authoritative schema-only bootstrap. A design draft or test stub is not a valid substitute for production-grade table definitions, constraints, indexes, triggers, views, RPC implementations, grants, RLS policies, and session/role contracts.

The PR description contains historical statements that migrations were applied and functions deployed to a Supabase project. Those statements do not match the directly verified state of the dedicated target above. They may describe another environment or an earlier state; without a project ref and migration ledger they are not evidence of deployment to `mpigeujogzqahwtwojiu`. Do not use PR prose as a substitute for live project inspection.

## 5. Release blockers

1. **Canonical schema baseline:** missing; no approved non-production schema source is currently verified.
2. **Migration version uniqueness:** 12 files across four collision groups still require deterministic version reconciliation.
3. **Full migration replay:** not implemented/proven against a clean PostgreSQL 17 database.
4. **RPC and auth contracts:** active UI/Edge Function callsites still need a complete definition/privilege/session contract audit; do not add stub functions.
5. **Security verification:** full RLS/FORCE RLS, grants, function execute privileges, SECURITY DEFINER/search_path, and tenant-ownership checks must be tested against the actual baseline plus full chain.
6. **Browser E2E/regression:** login, Admin/Pengawas/School/Teacher/Student workflow, token lifecycle, assessment, autosave/resume, submit, and diagnostic persistence are not proven end-to-end.
7. **Content and mapping release:** manual Admin approval remains required; mappings not approved cannot contribute to diagnosis. Held questions remain excluded. Generator stays disabled.

## 6. Next safe work

1. Complete a repository-only inventory of every migration statement, external table/column/function dependency, seed predicate, and destructive/update effect.
2. Build an explicit missing-object contract for the bootstrap. Do not guess column definitions or copy student records.
3. Obtain a legitimate schema-only non-production artifact or document the exact owner-provided artifact needed. Do not inspect the V1 production project.
4. Once the baseline is authoritative, reconcile migration versions and dependencies.
5. Add CI that applies baseline + all migrations in order to a disposable PostgreSQL 17 database, runs all integration tests, and repeats on a second fresh database.
6. Only after all gates pass, prepare a reviewed dry-run plan for the dedicated target. Do not apply partial migrations.

## 7. Preserved boundaries

- No access to or changes on the V1 production database.
- No SQL/DDL/DML/migration/seed on the dedicated hosted V1.1 target.
- No Edge Function deployment.
- No PR merge, main-branch change, production deployment, domain/DNS cutover, or rebase.
- AI question generator remains OFF; no Gemini/provider API calls.
- No generated questions are promoted into the legacy Training Bank.
