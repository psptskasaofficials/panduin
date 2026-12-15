const SUPPORTED_SUBJECTS_BY_LEVEL = new Map([
  ["SD", new Set(["Bahasa Indonesia", "Matematika"])],
  ["SMP", new Set(["Bahasa Indonesia", "Matematika"])],
  ["SMA/SMK", new Set(["Bahasa Inggris"])],
]);

/**
 * Fail-closed V1.1 question release check.
 * A missing gate row or missing approval metadata always excludes the item.
 * This helper is V1.1-only; do not apply it to legacy V1 question flows.
 */
export function isV11QuestionReleasable(question, gate) {
  if (!question || !gate || question.is_active !== true) return false;

  const questionId = typeof question.id === "string" ? question.id : "";
  const gateQuestionId = gate.question_id ?? gate.questionId;
  if (!questionId || gateQuestionId !== questionId) return false;

  const jenjang = typeof question.jenjang === "string" ? question.jenjang.trim().toUpperCase() : "";
  const mapel = typeof question.mapel === "string" ? question.mapel.trim() : "";
  if (!SUPPORTED_SUBJECTS_BY_LEVEL.get(jenjang)?.has(mapel)) return false;
  if (gate.jenjang !== jenjang || gate.mapel !== mapel) return false;

  return gate.review_status === "content_pass" &&
    gate.mapping_role === "primary" &&
    gate.mapping_status === "approved" &&
    gate.framework_status === "verified";
}

/**
 * Filter a V1.1 candidate pool using joined gate/mapping/framework metadata.
 * Unknown questions and incomplete metadata are excluded by default.
 */
export function filterV11QuestionPool(questions, gateRows) {
  if (!Array.isArray(questions) || !Array.isArray(gateRows)) return [];
  const byQuestionId = new Map(
    gateRows
      .filter((row) => row && typeof (row.question_id ?? row.questionId) === "string")
      .map((row) => [row.question_id ?? row.questionId, row]),
  );
  return questions.filter((question) => {
    if (!question || typeof question.id !== "string") return false;
    return isV11QuestionReleasable(question, byQuestionId.get(question.id));
  });
}
