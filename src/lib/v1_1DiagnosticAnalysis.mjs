/**
 * Isolated V1.1 diagnostic aggregation.
 * Only verified framework nodes and approved question mappings count as evidence.
 * This module deliberately does not infer competencies from free-text labels.
 * Classification thresholds are provisional product heuristics, not official Pusmendik cut scores.
 */

/**
 * @typedef {{
 *   questionId: string,
 *   competencyNodeId: string | null,
 *   competencyLabel?: string | null,
 *   frameworkStatus: string,
 *   mappingStatus: string,
 *   reviewStatus: string,
 *   isCorrect: boolean
 * }} DiagnosticEvidence
 */

/**
 * @param {DiagnosticEvidence[]} evidence
 * @param {{minimumEvidence?: number}} [options]
 */
export function buildV11Diagnostic(evidence, options = {}) {
  const minimumEvidence = Number.isInteger(options.minimumEvidence) && options.minimumEvidence > 0
    ? options.minimumEvidence
    : 3;
  const unique = new Map();

  for (const item of Array.isArray(evidence) ? evidence : []) {
    if (!item || typeof item.questionId !== "string" || !item.questionId.trim()) continue;
    if (unique.has(item.questionId)) continue;
    unique.set(item.questionId, item);
  }

  const groups = new Map();
  let excludedUnverified = 0;
  let excludedUnapproved = 0;
  let excludedUnmapped = 0;
  let excludedInvalidResponse = 0;
  let excludedReviewGateBlocked = 0;

  for (const item of unique.values()) {
    if (item.reviewStatus !== "content_pass") {
      excludedReviewGateBlocked += 1;
      continue;
    }
    if (item.frameworkStatus !== "verified") {
      excludedUnverified += 1;
      continue;
    }
    if (item.mappingStatus !== "approved") {
      excludedUnapproved += 1;
      continue;
    }
    if (typeof item.competencyNodeId !== "string" || !item.competencyNodeId.trim()) {
      excludedUnmapped += 1;
      continue;
    }
    if (typeof item.isCorrect !== "boolean") {
      excludedInvalidResponse += 1;
      continue;
    }

    const key = item.competencyNodeId;
    const current = groups.get(key) || {
      competencyNodeId: key,
      competencyLabel: typeof item.competencyLabel === "string" && item.competencyLabel.trim()
        ? item.competencyLabel.trim()
        : "Kompetensi resmi",
      total: 0,
      correct: 0,
    };
    current.total += 1;
    if (item.isCorrect === true) current.correct += 1;
    groups.set(key, current);
  }

  const competencies = [...groups.values()]
    .map((item) => {
      const accuracy = item.total ? item.correct / item.total : 0;
      const evidenceStatus = item.total < minimumEvidence
        ? "insufficient_evidence"
        : accuracy >= 0.8
          ? "strength"
          : accuracy < 0.6
            ? "needs_support"
            : "developing";
      return {
        ...item,
        accuracyPct: Math.round(accuracy * 100),
        evidenceStatus,
        recommendation: evidenceStatus === "needs_support"
          ? "Prioritaskan latihan terarah pada kompetensi ini dan periksa kembali bukti belajar setelah latihan."
          : evidenceStatus === "developing"
            ? "Berikan latihan penguatan bertahap pada kompetensi ini; kumpulkan bukti tambahan."
            : evidenceStatus === "strength"
              ? "Pertahankan kemampuan melalui latihan bervariasi."
              : "Kumpulkan bukti jawaban tambahan sebelum menetapkan kekuatan atau kebutuhan dukungan.",
      };
    })
    .sort((a, b) => a.accuracyPct - b.accuracyPct || a.competencyLabel.localeCompare(b.competencyLabel));

  return {
    minimumEvidence,
    totalUniqueQuestions: unique.size,
    eligibleEvidence: competencies.reduce((sum, item) => sum + item.total, 0),
    excluded: { reviewGateBlocked: excludedReviewGateBlocked, unverifiedFramework: excludedUnverified, unapprovedMapping: excludedUnapproved, unmapped: excludedUnmapped, invalidResponse: excludedInvalidResponse },
    competencies,
    hasSufficientEvidence: competencies.length > 0 && competencies.every((item) => item.evidenceStatus !== "insufficient_evidence"),
  };
}
