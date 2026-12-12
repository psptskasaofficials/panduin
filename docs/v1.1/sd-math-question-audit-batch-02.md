# SD Mathematics Question Audit — Batch 02

Date: 2026-12-06  
Scope: 12 active SD Mathematics items in the V1.1 audit sequence. This is a content/key review, not approval of framework mappings.

## Outcome

- 10 items: content, calculation, and key internally consistent on the available text/stimulus.
- 1 item revised directly in Supabase to remove an ambiguity.
- 1 item held for substantive redesign; its current key is not supported by the supplied chart and constraints.
- No item deleted or deactivated.
- No competency mapping approved. Existing mapping status remains `proposed`.

## Reviewed items

| Question ID | Review result | Notes |
|---|---|---|
| `2e45dcee-9e86-4bc7-8360-a2ce5c239c90` | Pass | Chart values support the selected answers: beef 65 g protein and fish 55 g at 250 g portions. |
| `30677748-0163-4411-939f-d50d5f4a529f` | Hold | With the stated starting intake (42 g fat, 54 g protein), cheese adds 33 g fat and 25 g protein, giving 75 g fat; beef gives 57 g fat and 80 g protein; avocado does not meet protein. Against the stated 62–67 g fat and 70–100 g protein ranges, the current key [cheese, beef] is not valid. No key or stem was guessed; item remains active but should not be served until redesigned and rechecked. |
| `3d88b5b9-7f66-4106-8534-89088a3139b8` | Pass | Tomato plus scallion land is the complement of the 1/5 chili area: 4/5 × 3.5 = 2.8 ha. |
| `44ba0ec2-9887-47d5-b4f1-da1c21713158` | Pass | a = 3/2, b = 1/4; a − 2b = 1. |
| `49cbeccb-dd7f-4c34-90bb-d77882e3d474` | Pass | Total 43 3/4 L; large bottle 35/46 L; 15 small bottles total 525/92 L, so the third statement is false. |
| `5652a90d-6210-4bb0-8c8f-e28e9b9cdd7a` | Pass | 07.25 + 45 min + 1 h 35 min + 20 min = 10.05. |
| `5dd3fe1a-6584-4382-b797-16b914b0197b` | Pass | 96 students × 3 books = 288 books; 12 boxes of 24. |
| `63ea73f2-6ef6-47ae-a2c4-fc7e75c370d9` | Pass | Total 4,425 g; noodles total 425 g (<500 g); one sugar pack is 500 g. |
| `6c66bf11-8c42-4dcf-bcdf-0f4e0be662e7` | Revised | Original properties also allowed a square, so the rhombus key was ambiguous. Added the explicit condition that the shape has no right angle. The revised stimulus was written to all three stimulus JSON fields and verified; key remains rhombus. |
| `9ca922bd-08e3-4c1a-9f0d-9738bc345c75` | Pass | 140 ÷ 80 = 1.75 h; plus 15 min = 2 h; arrival 08.00. |
| `9f3db2a2-e5ea-41db-b46a-3ad0141dd354` | Pass | 60 m = 60,000 mm; 50−35=15 m=1,500 cm; 75+35=110 m=0.11 km. |
| `a57fcf99-49ad-4894-a446-83fa7be191c8` | Pass | Dimension factors 2 × 1/2 × 1 preserve the original 9 m³ volume. |

## Data integrity and mapping guardrails

- All 12 question records remain active; no question or student history was deleted.
- The one revised stimulus was verified across `stimulus_payload`, `stimulus_data`, and `stimulus_content`.
- The held item remains flagged for editorial follow-up; do not treat its current answer key as validated.
- Mapping statuses remain `proposed`; framework versions remain draft, so no mapping approval was made.
- This report documents the second 12-item SD Mathematics batch only. It does not claim that the full 88-item SD Mathematics bank has been audited.
