# SD Mathematics Question Audit — Batch 05

Date: 2026-12-06  
Scope: 12 active SD Mathematics items in this audit batch.

## Outcome

- 6 items passed with the available stimulus and calculation evidence.
- 1 item had a confirmed answer-key error; the key and explanation were corrected in Supabase.
- 5 items were held because an image, option graphic, or the complete question instruction is needed for independent validation.
- 5 hint texts were improved to match the actual tasks.
- No question deleted or deactivated; all mappings remain `proposed`.

## Reviewed items

| Question ID | Review result | Notes |
|---|---|---|
| `f83c2aa8-163f-49be-acd7-2a20c8fe69c4` | Pass | Diagram gives outer boundary segments summing to 68 m; the right sloping edge is 10 m from the 6–8–10 triangle. |
| `f9847308-8cdf-4d07-8f8d-829023cf4d60` | Pass | Caca reads 3/4 of the red book, equal to 75%. |
| `27c2df80-f3f4-4654-8a8c-0f1ca524d83e` | Pass | Lesson dates: Ali every 4 days from Jan 8; Nabil every 3 days from Jan 6; Zio every 6 days from Jan 12. The shared dates and counts support [false, true, true, false]. |
| `3ef4885b-c915-4f5a-92fd-8b390097aef5` | Hold — incomplete prompt/visual | Stimulus and question fields together contain 20 shoe-size values, and the explanation derives frequencies 37×2, 38×4, 39×6, 40×5, 41×3. However, the explicit question instruction is missing from the available fields and the answer choices are image tables. Do not certify option B without the complete prompt and option image. |
| `56a5c754-025f-44e5-80bc-50c7bb743859` | Hold visual | Perimeter depends on the full land-plan image. The explanation's side-length derivation is not independently verifiable without that image. Hint was corrected to the perimeter task. |
| `70d73b4b-c197-43ca-93f9-aed678f5316a` | Pass | Cube volume 27,000 cm³; half-full initial water 13,500 cm³; final volume 24,750 cm³; added water 11,250 cm³. |
| `8f1b10ec-68cd-4403-9e45-639bc5635944` | Pass | Total nira 20 L; 30 × 450 ml = 13.5 L packed; remaining 6.5 L = 1 jerrycan of 5 L plus 1.5 L. |
| `8f3d399d-90cd-40c9-aa24-8cf5e99ba06e` | Hold visual | The answer depends on the strawberry-harvest diagram. Explanation reports tree totals of 60, 45, and 15, but the source diagram could not be independently inspected. Hint was made task-specific. |
| `ad9cc7fd-a782-4687-9102-a9ca5e953a77` | Hold visual | Explanation reports counts Kunyit 9, Kencur 4, Jahe 7, Lengkuas 8. The underlying plant-data illustration is still needed to validate those counts and key A. Hint was made task-specific. |
| `b7fd25ba-1a8b-48e2-92c8-5d52d45c12e8` | Pass | For the kite, BD=2×OD=28 cm; area = 1/2 × 64 × 28 = 896 cm². |
| `cb16d75a-3b6d-4878-9373-ef716574f45f` | Corrected key | Rhombus area = 384 cm²; trapezoid area = 352 cm²; combined area = 736 cm². Statement 4 (difference 32 cm²) is true, not false. Corrected answer from [false, true, false, false] to [false, true, false, true] and rewrote the explanation. |
| `cccac7a3-e844-4836-b852-068433292f07` | Hold visual | The 3D cube arrangement and its top/front/side projections require the missing image for validation. Hint was corrected to compare the projections. |

## Supabase changes verified

- Corrected `cb16d75a-3b6d-4878-9373-ef716574f45f`:
  - `correct_answer` is now `[false,true,false,true]`.
  - Explanation now shows 384 cm² (rhombus), 352 cm² (trapezoid), 736 cm² (combined), and 32 cm² difference.
- Revised hints for:
  - `56a5c754-025f-44e5-80bc-50c7bb743859`
  - `8f3d399d-90cd-40c9-aa24-8cf5e99ba06e`
  - `ad9cc7fd-a782-4687-9102-a9ca5e953a77`
  - `cccac7a3-e844-4836-b852-068433292f07`
  - `3ef4885b-c915-4f5a-92fd-8b390097aef5`

## Data integrity and mapping guardrails

- All 12 question records remain active; no student history was changed.
- The five held items retain their existing keys pending evidence; their correctness is not certified.
- All mapping statuses remain `proposed`; framework versions remain draft.
- This report covers this batch only, not the full SD Mathematics bank.
