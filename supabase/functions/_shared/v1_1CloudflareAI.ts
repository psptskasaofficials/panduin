export const V11_CLOUDFLARE_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

export interface V11CloudflareConfig {
  accountId: string;
  apiToken: string;
}

export function buildV11CloudflareRequest(prompt: string) {
  return {
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0.2,
    max_tokens: 1300,
  };
}

function parseModelResponse(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Cloudflare Workers AI tidak menghasilkan analisis.");
  }
  const cleaned = value.trim()
    .replace(/^```json\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Format analisis bukan objek JSON.");
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new Error("Cloudflare Workers AI menghasilkan format analisis yang tidak valid.");
  }
}

export async function runV11CloudflareMappingAnalysis(
  prompt: string,
  config: V11CloudflareConfig,
  fetcher: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  const accountId = config.accountId.trim();
  const apiToken = config.apiToken.trim();
  if (!/^[a-f0-9]{32}$/i.test(accountId) || !apiToken) {
    throw new Error("Konfigurasi Cloudflare Workers AI belum lengkap.");
  }
  if (!prompt.trim() || prompt.length > 24000) {
    throw new Error("Konteks analisis kosong atau terlalu panjang.");
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${V11_CLOUDFLARE_MODEL}`;
  let res: Response;
  try {
    res = await fetcher(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildV11CloudflareRequest(prompt)),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error("Tidak dapat menghubungi Cloudflare Workers AI.");
  }

  const payload = await res.json().catch(() => null) as any;
  if (!res.ok) {
    const errorCode = Array.isArray(payload?.errors)
      ? payload.errors.map((item: any) => Number(item?.code)).find((code: number) => Number.isFinite(code))
      : null;
    if (errorCode === 3036) {
      throw new Error("Kuota gratis Cloudflare Workers AI hari ini telah habis (10.000 Neurons). Analisis dapat dicoba kembali setelah kuota harian direset.");
    }
    if (errorCode === 3040) {
      throw new Error("Kapasitas Cloudflare Workers AI sedang penuh. Silakan coba kembali beberapa saat lagi.");
    }
    if (res.status === 429) {
      throw new Error("Cloudflare Workers AI membatasi sementara permintaan (HTTP 429). Silakan coba kembali nanti.");
    }
    if (errorCode === 5035) {
      throw new Error("Model Cloudflare ini memerlukan paket berbayar. Mapping Assistant hanya diizinkan pada paket Free.");
    }
    throw new Error(`Cloudflare Workers AI menolak permintaan (HTTP ${res.status}).`);
  }
  if (!payload || payload.success !== true || payload.errors?.length) {
    throw new Error("Cloudflare Workers AI gagal memproses analisis.");
  }
  return parseModelResponse(payload.result?.response);
}
