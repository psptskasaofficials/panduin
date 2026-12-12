# Staff PIN bcrypt hashing — implementation record (2026-12-07)

## Scope and boundaries

Implemented only for PANDU TKA V1.1 on `feat/pandu-tka-v1-1` in repository `psptskasaofficials/panduin`.

- Staff PINs are stored as bcrypt hashes.
- Student NISN/password login is unchanged by this change.
- Curator login and curator PIN/password handling are unchanged.
- No changes were made to V1 production, `main`, or the production domain.

## Database migration

Migration: `20261207050001_staff_pin_bcrypt_hashing.sql`  
Applied to the dedicated V1.1 Supabase project: `mpigeujogzqahwtwojiu`.

Changes:
1. Widened `public.staff_accounts.pin_code` from `varchar(32)` to `varchar(100)` to fit bcrypt hashes.
2. Added a `BEFORE INSERT OR UPDATE OF pin_code` trigger. New plaintext PIN values are converted using `extensions.crypt(..., extensions.gen_salt('bf', 12))`; values already matching the bcrypt format are not re-hashed.
3. Backfilled any existing non-bcrypt staff PIN values in the target database through the same trigger.
4. Updated both `public.staff_login` and `public.staff_login_with_pin` to verify PINs using `extensions.crypt(submitted_pin, stored_hash) = stored_hash`.
5. The login response does not include `pin_code`. Existing hierarchy payload sanitization also excludes `pin_code`.

Because hashing is enforced at the `staff_accounts` table boundary, existing staff account create/update RPCs for supervisors, headmasters, and teachers continue to accept the same input contract while storing only hashes.

## Verification

A transactional test was executed on the dedicated V1.1 project and rolled back:
- Inserted a synthetic staff account and confirmed the stored value matches bcrypt format.
- Confirmed correct PIN verification succeeds and an incorrect PIN fails.
- Confirmed both staff login RPCs accept the correct PIN.
- Confirmed the login response does not expose `pin_code`.
- Changed the PIN and confirmed the new PIN works while the previous PIN no longer verifies.
- Confirmed the default staff PIN is also hashed by the trigger.

The same lifecycle assertions were added to `tests/sql/v1_1_full_chain_assertions.sql`, which runs after the full migration chain in CI.

## Current release status

- Dedicated V1.1 target migration applied successfully.
- Target had zero staff accounts before the change; no real staff PINs were present to migrate.
- PR #11 remains Draft and unmerged.
- No production deployment or domain change was performed.
