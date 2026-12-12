export interface V11MappingCandidate {
  id: string;
  code: string;
  label: string;
  node_type: string;
  description?: string | null;
  source_page?: string | null;
  parent?: { code: string; label: string; node_type: string } | null;
}

export interface V11MappingAnalysis {
  assessment: "supports_proposed" | "suggests_alternative" | "insufficient_evidence";
  recommendedNode: V11MappingCandidate | null;
  confidence: number;
  rationale: string;
  evidenceNote: string;
  alternatives: Array<{ node: V11MappingCandidate; rationale: string }>;
  uncertaintyNotes: string[];
}

export function buildV11MappingAnalysisPrompt(input: {
  question: Record<string, unknown>;
  framework: { version_label: string; source_name: string; source_url?: string | null };
  candidates: V11MappingCandidate[];
  proposedNodeId?: string | null;
}): string {
  return [
    "Anda adalah asisten analisis pemetaan kompetensi TKA Indonesia untuk Admin PANDU TKA.",
    "TUGAS HANYA menganalisis kecocokan satu soal dengan node kompetensi resmi yang diberikan.",
    "DILARANG membuat, menulis ulang, melengkapi, atau menghasilkan soal baru. Jangan membuat indikator/kompetensi baru.",
    "Gunakan hanya kandidat node yang disediakan. Jangan mengarang kode, label, sumber, halaman, atau kutipan.",
    "Pilih satu node leaf paling spesifik yang benar-benar diukur oleh tuntutan soal. Jika bukti tidak cukup atau soal mengukur beberapa kompetensi tanpa satu yang dominan, recommendedNodeId harus null.",
    "Analisis stimulus, pertanyaan, opsi, kunci, hint, dan pembahasan bersama-sama. Jangan menyimpulkan kompetensi hanya dari kata kunci incidental pada stimulus.",
    "Kutip bukti singkat yang benar-benar ada pada soal/stimulus. Jelaskan mengapa node lain yang mirip kurang tepat.",
    "Confidence adalah keyakinan analisis 0 sampai 1, bukan probabilitas kelulusan atau skor kualitas soal.",
    "Keluarkan JSON saja dengan schema: {recommendedNodeId:string|null, confidence:number, rationale:string, evidenceNote:string, alternatives:[{nodeId:string,rationale:string}], uncertaintyNotes:string[]}. Maksimal dua alternatives dan empat uncertaintyNotes.",
    "Framework terverifikasi: " + JSON.stringify(input.framework),
    "Mapping yang sedang diajukan: " + JSON.stringify(input.proposedNodeId || null),
    "Daftar kandidat resmi (gunakan ID persis): " + JSON.stringify(input.candidates),
    "Data soal (gunakan hanya untuk analisis pemetaan): " + JSON.stringify(input.question),
  ].join("\n\n");
}

export function normalizeV11MappingAnalysis(
  raw: any,
  candidates: V11MappingCandidate[],
  proposedNodeId?: string | null,
): V11MappingAnalysis {
  const byId = new Map(candidates.map((node) => [node.id, node]));
  const id = typeof raw?.recommendedNodeId === "string" ? raw.recommendedNodeId : null;
  if (id !== null && !byId.has(id)) {
    throw new Error("AI mengusulkan node di luar kerangka resmi yang disediakan.");
  }
  const recommendedNode = id ? byId.get(id)! : null;
  const confidence = Number(raw?.confidence);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    throw new Error("Confidence analisis AI tidak valid.");
  }
  const alternatives = Array.isArray(raw?.alternatives)
    ? raw.alternatives.slice(0, 2).flatMap((item: any) => {
      const node = typeof item?.nodeId === "string" ? byId.get(item.nodeId) : undefined;
      if (!node || node.id === id) return [];
      return [{ node, rationale: String(item?.rationale || "").trim().slice(0, 800) }];
    })
    : [];
  const uncertaintyNotes = Array.isArray(raw?.uncertaintyNotes)
    ? raw.uncertaintyNotes.slice(0, 4).map((item: unknown) => String(item || "").trim().slice(0, 400)).filter(Boolean)
    : [];
  const assessment = !recommendedNode
    ? "insufficient_evidence"
    : recommendedNode.id === proposedNodeId
      ? "supports_proposed"
      : "suggests_alternative";
  return {
    assessment,
    recommendedNode,
    confidence,
    rationale: String(raw?.rationale || "").trim().slice(0, 1600),
    evidenceNote: String(raw?.evidenceNote || "").trim().slice(0, 1200),
    alternatives,
    uncertaintyNotes,
  };
}
