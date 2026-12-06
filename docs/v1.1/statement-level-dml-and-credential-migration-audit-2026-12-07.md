# Statement-level DML and credential migration audit — 7 December 2026

## Scope

Read-only review of selected migrations on `feat/pandu-tka-v1-1` in `psptskasaofficials/panduin`. This is a focused first tranche, not a declaration that every statement in all 41 migrations has been audited. No SQL was executed against either Supabase project.

## Findings

### 1. Question seed inserts

| Migration | Statements | Observed behavior | Assessment |
|---|---:|---|---|
| `20261203_add_defantri_sd_bi_mtk.sql` | 119 INSERTs | Every INSERT is guarded by `WHERE NOT EXISTS`; each predicate checks active status, mapel, normalized question text, and serialized options | Idempotent for the selected active-row key, but the duplicate key omits `jenjang` in all 119 predicates |
| `20261203_add_smp_bindo_intervensi_level0.sql` | 7 INSERTs | Every INSERT is guarded by `WHERE NOT EXISTS`; predicates check active status, mapel, `jenjang = SMP`, and normalized question text | More specific than the SD seed guard; no database uniqueness constraint was established by this inspection |

**Risk:** The 119 SD seed guards do not include grade level in their match predicate. If an active row in another grade has the same mapel, normalized prompt, and options, the intended SD row can be skipped. This should be corrected only after confirming the canonical duplicate identity rule and checking all existing seed rows; do not mass-edit the migration based only on this observation.

These guards also rely on pre-existing `question_bank` columns (`is_active`, `mapel`, `question_text`, `pertanyaan`, `options_json`) and do not establish a uniqueness constraint against concurrent writers. That is acceptable for a sequential one-off seed only if the clean-room and deployment process guarantees no concurrent competing seed process; otherwise a canonical unique key/upsert strategy is needed.

### 2. Exact-ID question updates and deactivation

| Migration | Statements | Predicate | What remains unproven |
|---|---:|---|---|
| `20261203_enrich_smp_matematika_tka2025_hints_keys.sql` | 30 UPDATEs | `WHERE id = '<uuid>'` | The exact 30 UUIDs and their intended SMP Mathematics records must be established in the approved schema/reference seed. The migration does not assert affected-row counts or verify the target question identity before updating |
| `20261203_deactivate_duplicate_questions.sql` | 1 UPDATE | `WHERE id IN (3 fixed UUIDs)` | The three UUIDs must be mapped to the intended duplicate records and checked against the official curation decision; no affected-row assertion exists |

The SD/BI seed migration uses generated/default question IDs rather than these fixed UUIDs, so it does not establish the identity of the 30 SMP Mathematics update targets. The branch inventory also contains no canonical operational schema/data baseline that proves those records exist on an empty target. A fresh database can therefore accept these UPDATE statements while changing zero rows unless the approved baseline/reference seed supplies the expected rows.

**Release requirement:** Add preflight assertions or a reviewed seed manifest that proves each fixed UUID maps to the expected grade, subject, prompt, and intended content revision. For deactivation, require an explicit approved duplicate disposition. Do not silently treat zero affected rows as success.

### 3. Curator PIN generation privilege sequence

The three relevant migrations form a security-sensitive ordered chain:

1. `20261204193000_curator_nip_or_one_time_pin_login.sql` creates `admin_generate_curator_pin(uuid, uuid)`. Its body authorizes by caller-supplied `p_admin_id`, and the migration grants EXECUTE to `anon` and `authenticated`. A browser-supplied actor UUID is not an acceptable authentication proof.
2. `20261204194500_curator_pin_generation_requires_admin_session.sql` drops the UUID signature and recreates `admin_generate_curator_pin(text, uuid)`, validating an Admin session token server-side. It revokes PUBLIC and grants EXECUTE to `anon` and `authenticated`.
3. `20261204195000_restrict_curator_pin_generation_to_edge_service_role.sql` revokes EXECUTE from PUBLIC, anon, and authenticated, then grants it only to `service_role`.

The final grant state is appropriately narrower **only if** the three migrations are ordered and all applied. The duplicated version prefixes in the first two migrations make the sequence ambiguous to the migration ledger until version collisions are resolved. The service-role Edge Function must independently validate the signed-in Admin session before invoking the RPC; the database function's token validation remains defense in depth.

The same PIN migration stores a bcrypt-style hash, revokes active curator sessions when a PIN is rotated, and issues an eight-hour hashed session token on successful curator login. These behaviors still require security tests against the actual baseline contracts.

### 4. Staff session validator

`20261204200000_allow_edge_service_role_to_validate_staff_session.sql` contains only a GRANT for `public.staff_validate_monitoring_session(text)`; it does not define the function. The static readiness gate independently detects this missing definition. Do not add a stub: the function must validate the canonical staff session, expiry/revocation, role, and permitted scope.

## Required follow-up before any hosted migration

1. Resolve all four duplicate migration-version groups through a complete dependency graph and deterministic unique versions.
2. Establish the authoritative schema-only baseline and reference seed for `question_bank`, including the 30 SMP Mathematics UUIDs and three deactivation UUIDs. Do not use V1 production as a schema or data source.
3. Add seed identity checks: grade, subject, prompt, options, expected existing-row identity, and expected affected-row counts.
4. Decide and test the canonical duplicate identity for the 119 SD seed rows; include grade level if that is the intended uniqueness dimension.
5. Test final function privileges after the entire chain, including anon/authenticated/service_role execution checks and direct-RPC bypass attempts.
6. Run baseline + all migrations in order twice on two independent empty PostgreSQL 17 databases, then execute the complete SQL and security test suites.

## Boundaries and status

- This review was static/read-only against GitHub migration files.
- No SQL, migration, seed, Edge Function, or DDL/DML was applied to `mpigeujogzqahwtwojiu`.
- V1 production was not accessed.
- No changes were made to `main`, PR merge state, production deployment, or domain.
- AI question generation remains disabled.

**Decision:** migration readiness remains blocked. Do not apply a partial chain or treat successful isolated SQL tests as proof of a complete baseline replay.
