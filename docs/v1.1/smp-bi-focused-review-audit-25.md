# V1.1 SMP Bahasa Indonesia Focused Review #25

Date: 2026-12-06
Branch: `feat/pandu-tka-v1-1`
Scope: SD/SMP only; this batch reviews selected SMP Bahasa Indonesia items. SMA/SMK remain on hold.
Related: Audits #22 and #24.

## Review method
Read-only review of question text, stimulus body, options, encoded key, hint, explanation, and available image references. Items requiring an image that could not be inspected are held; missing image evidence is not treated as proof of an invalid question.

## Per-item findings

| Question ID | Content evidence | Finding | Disposition |
|---|---|---|---|
| `00eceddb-5d04-41c3-aa60-a7add5a1427c` | Narrative about Nadin's karawitan group; asks the initial problem before the performance. Key index 1 points to the cracked saron blade, explicitly stated in the second sentence. Hint directs the learner to the cause of the group's worry; explanation cites the supporting sentence. | Text, key, hint, and explanation are mutually consistent. Exact official competency node/page still needs crosswalk. | `pass_content_pending_mapping` |
| `033cc80b-6f2e-43d6-ba04-8213a922bc06` | Informational text on food-delivery robots defines technical terms and includes a glossary. Key [true, false, true] matches the text: terms are explained, not all are familiar, and specific terms have explanations. | Key is supported. Explanation only repeats the truth-value sequence and should cite the text/glossary evidence. Indicator remains generic. | `revise_explanation` |
| `2ab93a12-2964-452d-8826-d4769680ef2c` | Same robot text explicitly defines LiDAR as laser scanning / obstacle detection. MCMA key [0,2] matches the two correct options; remote monitoring belongs to Fleet Management System, autonomous movement belongs to navigation. | Text and key are consistent. Explanation currently gives only option letters; expand to distinguish the three technologies. Indicator remains generic. | `revise_explanation` |
| `05394902-384b-4d30-a7e8-dc5ab940f30f` | Fictional narrative describes Seno using a bomb to take fish, damaging coral reefs and betraying community rules. Key index 1 identifies greed harming nature and friendship. | Key is broadly supported by the story. Check whether the competency is inference/evaluation of a fictional text and replace generic indicator with measurable official wording. | `pass_content_pending_mapping` |
| `01d0955d-5e48-45f7-ae1d-00ef69ae81fa` | Question interprets a line from a poem; poem is supplied as an image. Encoded category key [true,true,false] and explanation do not include enough evidence to verify interpretation without the poem. | Image and answer rationale must be inspected. | `hold_visual` |
| `0245b331-81a7-49c7-a342-9234d1f1cab7` | Bioplastic biodegradation task depends on an image-based data stimulus. Encoded key [true,true,false] cannot be independently verified from text-only record. | Image/data and scientific wording must be checked; current explanation only repeats the key. | `hold_visual` |
| `2366ee95-b782-465c-9e52-c27e49b6f648` | Question compares two children in an illustration when buying socks. Body text explains quality versus quantity but does not establish which child selected which product/price. | The visual is essential to establish the correct comparison and key. | `hold_visual` |
| `2b7e14b9-1347-4e98-aa7f-02ace558cc9c` | Task asks which student opinion captures the emotional atmosphere after reading a poem. The poem itself is in an image; visible body only contains the three opinions. | The poem image is necessary to validate the intended emotional response and encoded key. | `hold_visual` |

## Cross-cutting findings
- Generic indicators such as `Literasi Teks Informasi TKA SMP` and `Literasi Teks Fiksi TKA SMP` are labels, not measurable diagnostic competencies. They must be crosswalked to the exact official SD/SMP framework competency and source page before approval.
- At least two text-verifiable robot-text items had answer explanations that merely restated option labels/keys. Evidence-based replacement explanations are now staged as two additional curator-review proposals in Audit #23; they remain pending and are not active.
- Image-dependent items remain held until the actual source image is inspected. Do not infer a correct key from an unseen visual.
- No item in this batch is classified `out_of_scope` or `reject`; no item is deleted or deactivated.

## Release implications
- This batch is partial and does not complete the 304-item census.
- No question-bank rows, mappings, framework statuses, production data, or V1 flows were changed.
- The seven correction proposals in Audit #23 remain proposed and are not active.
- V1.1 AI draft review UI exists, but inspection of `CuratorPortal.tsx` shows the visible V1.1 tab is a review queue only; it does not yet call `draft_v1_1` or `save_draft_v1_1`. Generator UI integration remains incomplete.
- The latest branch CI run for head `da03a2319a8ea9c2b446ed7c2eed14e231958c60` passed (workflow run `47552788271`), but this does not establish end-to-end UI/API/database readiness.

## Next actions
1. Review and approve/revise the two evidence-based robot-text explanation proposals; add tests for option/key consistency before any application.
2. Retrieve and inspect the four image-dependent assets above; only then finalize their keys and explanations.
3. Continue the remaining SD/SMP item-level audit and exact official competency crosswalk.
4. Implement and test the V1.1-only approved-revision read path; proposals must not override source content unless approved.
5. Connect the generator UI only after verified SD/SMP framework versions and competency nodes exist; preserve human review and prohibit automatic bank promotion.
6. Run complete build, lint, Deno, PostgreSQL migration, API contract, UI, and V1 regression checks before considering PR #11 ready.
