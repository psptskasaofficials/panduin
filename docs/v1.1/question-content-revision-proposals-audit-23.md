# V1.1 Question Content Revision Proposals #23

Date: 2026-12-06  
Branch: `feat/pandu-tka-v1-1`  
Scope: SD and SMP only; SMA/SMK remain on hold.  
Related audit: [Question Semantic Audit #22](./question-semantic-audit-22.md)

## What was prepared

A new additive migration stages nine curator-reviewable correction proposals in `public.tka_question_content_revisions`:

| Question ID | Level / subject | Proposed correction | Status |
|---|---|---|---|
| `373b130b-2436-41d4-b024-a4bc2f9f2411` | SD Bahasa Indonesia | Replace pantun hint with a fable/evidence-focused hint | proposed |
| `60cc947c-482e-41e1-8afc-9fd3d70c6906` | SD Bahasa Indonesia | Replace pantun hint with a speech-purpose hint | proposed |
| `703474d0-c87f-4cdc-95aa-91f28ceffe72` | SD Bahasa Indonesia | Replace pantun hint with an event-sequence hint | proposed |
| `e872085d-1ee3-45cb-857d-6b801eefbc02` | SD Bahasa Indonesia | Replace pantun hint with a drama-setting hint | proposed |
| `13f9aace-e7e8-4c4c-8015-a0c0d2130b5f` | SD Matematika | Correct explanation from KPK to FPB and recalculate factorization/package contents | proposed |
| `019a8c57-4deb-4491-b732-5aa5cb0ac469` | SD Matematika | Replace unrelated shopping hint with an isosceles-trapezoid hint | proposed; answer key held |
| `0317891e-97a4-4781-9da8-9eccf78a562a` | SD Matematika | Replace unrelated hint and propose cm² → cm³ correction for a volume option | proposed; key/explanation held |
| `033cc80b-6f2e-43d6-ba04-8213a922bc06` | SMP Bahasa Indonesia | Expand explanation with evidence for each truth-value judgment in the robot informational text | proposed |
| `2ab93a12-2964-452d-8826-d4769680ef2c` | SMP Bahasa Indonesia | Explain why LiDAR corresponds to options A/C and distinguish it from Fleet Management System and autonomous navigation | proposed |

## Safety and implementation design

- New migration: `supabase/migrations/20261206120000_pandu_tka_v1_1_question_content_revision_proposals.sql`.
- The migration creates a separate V1.1 proposal table with a foreign key to `question_bank`; it does not update or delete any `question_bank` row.
- RLS is enabled; direct access for `public`, `anon`, and `authenticated` is revoked; only `service_role` is granted table access.
- All seven proposals start as `proposed`. None is automatically applied or exposed to students.
- The V1.1 read path must be implemented and tested separately so only approved revisions can override legacy content in V1.1. V1 continues reading its original question content.
- No question has been deleted, deactivated, remapped, or approved by this work.

## Verification performed

The exact migration content was executed inside a transaction with the final commit replaced by rollback. PostgreSQL returned successfully with no errors. A follow-up read confirmed:
- `public.tka_question_content_revisions` does not exist after rollback.
- All seven source question rows remain present in `public.question_bank`.

This is a syntax/constraint smoke test only. The migration has **not** been applied persistently to the Supabase project, and no production content has changed.

## Items deliberately not finalized

- The trapezoid question's statement (1), answer options, and source visual need review because the wording about “a pair of equal angles” is ambiguous.
- The cube/box question's source image and full dimensional calculations must be checked before its key or explanation is changed. The unit correction is proposed, not approved.
- The remaining SD/SMP items still require full item-level audit; this batch is not a claim that the 304-item audit is complete.
- SMP generic indicators, all image-led items, and the four unmapped SMP Mathematics items remain in the audit queue.

## Next steps

1. Add a V1.1-only, curator-gated read path for approved content revisions; keep legacy V1 queries untouched.
2. Add tests proving proposed/rejected revisions never override content and approved revisions apply only in V1.1.
3. Inspect the pending visual items and continue the per-ID SD/SMP audit.
4. Do not apply this migration to production until the isolated V1.1 path and authorization checks are tested.
