import { runV11HybridMappingAnalysis } from "../../supabase/functions/_shared/v1_1HybridAI.ts";

Deno.test("hybrid mapping uses Cloudflare first when both providers are configured", async () => {
  const result = await runV11HybridMappingAnalysis("prompt", {
    cloudflare: { accountId: "a".repeat(32), apiToken: "cf-secret" },
    groq: { apiKey: "groq-secret" },
  }, {
    cloudflare: async () => ({ recommendedNodeId: "cf-node" }),
    groq: async () => ({ recommendedNodeId: "groq-node" }),
  });
  if (result.provider !== "cloudflare" || result.fallbackUsed || result.analysis.recommendedNodeId !== "cf-node") {
    throw new Error("Cloudflare must be the primary provider.");
  }
});

Deno.test("hybrid mapping falls back to Groq when Cloudflare fails", async () => {
  const result = await runV11HybridMappingAnalysis("prompt", {
    cloudflare: { accountId: "a".repeat(32), apiToken: "cf-secret" },
    groq: { apiKey: "groq-secret" },
  }, {
    cloudflare: async () => { throw new Error("simulated outage"); },
    groq: async () => ({ recommendedNodeId: "groq-node" }),
  });
  if (result.provider !== "groq" || !result.fallbackUsed || result.analysis.recommendedNodeId !== "groq-node") {
    throw new Error("Groq fallback must be reported.");
  }
});

Deno.test("hybrid mapping can use Groq when primary credentials are absent", async () => {
  const result = await runV11HybridMappingAnalysis("prompt", {
    groq: { apiKey: "groq-secret" },
  }, {
    cloudflare: async () => { throw new Error("must not run"); },
    groq: async () => ({ recommendedNodeId: "groq-node" }),
  });
  if (result.provider !== "groq" || result.fallbackUsed) throw new Error("Groq-only configuration should work.");
});

Deno.test("hybrid mapping fails closed when neither provider is configured", async () => {
  let rejected = false;
  try {
    await runV11HybridMappingAnalysis("prompt", {}, {
      cloudflare: async () => ({}),
      groq: async () => ({}),
    });
  } catch { rejected = true; }
  if (!rejected) throw new Error("Missing provider credentials must fail closed.");
});
