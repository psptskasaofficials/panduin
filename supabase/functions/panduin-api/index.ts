import { isV11SupportedJenjang, V11_GENERATOR_ENABLED, V11_MAPPING_ASSIST_ENABLED, V11_MAPPING_ASSIST_MODE } from "../_shared/v1_1Flags.ts";
import { buildV11MappingAnalysisPrompt, normalizeV11MappingAnalysis, type V11MappingCandidate } from "../_shared/v1_1MappingAssistant.ts";
import { runV11CloudflareMappingAnalysis } from "../_shared/v1_1CloudflareAI.ts";
import { readV11GeneratorBudgetConfig } from "../_shared/v1_1GeneratorBudget.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const masteryLevels = ["intervensi", "level_0", "level_1_2", "cakap", "mahir"];
const questionTypes = ["pg_tunggal", "pgk_mcma", "pgk_kategori"];
const stimulusTypes = ["none", "text", "table", "chart", "gambar_url"];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const dimensions = [
  ["kesesuaian_kompetensi", "Kesesuaian Kompetensi & Elemen"],
  ["kualitas_stimulus", "Kualitas Stimulus & Konteks"],
  ["konstruksi_opsi_kunci", "Konstruksi Soal, Opsi & Kunci"],
  ["kedalaman_penalaran", "Kedalaman Penalaran & Level"],
  ["kebersihan_bahasa", "Kebersihan Bahasa & Pembahasan"],
];
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});
const str = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";

function geminiKeys(): string[] {
  const raw = Deno.env.get("GEMINI_API_KEYS") || "";
  if (!raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim());
  } catch { /* delimited key list */ }
  return raw.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
}

async function generate(prompt: string, keys: string[], maxOutputTokens?: number) {
  let last = "Layanan Gemini tidak tersedia.";
  for (const key of keys) {
    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(key), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json", ...(maxOutputTokens ? { maxOutputTokens } : {}) },
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) { last = "Gemini menolak permintaan (HTTP " + res.status + ")."; continue; }
      const output = payload?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
      if (!output) { last = "Gemini tidak menghasilkan jawaban."; continue; }
      return JSON.parse(output.replace(/^\`\`\`json\s*/i, "").replace(/\s*\`\`\`$/, ""));
    } catch (e) {
      last = e instanceof Error ? e.message : "Gagal menghubungi Gemini.";
    }
  }
  throw new Error(last);
}

function questionInput(raw: any, jenjang: string) {
  if (raw?.questionType != null && !questionTypes.includes(raw.questionType)) throw new Error("Bentuk soal tidak didukung.");
  if (raw?.stimulusType != null && !stimulusTypes.includes(raw.stimulusType)) throw new Error("Jenis stimulus tidak didukung.");
  if (raw?.targetLevel != null && !masteryLevels.includes(raw.targetLevel)) throw new Error("Target level penguasaan tidak valid.");
  const q = {
    mapel: str(raw?.mapel, 80),
    jenjang: jenjang || "SD",
    elemen: str(raw?.elemen, 120),
    subElemen: str(raw?.subElemen, 120),
    targetLevel: str(raw?.targetLevel, 40) || "level_0",
    questionType: questionTypes.includes(raw?.questionType) ? raw.questionType : "pg_tunggal",
    competencyIndicator: str(raw?.competencyIndicator, 500),
    stimulusType: stimulusTypes.includes(raw?.stimulusType) ? raw.stimulusType : "none",
    stimulusData: raw?.stimulusData && typeof raw.stimulusData === "object" ? raw.stimulusData : null,
    questionText: str(raw?.questionText, 4000),
    options: Array.isArray(raw?.options) ? raw.options.slice(0, 5).map((x: unknown) => str(x, 700)).filter(Boolean) : [],
    correctAnswer: raw?.correctAnswer ?? 0,
    hintText: str(raw?.hintText, 500),
    explanationText: str(raw?.explanationText, 1500),
    linkedGroupId: typeof raw?.linkedGroupId === "string" ? raw.linkedGroupId : null,
    linkedOrder: Number.isInteger(raw?.linkedOrder) ? Math.max(1, Math.min(100, raw.linkedOrder)) : 1,
  };
  if (!q.mapel || !q.questionText) throw new Error("Mata uji dan pertanyaan wajib diisi.");
  const minimumOptions = q.questionType === "pgk_kategori" ? 2 : 3;
  if (q.options.length < minimumOptions) throw new Error("Jumlah opsi belum memenuhi ketentuan untuk bentuk soal ini.");

  if (q.questionType === "pg_tunggal") {
    const answerIndex = Number(q.correctAnswer);
    if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= q.options.length) {
      throw new Error("Kunci jawaban pilihan ganda tunggal tidak valid.");
    }
    q.correctAnswer = answerIndex;
  } else if (q.questionType === "pgk_mcma") {
    if (!Array.isArray(q.correctAnswer) || q.correctAnswer.length < 1 ||
        !q.correctAnswer.every((value: unknown) => Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) < q.options.length)) {
      throw new Error("Kunci jawaban PG kompleks tidak valid.");
    }
    q.correctAnswer = [...new Set(q.correctAnswer.map(Number))];
  } else if (q.questionType === "pgk_kategori") {
    if (!Array.isArray(q.correctAnswer) || q.correctAnswer.length !== q.options.length ||
        !q.correctAnswer.every((value: unknown) => typeof value === "boolean")) {
      throw new Error("Kunci kategori Benar/Salah harus berisi boolean untuk setiap pernyataan.");
    }
  }

  if (q.linkedGroupId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(q.linkedGroupId)) {
    throw new Error("ID rantai soal tidak valid.");
  }
  if (JSON.stringify(q.stimulusData || {}).length > 100000) throw new Error("Data stimulus terlalu besar.");
  return q;
}

function imageExtension(contentType: string) {
  const normalized = contentType.toLowerCase().split(";")[0];
  const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg", "image/bmp": "bmp" };
  return extensions[normalized] || null;
}

async function uploadSchoolQuestionImage(base64: string, contentType: string, npsn: string, mapel: string, questionNumber: number) {
  const token = Deno.env.get("GITHUB_IMAGE_UPLOAD_TOKEN");
  if (!token) throw new Error("Penyimpanan gambar belum dikonfigurasi. Hubungi Admin.");
  const extension = imageExtension(contentType);
  if (!extension) throw new Error("Format gambar DOCX tidak didukung: " + contentType);
  if (!base64 || base64.length > 5_600_000) throw new Error("Ukuran gambar melebihi batas aman.");
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest)).slice(0, 5).map((value) => value.toString(16).padStart(2, "0")).join("");
  const safeMapel = mapel.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "umum";
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const fileName = "soal-" + String(questionNumber).padStart(2, "0") + "-" + hash + "." + extension;
  const path = "img/" + npsn + "/" + safeMapel + "/" + date + "/" + fileName;
  const repository = "psptskasaofficials/panduin";
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const response = await fetch("https://api.github.com/repos/" + repository + "/contents/" + encodedPath, {
    method: "PUT",
    headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json", "Content-Type": "application/json", "X-GitHub-Api-Version": "2022-11-28" },
    body: JSON.stringify({ message: "Add school question image " + fileName, content: base64, branch: "feat/kitapandu-manage-preview" }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error("Gagal menyimpan gambar ke GitHub (" + response.status + "): " + detail.slice(0, 240));
  }
  return { path, url: "https://raw.githubusercontent.com/" + repository + "/feat/kitapandu-manage-preview/" + path, contentType, size: bytes.length };
}

function evaluatePrompt(q: any) {
  return "Anda asesor ahli penyusunan butir TKA Indonesia. Nilai lima dimensi, skor integer 1-4 secara konservatif. " +
    "Nilai kesesuaian kompetensi, stimulus, konstruksi opsi/kunci, penalaran, bahasa/pembahasan. " +
    "Keluarkan JSON saja dengan bentuk {\"dimensions\":[{\"key\":\"kesesuaian_kompetensi\",\"score\":1,\"feedback\":\"...\"}," +
    "{\"key\":\"kualitas_stimulus\",\"score\":1,\"feedback\":\"...\"}," +
    "{\"key\":\"konstruksi_opsi_kunci\",\"score\":1,\"feedback\":\"...\"}," +
    "{\"key\":\"kedalaman_penalaran\",\"score\":1,\"feedback\":\"...\"}," +
    "{\"key\":\"kebersihan_bahasa\",\"score\":1,\"feedback\":\"...\"}]," +
    "\"suggestedLevel\":\"intervensi|level_0|level_1_2|cakap|mahir\",\"levelReason\":\"...\"," +
    "\"revisionSuggestions\":[\"...\"],\"summaryHeadline\":\"...\"}. " +
    "Jangan kirim total atau status; server menghitungnya. Semua feedback Bahasa Indonesia. Data soal: " + JSON.stringify(q);
}

function draftPrompt(ctx: any) {
  return "Susun satu butir soal TKA bermutu, kontekstual, tidak ambigu, dengan opsi homogen, kunci benar, dan pembahasan verifikatif. " +
    "Ikuti jenjang, mapel, elemen, target level, dan questionType. Keluarkan JSON saja: " +
    "{\"competencyIndicator\":\"...\",\"stimulusType\":\"text|table|chart|gambar_url|none\"," +
    "\"stimulusData\":{\"title\":\"...\",\"body\":\"...\"},\"questionText\":\"...\"," +
    "\"options\":[\"A...\",\"B...\",\"C...\",\"D...\"],\"correctAnswer\":0," +
    "\"hintText\":\"...\",\"explanationText\":\"...\"}. " +
    "correctAnswer berupa indeks 0-based untuk pg_tunggal, array indeks untuk pgk_mcma, array boolean untuk pgk_kategori. Konteks: " + JSON.stringify(ctx);
}

function frameworkDraftPrompt(ctx: any) {
  return "Anda menyusun SATU draf butir soal untuk proses kurasi TKA Indonesia. " +
    "Kerangka resmi dan kompetensi di bawah adalah batas otoritatif: jangan mengganti, memperluas, atau menciptakan kompetensi/elemen lain. " +
    "Gunakan label kompetensi persis seperti yang diberikan. " +
    "Target penguasaan internal (masteryTargetLevel) BUKAN level kognitif resmi; jangan menyamakan keduanya. " +
    "Jika level kognitif resmi disediakan, ukur proses berpikir sesuai label tersebut. " +
    "Buat soal orisinal, tidak ambigu, satu jawaban/kunci yang dapat diverifikasi, distraktor masuk akal, dan pembahasan yang membuktikan kunci. " +
    "Jangan mengarang kutipan sumber, data faktual, atau tautan gambar. Bila stimulus data diperlukan, buat stimulus mandiri yang lengkap. " +
    "Keluarkan JSON saja dengan bentuk " + JSON.stringify({
      questionText: "...", options: ["..."], correctAnswer: 0,
      stimulusType: "none|text|table|chart|gambar_url", stimulusData: null,
      hintText: "...", explanationText: "...",
    }) + ". " +
    "Untuk pg_tunggal, correctAnswer indeks 0-based; pgk_mcma array indeks; pgk_kategori array boolean per opsi. " +
    "Jangan mengembalikan competencyIndicator atau taxonomy buatan. Konteks resmi: " + JSON.stringify(ctx);
}

function normalizeEvaluation(raw: any) {
  const input = Array.isArray(raw?.dimensions) ? raw.dimensions : [];
  if (input.length !== 5) throw new Error("Gemini tidak mengembalikan lima dimensi rubrik.");
  const dims = dimensions.map(([key, label]) => {
    const item = input.find((x: any) => x?.key === key);
    const score = Number(item?.score);
    if (!Number.isInteger(score) || score < 1 || score > 4) throw new Error("Skor rubrik AI tidak valid; draf tidak disimpan.");
    return { key, label, score, feedback: str(item?.feedback, 1200) };
  });
  const totalScore = dims.reduce((sum, d) => sum + d.score, 0);
  const minScore = Math.min(...dims.map((d) => d.score));
  const status = totalScore >= 16 && minScore >= 3 ? "LAYAK" : totalScore <= 10 || minScore <= 1 ? "TIDAK LAYAK" : "PERLU REVISI";
  const scoresMap: Record<string, number> = {};
  for (const d of dims) scoresMap[d.key] = d.score;
  const levels = ["intervensi", "level_0", "level_1_2", "cakap", "mahir"];
  return {
    dimensions: dims, scoresMap, totalScore, status, isEligibleForBank: status === "LAYAK",
    suggestedLevel: levels.includes(raw?.suggestedLevel) ? raw.suggestedLevel : "level_0",
    levelReason: str(raw?.levelReason, 1000),
    revisionSuggestions: Array.isArray(raw?.revisionSuggestions) ? raw.revisionSuggestions.slice(0, 8).map((x: unknown) => str(x, 500)).filter(Boolean) : [],
    summaryHeadline: str(raw?.summaryHeadline, 300) || "Skor Kurasi " + totalScore + "/20 • " + status,
  };
}



async function parseSchoolQuestionDocx(encoded: string) {
  if (!encoded || encoded.length > 11_000_000) throw new Error("File DOCX kosong atau melebihi batas 8 MB.");
  const bytes = Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0));
  const mammothModule = await import("npm:mammoth@1.9.0");
  const mammoth: any = (mammothModule as any).default || mammothModule;
  const images: Array<{ base64: string; contentType: string }> = [];
  const imageConverter = mammoth.images.imgElement(async (image: any) => {
    const base64 = await image.read("base64");
    const index = images.push({ base64, contentType: image.contentType }) - 1;
    return { src: "PANDU_IMAGE_" + index, alt: "Gambar stimulus " + (index + 1) };
  });
  const converted = await mammoth.convertToHtml({ buffer: bytes }, { convertImage: imageConverter });
  if (images.length > 30) throw new Error("DOCX berisi lebih dari 30 gambar. Pisahkan dokumen menjadi beberapa unggahan.");
  const imageBytes = images.reduce((sum, item) => sum + item.base64.length, 0);
  if (imageBytes > 8_000_000) throw new Error("Total gambar hasil ekstraksi terlalu besar. Kurangi ukuran gambar pada DOCX.");
  const html = String(converted.value || "");
  const plain = html
    .replace(/<img\b[^>]*src=["']PANDU_IMAGE_(\d+)["'][^>]*>/gi, " PANDU_IMAGE_$1 ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|tr|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
  const marker = /(?:^|\n)\s*(?:SOAL|NOMOR SOAL)\s*[:#]?\s*(\d+)\s*/gi;
  const starts: Array<{ index: number; number: number; length: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = marker.exec(plain)) !== null) starts.push({ index: match.index, number: Number(match[1]), length: match[0].length });
  if (!starts.length) throw new Error("Penanda SOAL 1, SOAL 2, dan seterusnya tidak ditemukan. Gunakan template DOCX PANDU TKA.");
  if (starts.length > 30) throw new Error("Maksimal 30 soal dalam satu dokumen DOCX.");
  const questions: any[] = [];
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    const end = i + 1 < starts.length ? starts[i + 1].index : plain.length;
    const block = plain.slice(start.index + start.length, end).trim();
    const field = (name: string) => {
      const re = new RegExp("(?:^|\\n)\\s*" + name + "\\s*:\\s*([^\\n]*)", "i");
      return (block.match(re)?.[1] || "").trim();
    };
    const mapel = field("MAPEL");
    const elemen = field("ELEMEN") || "Teks Informasi";
    const kind = field("BENTUK").toLowerCase();
    const stimulusMatch = block.match(/(?:^|\n)\s*STIMULUS\s*:\s*([\s\S]*?)(?=\n\s*PERTANYAAN\s*:)/i);
    const questionMatch = block.match(/(?:^|\n)\s*PERTANYAAN\s*:\s*([\s\S]*?)(?=\n\s*[A-E][.)]\s*)/i);
    const afterQuestion = questionMatch ? block.slice((questionMatch.index || 0) + questionMatch[0].length) : "";
    const optionMatches = [...afterQuestion.matchAll(/(?:^|\n)\s*([A-E])[.)]\s*([^\n]+)/g)];
    const key = field("KUNCI").toUpperCase();
    const explanation = block.match(/(?:^|\n)\s*PEMBAHASAN\s*:\s*([\s\S]*)$/i)?.[1]?.trim() || "";
    const competency = field("INDIKATOR");
    if (!["Bahasa Indonesia", "Matematika"].includes(mapel)) throw new Error("Mapel pada SOAL " + start.number + " harus Bahasa Indonesia atau Matematika.");
    if (!questionMatch?.[1]?.trim() || optionMatches.length < 3 || !key) throw new Error("SOAL " + start.number + " belum lengkap. Pastikan ada PERTANYAAN, minimal 3 opsi, dan KUNCI.");
    const labels = optionMatches.map((item) => item[1]);
    const options = optionMatches.map((item) => item[2].trim());
    const questionType = kind.includes("kategori") ? "pgk_kategori" : kind.includes("kompleks") ? "pgk_mcma" : "pg_tunggal";
    let correctAnswer: any;
    if (questionType === "pg_tunggal") {
      const idx = labels.indexOf(key.trim().slice(0, 1));
      if (idx < 0) throw new Error("KUNCI pada SOAL " + start.number + " tidak cocok dengan opsi.");
      correctAnswer = idx;
    } else if (questionType === "pgk_mcma") {
      const keys = key.split(/[,; ]+/).filter(Boolean);
      correctAnswer = keys.map((letter) => labels.indexOf(letter)).filter((idx) => idx >= 0);
      if (!correctAnswer.length) throw new Error("KUNCI PG kompleks SOAL " + start.number + " tidak valid.");
    } else {
      correctAnswer = labels.map((letter) => new RegExp("(?:^|[,; ]+)" + letter + "\\s*[:=]\\s*(BENAR|B)", "i").test(key));
      if (!key.includes(":") && !key.includes("=")) throw new Error("KUNCI kategori SOAL " + start.number + " harus ditulis A:Benar; B:Salah, dan seterusnya.");
    }
    const imageIndexes = [...new Set([...block.matchAll(/PANDU_IMAGE_(\d+)/g)].map((item) => Number(item[1])))];
    const stimulusBody = stimulusMatch?.[1]?.trim() || "";
    questions.push({
      sourceNumber: start.number, mapel, elemen, questionType, competencyIndicator: competency,
      stimulusType: imageIndexes.length ? "gambar_url" : stimulusBody ? "text" : "none",
      stimulusData: stimulusBody ? { title: "", body: stimulusBody } : null,
      questionText: questionMatch[1].trim(), options, correctAnswer,
      hintText: "", explanationText: explanation, imageIndexes,
    });
  }
  return { questions, images };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return response({ success: false, message: "Method tidak didukung." }, 405);
  try {
    const body = await req.json();
    const action = body?.action;
    const token = str(body?.sessionToken, 256);
    const adminMappingActions = ["admin_list_v1_1_content_reviews", "admin_review_v1_1_question_content", "admin_list_v1_1_unmapped_questions", "admin_create_v1_1_mapping", "admin_list_v1_1_mapping_approvals", "admin_list_v1_1_mapping_competency_options", "admin_edit_v1_1_mapping", "admin_withdraw_v1_1_mapping", "admin_review_v1_1_mapping", "admin_bulk_review_v1_1_mapping", "admin_analyze_v1_1_mapping", "admin_list_school_premium_questions", "admin_review_school_premium_question", "admin_list_school_premium_subscriptions"];
    const adminManageSchoolActions = ["admin_manage_school_npsn"];
    if (action === "admin_set_school_premium_subscription") {
      return response({ success: false, message: "Aktivasi dan perubahan masa Premium hanya dapat dilakukan melalui KITAPANDU Manage setelah fitur transaksi aman dibuka." }, 409);
    }
    if (action === "school_request_premium") {
      return response({ success: false, code: "USE_KS_APPLICATION", message: "Pengajuan Premium hanya dapat dikirim melalui tab Premium pada akun Kepala Sekolah." }, 409);
    }
    const staffSchoolQuestionActions = ["staff_list_school_questions", "staff_list_school_practice_questions", "staff_submit_school_question", "staff_review_school_question"];
    const schoolDocxImportActions = ["school_docx_import_preview", "school_docx_import_submit"];
    if (action !== "admin_generate_curator_pin" && !adminMappingActions.includes(String(action)) && !adminManageSchoolActions.includes(String(action)) && !staffSchoolQuestionActions.includes(String(action)) && !schoolDocxImportActions.includes(String(action)) && !token) return response({ success: false, message: "Sesi kurator wajib ada." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return response({ success: false, message: "Konfigurasi backend belum lengkap." }, 500);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });


    if (schoolDocxImportActions.includes(String(action))) {
      const sessionToken = str(body?.sessionToken, 256);
      if (!sessionToken) return response({ success: false, message: "Sesi NPSN + PIN sekolah wajib ada." }, 401);
      const { data: workspace, error: workspaceError } = await admin.rpc("curator_get_workspace", { p_session_token: sessionToken });
      if (workspaceError || !workspace?.success || !workspace?.school?.id) return response({ success: false, message: "Sesi sekolah tidak valid atau akses Premium tidak aktif. Silakan masuk kembali." }, 401);
      const schoolId = String(workspace.school.id);
      const { data: schoolRow, error: schoolError } = await admin.from("schools").select("id,npsn,nama_sekolah,jenjang,is_active").eq("id", schoolId).eq("is_active", true).maybeSingle();
      if (schoolError || !schoolRow) return response({ success: false, message: "Sekolah tidak aktif atau tidak ditemukan." }, 403);
      const tokenDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sessionToken));
      const tokenHash = Array.from(new Uint8Array(tokenDigest)).map((value) => value.toString(16).padStart(2, "0")).join("");
      const { data: sessionRow, error: sessionError } = await admin.from("curator_auth_sessions").select("id,school_id,expires_at").eq("token_hash", tokenHash).eq("school_id", schoolId).gt("expires_at", new Date().toISOString()).maybeSingle();
      if (sessionError || !sessionRow) return response({ success: false, message: "Sesi sekolah telah berakhir. Silakan login kembali." }, 401);
      if (action === "school_docx_import_preview") {
        try {
          const parsed = await parseSchoolQuestionDocx(str(body?.docxBase64, 11_000_000));
          if (!["SD", "SMP"].includes(String(schoolRow.jenjang || "").toUpperCase())) return response({ success: false, message: "Impor soal sekolah saat ini mendukung jenjang SD dan SMP." }, 409);
          return response({ success: true, questions: parsed.questions, images: parsed.images, school: { npsn: schoolRow.npsn, nama_sekolah: schoolRow.nama_sekolah, jenjang: schoolRow.jenjang }, message: parsed.questions.length + " soal berhasil diekstrak. Periksa seluruh isi sebelum dikirim ke Kepala Sekolah." });
        } catch (error) {
          return response({ success: false, message: error instanceof Error ? error.message : "DOCX gagal dibaca." }, 422);
        }
      }
      const authorName = str(body?.authorName, 120).trim();
      const questions = Array.isArray(body?.questions) ? body.questions.slice(0, 30) : [];
      const images = Array.isArray(body?.images) ? body.images.slice(0, 30) : [];
      if (authorName.length < 2 || !questions.length) return response({ success: false, message: "Nama penyusun dan minimal satu soal wajib diisi." }, 400);
      const nowIso = new Date().toISOString();
      const uploadedImages: Array<{ index: number; url: string; path: string; contentType: string; size: number }> = [];
      const referenced = [...new Set(questions.flatMap((q: any) => Array.isArray(q.imageIndexes) ? q.imageIndexes : []))].map(Number);
      try {
        for (const index of referenced) {
          const source = images[index];
          if (!source?.base64 || !source?.contentType) throw new Error("Data gambar nomor " + (index + 1) + " tidak lengkap.");
          const usedQuestion = questions.find((q: any) => Array.isArray(q.imageIndexes) && q.imageIndexes.includes(index));
          const uploaded = await uploadSchoolQuestionImage(String(source.base64), String(source.contentType), String(schoolRow.npsn), String(usedQuestion?.mapel || "umum"), index + 1);
          uploadedImages.push({ index, ...uploaded });
        }
      } catch (error) {
        return response({ success: false, message: error instanceof Error ? error.message : "Gagal menyimpan gambar." }, 503);
      }
      const imageByIndex = new Map(uploadedImages.map((item) => [item.index, item]));
      const preparedRows: any[] = [];
      for (const candidate of questions) {
        const imageIndexes = Array.isArray(candidate.imageIndexes) ? candidate.imageIndexes.map(Number) : [];
        const candidateImages = imageIndexes.map((index: number) => imageByIndex.get(index)).filter(Boolean) as typeof uploadedImages;
        const replaceImageRefs = (value: string) => value.replace(/PANDU_IMAGE_(\d+)/g, (_match: string, indexText: string) => imageByIndex.get(Number(indexText))?.url || "");
        const rawQuestion = { ...candidate, stimulusData: candidate.stimulusData ? JSON.parse(replaceImageRefs(JSON.stringify(candidate.stimulusData))) : null, questionText: replaceImageRefs(String(candidate.questionText || "")) };
        const q = questionInput(rawQuestion, String(schoolRow.jenjang || "SD"));
        if (!["Bahasa Indonesia", "Matematika"].includes(q.mapel)) throw new Error("Mapel tidak didukung.");
        if (candidateImages.length) {
          q.stimulusType = "gambar_url";
          q.stimulusData = { ...(q.stimulusData || {}), gambar_url: candidateImages[0].url, extra_images: candidateImages.slice(1).map((image) => image.url), image_assets: candidateImages.map(({ index, url, path, contentType, size }) => ({ index, url, path, contentType, size })) };
        }
        preparedRows.push({
          school_id: schoolId, npsn: schoolRow.npsn, created_by_session_id: sessionRow.id,
          author_name: authorName, jenjang: String(schoolRow.jenjang || "SD").toUpperCase(),
          mapel: q.mapel, question_payload: q, ai_evaluation: null, ai_status: "not_evaluated",
          school_status: "pending_school_review", central_status: "queued", updated_at: nowIso,
        });
      }
      const { data: insertedRows, error: insertError } = await admin.from("school_premium_questions").insert(preparedRows)
        .select("id,author_name,jenjang,mapel,school_status,central_status,created_at");
      if (insertError || !insertedRows || insertedRows.length !== preparedRows.length) {
        return response({ success: false, message: "Penyimpanan soal gagal. Tidak ada konfirmasi bahwa seluruh soal masuk antrean KS." }, 400);
      }
      const events = insertedRows.map((row: any) => ({
        question_id: row.id, school_id: schoolId, actor_type: "school",
        actor_session_id: sessionRow.id, event_type: "school_submission",
        previous_status: null, new_status: "pending_school_review",
        note: "Impor DOCX oleh " + authorName,
      }));
      const { error: eventError } = await admin.from("school_premium_question_events").insert(events);
      if (eventError) return response({ success: true, imported: insertedRows.length, imageCount: uploadedImages.length, items: insertedRows, message: insertedRows.length + " soal tersimpan di antrean KS. Catatan audit perlu diperiksa Admin." });
      return response({ success: true, imported: insertedRows.length, imageCount: uploadedImages.length, items: insertedRows, message: insertedRows.length + " soal berhasil dikirim ke antrean Kepala Sekolah. Gambar disimpan di GitHub." });
    }

    // School Premium question workflow uses real Guru/KS staff sessions, not the shared school PIN.
    if (staffSchoolQuestionActions.includes(String(action))) {
      const staffToken = str(body?.staffSessionToken, 256);
      if (!staffToken) return response({ success: false, message: "Sesi Guru/KS wajib ada." }, 401);
      const { data: staffAuth, error: staffAuthError } = await admin.rpc("staff_validate_monitoring_session", { p_session_token: staffToken });
      if (staffAuthError || !staffAuth?.success || !staffAuth?.staff?.id || !["teacher", "headmaster"].includes(String(staffAuth.staff.role)) || staffAuth.staff.is_active !== true || !staffAuth.staff.school_id) return response({ success: false, message: "Sesi Guru/KS tidak valid atau sekolah dinonaktifkan." }, 401);
      const schoolId = String(staffAuth.staff.school_id); const role = String(staffAuth.staff.role);
      const { data: schoolRow, error: schoolError } = await admin.from("schools").select("id,npsn,nama_sekolah,jenjang,is_active").eq("id", schoolId).eq("is_active", true).maybeSingle();
      if (schoolError || !schoolRow) return response({ success: false, message: "Sekolah tidak aktif atau tidak ditemukan." }, 403);
      const nowIso = new Date().toISOString();
      const { data: entitlement, error: entitlementError } = await admin.from("school_premium_subscriptions").select("id").eq("school_id", schoolId).eq("status", "active").not("starts_at", "is", null).lte("starts_at", nowIso).not("ends_at", "is", null).gt("ends_at", nowIso).order("starts_at", { ascending: false }).limit(1).maybeSingle();
      if (entitlementError || !entitlement) return response({ success: false, code: "PREMIUM_REQUIRED", message: "Fitur soal memerlukan masa Premium sekolah yang masih aktif." }, 403);
      if (action === "staff_list_school_questions") {
        if (role !== "headmaster") return response({ success: false, message: "Antrean verifikasi hanya dapat dibuka oleh Kepala Sekolah." }, 403);
        const { data: rows, error: rowsError } = await admin.from("school_premium_questions").select("id,author_name,jenjang,mapel,question_payload,ai_evaluation,ai_status,school_status,school_review_note,central_status,created_at,school_reviewed_at").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(100);
        if (rowsError) return response({ success: false, message: "Antrean soal sekolah gagal dimuat." }, 503);
        return response({ success: true, items: rows || [] });
      }
      if (action === "staff_list_school_practice_questions") {
        if (role !== "headmaster") return response({ success: false, message: "Daftar Soal Mandiri hanya dapat dibuka oleh Kepala Sekolah." }, 403);
        const { data: rows, error: rowsError } = await admin.from("school_premium_questions").select("id,author_name,jenjang,mapel,question_payload,school_status,school_review_note,school_reviewed_at,created_at").eq("school_id", schoolId).eq("school_status", "school_approved").order("school_reviewed_at", { ascending: false }).limit(200);
        if (rowsError) return response({ success: false, message: "Daftar soal mandiri sekolah gagal dimuat." }, 503);
        return response({ success: true, items: rows || [] });
      }
      if (action === "staff_review_school_question") {
        if (role !== "headmaster") return response({ success: false, message: "Hanya Kepala Sekolah yang dapat memutuskan antrean soal." }, 403);
        const questionId = str(body?.questionId, 64); const decision = str(body?.decision, 40); const reviewNote = str(body?.reviewNote, 2000);
        if (!uuidPattern.test(questionId) || !["school_approved", "school_rejected"].includes(decision) || reviewNote.length < 8) return response({ success: false, message: "ID soal, keputusan, atau catatan minimal 8 karakter tidak valid." }, 400);
        const { data: target, error: targetError } = await admin.from("school_premium_questions").select("id,school_id,school_status").eq("id", questionId).eq("school_id", schoolId).maybeSingle();
        if (targetError || !target || target.school_status !== "pending_school_review") return response({ success: false, message: "Soal bukan milik sekolah ini atau sudah diproses." }, 409);
        const { data: updated, error: updateError } = await admin.from("school_premium_questions").update({ school_status: decision, school_review_staff_id: staffAuth.staff.id, school_review_note: reviewNote, school_reviewed_at: nowIso }).eq("id", questionId).eq("school_id", schoolId).eq("school_status", "pending_school_review").select("id,school_status,school_review_note,school_reviewed_at,central_status").maybeSingle();
        if (updateError || !updated) return response({ success: false, message: "Keputusan KS gagal disimpan." }, 409);
        const { error: eventError } = await admin.from("school_premium_question_events").insert({ question_id: questionId, school_id: schoolId, actor_type: "school", actor_session_id: null, actor_staff_id: staffAuth.staff.id, event_type: "school_review", previous_status: "pending_school_review", new_status: decision, note: reviewNote });
        if (eventError) return response({ success: false, message: "Keputusan tersimpan tetapi audit event gagal dicatat." }, 500);
        return response({ success: true, question: updated, message: decision === "school_approved" ? "Soal disetujui untuk latihan mandiri sekolah." : "Soal ditolak oleh KS." });
      }
      if (action === "staff_submit_school_question") {
        const q = questionInput(body?.question, schoolRow.jenjang || "SD");
        if (!["SD", "SMP"].includes(String(schoolRow.jenjang || "").toUpperCase()) || !["Bahasa Indonesia", "Matematika"].includes(q.mapel)) return response({ success: false, message: "Workflow Premium saat ini menerima SD/SMP Bahasa Indonesia dan Matematika." }, 409);
        const keys = geminiKeys(); if (!keys.length) return response({ success: false, message: "Kunci Gemini belum dikonfigurasi." }, 503);
        const evaluation = normalizeEvaluation(await generate(evaluatePrompt(q), keys));
        const aiStatus = evaluation.status === "LAYAK" ? "reviewed" : evaluation.status === "TIDAK LAYAK" ? "not_eligible" : "needs_revision";
        const { data: inserted, error: insertError } = await admin.from("school_premium_questions").insert({ school_id: schoolId, npsn: schoolRow.npsn, created_by_session_id: null, created_by_staff_id: staffAuth.staff.id, author_name: str(staffAuth.staff.nama_lengkap, 120) || "Pendidik Sekolah", jenjang: String(schoolRow.jenjang).toUpperCase(), mapel: q.mapel, question_payload: q, ai_evaluation: evaluation, ai_status: aiStatus, school_status: "pending_school_review", central_status: "queued", updated_at: nowIso }).select("id,school_status,ai_status,central_status,created_at").single();
        if (insertError || !inserted) return response({ success: false, message: "Soal gagal disimpan ke antrean KS." }, 400);
        const { error: eventError } = await admin.from("school_premium_question_events").insert({ question_id: inserted.id, school_id: schoolId, actor_type: "school", actor_session_id: null, actor_staff_id: staffAuth.staff.id, event_type: "school_submission", previous_status: null, new_status: "pending_school_review", note: "Dikirim oleh " + String(staffAuth.staff.nama_lengkap || role) });
        if (eventError) return response({ success: false, message: "Soal tersimpan tetapi riwayat pengiriman gagal dicatat." }, 500);
        return response({ success: true, question: inserted, message: "Soal berhasil dikirim ke antrean verifikasi Kepala Sekolah." });
      }
      if (action === "staff_import_school_docx") {
        const encoded = str(body?.docxBase64, 11000000);
        if (!encoded || encoded.length > 11000000) return response({ success: false, message: "File DOCX kosong atau melebihi batas 8 MB." }, 413);
        const bytes = Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0));
        const mammothModule = await import("npm:mammoth@1.9.0");
        const mammoth: any = (mammothModule as any).default || mammothModule;
        const extractedImages: Array<{ base64: string; contentType: string }> = [];
        const imageConverter = mammoth.images.imgElement(async (image: any) => {
          const base64 = await image.read("base64");
          const index = extractedImages.push({ base64, contentType: image.contentType }) - 1;
          return { src: "PANDU_IMAGE_" + index, alt: "Gambar stimulus " + (index + 1) };
        });
        const converted = await mammoth.convertToHtml({ buffer: bytes }, { convertImage: imageConverter });
        const html = String(converted.value || "").slice(0, 90000);
        if (!html.trim()) return response({ success: false, message: "Isi DOCX tidak terbaca. Pastikan memakai template soal PANDU TKA." }, 400);
        if (extractedImages.length > 30) return response({ success: false, message: "DOCX berisi lebih dari 30 gambar. Pisahkan dokumen menjadi beberapa unggahan." }, 413);
        const keys = geminiKeys();
        if (!keys.length) return response({ success: false, message: "Kunci Gemini belum dikonfigurasi." }, 503);
        const prompt = "Ekstrak seluruh blok soal dari dokumen HTML. Kembalikan JSON saja {questions:[{mapel,elemen,subElemen,questionType,competencyIndicator,stimulusType,stimulusData,imageRefs,questionText,options,correctAnswer,hintText,explanationText}]}. imageRefs wajib berupa array indeks PANDU_IMAGE_N yang benar-benar terkait dengan soal tersebut. Jangan mengarang soal, gambar, atau kunci. Pertahankan placeholder PANDU_IMAGE_N di teks/stimulus bila gambar menyatu dengan stimulus. Hanya sertakan soal yang memiliki pertanyaan, opsi cukup, dan kunci jawaban eksplisit. Untuk pg_tunggal correctAnswer indeks 0-based, pgk_mcma array indeks, pgk_kategori array boolean. Jenjang sekolah: " + String(schoolRow.jenjang) + ". HTML dokumen: " + html;
        const extracted = await generate(prompt, keys, 7000);
        const candidates = Array.isArray(extracted?.questions) ? extracted.questions.slice(0, 30) : [];
        if (!candidates.length) return response({ success: false, message: "Tidak ditemukan blok soal lengkap dengan opsi dan kunci. Periksa format template DOCX." }, 422);
        const inserted: any[] = []; let skipped = 0;
        const uploadedImages: Array<{ index: number; path: string; url: string; contentType: string; size: number }> = [];
        const referencedImageIndexes = new Set<number>();
        for (const candidate of candidates) {
          for (const rawIndex of Array.isArray(candidate?.imageRefs) ? candidate.imageRefs : []) {
            const match = String(rawIndex).match(/(?:PANDU_IMAGE_)?(\d+)/);
            if (match) referencedImageIndexes.add(Number(match[1]));
          }
        }
        if (extractedImages.length && referencedImageIndexes.size === 0) {
          if (candidates.length === 1) extractedImages.forEach((_, index) => referencedImageIndexes.add(index));
          else return response({ success: false, message: "Gambar DOCX terdeteksi, tetapi hubungan gambar dengan nomor soal belum dapat dipastikan. Periksa penempatan gambar dan unggah kembali." }, 422);
        }
        try {
          for (const index of [...referencedImageIndexes].sort((a, b) => a - b)) {
            const sourceImage = extractedImages[index];
            if (!sourceImage) throw new Error("Referensi gambar dari hasil ekstraksi tidak valid.");
            const uploaded = await uploadSchoolQuestionImage(sourceImage.base64, sourceImage.contentType, String(schoolRow.npsn), String(candidates.find((candidate: any) => Array.isArray(candidate?.imageRefs) && candidate.imageRefs.some((value: unknown) => String(value).includes(String(index))))?.mapel || "umum"), index + 1);
            uploadedImages.push({ index, ...uploaded });
          }
        } catch (imageError) {
          return response({ success: false, message: "Impor dihentikan agar gambar tidak hilang: " + (imageError instanceof Error ? imageError.message : "Gagal menyimpan gambar.") }, 503);
        }
        for (const candidate of candidates) {
          try {
            const q = questionInput(candidate, schoolRow.jenjang || "SD");
            if (!["Bahasa Indonesia", "Matematika"].includes(q.mapel)) throw new Error("Mapel di luar cakupan");
            const candidateIndexes = (Array.isArray(candidate?.imageRefs) ? candidate.imageRefs : []).map((value: unknown) => {
              const match = String(value).match(/(?:PANDU_IMAGE_)?(\d+)/); return match ? Number(match[1]) : -1;
            }).filter((index: number) => index >= 0);
            const candidateImages = uploadedImages.filter((image) => candidateIndexes.includes(image.index));
            const imageLookup = new Map(candidateImages.map((image) => [image.index, image.url]));
            const replaceImageRefs = (value: string) => value.replace(/PANDU_IMAGE_(\d+)/g, (_match: string, indexText: string) => imageLookup.get(Number(indexText)) || "");
            q.questionText = replaceImageRefs(q.questionText);
            if (q.stimulusData) q.stimulusData = JSON.parse(replaceImageRefs(JSON.stringify(q.stimulusData)));
            if (candidateImages.length) {
              q.stimulusType = "gambar_url";
              q.stimulusData = {
                ...(q.stimulusData || {}),
                gambar_url: candidateImages[0].url,
                extra_images: candidateImages.slice(1).map((image) => image.url),
                image_assets: candidateImages.map(({ index, url, path, contentType, size }) => ({ index, url, path, contentType, size })),
              };
            }
            const evaluation = normalizeEvaluation(await generate(evaluatePrompt(q), keys));
            const aiStatus = evaluation.status === "LAYAK" ? "reviewed" : evaluation.status === "TIDAK LAYAK" ? "not_eligible" : "needs_revision";
            const { data: row, error: rowError } = await admin.from("school_premium_questions").insert({ school_id: schoolId, npsn: schoolRow.npsn, created_by_session_id: null, author_name: str(staffAuth.staff.nama_lengkap, 120) || "Pendidik Sekolah", jenjang: String(schoolRow.jenjang).toUpperCase(), mapel: q.mapel, question_payload: q, ai_evaluation: evaluation, ai_status: aiStatus, school_status: "pending_school_review", central_status: "queued", updated_at: nowIso }).select("id,school_status,ai_status,central_status,created_at").single();
            if (rowError || !row) throw new Error("Insert failed");
            inserted.push(row);
            await admin.from("school_premium_question_events").insert({ question_id: row.id, school_id: schoolId, actor_type: "school", actor_session_id: null, actor_staff_id: staffAuth.staff.id, event_type: "school_submission", previous_status: null, new_status: "pending_school_review", note: "Impor DOCX oleh " + String(staffAuth.staff.nama_lengkap || role) });
          } catch { skipped++; }
        }
        return response({ success: true, imported: inserted.length, skipped, imageCount: uploadedImages.length, items: inserted, message: inserted.length + " soal masuk antrean KS; " + uploadedImages.length + " gambar diekstrak dan disimpan di GitHub; " + skipped + " blok dilewati karena format belum lengkap." });
      }
    }

    if (action === "admin_generate_curator_pin") {
      // PIN reset is server-to-server through KITAPANDU Manage; reject browser-origin calls.
      if (req.headers.get("Origin")) {
        return response({ success: false, message: "Reset PIN hanya dapat dilakukan melalui KITAPANDU Manage." }, 403);
      }
      const adminSessionToken = str(body?.adminSessionToken, 256);
      const schoolId = str(body?.schoolId, 64);
      if (!adminSessionToken || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(schoolId)) {
        return response({ success: false, message: "Sesi Admin atau identitas sekolah tidak valid." }, 400);
      }
      const { data: staffSession, error: staffSessionError } = await admin.rpc("staff_validate_monitoring_session", {
        p_session_token: adminSessionToken,
      });
      if (staffSessionError || !staffSession?.success || staffSession?.staff?.is_active !== true || staffSession?.staff?.role !== "super_admin") {
        return response({ success: false, message: "Hanya Admin PANDU TKA dengan sesi aktif yang dapat membuat PIN kurator." }, 403);
      }
      const { data: pinResult, error: pinError } = await admin.rpc("admin_generate_curator_pin", {
        p_admin_session_token: adminSessionToken,
        p_school_id: schoolId,
      });
      if (pinError) return response({ success: false, message: "Gagal membuat PIN kurator." }, 400);
      return response(pinResult);
    }


    if (adminManageSchoolActions.includes(String(action))) {
      const adminSessionToken = str(body?.adminSessionToken, 256);
      if (!adminSessionToken) return response({ success: false, message: "Sesi Admin wajib ada." }, 401);
      const { data: staffSession, error: staffSessionError } = await admin.rpc("staff_validate_monitoring_session", {
        p_session_token: adminSessionToken,
      });
      if (staffSessionError || !staffSession?.success || staffSession?.staff?.role !== "super_admin" || !staffSession?.staff?.id) {
        return response({ success: false, message: "Hanya Admin PANDU TKA dengan sesi aktif yang dapat mengelola sekolah." }, 403);
      }
      const allowedSchoolActions = ["upsert", "toggle_active"];
      const schoolAction = str(body?.schoolAction, 40);
      const schoolId = body?.schoolId == null ? null : str(body.schoolId, 64);
      if (!allowedSchoolActions.includes(schoolAction) ||
          (schoolId !== null && !uuidPattern.test(schoolId))) {
        return response({ success: false, message: "Aksi atau identitas sekolah tidak valid." }, 400);
      }
      let currentCuratorAccess = false;
      if (schoolId) {
        const { data: currentSchool } = await admin.from("schools")
          .select("curator_access_active").eq("id", schoolId).maybeSingle();
        currentCuratorAccess = currentSchool?.curator_access_active === true;
      }
      const { data: result, error: manageError } = await admin.rpc("admin_manage_school_npsn_secure", {
        p_session_token: adminSessionToken,
        p_action: schoolAction,
        p_school_id: schoolId,
        p_npsn: body?.npsn ?? null,
        p_nama_sekolah: body?.namaSekolah ?? null,
        p_jenjang: body?.jenjang ?? "SD",
        p_kecamatan: body?.kecamatan ?? "Pacitan",
        p_kabupaten: body?.kabupaten ?? "Pacitan",
        p_nama_kepsek: body?.namaKepsek ?? null,
        p_nip_kepsek: body?.nipKepsek ?? null,
        p_supervisor_id: body?.supervisorId ?? null,
        p_is_active: body?.isActive ?? true,
        p_curator_access_active: currentCuratorAccess,
      });
      if (manageError) return response({ success: false, message: "Pengelolaan sekolah gagal diproses." }, 400);
      return response(result);
    }

    // Admin-only V1.1 mapping approval. This path is intentionally independent
    // from curator sessions and validates the authenticated staff session server-side.
    if (adminMappingActions.includes(String(action))) {
      const adminSessionToken = str(body?.adminSessionToken, 256);
      if (!adminSessionToken) return response({ success: false, message: "Sesi Admin wajib ada." }, 401);
      const { data: adminSession, error: adminSessionError } = await admin.rpc("staff_validate_monitoring_session", {
        p_session_token: adminSessionToken,
      });
      if (adminSessionError || !adminSession?.success || adminSession?.staff?.role !== "super_admin" || !adminSession?.staff?.id) {
        return response({ success: false, message: "Hanya Admin PANDU TKA dengan sesi aktif yang dapat mengelola persetujuan mapping." }, 403);
      }
      const adminStaffId = String(adminSession.staff.id);

      if (action === "admin_analyze_v1_1_mapping") {
        if (!V11_MAPPING_ASSIST_ENABLED || V11_MAPPING_ASSIST_MODE !== "limited") return response({ success: false, message: "Asisten pemetaan AI tidak tersedia pada mode ini." }, 503);
        const questionId = str(body?.questionId, 64);
        const mappingId = str(body?.mappingId, 64);
        if (!uuidPattern.test(questionId) || !uuidPattern.test(mappingId)) return response({ success: false, message: "ID soal atau mapping tidak valid." }, 400);

        const { data: question, error: questionError } = await admin.from("question_bank")
          .select("id,jenjang,mapel,elemen,sub_elemen,competency_indicator,question_text,pertanyaan,options_json,opsi_kunci_json,correct_answer,stimulus_data,stimulus_payload,stimulus_content,hint_text,explanation_text,is_active,is_official_exam")
          .eq("id", questionId).maybeSingle();
        if (questionError || !question || question.is_active !== true || question.is_official_exam !== true ||
            !["SD", "SMP"].includes(String(question.jenjang).toUpperCase()) ||
            !["Bahasa Indonesia", "Matematika"].includes(question.mapel)) {
          return response({ success: false, message: "Soal aktif dalam cakupan SD/SMP V1.1 tidak ditemukan." }, 404);
        }
        const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
          .select("id,version_label,status,jenjang,mapel,source_name,source_url")
          .eq("jenjang", String(question.jenjang).toUpperCase()).eq("mapel", question.mapel)
          .eq("status", "verified").maybeSingle();
        if (frameworkError || !framework) {
          return response({ success: false, message: "Kerangka resmi terverifikasi untuk soal ini tidak tersedia secara unik." }, 409);
        }
        const { data: rawNodes, error: nodesError } = await admin.from("tka_competency_nodes")
          .select("id,code,label,node_type,description,source_page,parent_id")
          .eq("framework_version_id", framework.id)
          .in("node_type", ["subkompetensi", "subelemen"])
          .order("sort_order", { ascending: true }).limit(100);
        if (nodesError || !rawNodes?.length) {
          return response({ success: false, message: "Daftar kompetensi resmi belum tersedia." }, 503);
        }
        const parentIds = [...new Set(rawNodes.map((node: any) => node.parent_id).filter(Boolean))];
        const { data: parents, error: parentsError } = parentIds.length
          ? await admin.from("tka_competency_nodes").select("id,code,label,node_type").in("id", parentIds)
          : { data: [], error: null };
        if (parentsError) return response({ success: false, message: "Struktur induk kompetensi gagal dimuat." }, 503);
        const parentById = new Map((parents || []).map((node: any) => [node.id, node]));
        const candidates: V11MappingCandidate[] = rawNodes.map((node: any) => ({
          id: node.id, code: node.code, label: node.label, node_type: node.node_type,
          description: node.description, source_page: node.source_page,
          parent: node.parent_id ? (parentById.get(node.parent_id) as any) || null : null,
        }));

        const { data: proposedMapping, error: proposedError } = await admin.from("tka_question_competency_mappings")
          .select("id,question_id,competency_node_id,mapping_role,mapping_status")
          .eq("id", mappingId).eq("question_id", questionId)
          .eq("mapping_role", "primary").eq("mapping_status", "proposed").maybeSingle();
        if (proposedError || !proposedMapping) return response({ success: false, message: "Mapping tidak lagi tersedia untuk dianalisis." }, 409);

        const rawStimulus = question.stimulus_data ?? question.stimulus_payload ?? question.stimulus_content ?? null;
        let stimulusForAnalysis: any = null;
        if (typeof rawStimulus === "string") {
          stimulusForAnalysis = rawStimulus.slice(0, 6000);
        } else if (rawStimulus && typeof rawStimulus === "object") {
          const s = rawStimulus as Record<string, any>;
          stimulusForAnalysis = {
            title: str(s.title, 300),
            body: str(s.body ?? s.text ?? s.teks, 6000),
            headers: Array.isArray(s.headers) ? s.headers.slice(0, 12) : undefined,
            rows: Array.isArray(s.rows) ? s.rows.slice(0, 30) : undefined,
            bars: Array.isArray(s.bars) ? s.bars.slice(0, 30) : undefined,
            imageAssetPresent: Boolean(s.url || s.gambar_url || s.image_url || s.extra_images?.length),
            imageNotVisuallyInspected: Boolean(s.url || s.gambar_url || s.image_url || s.extra_images?.length),
          };
        }
        const options = Array.isArray(question.options_json) ? question.options_json :
          Array.isArray(question.opsi_kunci_json) ? question.opsi_kunci_json : [];
        const questionForAnalysis = {
          jenjang: question.jenjang, mapel: question.mapel, elemen: question.elemen,
          sub_elemen: question.sub_elemen, competency_indicator: question.competency_indicator,
          stimulus: stimulusForAnalysis,
          question_text: str(question.question_text || question.pertanyaan, 5000),
          options: options.slice(0, 8),
          correct_answer: question.correct_answer,
          hint_text: str(question.hint_text, 1000),
          explanation_text: str(question.explanation_text, 1800),
        };
        const proposedNodeId = proposedMapping?.competency_node_id || null;
        const prompt = buildV11MappingAnalysisPrompt({
          question: questionForAnalysis,
          framework: { version_label: framework.version_label, source_name: framework.source_name, source_url: framework.source_url },
          candidates,
          proposedNodeId,
        });
        if (prompt.length > 24000) return response({ success: false, message: "Konteks soal terlalu panjang untuk analisis aman. Ringkas stimulus dan coba kembali." }, 413);
        const cloudflareAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID") || "";
        const cloudflareApiToken = Deno.env.get("CLOUDFLARE_API_TOKEN") || "";
        if (!cloudflareAccountId.trim() || !cloudflareApiToken.trim()) {
          return response({ success: false, message: "Cloudflare Workers AI belum dikonfigurasi. Mapping Assistant tidak memiliki provider cadangan." }, 503);
        }
        const rawAnalysis = await runV11CloudflareMappingAnalysis(prompt, {
          accountId: cloudflareAccountId,
          apiToken: cloudflareApiToken,
        });
        const analysis = normalizeV11MappingAnalysis(rawAnalysis, candidates, proposedNodeId);
        const proposedNode = proposedNodeId ? candidates.find((node) => node.id === proposedNodeId) || null : null;
        return response({
          success: true,
          analysis,
          proposedMapping: proposedMapping ? { id: proposedMapping.id, node: proposedNode } : null,
          framework: { version_label: framework.version_label, source_name: framework.source_name, source_url: framework.source_url },
          persisted: false,
          aiProvider: "cloudflare",
          fallbackUsed: false,
          mode: V11_MAPPING_ASSIST_MODE,
          message: "Analisis AI hanya rekomendasi untuk soal resmi aktif. Gerbang konten tetap terpisah; tidak ada soal, mapping, status, atau kunci yang diubah; keputusan tetap pada Admin.",
        });
      }

      if (action === "admin_list_school_premium_subscriptions") {
        const { data: schools, error: schoolsError } = await admin.from("schools")
          .select("id,npsn,nama_sekolah,jenjang,is_active").eq("is_active", true)
          .order("nama_sekolah", { ascending: true }).limit(1000);
        if (schoolsError) return response({ success: false, message: "Daftar sekolah gagal dimuat." }, 503);
        const ids = (schools || []).map((row: any) => row.id);
        const { data: subscriptions, error: subsError } = ids.length
          ? await admin.from("school_premium_subscriptions").select("id,school_id,status,starts_at,ends_at,activation_source,updated_at").in("school_id", ids).or("status.neq.pending,activation_source.eq.school_application").order("updated_at", { ascending: false })
          : { data: [], error: null };
        if (subsError) return response({ success: false, message: "Status langganan Premium gagal dimuat. Pastikan migrasi workflow Premium sudah diterapkan." }, 503);
        const grouped = new Map<string, any[]>();
        for (const sub of subscriptions || []) {
          const list = grouped.get(sub.school_id) || [];
          list.push(sub);
          grouped.set(sub.school_id, list);
        }
        const nowMs = Date.now();
        const latest = new Map<string, any>();
        for (const [schoolId, rows] of grouped) {
          const current = rows.find((sub: any) =>
            sub.status === "active" && !!sub.starts_at && !!sub.ends_at &&
            Date.parse(sub.starts_at) <= nowMs && Date.parse(sub.ends_at) > nowMs
          );
          latest.set(schoolId, current || rows[0] || null);
        }
        return response({ success: true, schools: (schools || []).map((row: any) => ({ ...row, premium_subscription: latest.get(row.id) || null })) });
      }

      if (action === "admin_list_school_premium_questions") {
        const { data: queued, error: queueError } = await admin.from("school_premium_questions")
          .select("id,school_id,npsn,author_name,jenjang,mapel,question_payload,ai_evaluation,ai_status,school_status,school_review_note,central_status,created_at")
          .eq("central_status", "queued").eq("school_status", "school_approved").order("created_at", { ascending: true }).limit(300);
        if (queueError) return response({ success: false, message: "Antrean soal Premium belum dapat dimuat. Pastikan migrasi workflow Premium sudah diterapkan." }, 503);
        const schoolIds = [...new Set((queued || []).map((row: any) => row.school_id))];
        const { data: schools } = schoolIds.length
          ? await admin.from("schools").select("id,nama_sekolah,npsn,jenjang,kecamatan,kabupaten").in("id", schoolIds)
          : { data: [] };
        const schoolById = new Map((schools || []).map((row: any) => [row.id, row]));
        return response({ success: true, items: (queued || []).map((row: any) => ({ ...row, school: schoolById.get(row.school_id) || null })) });
      }

      if (action === "admin_review_school_premium_question") {
        const questionId = str(body?.questionId, 64);
        const decision = str(body?.decision, 40);
        const reviewNote = str(body?.reviewNote, 2000);
        if (!uuidPattern.test(questionId) || !["approved_for_shared_curation", "rejected"].includes(decision) || reviewNote.length < 8) {
          return response({ success: false, message: "ID soal, keputusan, atau catatan Admin tidak valid." }, 400);
        }
        const { data: target, error: targetError } = await admin.from("school_premium_questions")
          .select("id,school_id,school_status,central_status").eq("id", questionId).maybeSingle();
        if (targetError || !target || target.central_status !== "queued") {
          return response({ success: false, message: "Soal tidak ditemukan atau sudah diproses Admin." }, 409);
        }
        if (target.school_status !== "school_approved" && decision === "approved_for_shared_curation") {
          return response({ success: false, message: "Soal harus disetujui sekolah pemiliknya sebelum dapat diteruskan ke kurasi bank bersama." }, 409);
        }
        const { data: updated, error: updateError } = await admin.from("school_premium_questions")
          .update({
            central_status: decision,
            central_review_staff_id: adminStaffId,
            central_review_note: reviewNote,
            central_reviewed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }).eq("id", questionId).eq("central_status", "queued")
          .select("id,school_id,school_status,central_status,central_review_note,central_reviewed_at").maybeSingle();
        if (updateError || !updated) return response({ success: false, message: "Keputusan Admin gagal disimpan; soal mungkin telah diproses." }, 409);
        const { error: eventError } = await admin.from("school_premium_question_events").insert({
          question_id: questionId, school_id: target.school_id, actor_type: "admin",
          actor_staff_id: adminStaffId, event_type: "central_review",
          previous_status: "queued", new_status: decision, note: reviewNote,
        });
        if (eventError) return response({ success: false, message: "Keputusan tersimpan, tetapi audit event gagal dicatat. Hubungi pengelola sistem." }, 500);
        return response({ success: true, question: updated, message: decision === "rejected"
          ? "Soal ditolak untuk kurasi bank bersama. Salinan privat sekolah tetap utuh."
          : "Soal diteruskan ke tahap kurasi bank bersama. Belum otomatis dipublikasikan." });
      }

      if (action === "admin_list_v1_1_content_reviews") {
        const { data: allGates, error: gatesError } = await admin.from("tka_v1_1_question_release_gate")
          .select("question_id,jenjang,mapel,review_status,review_note,reviewed_at,reviewed_by,created_at")
          .order("created_at", { ascending: true }).limit(2000);
        if (gatesError) return response({ success: false, message: "Antrean pemeriksaan konten belum dapat dimuat. Pastikan migrasi audit V1.1 sudah diterapkan." }, 503);
        // Every non-passed gate remains actionable in Review Konten, including
        // hold_visual/source/evidence/safety. Only content_pass leaves this queue.
        const actionableGates = (allGates || []).filter((row: any) => row.review_status !== "content_pass");
        const gatedIds = new Set((allGates || []).map((row: any) => row.question_id));
        const { data: mappings, error: mappingsError } = await admin.from("tka_question_competency_mappings")
          .select("question_id").eq("mapping_role", "primary").limit(1000);
        if (mappingsError) return response({ success: false, message: "Daftar soal terpetakan gagal diverifikasi." }, 503);
        const missingGateIds = (mappings || []).map((row: any) => row.question_id).filter((id: string) => !gatedIds.has(id));
        const actionableIds = actionableGates.map((row: any) => row.question_id);
        const ids = [...new Set([...actionableIds, ...missingGateIds])].slice(0, 1000);
        if (!ids.length) return response({ success: true, items: [] });
        const { data: questions, error: questionsError } = await admin.from("question_bank")
          .select("id,jenjang,mapel,elemen,sub_elemen,competency_indicator,question_text,pertanyaan,options_json,opsi_kunci_json,correct_answer,stimulus_data,stimulus_payload,stimulus_content,hint_text,explanation_text,stimulus_type,is_active,is_official_exam,school_id")
          .in("id", ids).eq("is_active", true).eq("is_official_exam", true).is("school_id", null);
        if (questionsError) return response({ success: false, message: "Isi soal gagal dimuat untuk pemeriksaan." }, 503);
        const gateById = new Map((allGates || []).map((gate: any) => [gate.question_id, gate]));
        return response({ success: true, items: (questions || []).flatMap((question: any) => {
          const gate: any = gateById.get(question.id);
          if (gate && gate.review_status === "content_pass") return [];
          const metadata = gate || { question_id: question.id, jenjang: question.jenjang, mapel: question.mapel, review_status: "missing", review_note: null };
          return [{ ...metadata, question }];
        }) });
      }

      if (action === "admin_review_v1_1_question_content") {
        const questionId = str(body?.questionId, 64);
        const decision = str(body?.decision, 40);
        const reviewNote = str(body?.reviewNote, 2000);
        const allowedDecisions = ["content_pass", "revised_pending_recheck", "hold_visual", "hold_source", "hold_evidence", "hold_safety"];
        if (!uuidPattern.test(questionId) || !allowedDecisions.includes(decision)) {
          return response({ success: false, message: "ID soal atau keputusan pemeriksaan tidak valid." }, 400);
        }
        const { data: result, error: reviewError } = await admin.rpc("admin_review_v1_1_question_content", {
          p_question_id: questionId,
          p_decision: decision,
          p_review_note: reviewNote,
          p_reviewer_staff_id: adminStaffId,
        });
        if (reviewError || !result?.success) {
          return response({ success: false, message: "Keputusan pemeriksaan gagal disimpan. Pastikan migrasi audit V1.1 sudah diterapkan dan antrean belum diproses Admin lain." }, 409);
        }
        return response({
          success: true, review: result,
          message: decision === "content_pass"
            ? "Soal lulus pemeriksaan konten. Tahap persetujuan mapping tetap diperlukan."
            : "Status pemeriksaan konten diperbarui dan keputusan tercatat dalam audit.",
        });
      }

      if (action === "admin_list_v1_1_unmapped_questions") {
        const [questionsResult, mappingsResult, gatesResult] = await Promise.all([
          admin.from("question_bank")
            .select("id,jenjang,mapel,elemen,sub_elemen,competency_indicator,question_text,pertanyaan,question_type,options_json,opsi_kunci_json,correct_answer,explanation_text,stimulus_type,stimulus_data,stimulus_payload,stimulus_content,is_active,is_official_exam")
            .eq("is_active", true).eq("is_official_exam", true).is("school_id", null)
            .in("jenjang", ["SD", "SMP"]).in("mapel", ["Bahasa Indonesia", "Matematika"])
            .order("jenjang", { ascending: true }).order("mapel", { ascending: true }).limit(500),
          admin.from("tka_question_competency_mappings")
            .select("question_id").eq("mapping_role", "primary"),
          admin.from("tka_v1_1_question_release_gate")
            .select("question_id,review_status"),
        ]);
        if (questionsResult.error || mappingsResult.error || gatesResult.error) {
          return response({ success: false, message: "Antrean soal tanpa mapping belum dapat diverifikasi." }, 503);
        }
        const mappedIds = new Set((mappingsResult.data || []).map((row: any) => row.question_id));
        const questions = (questionsResult.data || []).filter((question: any) => !mappedIds.has(question.id));
        const frameworksResult = await admin.from("tka_framework_versions")
          .select("id,jenjang,mapel,version_label,source_name,source_url")
          .eq("status", "verified").in("jenjang", ["SD", "SMP"])
          .in("mapel", ["Bahasa Indonesia", "Matematika"]);
        if (frameworksResult.error) return response({ success: false, message: "Kerangka resmi gagal diverifikasi." }, 503);
        const frameworkIds = (frameworksResult.data || []).map((row: any) => row.id);
        const nodesResult = frameworkIds.length
          ? await admin.from("tka_competency_nodes")
              .select("id,code,label,node_type,framework_version_id")
              .in("framework_version_id", frameworkIds)
              .in("node_type", ["subkompetensi", "subelemen"])
              .order("sort_order", { ascending: true }).limit(500)
          : { data: [], error: null };
        if (nodesResult.error) return response({ success: false, message: "Pilihan kompetensi resmi gagal dimuat." }, 503);
        const gateById = new Map((gatesResult.data || []).map((row: any) => [row.question_id, row.review_status]));
        const frameworkByKey = new Map((frameworksResult.data || []).map((row: any) => [row.jenjang + "|" + row.mapel, row]));
        const nodesByFramework = new Map<string, any[]>();
        for (const node of nodesResult.data || []) {
          const list = nodesByFramework.get(node.framework_version_id) || [];
          list.push(node);
          nodesByFramework.set(node.framework_version_id, list);
        }
        return response({ success: true, items: questions.map((question: any) => {
          const framework = frameworkByKey.get(String(question.jenjang).toUpperCase() + "|" + question.mapel);
          return {
            question,
            contentGateStatus: gateById.get(question.id) || "missing",
            framework: framework ? { version_label: framework.version_label, source_name: framework.source_name, source_url: framework.source_url } : null,
            options: framework ? nodesByFramework.get(framework.id) || [] : [],
          };
        }) });
      }

      if (action === "admin_create_v1_1_mapping") {
        const questionId = str(body?.questionId, 64);
        const competencyNodeId = str(body?.competencyNodeId, 64);
        const rationale = str(body?.rationale, 3000);
        const evidenceNote = str(body?.evidenceNote, 3000);
        const reviewNote = str(body?.reviewNote, 2000);
        if (!uuidPattern.test(questionId) || !uuidPattern.test(competencyNodeId)) {
          return response({ success: false, message: "Soal, kompetensi, alasan, bukti, dan catatan audit wajib diisi." }, 400);
        }
        const { data: question, error: questionError } = await admin.from("question_bank")
          .select("id,jenjang,mapel,is_active,is_official_exam,school_id")
          .eq("id", questionId).maybeSingle();
        if (questionError || !question || question.is_active !== true || question.is_official_exam !== true ||
            question.school_id !== null || !["SD", "SMP"].includes(String(question.jenjang).toUpperCase()) ||
            !["Bahasa Indonesia", "Matematika"].includes(question.mapel)) {
          return response({ success: false, message: "Soal tidak termasuk cakupan resmi aktif V1.1 SD/SMP." }, 409);
        }
        const { data: node, error: nodeError } = await admin.from("tka_competency_nodes")
          .select("id,framework_version_id,node_type").eq("id", competencyNodeId).maybeSingle();
        if (nodeError || !node || !["subkompetensi", "subelemen"].includes(node.node_type)) {
          return response({ success: false, message: "Pilih subkompetensi/subelemen dari kerangka resmi." }, 409);
        }
        const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
          .select("id,status,jenjang,mapel,version_label,source_name,source_url")
          .eq("id", node.framework_version_id).eq("status", "verified").maybeSingle();
        if (frameworkError || !framework || framework.status !== "verified" ||
            framework.jenjang !== String(question.jenjang).toUpperCase() ||
            framework.mapel !== question.mapel) {
          return response({ success: false, message: "Kompetensi harus berasal dari kerangka resmi terverifikasi yang cocok." }, 409);
        }
        const { data: existing, error: existingError } = await admin.from("tka_question_competency_mappings")
          .select("id").eq("question_id", questionId).eq("mapping_role", "primary").limit(1);
        if (existingError) return response({ success: false, message: "Status mapping soal gagal diverifikasi." }, 503);
        if (existing?.length) return response({ success: false, message: "Soal sudah memiliki mapping utama. Muat ulang antrean." }, 409);
        const { data: inserted, error: insertError } = await admin.from("tka_question_competency_mappings")
          .insert({
            question_id: questionId, competency_node_id: competencyNodeId, mapping_role: "primary",
            mapping_status: "proposed", confidence: null, rationale, evidence_note: evidenceNote,
            reviewer_ref: "admin:" + adminStaffId, review_note: reviewNote,
          })
          .select("id,question_id,competency_node_id,mapping_status,confidence,rationale,evidence_note,review_note,updated_at")
          .single();
        if (insertError || !inserted) {
          return response({ success: false, message: "Usulan mapping gagal dibuat. Periksa kembali antrean; soal mungkin telah dipetakan." }, 409);
        }
        return response({ success: true, mapping: inserted, framework: {
          version_label: framework.version_label, source_name: framework.source_name, source_url: framework.source_url,
        }, message: "Usulan mapping dibuat dengan status menunggu. Belum disetujui dan belum dapat dipakai untuk diagnosis." });
      }

      if (action === "admin_list_v1_1_mapping_approvals") {
        const { data: mappings, error: mappingsError } = await admin.from("tka_question_competency_mappings")
          .select("id,question_id,competency_node_id,mapping_role,mapping_status,confidence,rationale,evidence_note,review_note,updated_at")
          .eq("mapping_role", "primary").in("mapping_status", ["proposed", "approved", "rejected", "withdrawn"])
          .order("created_at", { ascending: true }).limit(2000);
        if (mappingsError) return response({ success: false, message: "Antrean mapping belum dapat dimuat." }, 503);
        const questionIds = [...new Set((mappings || []).map((m: any) => m.question_id))];
        const nodeIds = [...new Set((mappings || []).map((m: any) => m.competency_node_id))];
        if (!questionIds.length || !nodeIds.length) return response({ success: true, items: [] });

        const [questionsResult, nodesResult, gatesResult] = await Promise.all([
          admin.from("question_bank")
            .select("id,jenjang,mapel,elemen,sub_elemen,competency_indicator,question_text,pertanyaan,question_type,options_json,opsi_kunci_json,correct_answer,explanation_text,stimulus_type,stimulus_data,stimulus_payload,stimulus_content,is_active,is_official_exam")
            .in("id", questionIds).eq("is_active", true).eq("is_official_exam", true).in("jenjang", ["SD", "SMP"])
            .in("mapel", ["Bahasa Indonesia", "Matematika"]),
          admin.from("tka_competency_nodes")
            .select("id,code,label,node_type,framework_version_id")
            .in("id", nodeIds),
          admin.from("tka_v1_1_question_release_gate")
            .select("question_id,review_status")
            .in("question_id", questionIds),
        ]);
        if (questionsResult.error || nodesResult.error || gatesResult.error) {
          return response({ success: false, message: "Detail soal atau status gerbang belum dapat diverifikasi." }, 503);
        }
        const questions = questionsResult.data || [];
        const nodes = nodesResult.data || [];
        const gates = gatesResult.data || [];
        const frameworkIds = [...new Set(nodes.map((n: any) => n.framework_version_id))];
        const { data: frameworks, error: frameworkError } = frameworkIds.length
          ? await admin.from("tka_framework_versions").select("id,version_label,status,jenjang,mapel,source_name,source_url").in("id", frameworkIds).eq("status", "verified")
          : { data: [], error: null };
        if (frameworkError) return response({ success: false, message: "Status kerangka resmi gagal diverifikasi." }, 503);

        const questionById = new Map(questions.map((q: any) => [q.id, q]));
        const nodeById = new Map(nodes.map((n: any) => [n.id, n]));
        const gateStatusByQuestionId = new Map(gates.map((g: any) => [g.question_id, g.review_status]));
        const frameworkById = new Map((frameworks || []).map((f: any) => [f.id, f]));
        const items = (mappings || []).flatMap((mapping: any) => {
          const question: any = questionById.get(mapping.question_id);
          const node: any = nodeById.get(mapping.competency_node_id);
          const framework: any = node ? frameworkById.get(node.framework_version_id) : null;
          if (!question || !node || !framework ||
              framework.jenjang !== String(question.jenjang).toUpperCase() || framework.mapel !== question.mapel) return [];
          return [{
            ...mapping,
            question,
            contentGateStatus: gateStatusByQuestionId.get(mapping.question_id) || "missing",
            competency: node,
            framework: { version_label: framework.version_label, source_name: framework.source_name, source_url: framework.source_url },
          }];
        });
        return response({ success: true, items });
      }

      if (action === "admin_list_v1_1_mapping_competency_options") {
        const mappingId = str(body?.mappingId, 64);
        if (!uuidPattern.test(mappingId)) return response({ success: false, message: "ID mapping tidak valid." }, 400);
        const { data: mapping, error: mappingError } = await admin.from("tka_question_competency_mappings")
          .select("id,question_id,mapping_role,mapping_status")
          .eq("id", mappingId).maybeSingle();
        if (mappingError || !mapping || mapping.mapping_role !== "primary" ||
            !["proposed", "approved", "rejected"].includes(mapping.mapping_status)) {
          return response({ success: false, message: "Mapping tidak lagi tersedia untuk diedit." }, 409);
        }
        const { data: question, error: questionError } = await admin.from("question_bank")
          .select("id,jenjang,mapel,is_active,is_official_exam").eq("id", mapping.question_id).maybeSingle();
        if (questionError || !question || question.is_active !== true || question.is_official_exam !== true ||
            !["SD", "SMP"].includes(String(question.jenjang).toUpperCase()) ||
            !["Bahasa Indonesia", "Matematika"].includes(question.mapel)) {
          return response({ success: false, message: "Soal tidak termasuk cakupan aktif V1.1 SD/SMP." }, 409);
        }
        const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
          .select("id,version_label,status,jenjang,mapel")
          .eq("status", "verified")
          .eq("jenjang", String(question.jenjang).toUpperCase())
          .eq("mapel", question.mapel).maybeSingle();
        if (frameworkError || !framework) {
          return response({ success: false, message: "Kerangka resmi terverifikasi tidak tersedia secara unik." }, 409);
        }
        const { data: options, error: optionsError } = await admin.from("tka_competency_nodes")
          .select("id,code,label,node_type")
          .eq("framework_version_id", framework.id)
          .in("node_type", ["subkompetensi", "subelemen"])
          .order("sort_order", { ascending: true }).limit(250);
        if (optionsError || !options?.length) {
          return response({ success: false, message: "Daftar kompetensi resmi belum tersedia." }, 503);
        }
        return response({ success: true, framework: framework.version_label, options });
      }

      if (action === "admin_edit_v1_1_mapping") {
        const mappingId = str(body?.mappingId, 64);
        const competencyNodeId = str(body?.competencyNodeId, 64);
        const rationale = str(body?.rationale, 3000);
        const evidenceNote = str(body?.evidenceNote, 3000);
        const reviewNote = str(body?.reviewNote, 2000);
        const expectedUpdatedAt = str(body?.expectedUpdatedAt, 80);
        if (!uuidPattern.test(mappingId) || !uuidPattern.test(competencyNodeId) || !expectedUpdatedAt) {
          return response({ success: false, message: "Kompetensi, alasan, bukti, dan catatan audit wajib diisi dengan benar." }, 400);
        }
        const { data: mapping, error: mappingError } = await admin.from("tka_question_competency_mappings")
          .select("id,question_id,competency_node_id,mapping_role,mapping_status,rationale,evidence_note,updated_at")
          .eq("id", mappingId).maybeSingle();
        if (mappingError || !mapping || mapping.mapping_role !== "primary" ||
            !["proposed", "approved", "rejected"].includes(mapping.mapping_status)) {
          return response({ success: false, message: "Hanya mapping utama berstatus usulan, disetujui, atau ditolak yang dapat direvisi." }, 409);
        }
        if (mapping.updated_at !== expectedUpdatedAt) {
          return response({ success: false, message: "Mapping telah berubah sejak dibuka. Muat ulang antrean sebelum mengedit." }, 409);
        }
        if (mapping.competency_node_id === competencyNodeId &&
            mapping.rationale === rationale && mapping.evidence_note === evidenceNote) {
          return response({ success: false, message: "Tidak ada perubahan pada kompetensi, alasan, atau bukti mapping." }, 400);
        }
        const { data: question, error: questionError } = await admin.from("question_bank")
          .select("id,jenjang,mapel,is_active,is_official_exam").eq("id", mapping.question_id).maybeSingle();
        if (questionError || !question || question.is_active !== true || question.is_official_exam !== true ||
            !["SD", "SMP"].includes(String(question.jenjang).toUpperCase()) ||
            !["Bahasa Indonesia", "Matematika"].includes(question.mapel)) {
          return response({ success: false, message: "Soal tidak termasuk cakupan aktif V1.1 SD/SMP." }, 409);
        }
        const { data: node, error: nodeError } = await admin.from("tka_competency_nodes")
          .select("id,framework_version_id,node_type")
          .eq("id", competencyNodeId).maybeSingle();
        if (nodeError || !node || !["subkompetensi", "subelemen"].includes(node.node_type)) {
          return response({ success: false, message: "Node kompetensi tujuan tidak valid." }, 409);
        }
        const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
          .select("id,status,jenjang,mapel").eq("id", node.framework_version_id)
          .eq("status", "verified").maybeSingle();
        if (frameworkError || !framework ||
            framework.jenjang !== String(question.jenjang).toUpperCase() || framework.mapel !== question.mapel) {
          return response({ success: false, message: "Kompetensi harus berasal dari kerangka resmi terverifikasi yang sesuai jenjang dan mata pelajaran." }, 409);
        }
        const { data: updated, error: updateError } = await admin.from("tka_question_competency_mappings")
          .update({
            competency_node_id: competencyNodeId,
            rationale,
            evidence_note: evidenceNote,
            mapping_status: "proposed",
            reviewer_ref: "admin:" + adminStaffId,
            review_note: reviewNote || "Mapping direvisi Admin; keputusan sebelumnya dicabut dan menunggu persetujuan ulang.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", mappingId).eq("mapping_role", "primary").in("mapping_status", ["proposed", "approved", "rejected"])
          .eq("updated_at", expectedUpdatedAt)
          .select("id,competency_node_id,mapping_status,rationale,evidence_note,reviewer_ref,review_note,updated_at")
          .maybeSingle();
        if (updateError || !updated) {
          return response({ success: false, message: "Perubahan tidak tersimpan. Mapping mungkin sudah diproses atau kompetensi tersebut sudah dipetakan untuk soal ini." }, 409);
        }
        return response({ success: true, mapping: updated, message: "Usulan mapping diperbarui dan perubahan tercatat dalam audit." });
      }

      if (action === "admin_withdraw_v1_1_mapping") {
        const mappingId = str(body?.mappingId, 64);
        const reviewNote = str(body?.reviewNote, 2000);
        const expectedUpdatedAt = str(body?.expectedUpdatedAt, 80);
        if (!uuidPattern.test(mappingId) || reviewNote.length < 12 || !expectedUpdatedAt) {
          return response({ success: false, message: "ID mapping dan alasan pembatalan (minimal 12 karakter) wajib diisi." }, 400);
        }
        const { data: mapping, error: mappingError } = await admin.from("tka_question_competency_mappings")
          .select("id,mapping_role,mapping_status,updated_at")
          .eq("id", mappingId).maybeSingle();
        if (mappingError || !mapping || mapping.mapping_role !== "primary" || mapping.mapping_status !== "proposed") {
          return response({ success: false, message: "Hanya usulan mapping yang belum diproses yang dapat dibatalkan." }, 409);
        }
        if (mapping.updated_at !== expectedUpdatedAt) {
          return response({ success: false, message: "Mapping telah berubah sejak antrean dimuat. Muat ulang sebelum membatalkan." }, 409);
        }
        const { data: updated, error: updateError } = await admin.from("tka_question_competency_mappings")
          .update({
            mapping_status: "withdrawn",
            reviewer_ref: "admin:" + adminStaffId,
            review_note: reviewNote,
            updated_at: new Date().toISOString(),
          })
          .eq("id", mappingId).eq("mapping_role", "primary").eq("mapping_status", "proposed")
          .eq("updated_at", expectedUpdatedAt)
          .select("id,mapping_status,reviewer_ref,review_note,updated_at").maybeSingle();
        if (updateError || !updated) {
          return response({ success: false, message: "Usulan tidak dapat dibatalkan; statusnya mungkin telah berubah." }, 409);
        }
        return response({ success: true, mapping: updated, message: "Usulan dibatalkan. Data dan riwayat mapping tetap tersimpan." });
      }

      if (action === "admin_bulk_review_v1_1_mapping") {
        const rawIds = Array.isArray(body?.mappingIds) ? body.mappingIds : [];
        const mappingIds: string[] = Array.from(new Set<string>(rawIds.map((id: unknown): string => str(id, 64))));
        const decision = str(body?.decision, 20);
        if (!mappingIds.length || mappingIds.length > 25 || mappingIds.some((id: string) => !uuidPattern.test(id)) || decision !== "approved") {
          return response({ success: false, message: "Pilih 1–25 ID mapping valid untuk persetujuan masal." }, 400);
        }
        const results: Array<{ mappingId: string; success: boolean; message: string; mapping?: any }> = [];
        for (let offset = 0; offset < mappingIds.length; offset += 5) {
          const chunk = mappingIds.slice(offset, offset + 5);
          const chunkResults = await Promise.all(chunk.map(async (mappingId: string) => {
            try {
              const { data: mapping, error: mappingError } = await admin.from("tka_question_competency_mappings")
                .select("id,question_id,competency_node_id,mapping_role,mapping_status").eq("id", mappingId).maybeSingle();
              if (mappingError || !mapping || mapping.mapping_role !== "primary" || mapping.mapping_status !== "proposed")
                return { mappingId, success: false, message: "Mapping tidak lagi berstatus usulan." };
              const { data: question, error: questionError } = await admin.from("question_bank")
                .select("id,jenjang,mapel,is_active,is_official_exam").eq("id", mapping.question_id).maybeSingle();
              if (questionError || !question || question.is_active !== true || question.is_official_exam !== true ||
                  !["SD", "SMP"].includes(String(question.jenjang).toUpperCase()) ||
                  !["Bahasa Indonesia", "Matematika"].includes(question.mapel))
                return { mappingId, success: false, message: "Soal di luar cakupan aktif SD/SMP." };
              const { data: gate, error: gateError } = await admin.from("tka_v1_1_question_release_gate")
                .select("review_status").eq("question_id", mapping.question_id).maybeSingle();
              if (gateError || gate?.review_status !== "content_pass") return { mappingId, success: false, message: "Gate konten belum lulus." };
              const { data: node, error: nodeError } = await admin.from("tka_competency_nodes")
                .select("id,framework_version_id,node_type").eq("id", mapping.competency_node_id).maybeSingle();
              if (nodeError || !node || !["subkompetensi", "subelemen"].includes(node.node_type))
                return { mappingId, success: false, message: "Mapping belum menunjuk subkompetensi/subelemen." };
              const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
                .select("id,status,jenjang,mapel").eq("id", node.framework_version_id).eq("status", "verified").maybeSingle();
              if (frameworkError || !framework || framework.jenjang !== String(question.jenjang).toUpperCase() || framework.mapel !== question.mapel)
                return { mappingId, success: false, message: "Kerangka resmi belum terverifikasi atau tidak cocok." };
              const auditNote = "Disetujui Admin PANDU TKA melalui persetujuan masal setelah pemeriksaan kelayakan.";
              const { data: updated, error: updateError } = await admin.from("tka_question_competency_mappings")
                .update({ mapping_status: "approved", reviewer_ref: "admin:" + adminStaffId, review_note: auditNote, updated_at: new Date().toISOString() })
                .eq("id", mappingId).eq("mapping_role", "primary").eq("mapping_status", "proposed")
                .select("id,mapping_status,reviewer_ref,review_note,updated_at").maybeSingle();
              if (updateError || !updated) return { mappingId, success: false, message: "Gagal menyimpan keputusan; status mungkin berubah." };
              return { mappingId, success: true, message: "Disetujui.", mapping: updated };
            } catch {
              return { mappingId, success: false, message: "Terjadi kesalahan saat memeriksa mapping." };
            }
          }));
          results.push(...chunkResults);
        }
        const successCount = results.filter((result) => result.success).length;
        return response({ success: true, results, successCount, failedCount: results.length - successCount,
          message: `${successCount} mapping disetujui; ${results.length - successCount} gagal.` });
      }

      if (action === "admin_review_v1_1_mapping") {
        const mappingId = str(body?.mappingId, 64);
        const decision = str(body?.decision, 20);
        const reviewNote = str(body?.reviewNote, 2000);
        if (!uuidPattern.test(mappingId) || !["approved", "rejected"].includes(decision)) {
          return response({ success: false, message: "ID mapping atau keputusan Admin tidak valid." }, 400);
        }
        const { data: mapping, error: mappingError } = await admin.from("tka_question_competency_mappings")
          .select("id,question_id,competency_node_id,mapping_role,mapping_status")
          .eq("id", mappingId).maybeSingle();
        if (mappingError || !mapping || mapping.mapping_role !== "primary" || mapping.mapping_status !== "proposed") {
          return response({ success: false, message: "Mapping sudah diproses atau tidak tersedia untuk persetujuan." }, 409);
        }
        if (decision === "approved") {
        const { data: question, error: questionError } = await admin.from("question_bank")
          .select("id,jenjang,mapel,is_active,is_official_exam").eq("id", mapping.question_id).maybeSingle();
        if (questionError || !question || question.is_active !== true || question.is_official_exam !== true ||
            !["SD", "SMP"].includes(String(question.jenjang).toUpperCase()) ||
            !["Bahasa Indonesia", "Matematika"].includes(question.mapel)) {
          return response({ success: false, message: "Soal tidak termasuk cakupan aktif V1.1 SD/SMP." }, 409);
        }
        const { data: gate, error: gateError } = await admin.from("tka_v1_1_question_release_gate")
          .select("review_status").eq("question_id", mapping.question_id).maybeSingle();
        if (gateError || gate?.review_status !== "content_pass") {
          return response({ success: false, message: "Soal belum lulus gerbang kualitas konten." }, 409);
        }
        const { data: node, error: nodeError } = await admin.from("tka_competency_nodes")
          .select("id,framework_version_id,node_type").eq("id", mapping.competency_node_id).maybeSingle();
        if (nodeError || !node || !["subkompetensi", "subelemen"].includes(node.node_type)) {
          return response({ success: false, message: "Node kompetensi mapping tidak valid." }, 409);
        }
        const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
          .select("id,status,jenjang,mapel").eq("id", node.framework_version_id).eq("status", "verified").maybeSingle();
        if (frameworkError || !framework || framework.jenjang !== String(question.jenjang).toUpperCase() || framework.mapel !== question.mapel) {
          return response({ success: false, message: "Kerangka resmi belum terverifikasi atau tidak cocok dengan soal." }, 409);
        }
        }
        const auditNote = reviewNote || (decision === "approved"
          ? "Disetujui Admin PANDU TKA setelah pemeriksaan mapping dan kesesuaian kerangka resmi."
          : "Ditolak Admin PANDU TKA setelah pemeriksaan mapping.");
        const { data: updated, error: updateError } = await admin.from("tka_question_competency_mappings")
          .update({
            mapping_status: decision,
            reviewer_ref: "admin:" + adminStaffId,
            review_note: auditNote,
            updated_at: new Date().toISOString(),
          })
          .eq("id", mappingId).eq("mapping_status", "proposed")
          .select("id,mapping_status,reviewer_ref,review_note,updated_at").maybeSingle();
        if (updateError || !updated) return response({ success: false, message: "Keputusan tidak tersimpan; mapping mungkin sudah diproses admin lain." }, 409);
        return response({
          success: true, mapping: updated,
          message: decision === "approved"
            ? "Mapping disetujui Admin dan tercatat dalam riwayat audit."
            : "Mapping ditolak Admin dan tercatat dalam riwayat audit.",
        });
      }
    }

    const { data: workspace, error: authError } = await admin.rpc("curator_get_workspace", { p_session_token: token });
    if (authError || !workspace?.success || !workspace?.school?.npsn) return response({ success: false, message: "Sesi kurator tidak valid atau akses sekolah dinonaktifkan." }, 401);
    const school = workspace.school;
    const v11Actions = ["list_drafts_v1_1", "save_draft_v1_1", "review_draft_v1_1", "draft_v1_1"];
    if (v11Actions.includes(String(action)) && !isV11SupportedJenjang(school.jenjang)) {
      return response({ success: false, message: "V1.1 saat ini hanya melayani SD dan SMP; SMA/SMK ditahan." }, 409);
    }

    // Resolve the authenticated curator session without ever storing the raw token.
    const tokenDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const tokenHash = Array.from(new Uint8Array(tokenDigest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data: actorSession, error: actorSessionError } = await admin
      .from("curator_auth_sessions").select("id,school_id")
      .eq("token_hash", tokenHash).eq("school_id", school.id)
      .is("revoked_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (actorSessionError || !actorSession) {
      return response({ success: false, message: "Sesi kurator tidak dapat diverifikasi untuk tindakan ini." }, 401);
    }

    const premiumSchoolActions = ["premium_list_school_questions", "premium_submit_school_question", "premium_review_school_question"];
    if (premiumSchoolActions.includes(String(action))) {
      const nowIso = new Date().toISOString();
      const { data: activeSchool, error: activeSchoolError } = await admin.from("schools")
        .select("id").eq("id", school.id).eq("is_active", true).maybeSingle();
      const { data: entitlement, error: entitlementError } = await admin.from("school_premium_subscriptions")
        .select("id,status,starts_at,ends_at").eq("school_id", school.id).eq("status", "active")
        .not("starts_at", "is", null).lte("starts_at", nowIso)
        .not("ends_at", "is", null).gt("ends_at", nowIso)
        .order("starts_at", { ascending: false }).limit(1).maybeSingle();
      if (activeSchoolError || !activeSchool || entitlementError || !entitlement) {
        return response({ success: false, code: "PREMIUM_REQUIRED", message: "Fitur ini memerlukan sekolah aktif dan masa Premium yang masih berlaku." }, 403);
      }

      if (action === "premium_list_school_questions") {
        const { data: rows, error: rowsError } = await admin.from("school_premium_questions")
          .select("id,author_name,jenjang,mapel,question_payload,ai_evaluation,ai_status,school_status,school_review_note,central_status,central_review_note,created_at,school_reviewed_at,central_reviewed_at")
          .eq("school_id", school.id).order("created_at", { ascending: false }).limit(100);
        if (rowsError) return response({ success: false, message: "Bank privat Premium belum dapat dimuat." }, 503);
        return response({ success: true, items: rows || [] });
      }

      if (action === "premium_review_school_question") {
        return response({ success: false, message: "Persetujuan soal hanya dapat dilakukan melalui sesi akun Kepala Sekolah pada halaman KS." }, 403);
        const questionId = str(body?.questionId, 64);
        const decision = str(body?.decision, 40);
        const reviewNote = str(body?.reviewNote, 2000);
        if (!uuidPattern.test(questionId) || !["school_approved", "school_rejected"].includes(decision) || reviewNote.length < 8) {
          return response({ success: false, message: "ID soal, keputusan, atau catatan sekolah tidak valid." }, 400);
        }
        const { data: target, error: targetError } = await admin.from("school_premium_questions")
          .select("id,school_id,school_status").eq("id", questionId).eq("school_id", school.id).maybeSingle();
        if (targetError || !target || target.school_status !== "pending_school_review") {
          return response({ success: false, message: "Soal bukan milik sekolah ini atau sudah ditinjau." }, 409);
        }
        const { data: updated, error: updateError } = await admin.from("school_premium_questions")
          .update({
            school_status: decision, school_review_session_id: actorSession.id,
            school_review_note: reviewNote, school_reviewed_at: nowIso, updated_at: nowIso,
          }).eq("id", questionId).eq("school_id", school.id).eq("school_status", "pending_school_review")
          .select("id,school_status,school_review_note,school_reviewed_at,central_status").maybeSingle();
        if (updateError || !updated) return response({ success: false, message: "Keputusan sekolah gagal disimpan." }, 409);
        const { error: eventError } = await admin.from("school_premium_question_events").insert({
          question_id: questionId, school_id: school.id, actor_type: "school",
          actor_session_id: actorSession.id, event_type: "school_review",
          previous_status: "pending_school_review", new_status: decision, note: reviewNote,
        });
        if (eventError) return response({ success: false, message: "Keputusan tersimpan, tetapi audit event gagal dicatat." }, 500);
        return response({ success: true, question: updated, message: decision === "school_approved"
          ? "Soal disetujui untuk bank privat sekolah ini. Soal tetap masuk antrean Admin pusat."
          : "Soal ditolak untuk penggunaan sekolah. Salinan dan riwayat tetap tersimpan." });
      }
    }

    // Database-only V1.1 actions are intentionally handled before checking Gemini configuration.
    if (action === "list_drafts_v1_1") {
      const { data: aiDrafts, error: listError } = await admin.from("tka_ai_question_drafts")
        .select("id,jenjang,mapel,target_mastery_level,question_type,question_payload,generator_metadata,status,review_note,created_at,updated_at,reviewed_at,framework_version_id,competency_node_id,cognitive_level_node_id")
        .eq("school_id", school.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (listError) return response({ success: false, message: "Daftar draf AI V1.1 belum dapat dimuat. Pastikan migrasi V1.1 telah diterapkan pada lingkungan uji." }, 503);
      const draftIds = (aiDrafts || []).map((draft: any) => draft.id);
      let events: any[] = [];
      if (draftIds.length) {
        const { data: auditEvents, error: eventsError } = await admin.from("tka_ai_question_draft_events")
          .select("id,draft_id,event_type,previous_status,new_status,note,created_at")
          .eq("school_id", school.id).in("draft_id", draftIds)
          .order("created_at", { ascending: true });
        if (eventsError) return response({ success: false, message: "Riwayat audit draf AI V1.1 gagal dimuat." }, 503);
        events = auditEvents || [];
      }
      return response({ success: true, drafts: aiDrafts || [], events });
    }

    if (action === "save_draft_v1_1") {
      const jenjang = str(school.jenjang, 40).toUpperCase();
      if (!["SD", "SMP"].includes(jenjang)) {
        return response({ success: false, message: "V1.1 saat ini hanya melayani SD dan SMP; SMA/SMK ditahan." }, 409);
      }
      const frameworkVersionId = str(body?.frameworkVersionId, 64);
      const competencyNodeId = str(body?.competencyNodeId, 64);
      const cognitiveLevelNodeId = str(body?.cognitiveLevelNodeId, 64);
      if (!uuidPattern.test(frameworkVersionId) || !uuidPattern.test(competencyNodeId) ||
          (cognitiveLevelNodeId && !uuidPattern.test(cognitiveLevelNodeId))) {
        return response({ success: false, message: "Provenance kerangka atau kompetensi tidak valid." }, 400);
      }
      const { data: framework, error: frameworkError } = await admin.from("tka_framework_versions")
        .select("id,jenjang,mapel,version_label,status")
        .eq("id", frameworkVersionId).eq("jenjang", jenjang)
        .eq("status", "verified").maybeSingle();
      if (frameworkError || !framework) {
        return response({ success: false, message: "Kerangka belum diverifikasi atau tidak sesuai sekolah. Draf tidak disimpan." }, 409);
      }
      const { data: competency, error: competencyError } = await admin.from("tka_competency_nodes")
        .select("id,code,label,node_type,framework_version_id")
        .eq("id", competencyNodeId).eq("framework_version_id", framework.id)
        .in("node_type", ["subkompetensi", "subelemen"]).maybeSingle();
      if (competencyError || !competency) {
        return response({ success: false, message: "Node kompetensi tidak termasuk dalam kerangka terverifikasi." }, 400);
      }
      let cognitiveLevel = null;
      if (cognitiveLevelNodeId) {
        const { data } = await admin.from("tka_competency_nodes").select("id,code,label,node_type")
          .eq("id", cognitiveLevelNodeId).eq("framework_version_id", framework.id)
          .eq("node_type", "level_kognitif").maybeSingle();
        if (!data) return response({ success: false, message: "Node level kognitif tidak valid." }, 400);
        cognitiveLevel = data;
      }
      const q = questionInput({
        ...body?.draft, mapel: framework.mapel, targetLevel: body?.targetLevel,
        competencyIndicator: competency.label,
      }, jenjang);
      const { data: savedDraft, error: persistError } = await admin.from("tka_ai_question_drafts").insert({
        school_id: school.id,
        created_by_session_id: actorSession.id,
        framework_version_id: framework.id,
        competency_node_id: competency.id,
        cognitive_level_node_id: cognitiveLevel?.id || null,
        jenjang, mapel: framework.mapel,
        target_mastery_level: q.targetLevel,
        question_type: q.questionType,
        question_payload: q,
        evaluation_payload: null,
        generator_metadata: {
          pipeline: "pandu_tka_v1_1",
          framework_version: framework.version_label,
          competency_code: competency.code,
          cognitive_level_code: cognitiveLevel?.code || null,
          saved_at_server: new Date().toISOString(),
          review_required: true,
        },
        status: "generated_unreviewed",
      }).select("id,status,created_at").single();
      if (persistError || !savedDraft) {
        return response({ success: false, message: "Draf gagal disimpan ke ruang kurasi V1.1." }, 400);
      }
      return response({
        success: true, draft: savedDraft,
        message: "Draf tersimpan di ruang kurasi V1.1. Belum disetujui dan tidak masuk bank latihan maupun bank ujian.",
      });
    }

    if (action === "review_draft_v1_1") {
      const draftId = str(body?.draftId, 64);
      const nextStatus = str(body?.status, 40);
      const reviewNote = str(body?.reviewNote, 2000);
      if (!uuidPattern.test(draftId) || !["in_review", "revision_requested", "approved", "rejected"].includes(nextStatus) || reviewNote.length < 8) {
        return response({ success: false, message: "ID draf, status review, atau catatan reviewer tidak valid." }, 400);
      }
      const { data: reviewed, error: reviewError } = await admin.from("tka_ai_question_drafts")
        .update({ status: nextStatus, reviewer_session_id: actorSession.id, review_note: reviewNote })
        .eq("id", draftId).eq("school_id", school.id)
        .select("id,status,review_note,reviewed_at").maybeSingle();
      if (reviewError || !reviewed) {
        return response({ success: false, message: "Review ditolak. Pastikan draf milik sekolah ini dan transisi status diizinkan." }, 409);
      }
      return response({
        success: true, draft: reviewed,
        message: nextStatus === "approved"
          ? "Draf disetujui kurator, tetapi tetap berada di ruang draf V1.1 dan belum masuk bank soal."
          : "Status review draf V1.1 berhasil diperbarui dan tercatat pada audit trail.",
      });
    }

    if (action === "draft_v1_1" && !V11_GENERATOR_ENABLED) {
      return response({ success: false, message: "Generator soal V1.1 sedang ditunda sesuai keputusan proyek; tidak ada permintaan AI yang dijalankan." }, 409);
    }

    const keys = geminiKeys();
    if (!keys.length && ["draft", "draft_v1_1", "evaluate", "save", "premium_submit_school_question"].includes(action)) {
      return response({ success: false, message: "Kunci Gemini belum dikonfigurasi." }, 503);
    }

    if (action === "draft_v1_1") {
      const jenjang = str(school.jenjang, 40).toUpperCase();
      const mapel = str(body?.mapel, 80);
      const frameworkVersionId = str(body?.frameworkVersionId, 64);
      const competencyNodeId = str(body?.competencyNodeId, 64);
      const cognitiveLevelNodeId = str(body?.cognitiveLevelNodeId, 64);
      const targetLevel = str(body?.targetLevel, 40);
      const questionType = str(body?.questionType, 40) || "pg_tunggal";
      if (!["SD", "SMP"].includes(jenjang)) {
        return response({ success: false, message: "V1.1 saat ini hanya melayani SD dan SMP; SMA/SMK ditahan." }, 409);
      }
      if (!mapel || !uuidPattern.test(frameworkVersionId) || !uuidPattern.test(competencyNodeId) ||
          !masteryLevels.includes(targetLevel) || !questionTypes.includes(questionType) ||
          (cognitiveLevelNodeId && !uuidPattern.test(cognitiveLevelNodeId))) {
        return response({ success: false, message: "Parameter kerangka, kompetensi, target level, atau bentuk soal tidak valid." }, 400);
      }
      const { data: framework, error: frameworkError } = await admin
        .from("tka_framework_versions")
        .select("id,jenjang,mapel,version_label,source_name,source_url,status")
        .eq("id", frameworkVersionId).eq("jenjang", jenjang).eq("mapel", mapel)
        .eq("status", "verified").maybeSingle();
      if (frameworkError || !framework) {
        return response({ success: false, message: "Kerangka resmi belum diverifikasi atau tidak cocok dengan jenjang dan mata uji sekolah. Draf belum dibuat." }, 409);
      }
      const { data: competency, error: competencyError } = await admin
        .from("tka_competency_nodes")
        .select("id,code,label,description,node_type,parent_id,framework_version_id")
        .eq("id", competencyNodeId).eq("framework_version_id", framework.id).maybeSingle();
      if (competencyError || !competency || !["subkompetensi", "subelemen"].includes(competency.node_type)) {
        return response({ success: false, message: "Kompetensi sasaran tidak valid dalam versi kerangka yang dipilih." }, 400);
      }
      let parent = null;
      if (competency.parent_id) {
        const { data: parentNode } = await admin.from("tka_competency_nodes")
          .select("id,code,label,node_type").eq("id", competency.parent_id)
          .eq("framework_version_id", framework.id).maybeSingle();
        parent = parentNode || null;
      }
      let cognitiveLevel = null;
      if (cognitiveLevelNodeId) {
        const { data: cognitiveNode } = await admin.from("tka_competency_nodes")
          .select("id,code,label,node_type").eq("id", cognitiveLevelNodeId)
          .eq("framework_version_id", framework.id).eq("node_type", "level_kognitif").maybeSingle();
        if (!cognitiveNode) return response({ success: false, message: "Level kognitif resmi tidak ditemukan pada kerangka tersebut." }, 400);
        cognitiveLevel = cognitiveNode;
      }
      const budget = readV11GeneratorBudgetConfig((name) => Deno.env.get(name) ?? undefined);
      if (!budget) {
        return response({ success: false, message: "Batas penggunaan generator V1.1 belum dikonfigurasi lengkap. Permintaan AI ditolak." }, 503);
      }
      const prompt = frameworkDraftPrompt({
        jenjang, mapel, framework: {
          version: framework.version_label, source: framework.source_name, sourceUrl: framework.source_url,
        },
        parentCompetency: parent ? { code: parent.code, label: parent.label } : null,
        targetCompetency: { code: competency.code, label: competency.label, description: competency.description },
        officialCognitiveLevel: cognitiveLevel ? { code: cognitiveLevel.code, label: cognitiveLevel.label } : null,
        masteryTargetLevel: targetLevel, questionType,
      });
      if (prompt.length > budget.maxPromptChars) {
        return response({ success: false, message: "Konteks soal terlalu panjang untuk batas generator. Ringkas stimulus lalu coba kembali." }, 413);
      }
      const generated = await generate(prompt, keys, budget.maxOutputTokens);
      const validated = questionInput({
        ...generated, mapel, elemen: parent?.label || competency.label, targetLevel,
        questionType, competencyIndicator: competency.label,
      }, jenjang);
      return response({
        success: true, draft: validated,
        provenance: {
          frameworkVersionId: framework.id, frameworkVersion: framework.version_label,
          competencyNodeId: competency.id, competencyCode: competency.code,
          cognitiveLevelCode: cognitiveLevel?.code || null,
          status: "generated_unreviewed",
        },
        message: "Draf dibuat dan lolos validasi struktur. Draf belum dievaluasi, belum disimpan ke bank soal, dan belum dapat digunakan untuk ujian.",
      });
    }

    if (action === "draft") {
      const q = body?.question || {};
      const generated = await generate(draftPrompt({
        mapel: str(q.mapel, 80), jenjang: school.jenjang || "SD", elemen: str(q.elemen, 120),
        targetLevel: str(q.targetLevel, 40), questionType: str(q.questionType, 40),
        competencyHint: str(q.competencyIndicator, 500),
      }), keys);
      if (!generated?.questionText || !Array.isArray(generated?.options) || generated.options.length < 2) return response({ success: false, message: "Format draf AI tidak lengkap." }, 502);
      return response({ success: true, draft: generated });
    }

    if (action === "premium_submit_school_question") {
      const q = questionInput(body?.question, school.jenjang || "SD");
      if (!["SD", "SMP"].includes(String(school.jenjang || "").toUpperCase()) ||
          !["Bahasa Indonesia", "Matematika"].includes(q.mapel)) {
        return response({ success: false, message: "Workflow Premium saat ini hanya menerima soal SD/SMP Bahasa Indonesia dan Matematika." }, 409);
      }
      const evaluation = normalizeEvaluation(await generate(evaluatePrompt(q), keys));
      const aiStatus = evaluation.status === "LAYAK" ? "reviewed" : evaluation.status === "TIDAK LAYAK" ? "not_eligible" : "needs_revision";
      const { data: inserted, error: insertError } = await admin.from("school_premium_questions").insert({
        school_id: school.id, npsn: school.npsn, created_by_session_id: actorSession.id,
        author_name: str(body?.authorName, 120) || "Pendidik Sekolah",
        jenjang: String(school.jenjang).toUpperCase(), mapel: q.mapel,
        question_payload: q,
        ai_evaluation: {
          status: evaluation.status, totalScore: evaluation.totalScore, scoresMap: evaluation.scoresMap,
          dimensions: evaluation.dimensions, summaryHeadline: evaluation.summaryHeadline,
          suggestedLevel: evaluation.suggestedLevel, levelReason: evaluation.levelReason,
          revisionSuggestions: evaluation.revisionSuggestions,
        },
        ai_status: aiStatus, school_status: "pending_school_review", central_status: "queued",
      }).select("id,school_status,central_status,ai_status,created_at").single();
      if (insertError || !inserted) return response({ success: false, message: "Soal gagal disimpan ke ruang Premium privat." }, 400);
      const { error: eventError } = await admin.from("school_premium_question_events").insert({
        question_id: inserted.id, school_id: school.id, actor_type: "school",
        actor_session_id: actorSession.id, event_type: "submitted_after_ai_review",
        new_status: "pending_school_review", note: "Hasil review AI: " + evaluation.status + " (" + evaluation.totalScore + "/20).",
      });
      if (eventError) return response({ success: false, message: "Soal tersimpan, tetapi audit event gagal dicatat." }, 500);
      return response({
        success: true, evaluation, saved: inserted,
        message: "Review AI selesai. Soal menunggu persetujuan sekolah dan telah tercatat dalam antrean Admin pusat; belum masuk bank soal bersama.",
      });
    }

    if (action !== "evaluate" && action !== "save") return response({ success: false, message: "Aksi tidak dikenal." }, 400);
    const q = questionInput(body?.question, school.jenjang || "SD");
    const evaluation = normalizeEvaluation(await generate(evaluatePrompt(q), keys));
    if (action === "evaluate") return response({ success: true, evaluation });

    const { data: saved, error: saveError } = await admin.rpc("curator_submit_draft", {
      p_npsn: school.npsn,
      p_draft_id: typeof body?.draftId === "string" ? body.draftId : null,
      p_author_name: str(body?.authorName, 120) || "Pendidik Sekolah",
      p_author_role: "teacher",
      p_mapel: q.mapel, p_jenjang: school.jenjang || "SD", p_elemen: q.elemen,
      p_sub_elemen: q.competencyIndicator.slice(0, 120), p_target_level: q.targetLevel,
      p_suggested_level: evaluation.suggestedLevel, p_question_type: q.questionType,
      p_competency_indicator: q.competencyIndicator, p_stimulus_type: q.stimulusType,
      p_stimulus_data: q.stimulusData, p_question_text: q.questionText,
      p_options_json: q.options, p_correct_answer: q.correctAnswer, p_hint_text: q.hintText,
      p_explanation_text: q.explanationText, p_linked_group_id: q.linkedGroupId,
      p_linked_order: q.linkedOrder, p_rubric_scores_json: evaluation.scoresMap,
      p_rubric_total_score: evaluation.totalScore, p_curation_status: evaluation.status,
      p_ai_feedback_json: {
        headline: evaluation.summaryHeadline, dimensions: evaluation.dimensions,
        level_reason: evaluation.levelReason, suggestions: evaluation.revisionSuggestions,
      },
    });
    if (saveError || !saved?.success) return response({ success: false, message: saved?.message || "Gagal menyimpan draf kurasi." }, 400);
    return response({ success: true, evaluation, saved });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Terjadi kesalahan layanan.";
    return response({ success: false, message: message.slice(0, 500) }, 400);
  }
});
