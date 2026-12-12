# Session RPC and migration readiness gate — 7 December 2026

## Scope

This checkpoint extends the fail-closed migration readiness guard on `feat/pandu-tka-v1-1`. It is repository/CI-only. No Supabase project was queried or modified by this change.

## New automated checks

`scripts/check-v1-1-migration-readiness.mjs` now checks:

1. A canonical schema-only bootstrap exists at `supabase/schema.sql` and carries the explicit approved-baseline marker.
2. Every migration has a numeric version prefix and all version prefixes are unique.
3. Critical staff/curator session RPCs have actual `CREATE FUNCTION` definitions in the baseline or migration SQL:
   - `staff_login_with_pin`
   - `staff_validate_monitoring_session`
   - `curator_manage_practice_schedule`
   - `curator_logout`

A `GRANT EXECUTE` is not accepted as an implementation. This static guard does not validate full function semantics, signatures, RLS, grants, or authorization behavior; those remain separate review and PostgreSQL test requirements.

The guard runs at the end of `.github/workflows/validate-v1-1.yml`, after the existing application and isolated SQL tests.

## CI evidence

- Commit: `5cdc0bd3f135c1dbdb1bb4778eff67d358a8564d`
- Workflow run: [#47712879057](https://github.com/psptskasaofficials/panduin/actions/runs/47712879057)
- Result: expected failure at the new readiness gate.
- All 29 preceding successful steps passed; the readiness gate was the only failed step.

The guard reported:
- Missing definitions for all four critical session RPCs listed above.
- Duplicate migration versions in groups `20261202` (4 files), `20261203` (4 files), `20261204193000` (2 files), and `20261204194500` (2 files).
- Missing canonical schema-only bootstrap `supabase/schema.sql`.

## RPC contract findings retained as blockers

The active frontend has 55 RPC invocations across 42 unique names in the audited React files. Existing source audits also found:
- `staff_get_monitoring_overview` and `staff_get_governance_data` are defined in the migration chain with `p_staff_id uuid`, while the active UI sends `p_session_token`.
- `curator_get_workspace` has a legacy NPSN signature, while the active UI sends a session token.
- `staff_validate_monitoring_session(text)` has a GRANT in the migration chain but no CREATE FUNCTION definition there.
- Privileged staff write callsites still include browser-supplied actor IDs. Those IDs cannot be trusted as authentication or authorization evidence.

Do not solve these mismatches by adding stubs, broad grants, permissive overloads, or UI-only checks. Implementations must derive actor identity and scope from a validated server-side session and enforce record ownership in the database.

## Next safe work

1. Continue a statement-level SQL dependency and data-predicate review across all 41 migrations.
2. Obtain an authoritative, schema-only baseline artifact from an approved non-production source or verified backup. Exclude student rows, credentials, tokens, and exam history. Do not access V1 production.
3. Define and test the exact staff and curator session contracts before implementing missing RPCs.
4. Resolve migration version collisions only after full dependency and data-update ordering is proven.
5. Add full PostgreSQL 17 clean-room replay from two independent empty databases, with catalog checks for RLS, grants, function privileges, SECURITY DEFINER/INVOKER and search_path.
6. Keep the hosted V1.1 project empty until every release gate passes.

## Safety boundaries

- Do not modify the V1 production database.
- Do not apply partial migrations to `mpigeujogzqahwtwojiu`.
- Do not merge PR #11, change `main`, deploy production, or modify the domain.
- Keep the AI question generator disabled and do not auto-approve competency mappings.
