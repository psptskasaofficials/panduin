# V1.1 Official SD/SMP Framework Provenance Crosswalk #26

Date: 2026-12-06
Branch: `feat/pandu-tka-v1-1`
Scope: SD/SMP only. SMA/SMK remain on hold.
Primary source: Peraturan Kepala BSKAP Nomor 047/H/AN/2025, dated 24 July 2025.
Official PDF: https://pusmendik.kemendikdasmen.go.id/tka/page/download_file/990684_47

## Verified source facts

The official regulation identifies the SD/MI and SMP/MTs TKA framework and its effective date of 24 July 2025 (regulation pages 1–4). The framework specifies Bahasa Indonesia and Mathematics as the two tested subjects for both SD and SMP and defines single-choice, MCMA, and category question formats (printed pages 7–8).

## Page crosswalk for source provenance

| Framework | Official printed pages | What the pages support |
|---|---:|---|
| SD Bahasa Indonesia | 9–10 | Reading competencies, three competency groups, and the official subcompetency list |
| SD Matematika | 11–12 | Mathematical competencies and three cognitive levels/process descriptions |
| SD Matematika | 13–15 | Elements, sub-elements, and the detailed content scope |
| SMP Bahasa Indonesia | 17 | Reading competencies and official subcompetency list |
| SMP Matematika | 19–20 | Three cognitive levels and their thinking-process descriptions |
| SMP Matematika | 21–25 | Elements, sub-elements, and detailed content scope |

The page numbers above are the printed page labels inside the official PDF, not the PDF viewer's zero-based page index.

## Current database provenance gaps (read-only check)

The four in-scope framework versions currently exist:
- SD Bahasa Indonesia: `b66614e6-4189-4c9c-8e4f-677c3bf6effa`
- SD Matematika: `028d6212-d43d-4b8d-8c4c-bb4a58f3c37b`
- SMP Bahasa Indonesia: `2884f73c-3fa9-4dcd-ba3f-4388781d6fc5`
- SMP Matematika: `1a68065e-2306-4eea-b851-8aa0c49eacf3`

All four currently have `status = draft` and `source_document_date = NULL`. The read-only node inventory shows the 47 SD/SMP nodes currently returned for these four versions have `source_page = NULL`.

Additional completeness observation:
- SMP Matematika contains three `level_kognitif` nodes for Knowing and Understanding, Applying, and Reasoning.
- SD Matematika currently has no `level_kognitif` nodes, even though the official framework explicitly defines the same three cognitive levels on pages 11–12.
- SD/SMP Bahasa Indonesia nodes contain the three official reading competency groups and subcompetency nodes; their source-page provenance still needs to be populated and checked against the official wording.

## Required next steps before framework verification

1. Populate the official source document date `2025-07-24` on the four SD/SMP framework versions.
2. Populate node-level `source_page` provenance using the page crosswalk above, with more precise page assignments where a node is supported by a narrower page.
3. Add the three missing SD Mathematics cognitive-level nodes with exact official labels and page provenance; do not conflate these with PANDU internal mastery levels.
4. Compare every node label and description against the official PDF, preserving exact wording where the framework defines it.
5. Only after the provenance and wording review is complete, consider framework status verification. Do not approve mappings merely because a node now has a source page.

## Safety status

- This report is documentation-only.
- No framework row, competency node, mapping, question, answer key, exam record, or drill log was changed.
- All six framework versions remain draft; all 394 mapping rows remain proposed; no mapping is approved.
- SMA/SMK are excluded from current V1.1 work.
- V1 remains untouched; PR #11 remains draft and unmerged.
