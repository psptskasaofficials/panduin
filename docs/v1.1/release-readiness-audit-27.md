# Release Readiness Audit #27 — V1.1 post-migration verification

Date: 2026-12-06  
Branch: `feat/pandu-tka-v1-1`  
PR: #11 (draft; target `main`)

## 1. Scope lock

- Active scope: SD and SMP, Bahasa Indonesia and Matematika.
- SMA/SMK and other jenjang remain held. Existing framework/mapping rows and their migration history are retained as historical draft data; they are not release coverage and must not be verified, approved, generated from, or included in diagnostic results.
- Question curation and V1.1 question generation are deferred.
- No OpenAI SDK dependency remains in root `deno.json`; V1.1 generation is hard-disabled in the API feature flag. No Gemini request is made for `draft_v1_1`.
- V1 question-bank rows were not changed by these migrations.

## 2. Official framework provenance — production verified

Source: Peraturan Kepala BSKAP Nomor 047/H/AN/2025, dated 24 July 2025. The page crosswalk follows the printed page numbers in the official document.

| Jenjang | Mata pelajaran | Framework status | Source date | Nodes | Missing source pages |
|---|---|---:|---|---:|---:|
| SD | Bahasa Indonesia | draft | 2025-07-24 | 13 | 0 |
| SD | Matematika | draft | 2025-07-24 | 10 | 0 |
| SMP | Bahasa Indonesia | draft | 2025-07-24 | 14 | 0 |
| SMP | Matematika | draft | 2025-07-24 | 17 | 0 |

- Total: 54 nodes, zero missing page provenance.
- SD Mathematics now has the three official cognitive-level nodes: Knowing and Understanding (p. 11), Applying (pp. 11–12), Reasoning (p. 12).
- All four framework versions intentionally remain `draft`; provenance completion is not official verification.
- The two migrations are recorded in the production migration ledger as:
  - `20261205184207_tka_ai_draft_isolated_persistence`
  - `20261205184215_pandu_tka_v1_1_official_provenance_and_sd_math_levels`
- All historical V1.1 migration filenames in this branch were aligned to the exact versions already recorded in production, preventing duplicate migration execution on a later `db push`.

## 3. Mapping and diagnostic safety

- Production mapping inventory: 394 rows across 349 unique questions.
- Status: 394 `proposed`, zero `approved`.
- No mapping was auto-approved.
- The V1.1 diagnostic core aggregates only evidence whose framework is `verified` and mapping is `approved`, grouped by canonical competency-node ID.
- Invalid answer flags are excluded, not treated as incorrect.
- A competency with fewer than three valid unique question responses is `insufficient_evidence`; global sufficiency requires every reported competency to meet the minimum.
- Accuracy bands are provisional product heuristics, not official Pusmendik cut scores.
- The diagnostic core is tested but is not yet connected to a trusted V1.1 answer-ingestion flow. It must not be exposed as a final student diagnosis.

## 4. Draft persistence and API deployment

- `tka_ai_question_drafts` and `tka_ai_question_draft_events` are deployed with RLS enabled and forced.
- `anon` and `authenticated` have no direct access to these tables; `service_role` has the server-side access required by the API.
- The API's server-only lookup of `curator_auth_sessions` is granted SELECT only to `service_role`; anon/authenticated remain denied.
- Trigger functions use an empty search path and are not executable by PUBLIC, anon, or authenticated.
- Production verification: draft rows = 0; audit event rows = 0.
- `panduin-api` deployed as active version 7. It validates the curator session token, blocks non-SD/SMP V1.1 actions, and returns 409 for `draft_v1_1` while the generator flag is false.
- The generator remains deferred. The review-only list/save/review actions are separate from the old V1 curator draft table and do not promote content into `question_bank`.

## 5. Automated test results

Latest completed full V1.1 validation before this audit document:
- TypeScript and production build: pass.
- Lint: pass.
- Deno dependency install and Edge Function type-check: pass.
- V1.1 scope/generator feature-flag tests: pass.
- V1.1 diagnostic unit tests: pass.
- PostgreSQL 17 official provenance migration test: pass (54 exact page assignments, 3 SD Math cognitive levels, idempotency, SMA isolation).
- PostgreSQL 17 AI draft persistence test: pass (status transitions, immutable audit, RLS/grants, service-role lookup, out-of-scope jenjang/mapel rejection).
- Question-bank build workflow: pass.

## 6. Security findings — existing V1 boundary, read-only audit

A read-only audit of 17 public tables with RLS disabled found:
- No direct SELECT/INSERT/UPDATE/DELETE grants to anon/authenticated on the audited tables.
- Twelve tables nevertheless retain unnecessary non-CRUD grants for anon/authenticated, including TRUNCATE, TRIGGER, REFERENCES, and MAINTAIN.
- The security advisor reports public-executable SECURITY DEFINER function warnings. A focused query found 76 SECURITY DEFINER functions touching the audited tables, 63 executable by anon.
- Two legacy V1 endpoints need special review:
  - `student_submit_drill_attempt` identifies the student by NISN without a student session token.
  - `student_complete_official_exam` accepts score/level/answer audit from the client and does not repeat full token/schedule/school validation at completion.
- These can undermine the integrity of drill and exam evidence. No V1 RPC has been changed in this audit. A separate V1 security patch needs explicit authorization and regression coverage before it can be made.

## 7. Release decision

**Not ready to merge yet.** Remaining blockers:
1. Four frameworks remain draft; manual official verification is required.
2. Zero question mappings are approved; question-level review is still required before diagnosis can be enabled.
3. Diagnostic core is not connected to trusted answer evidence.
4. V1 security findings need an explicit decision because a proper fix will touch existing V1 flows.
5. Browser end-to-end and operational V1 regression testing remain outstanding.

No deployment to `main` has occurred. PR #11 remains draft. The Pages deployment is authorized by the project owner but will only be triggered after the remaining release gates are met.


## 8. Progress update — 6 December 2026

- Promoted the student diagnostic persistence SQL draft into the additive migration:
  `supabase/migrations/20261206170000_pandu_tka_v1_1_student_diagnostic_persistence.sql`.
- The transactional persistence test now includes the official migration file, rather than the documentation draft.
- GitHub Actions run #47633753074 on branch head `b18c868b2cde8cb744fe7d20938658c66bab5157` completed successfully. PostgreSQL 17 disposable test passed for persistence creation, autosave, resume, server-side scoring, transactional submit, idempotency, and rollback.
- This is a disposable PostgreSQL validation only. No migration was applied to any hosted Supabase project.
- The draft SQL in `docs/v1.1/` is retained as design documentation; the versioned migration is the executable migration source.

### Remaining release blockers after this progress update

1. Run the complete V1.1 migration chain against a clean disposable Supabase-compatible baseline, including dependency ordering and all migration files; the current workflow tests several important migrations individually, not the entire chain.
2. Complete server-side authorization review for the legacy Admin, Pengawas, Kepala Sekolah, and Guru RPCs. Their authoritative definitions/permissions are not yet sufficiently verified from the branch's migration source; UI restrictions and synthetic tests alone are not proof.
3. Complete browser end-to-end tests and operational regression against the dedicated V1.1 environment.
4. Complete question review and approve eligible primary mappings only after manual evidence-based curation. No mappings are approved by this change.
5. Connect the diagnostic pipeline to trusted, approved evidence and complete end-to-end result verification.

**Current decision remains: not ready for hosted migration.** The new persistence migration is ready for disposable testing, not for application to the hosted V1.1 Supabase project yet.
