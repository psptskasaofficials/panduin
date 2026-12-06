import test from "node:test";
import assert from "node:assert/strict";
import { buildV11Diagnostic } from "../../src/lib/v1_1DiagnosticAnalysis.mjs";

const row = (questionId, isCorrect, overrides = {}) => ({
  questionId,
  competencyNodeId: "node-a",
  competencyLabel: "Bilangan",
  frameworkStatus: "verified",
  mappingStatus: "approved",
  reviewStatus: "content_pass",
  isCorrect,
  ...overrides,
});

test("only verified framework and approved mappings contribute", () => {
  const result = buildV11Diagnostic([
    row("q1", false, { frameworkStatus: "draft" }),
    row("q2", false, { mappingStatus: "proposed" }),
    row("q3", false, { competencyNodeId: null }),
  ]);
  assert.equal(result.eligibleEvidence, 0);
  assert.deepEqual(result.excluded, {
    reviewGateBlocked: 0,
    unverifiedFramework: 1,
    unapprovedMapping: 1,
    unmapped: 1,
    invalidResponse: 0,
  });
  assert.equal(result.competencies.length, 0);
});

test("groups by canonical competency node and deduplicates question evidence", () => {
  const result = buildV11Diagnostic([
    row("q1", true),
    row("q1", false),
    row("q2", true, { competencyLabel: "Nama label berbeda" }),
    row("q3", true),
  ]);
  assert.equal(result.totalUniqueQuestions, 3);
  assert.equal(result.eligibleEvidence, 3);
  assert.equal(result.competencies.length, 1);
  assert.equal(result.competencies[0].total, 3);
  assert.equal(result.competencies[0].correct, 3);
  assert.equal(result.competencies[0].evidenceStatus, "strength");
  assert.equal(result.competencies[0].tendencyLabel, "Cenderung sudah menguasai");
  assert.equal(result.competencies[0].confidence, "moderate");
  assert.equal(result.competencies[0].isPreliminary, false);
});

test("shows a preliminary tendency rather than stopping at insufficient evidence", () => {
  const result = buildV11Diagnostic([row("q1", false), row("q2", false)]);
  const competency = result.competencies[0];
  assert.equal(competency.evidenceStatus, "insufficient_evidence");
  assert.equal(competency.tendencyStatus, "likely_support");
  assert.equal(competency.tendencyLabel, "Cenderung perlu penguatan");
  assert.equal(competency.confidence, "low");
  assert.equal(competency.isPreliminary, true);
  assert.match(competency.interpretationNote, /kecenderungan awal/i);
  assert.match(competency.recommendation, /latihan terarah/i);
  assert.equal(result.hasSufficientEvidence, false);
});

test("one early correct response is reported as a low-confidence positive tendency", () => {
  const result = buildV11Diagnostic([row("q1", true)]);
  const competency = result.competencies[0];
  assert.equal(competency.evidenceStatus, "insufficient_evidence");
  assert.equal(competency.tendencyStatus, "likely_strength");
  assert.equal(competency.confidence, "low");
  assert.equal(competency.isPreliminary, true);
});

test("classifies support needs only after minimum evidence", () => {
  const result = buildV11Diagnostic([
    row("q1", false), row("q2", false), row("q3", true),
  ]);
  assert.equal(result.competencies[0].accuracyPct, 33);
  assert.equal(result.competencies[0].evidenceStatus, "needs_support");
  assert.equal(result.competencies[0].tendencyStatus, "likely_support");
});

test("keeps separate official competency nodes separate", () => {
  const result = buildV11Diagnostic([
    row("q1", false),
    row("q2", false),
    row("q3", false),
    row("q4", true, { competencyNodeId: "node-b", competencyLabel: "Geometri" }),
    row("q5", true, { competencyNodeId: "node-b", competencyLabel: "Geometri" }),
    row("q6", true, { competencyNodeId: "node-b", competencyLabel: "Geometri" }),
  ]);
  assert.equal(result.competencies.length, 2);
  assert.deepEqual(result.competencies.map((x) => x.evidenceStatus), ["needs_support", "strength"]);
});

test("ignores malformed correctness flags instead of counting them as wrong", () => {
  const result = buildV11Diagnostic([
    row("q1", true),
    row("q2", "false"),
    row("q3", true),
    row("q4", false),
  ], { minimumEvidence: 3 });
  assert.equal(result.eligibleEvidence, 3);
  assert.equal(result.excluded.invalidResponse, 1);
  assert.equal(result.competencies[0].accuracyPct, 67);
  assert.equal(result.competencies[0].evidenceStatus, "developing");
});

test("global evidence sufficiency requires every reported competency to meet threshold", () => {
  const result = buildV11Diagnostic([
    row("q1", false),
    row("q2", false),
    row("q3", true),
    row("q4", true, { competencyNodeId: "node-b", competencyLabel: "Geometri" }),
  ]);
  assert.equal(result.competencies.length, 2);
  assert.equal(result.competencies[0].evidenceStatus, "needs_support");
  assert.equal(result.competencies[1].evidenceStatus, "insufficient_evidence");
  assert.equal(result.hasSufficientEvidence, false);
});

test("held and unreviewed questions never contribute diagnostic evidence", () => {
  const result = buildV11Diagnostic([
    row("q1", true, { reviewStatus: "hold_visual" }),
    row("q2", true, { reviewStatus: "hold_safety" }),
    row("q3", true, { reviewStatus: "pending_review" }),
    row("q4", true),
    row("q5", true),
    row("q6", true),
  ]);
  assert.equal(result.eligibleEvidence, 3);
  assert.equal(result.excluded.reviewGateBlocked, 3);
  assert.equal(result.competencies.length, 1);
  assert.equal(result.competencies[0].total, 3);
});

test("uses the agreed tendency boundaries and evidence bands", () => {
  const developing = buildV11Diagnostic([
    row("d1", true), row("d2", true), row("d3", false),
    row("d4", false), row("d5", false),
  ]).competencies[0];
  assert.equal(developing.accuracyPct, 40);
  assert.equal(developing.tendencyStatus, "likely_support");
  assert.equal(developing.confidence, "stronger");

  const atDevelopingBoundary = buildV11Diagnostic([
    row("b1", true), row("b2", true), row("b3", true),
    row("b4", false), row("b5", false),
  ]).competencies[0];
  assert.equal(atDevelopingBoundary.accuracyPct, 60);
  assert.equal(atDevelopingBoundary.tendencyStatus, "likely_developing");
});

test("does not manufacture a zero-percent tendency when no valid evidence exists", () => {
  const result = buildV11Diagnostic([
    row("q1", null),
    row("q2", "invalid"),
  ]);
  assert.equal(result.eligibleEvidence, 0);
  assert.equal(result.competencies.length, 0);
  assert.equal(result.hasSufficientEvidence, false);
});
