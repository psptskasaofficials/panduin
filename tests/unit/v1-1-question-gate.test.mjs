import test from "node:test";
import assert from "node:assert/strict";
import { filterV11QuestionPool, isV11QuestionReleasable } from "../../src/lib/v1_1QuestionGate.mjs";

const question = (overrides = {}) => ({
  id: "q-1",
  jenjang: "SD",
  mapel: "Matematika",
  is_active: true,
  ...overrides,
});
const gate = (overrides = {}) => ({
  question_id: "q-1",
  jenjang: "SD",
  mapel: "Matematika",
  review_status: "content_pass",
  mapping_role: "primary",
  mapping_status: "approved",
  framework_status: "verified",
  ...overrides,
});

test("only content-pass questions with verified framework and approved primary mapping are eligible", () => {
  assert.equal(isV11QuestionReleasable(question(), gate()), true);
  assert.equal(isV11QuestionReleasable(question(), gate({ review_status: "hold_visual" })), false);
  assert.equal(isV11QuestionReleasable(question(), gate({ review_status: "hold_safety" })), false);
  assert.equal(isV11QuestionReleasable(question(), gate({ review_status: "pending_review" })), false);
  assert.equal(isV11QuestionReleasable(question(), gate({ mapping_status: "proposed" })), false);
  assert.equal(isV11QuestionReleasable(question(), gate({ framework_status: "draft" })), false);
});

test("missing gate records and inactive or out-of-scope items fail closed", () => {
  assert.equal(isV11QuestionReleasable(question(), null), false);
  assert.equal(isV11QuestionReleasable(question({ is_active: false }), gate()), false);
  assert.equal(isV11QuestionReleasable(question({ jenjang: "SMA" }), gate({ jenjang: "SMA" })), false);
  assert.equal(isV11QuestionReleasable(question({ mapel: "Bahasa Inggris" }), gate({ mapel: "Bahasa Inggris" })), false);
  assert.equal(isV11QuestionReleasable(question(), gate({ question_id: "another-question" })), false);
});

test("SMA/SMK English is in scope but remains blocked until every gate passes", () => {
  const englishQuestion = question({ id: "english-1", jenjang: "SMA/SMK", mapel: "Bahasa Inggris" });
  const pendingEnglishGate = gate({
    question_id: "english-1", jenjang: "SMA/SMK", mapel: "Bahasa Inggris",
    review_status: "pending_review", mapping_status: "proposed", framework_status: "draft",
  });
  assert.equal(isV11QuestionReleasable(englishQuestion, pendingEnglishGate), false);
  assert.equal(isV11QuestionReleasable(englishQuestion, {
    ...pendingEnglishGate, review_status: "content_pass", mapping_status: "approved", framework_status: "verified",
  }), true);
  assert.equal(isV11QuestionReleasable(
    question({ id: "english-2", jenjang: "SMA/SMK", mapel: "Bahasa Inggris" }),
    { ...pendingEnglishGate, question_id: "english-2", jenjang: "SMA", review_status: "content_pass", mapping_status: "approved", framework_status: "verified" },
  ), false);
});

test("candidate pool filtering excludes unknown, held, and incomplete records", () => {
  const questions = [
    question(),
    question({ id: "q-2" }),
    question({ id: "q-3" }),
  ];
  const gates = [
    gate(),
    gate({ question_id: "q-2", review_status: "hold_visual" }),
  ];
  const eligible = filterV11QuestionPool(questions, gates);
  assert.deepEqual(eligible.map((item) => item.id), ["q-1"]);
  assert.deepEqual(filterV11QuestionPool(questions, null), []);
});
