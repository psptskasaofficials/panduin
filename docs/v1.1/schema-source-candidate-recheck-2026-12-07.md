# Recheck schema source candidate — 7 December 2026

## Scope and authorization

This was a read-only metadata/catalog check of the previously nominated candidate project `keqwqwuxgygezsphemod`. It was accessed through the currently available Supabase account connection `emil`. No application rows, credentials, tokens, student records, exam history, or other personal data were selected or exported. No DDL, DML, migration, seed, function deployment, or configuration change was performed.

## Project metadata

- Project ref: `keqwqwuxgygezsphemod`
- Display name: `psptskasaofficials's Project`
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.11
- Region: `ap-northeast-2`

## Catalog evidence

The `public` schema currently exposes these application tables:

- `app_settings`
- `bulletins`
- `follow_ups`
- `profiles`
- `schools`
- `settings`
- `supervisions`
- `supervisors`
- `teachers`
- `user_credentials`

The catalog does **not** show the core PANDU TKA objects required by the current migration chain, including `students`, `question_bank`, `assessment_sessions`, `school_exam_schedules`, `exam_tokens`, or `exam_token_usages`.

A credentials table named `user_credentials` is present. Its contents were not queried. This reinforces that the project must be treated as a populated application environment, not as a clean schema-only artifact.

## Conclusion

This project is **not verified as an authoritative PANDU TKA V1 schema source**. The visible application catalog appears to represent a different or incomplete application schema. The candidate is not suitable as the bootstrap source for `supabase/schema.sql` based on current evidence.

No further inspection of application rows or credentials is authorized or necessary for this conclusion. Do not export this project's schema or copy any data into V1.1. Continue to seek a separately verified schema-only artifact or the correct non-production PANDU TKA environment.

## Release impact

- The canonical schema-only bootstrap remains missing.
- No migration version collision was changed.
- The V1.1 target `mpigeujogzqahwtwojiu` remains untouched.
- V1 production `ylwvjdvteqsdudrhuosd` remains untouched.
- PR #11 remains unmerged; `main`, production deployment, and the application domain remain untouched.
- AI question generation remains disabled.
