/**
 * Isolated V1.1 diagnostic aggregation.
 * Only verified framework nodes and approved question mappings count as evidence.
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

const tendencyForAccuracy = (accuracy) => {
  if (accuracy >= 0.8) {
    return {
      tendencyStatus: "likely_strength",
      tendencyLabel: "Cenderung sudah menguasai",
      tendencySummary: "Jawaban benar lebih dominan pada bukti yang tersedia.",
    };
  }
  if (accuracy >= 0.6) {
    return {
      tendencyStatus: "likely_developing",
      tendencyLabel: "Cenderung berkembang",
      tendencySummary: "Penguasaan mulai terlihat, tetapi konsistensi masih perlu diperkuat.",
    };
  }
  return {
    tendencyStatus: "likely_support",
    tendencyLabel: "Cenderung perlu penguatan",
    tendencySummary: "Jawaban benar belum dominan; kompetensi ini layak mendapat latihan terarah.",
  };
};

const confidenceForEvidence = (total) => {
  if (total >= 5) return { confidence: "stronger", confidenceLabel: "Relatif lebih kuat" };
  if (total >= 3) return { confidence: "moderate", confidenceLabel: "Sedang" };
  if (total > 0) return { confidence: "low", confidenceLabel: "Rendah" };
  return { confidence: "none", confidenceLabel: "Belum ada bukti" };
};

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
      const tendency = tendencyForAccuracy(accuracy);
      const confidence = confidenceForEvidence(item.total);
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
        ...tendency,
        ...confidence,
        isPreliminary: item.total < minimumEvidence,
        recommendation: evidenceStatus === "needs_support" || tendency.tendencyStatus === "likely_support"
          ? "Berikan latihan terarah pada kompetensi ini, lalu amati apakah hasilnya semakin konsisten."
          : tendency.tendencyStatus === "likely_developing"
            ? "Lanjutkan latihan penguatan bertahap untuk membangun konsistensi."
            : tendency.tendencyStatus === "likely_strength"
              ? "Pertahankan kemampuan melalui latihan dengan variasi konteks dan tingkat tantangan."
              : "Kumpulkan jawaban tambahan untuk mulai membaca kecenderungan kompetensi.",
        interpretationNote: item.total < minimumEvidence
          ? "Ini kecenderungan awal, bukan kesimpulan penguasaan. Perbarui setelah lebih banyak jawaban terkumpul."
          : "Kecenderungan didasarkan pada jawaban yang tersedia dan dapat berubah ketika bukti belajar bertambah.",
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
