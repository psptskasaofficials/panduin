# V1.1 SD/SMP Follow-up Semantic Audit #24

Date: 2026-12-06  
Branch: `feat/pandu-tka-v1-1`  
Scope: SD/SMP only. SMA/SMK remain on hold.  
Related: [Audit #22](./question-semantic-audit-22.md), [Revision proposals #23](./question-content-revision-proposals-audit-23.md)

## Purpose

Continue item-level checks on previously flagged SMP Bahasa Indonesia and SMP Mathematics items, independently recalculate answer explanations where possible, and separate text-verifiable findings from image-dependent judgments.

## Visual-source access limitation

The source records contain official Pusmendik image URLs. The image endpoints did not return viewable image content through the available inspection route in this session. Consequently, no image-dependent item below is marked `pass`, `reject`, or `out_of_scope` based on unseen images. This is an evidence limitation, not evidence that the source assets are invalid.

## SMP Bahasa Indonesia

| Question ID | Finding | Disposition |
|---|---|---|
| `0245b331-81a7-49c7-a342-9234d1f1cab7` | Bioplastic biodegradation stimulus is image-only in the record; options concern mass loss in vinegar, biodegradability in acid, and polyethylene. Encoded key is [true, true, false], but the image/data table is essential to verify these claims. | `hold_visual` |
| `0de7283c-d9fd-4ac0-a547-f719fabc98e5` | Conservation brochure/map stimulus is image-only. Encoded key is [true, false, true], but the brochure's actual map and wording are essential to verify purpose and inference. | `hold_visual` |

Both use the generic indicator `Literasi Teks Informasi TKA SMP`; replace with a measurable official competency only after exact source crosswalk. Their current explanation text merely repeats the truth-value sequence and does not explain evidence from the stimulus; improve after visual review.

## SMP Mathematics — recalculation and mapping observations

| Question ID | Independent check | Disposition |
|---|---|---|
| `10340a94-576e-4d11-82ff-d65506e4ff43` | Explanation's linear-function calculation is internally correct for the stated example points (5, 14,000) and (10, 23,000): slope 1,800 and intercept 5,000. The image contains the full ordered-pair data, so all points still need to be checked against that image. | `hold_visual`; candidate element Aljabar/Fungsi, pending official crosswalk |
| `146ef2a0-40ac-4b47-b54f-bac5993683b6` | Given the explanation's assumed per-fence totals (45 triangular and 54 rectangular bricks), two fences require 90 and 108; shortages against 60 and 80 are 30 and 28, total 58. The arithmetic and encoded key [false, true, false] are internally consistent under that pattern. The diagram is essential to verify the assumed pattern. | `hold_visual`; candidate element Aljabar/Barisan dan Deret |
| `19e6b6ca-11db-488f-bf8a-fa1d74ec66e7` | Solving the equations printed in the explanation, 3p+2c=58,000 and 2p+3c=62,000, gives p=10,000 and c=14,000; 3p+c=44,000. Calculation and encoded key are internally consistent with those equations, but the image must confirm the equations were transcribed correctly. | `hold_visual`; candidate element Aljabar/Sistem Persamaan Linier |
| `1c117d03-2458-4a85-9cc9-67e103b36201` | The algebra gives x=24 if the 72° and (4x+12)° angles are adjacent supplementary angles. That geometric relationship must be confirmed from the unseen diagram. | `hold_visual`; candidate element Geometri dan Pengukuran |
| `212ece1c-8db2-4b8a-b25c-95ae3cfe70b1` | If the central angles are 70° and 35° in the same circle, the sector-area ratio is 2:1 and the encoded key is mathematically consistent. Diagram verification remains essential. | `hold_visual`; candidate element Geometri dan Pengukuran |
| `2ee6a63d-ff04-4d0f-a6b2-768993268994` | The explanation is internally consistent with a linear tariff of Rp2,000/m³ plus Rp800,000 installation: total Rp920,000 implies 60 m³, and Rp1,000,000 implies 100 m³. The graph must confirm the slope and intercept. | `hold_visual`; candidate element Aljabar/Fungsi |
| `395c0087-8304-475b-af6d-a402fdb47869` | The item depends on the exact relative placement of two triangles and a translation vector. The explanation's statement that corresponding sides remain parallel does not by itself prove that the two triangles as wholes are described by the selected option. | `hold_visual`; key needs diagram-based re-evaluation |
| `9a04de6c-f94f-4545-9d1c-c5e48e5e12c09` | Garden plot coordinate question depends on the coordinate-map image and occupied cells; the encoded key cannot be verified from text alone. | `hold_visual`; candidate element Geometri/Koordinat, pending official crosswalk |

All nine SMP Mathematics examples above use broad, non-measurable indicator labels. The candidate element names are diagnostic hints only, not approved mappings. Exact official competency/indicator wording and source page must be established before mapping approval.

## SMP Mathematics — donor-flow shared stimulus group

Three items share the donor-service flowchart stimulus:
- `07eefea3-2a75-402a-8f5d-2014076d7eac`
- `6338d5cc-a7e1-4170-b0c0-6eddbfeb30d2`
- `e86b3735-cacd-4d1f-8900-cd668da3ba11`

Their questions concern queue states, elapsed time, and service-stage timing. The image is necessary to reconstruct stage durations and flow transitions. Until it is inspected and the exact mathematical demand is mapped to the official SMP framework, keep all three `insufficient_evidence` / `hold_visual`; do not delete them simply because their current mapping is absent. The generic label `Penalaran Aljabar & Perbandingan TKA SMP` is not sufficient evidence of an Algebra mapping.

## SMP Mathematics — data/average question

Question `39457537-4d98-4f1b-9cff-fb88e5e12c09`:
- Weekly values in the explanation produce phase averages 20, 14.5, and 12 hours.
- Differences are 5.5 hours, 2.5 hours, and 5 hours; total decrease from phase one to phase three is 8 hours.
- Encoded key [0, 3] is consistent with the listed options: 5.5 hours and 8 hours are true; 2.25 hours and 5.25 hours are false.
- The data image still needs checking against the transcribed weekly values.
- The current indicator `Penalaran Data dan Ketidakpastian TKA SMP` is broad; candidate official element is Data dan Peluang, subject to exact competency crosswalk.

Disposition: arithmetic `pass_conditional`; image/source transcription `hold_visual`; mapping `proposed`.

## Current decisions

- No additional item is classified as `out_of_scope` or `reject`.
- No hard delete, deactivation, production update, mapping approval, or framework verification.
- No image-dependent item is declared fully valid.
- Continue with image retrieval/inspection, full stimulus-group reconstruction, exact official competency crosswalk, and a complete per-ID ledger for all 304 active direct-labeled SD/SMP questions.
- The seven proposals in Audit #23 remain proposals only. The migration is not applied persistently and the V1.1 revision read path is not yet active.
- V1 remains untouched; PR #11 remains draft and unmerged.
