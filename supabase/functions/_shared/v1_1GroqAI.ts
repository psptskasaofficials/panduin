export const V11_GROQ_MODEL = "openai/gpt-oss-120b";

export interface V11GroqConfig {
  apiKey: string;
  model?: string;
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Groq tidak menghasilkan analisis terstruktur.");
  }
  const cleaned = value.trim().replace(/^\x60\x60\x60json\s*/i, "").replace(/\s*\x60\x60\x60$/, "");
  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Format analisis bukan objek JSON.");
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new Error("Groq menghasilkan format analisis yang tidak valid.");
  }
}

export function buildV11GroqRequest(prompt: string, model = V11_GROQ_MODEL) {
  return {
    model,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0.2,
    max_completion_tokens: 1300,
    stream: false,
  };
}

export async function runV11GroqMappingAnalysis(
  prompt: string,
  config: V11GroqConfig,
  fetcher: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  const apiKey = config.apiKey.trim();
  const model = config.model?.trim() || V11_GROQ_MODEL;
  if (!apiKey) throw new Error("Konfigurasi Groq belum lengkap.");
  if (!prompt.trim() || prompt.length > 24000) {
    throw new Error("Konteks analisis kosong atau terlalu panjang.");
  }
  let res: Response;
  try {
    res = await fetcher("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildV11GroqRequest(prompt, model)),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error("Tidak dapat menghubungi Groq.");
  }
  if (!res.ok) throw new Error(`Groq menolak permintaan (HTTP ${res.status}).`);
  const payload = await res.json().catch(() => null) as any;
  if (payload?.error || !payload?.choices?.[0]?.message?.content) {
    throw new Error("Groq gagal menghasilkan analisis.");
  }
  return parseJsonObject(payload.choices[0].message.content);
}
