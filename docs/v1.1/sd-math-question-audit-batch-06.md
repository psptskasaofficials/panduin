# SD Mathematics Question Audit — Batch 06

Date: 2026-12-06  
Scope: 12 active SD Mathematics items in this audit batch.

## Outcome

- 5 items passed with available evidence.
- 1 confirmed answer-key and stimulus-continuity error corrected in Supabase.
- 6 items held because a required diagram, price table, or missing question context prevents independent validation.
- No question deleted or deactivated; all mappings remain `proposed`.

## Reviewed items

| Question ID | Review result | Notes |
|---|---|---|
| `f13ed05b-5d45-40b5-896b-22a43531efec` | Hold visual | Class VI score-distribution question depends on a bar chart. The text explanation's frequency totals and above-average count need checking against the original diagram; no key was changed. |
| `f9ca00f1-0eb9-4266-aef5-8ffa1d095539` | Pass | Cube volume = 24³ = 13,824 cm³; each of two equal-volume cuboids is 6,912 cm³; cuboid height = 6,912/(18×24)=16 cm. The true/false key is consistent. |
| `2289476d-381d-4d7f-afd8-e7dc04ea4fe9` | Hold visual | Mango weight depends entirely on the weighing illustration; the explanation only repeats 2,750 g and provides no calculation. |
| `37135c63-96c3-4ee2-8eb5-1fdb1d25f4a1` | Corrected key and stem | 180 L total; 20 × 5,000 ml = 100 L; remaining 80 L; at 2 dm³ = 2 L each, 40 jerrycans are required. Corrected key from option D (60) to option C (40), completed the split stimulus wording, and rewrote the explanation. |
| `41b1219f-541e-4c67-b617-c848795be8da` | Hold visual/context | Swimming-course schedule question is split across stimulus and question fields and depends on the missing schedule image. The dates and complete third statement cannot be independently verified. |
| `41e7b0ec-2363-4b90-8eda-1bcf08dd74db` | Hold visual | Equivalent-fraction answer depends on a missing image; no key change. |
| `4429352c-ce3c-488a-89de-d50c3f4be8be` | Hold visual | Map-scale question includes the 50 km real distance and a 2× redraw, but the original map measurement needed to verify the before/after scales is in the missing image. |
| `5a34447b-5494-4044-b26b-3b7cfbdac0a1` | Pass | 25 lamps create 24 gaps: 24×50 m + 30 m at each end = 1,260 m = 1.26 km. |
| `7729c9e4-30f2-40dc-b8de-49d015523aba` | Pass | Descending order is 1.4, 0.95, 0.63, 0.625, 0.5; option A is correct. |
| `7f01db67-3059-497b-8c0e-aa399fec2ca1` | Pass | 7/8 + (2 1/5 × 50%) − 1.2 = 0.875 + 1.1 − 1.2 = 0.775 = 31/40. |
| `80437426-5608-4c3d-873b-b9fcc447b6c9` | Pass | 280×45 + 9,660÷12 = 12,600 + 805 = 13,405. |
| `8421f2ef-464c-4da5-9a89-a197f4248474` | Hold visual | Grocery transaction question depends on a price-list image. The stated payment is Rp250,000 and statement 3 claims Rp21,500 change, but the actual change cannot be certified without validating the prices in the image. |

## Supabase correction verified

For `37135c63-96c3-4ee2-8eb5-1fdb1d25f4a1`:

- Completed the stimulus sentence so the 20 five-liter jerrycans and remaining oil are unambiguous.
- Rewrote the question to ask for the number of 2 dm³ jerrycans.
- Changed `correct_answer` to option index 2 (option C, 40 jerrycans).
- Rewrote the explanation with the complete 180 − 100 = 80 L calculation.
- Read back the updated stimulus, question, options, key, and explanation successfully.

## Data integrity and mapping guardrails

- All 12 records remain active; no student history was changed.
- The six held items retain their existing keys pending the missing evidence; their correctness is not certified.
- All mapping statuses remain `proposed`; framework versions remain draft.
- This report covers this batch only, not the full SD Mathematics bank.
