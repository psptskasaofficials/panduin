import {
  runV11CloudflareMappingAnalysis,
  type V11CloudflareConfig,
} from "./v1_1CloudflareAI.ts";
import {
  runV11GroqMappingAnalysis,
  type V11GroqConfig,
} from "./v1_1GroqAI.ts";

export interface V11HybridAIConfig {
  cloudflare?: V11CloudflareConfig | null;
  groq?: V11GroqConfig | null;
}

export interface V11HybridAIResult {
  analysis: Record<string, unknown>;
  provider: "cloudflare" | "groq";
  fallbackUsed: boolean;
}

export interface V11HybridAIRunners {
  cloudflare: (prompt: string, config: V11CloudflareConfig) => Promise<Record<string, unknown>>;
  groq: (prompt: string, config: V11GroqConfig) => Promise<Record<string, unknown>>;
}

const defaultRunners: V11HybridAIRunners = {
  cloudflare: runV11CloudflareMappingAnalysis,
  groq: runV11GroqMappingAnalysis,
};

/**
 * Cloudflare is primary. Groq is attempted only when Cloudflare is unavailable
 * or returns an error. Provider credentials are read only by the Edge Function.
 */
export async function runV11HybridMappingAnalysis(
  prompt: string,
  config: V11HybridAIConfig,
  runners: V11HybridAIRunners = defaultRunners,
): Promise<V11HybridAIResult> {
  if (!prompt.trim() || prompt.length > 24000) {
    throw new Error("Konteks analisis kosong atau terlalu panjang.");
  }
  let cloudflareError: unknown = null;
  if (config.cloudflare?.accountId?.trim() && config.cloudflare?.apiToken?.trim()) {
    try {
      return {
        analysis: await runners.cloudflare(prompt, config.cloudflare),
        provider: "cloudflare",
        fallbackUsed: false,
      };
    } catch (error) {
      cloudflareError = error;
    }
  }

  if (config.groq?.apiKey?.trim()) {
    try {
      return {
        analysis: await runners.groq(prompt, config.groq),
        provider: "groq",
        fallbackUsed: Boolean(config.cloudflare?.accountId?.trim() && config.cloudflare?.apiToken?.trim()),
      };
    } catch {
      throw new Error("Cloudflare dan Groq tidak tersedia untuk analisis saat ini.");
    }
  }

  if (cloudflareError) throw new Error("Cloudflare gagal dan kredensial provider cadangan Groq belum tersedia.");
  throw new Error("Belum ada provider AI yang dikonfigurasi untuk Mapping Assistant.");
}
