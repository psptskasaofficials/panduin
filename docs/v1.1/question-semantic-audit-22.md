# V1.1 Question Semantic Audit #22 — First-pass findings

Date: 2026-12-06  
Branch: `feat/pandu-tka-v1-1`  
Scope: SD and SMP only; SMA/SMK remain on hold.  
Method: read-only inspection of active `question_bank` rows and their proposed mappings. This is an interim semantic screening report, not a completed audit of all 304 active SD/SMP questions.

## Safety and decision rules

- No production data was changed.
- No question was deleted or deactivated.
- No competency mapping was approved.
- No framework version was verified.
- No generator was enabled.
- Missing mapping alone is not evidence that an item is out of scope.
- Visual-dependent items remain on hold until the referenced asset is inspected.
- Any eventual exclusion must preserve historical attempts, sessions, keys, explanations, and audit history.

## Current population baseline

From Audit #21, the active direct-labeled SD/SMP pool contains 304 items: SD Bahasa Indonesia 89, SD Matematika 88, SMP Bahasa Indonesia 67, SMP Matematika 60. The four unmapped SMP Mathematics items remain under review; they are not automatically excluded.

## Automated screening results

### Bahasa Indonesia

| Level | Active | Hint mentions pantun but stimulus does not | Options contain external visual | Very short explanation | Generic indicator |
|---|---:|---:|---:|---:|---:|
| SD | 89 | 4 | 2 | 0 | 0 |
| SMP | 67 | 0 | 3 | 17 | 60 |

The automated checks identify review candidates only; they do not determine whether a question is invalid.

#### SD Bahasa Indonesia — confirmed hint-context defects

The following four items have hints about pantun rhyme/sampiran/isi while the actual stimulus is not a pantun:

- `373b130b-2436-41d4-b024-a4bc2f9f2411` — fable about a turtle helping a duckling; hint refers to pantun and poet.
- `60cc947c-482e-41e1-8afc-9fd3d70c6906` — speech closing sentence; hint refers to pantun.
- `703474d0-c87f-4cdc-95aa-91f28ceffe72` — fable about a horse wearing tiger skin; hint refers to pantun.
- `e872085d-1ee3-45cb-857d-6b801eefbc02` — drama in a city park; hint refers to pantun.

Disposition: `revise` hint text after checking each item against the official SD reading competency. Do not delete.

#### SMP Bahasa Indonesia — indicator granularity

60/67 items use generic indicators such as `Literasi Teks Informasi TKA SMP` or `Literasi Teks Fiksi TKA SMP`. These labels do not state the measurable reading action (e.g., locating explicit information, inference, evaluating evidence, interpreting vocabulary, or appreciating literary elements). Each must be rewritten against the official SMP reading competency matrix before mapping approval.

Two image-led items have blank textual stimulus bodies but a populated image URL in `stimulus_content`:

- `0245b331-81a7-49c7-a342-9234d1f1cab7` — biodegradation/bioplastic test.
- `0de7283c-d9fd-4ac0-a547-f719fabc98e5` — brochure with Indonesia map.

Disposition: `hold_visual` until the image is fetched and inspected; do not assess from the blank text body alone.

### Matematika

| Level | Active | Empty stimulus payload | Generic indicator | Very short explanation | Options contain external visual |
|---|---:|---:|---:|---:|---:|
| SD | 88 | 10 | 0 | 0 | 3 |
| SMP | 60 | 0 | 60 | 3 | 6 |

An empty stimulus payload may be legitimate for a standalone item; inspect item semantics before treating it as a defect.

#### SD Matematika — confirmed content/presentation defects

- `13f9aace-e7e8-4c4c-8015-a0c0d2130b5f` — equal-distribution donation problem. The answer uses 12 equal packages, which is based on FPB(60, 84, 48) = 12. The explanation incorrectly calls the operation KPK and says “KPK” equals 12. Correct the concept and factorization; preserve the answer only after recalculating the full explanation.
- `019a8c57-4deb-4491-b732-5aa5cb0ac469` — isosceles trapezoid properties. Hint is unrelated shopping-discount advice. Replace with a geometry-specific hint and recheck the explanation/visual.
- `0317891e-97a4-4781-9da8-9eccf78a562a` — cube/box surface-area and volume item. Hint is unrelated shopping-discount advice. Also inspect dimensional units in the statements and complete the solution review before approval.

These are `revise` candidates, not deletion candidates.

#### SMP Matematika — indicator granularity and review needs

All 60 items use broad labels such as `Penalaran Aljabar & Perbandingan TKA SMP`, `Penalaran Geometri dan Pengukuran TKA SMP`, `Penalaran Bilangan TKA SMP`, or `Penalaran Data dan Ketidakpastian TKA SMP`. These must be crosswalked to the official SMP elements and measurable competencies: Bilangan Real; Aljabar (including linear equations/inequalities, algebraic forms, functions, sequences/series); Geometri dan Pengukuran; and Data dan Peluang.

Specific review examples:
- `07eefea3-2a75-402a-8f5d-2014076d7eac` — donor blood workflow; no mapping. It appears to use time/queue reasoning from a flowchart. Keep under review; determine whether the mathematical demand fits an official SMP competency before mapping.
- `146ef2a0-40ac-4b47-b54f-bac5993683b6` — pattern of bricks for two fences; visual pattern is essential. Hold for image inspection and recalculate the stated quantities.
- `39457537-4d98-4f1b-9cff-fb88e5e12c09` — averages across 4-week phases. Explanation gives phase-two decrease as 2.5 hours; compare the item statements and answer key against the source data during the full key audit.
- `10340a94-576e-4d11-82ff-d65506e4ff43`, `19e6b6ca-11db-488f-bf8a-fa1d74ec66e7`, `1c117d03-2458-4a85-9cc9-67e103b36201`, `212ece1c-8db2-4b8a-b25c-95ae3cfe70b1`, `2ee6a63d-ff04-4d0f-a6b2-768993268994`, `395c0087-8304-475b-af6d-a402fdb47869` — image-dependent math items; inspect each source image before final key validation.

## Status taxonomy

- `pass`: content, key, explanation, form, and official competency fit are verified.
- `revise`: item is in scope but contains a repairable defect.
- `hold_visual`: essential image/table/diagram has not been inspected.
- `insufficient_evidence`: evidence is not yet sufficient to decide.
- `out_of_scope`: demonstrably outside the official SD/SMP TKA framework.
- `reject`: substantively invalid and not repairable without replacing the item.

No item is classified as `out_of_scope` or `reject` in this interim report. The findings above are a first-pass set of review candidates only; they are not a complete item-by-item audit.

## Next audit work

1. Complete item-by-item content, stimulus, option, key, and explanation review across all 304 SD/SMP items.
2. Inspect all image-dependent assets and shared-stimulus groups.
3. Crosswalk each item to the official Perkaban 047/H/AN/2025 framework and the appropriate SD/SMP page/matrix.
4. Produce a complete per-ID disposition ledger and an exclusion list only for proven `out_of_scope`/`reject` items.
5. Keep SMA/SMK on hold and preserve V1/production data.
