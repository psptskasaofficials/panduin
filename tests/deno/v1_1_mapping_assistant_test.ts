import {
  buildV11MappingAnalysisPrompt,
  normalizeV11MappingAnalysis,
  type V11MappingCandidate,
} from "../../supabase/functions/_shared/v1_1MappingAssistant.ts";

const nodes: V11MappingCandidate[] = [
  { id: "node-a", code: "BI_01", label: "Menemukan informasi tersurat", node_type: "subkompetensi" },
  { id: "node-b", code: "BI_02", label: "Menyimpulkan informasi", node_type: "subkompetensi" },
];

Deno.test("mapping assistant prompt is analysis-only and bounded to supplied official nodes", () => {
  const prompt = buildV11MappingAnalysisPrompt({
    question: { question_text: "Apa gagasan utama teks?", options_json: ["A", "B", "C"] },
    framework: { version_label: "SD BI 2025", source_name: "Kerangka resmi" },
    candidates: nodes,
    proposedNodeId: "node-a",
  });
  if (!prompt.includes("DILARANG membuat") || !prompt.includes("node-a") || !prompt.includes("node-b")) {
    throw new Error("Prompt must prohibit question generation and include only supplied candidate nodes.");
  }
});

Deno.test("mapping assistant rejects node IDs outside verified candidate set", () => {
  let rejected = false;
  try {
    normalizeV11MappingAnalysis({ recommendedNodeId: "invented", confidence: 0.9 }, nodes, "node-a");
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("An invented competency node must be rejected.");
});

Deno.test("mapping assistant classifies agreement with the proposed mapping without approving it", () => {
  const result = normalizeV11MappingAnalysis({
    recommendedNodeId: "node-a",
    confidence: 0.88,
    rationale: "Tugas meminta informasi tersurat.",
    evidenceNote: "Frasa pertanyaan meminta informasi langsung.",
    alternatives: [{ nodeId: "node-b", rationale: "Kurang tepat karena tidak meminta inferensi." }],
    uncertaintyNotes: [],
  }, nodes, "node-a");
  if (result.assessment !== "supports_proposed" || result.recommendedNode?.id !== "node-a") {
    throw new Error("Expected AI to support the proposed node.");
  }
  if (result.recommendedNode?.id === "node-a" && result.assessment !== "supports_proposed") {
    throw new Error("Analysis classification mismatch.");
  }
});

Deno.test("mapping assistant marks missing evidence as inconclusive", () => {
  const result = normalizeV11MappingAnalysis({
    recommendedNodeId: null,
    confidence: 0.2,
    rationale: "Bukti belum cukup.",
    evidenceNote: "",
    alternatives: [],
    uncertaintyNotes: ["Stimulus tidak lengkap."],
  }, nodes, "node-a");
  if (result.assessment !== "insufficient_evidence" || result.recommendedNode !== null) {
    throw new Error("Insufficient evidence must never produce a mapping recommendation.");
  }
});
