# PANDU TKA V1.1 — data-seed reconciliation checkpoint (2026-12-07)

## Scope and safety

This checkpoint records read-only reconciliation against V1 and the V1.1 migration branch. No SQL was written to either Supabase project. V1 production data, staff accounts, student records, exam sessions, tokens, and credentials remain untouched. PR #11 remains Draft.

## V1 source facts

- V1 PostgreSQL: 17.12.
- Applied V1 migration ledger: 95 entries; latest version is `20261205233437`.
- The uploaded `pg_dump --schema-only` contains 45 public tables and the eight TKA framework/mapping/release-gate tables, but no table rows.
- V1 currently has 390 shared question-bank rows (`school_id IS NULL`): 388 official and two non-official inactive rows. Of the official rows, 385 are active and three inactive.
- The official question export is approximately 5.3 MiB before SQL encoding. Export must omit `created_by`, `created_by_staff_id`, and `created_at`; preserve question UUIDs and question content so mapping references remain stable.
- V1 has six TKA framework versions and 82 competency nodes.
- V1 has 394 mapping rows. 392 reference active official questions; two refer to non-official inactive questions and are excluded from the official V1.1 seed.
- The 392 official-question mappings comprise 228 approved, 162 proposed, and two rejected rows. All 228 approved rows have a corresponding approval event and an `admin:<uuid>` reviewer reference linked to one active `super_admin` account. Do not transfer that V1 account or reviewer identity.
- The V1 release gate has 304 active SD/SMP official-question rows: 233 `content_pass` and 71 held. Those decisions are not inherited by V1.1.
- V1 has 863 mapping review events and 726 release-gate events. Do not copy those historical actor/reviewer events into V1.1.

## V1.1 reference-data seed policy

After the schema baseline is approved and applied to the dedicated V1.1 project:

1. Seed all 388 shared official questions with stable question IDs, excluding staff/creator identifiers and timestamps.
2. Seed six framework versions and 82 competency nodes, preserving their stable IDs and official-source metadata.
3. Seed only the 392 mappings that reference official questions. Preserve mapping role, confidence, rationale, and evidence note, but reset every mapping to `proposed`, clear reviewer references and review notes, and require a fresh V1.1 Admin review.
4. Initialize the 304 active SD/SMP official-question release-gate rows as `pending_review`. Do not carry over V1 `content_pass` or hold decisions.
5. Do not copy mapping review events or release-gate events. Let V1.1 generate its own initial proposal/audit records.
6. Do not copy the two non-official inactive questions or their two proposed mappings.

## Migration-chain reconciliation

The V1.1 branch contained 43 migration files before this checkpoint and now contains 42. Nineteen migration versions exactly match entries in the V1 ledger. The other older files represent V1 functionality under alternate migration filenames/versions; they must not be blindly replayed after a full V1 schema baseline.

The question-bank migration files in the branch contain 126 question inserts (119 plus seven) and a set of metadata updates. They are not a complete seed for V1's 388 official rows. Once the canonical 388-row export is used, do not replay those partial question inserts or their already-reflected metadata updates.

The old `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql` includes a schedule-ID backfill against live exam-session/token tables. That operational backfill must not be replayed into an empty V1.1 project. Inserts/updates found inside curator, practice, AI-draft, and student-diagnostic function bodies define runtime RPC behavior; they are not migration-time data seeds.

Keep these four post-snapshot V1.1 migrations after the baseline:

- `20261206120000_pandu_tka_v1_1_admin_mapping_approval_guard.sql`
- `20261206150000_school_premium_question_workflow.sql`
- `20261206170000_pandu_tka_v1_1_student_diagnostic_persistence.sql`
- `20261207120000_revoke_legacy_npsn_curator_rpc.sql`

They add eight new tables in total plus the Admin mapping-approval guard and legacy RPC revocations. Their DML-looking statements are inside function/trigger definitions, not a backfill of production student data.

## Duplicate migration cleanup

Removed `20261203_enrich_smp_matematika_tka2025_hints_keys.sql` because it had the exact same blob/content as the properly timestamped `20261203092000_enrich_smp_matematika_tka2025_hints_keys.sql`. This avoids running the same question metadata update twice.

## Remaining release blockers

- Produce an authoritative sanitized schema-only baseline from the uploaded PG17.12 dump. Remove psql-only meta commands and the `CREATE SCHEMA public` statement; review table/function ACLs and default privileges rather than carrying broad grants blindly.
- Reconcile the baseline with the four post-snapshot migrations and a new data-only seed migration following the policy above.
- Audit the required browser RPC contracts and explicit EXECUTE grants; do not use stubs, broad grants, or UI-only authorization.
- Run full PostgreSQL 17 clean-room replay and catalog/security checks before importing to V1.1.
- Keep the hosted V1.1 project empty until these gates pass. Do not alter V1, merge PR #11, change `main`, or deploy production.

## ACL and browser RPC audit

The uploaded V1 schema dump contains these browser-role privilege patterns:

- Each of `anon` and `authenticated` has 21 explicit table-grant entries. Twenty are non-CRUD privileges (`MAINTAIN`, and/or `REFERENCES/TRIGGER/TRUNCATE`); the remaining entry is column-level `SELECT(published_packages)` on `landing_editor_packages`. Do not carry the non-CRUD grants into V1.1.
- Default privileges for `supabase_admin` grant `ALL` on future tables, functions, and sequences to `anon`, `authenticated`, and `service_role`. Default privileges for `postgres` also grant non-CRUD table privileges to browser roles. These defaults must be narrowed or revoked in the baseline.
- V1 currently exposes 59 SECURITY DEFINER functions to both browser roles. Fifty-six have explicit grants; three additional functions are executable through inherited/PUBLIC privileges: `get_my_school_id()`, `is_super_admin()`, and `public_get_school_practice_portal(character varying)`. Rebuild this as an explicit, reviewed allowlist after revoking broad default/PUBLIC execution.
- `get_my_school_id()` and `is_super_admin()` are auth-identity helpers used by policy logic; preserve only the minimum grants required for those policies. `public_get_school_practice_portal` is an NPSN-based public schedule lookup and needs a separate output-scope review.
- `student_change_password(character varying, character varying, character varying)` is browser-executable but has no session-token parameter. Its wrapper delegates to a legacy NISN/old-password function, which falls back to NISN when the stored password is blank. Do not include this RPC in the V1.1 browser allowlist until its authentication contract is tightened and tested.

These findings explain why the raw dump ACLs/default ACLs must not be imported unchanged. They do not justify revoking every session-token RPC indiscriminately; the browser call sites and server-side session checks must be reviewed together.
