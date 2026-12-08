import { runV11HybridMappingAnalysis } from "../../supabase/functions/_shared/v1_1HybridAI.ts";
import { buildV11GroqRequest, runV11GroqMappingAnalysis, V11_GROQ_MODEL } from "../../supabase/functions/_shared/v1_1GroqAI.ts";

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

Deno.test("Groq mapping provider uses JSON mode, server-side bearer auth, and parses the completion", async () => {
  let capturedUrl = "";
  let capturedInit: RequestInit | undefined;
  const result = await runV11GroqMappingAnalysis("prompt", { apiKey: "server-groq-secret" }, async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({ recommendedNodeId: "node-groq", confidence: 0.91 }) } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  const request = buildV11GroqRequest("prompt");
  if (capturedUrl !== "https://api.groq.com/openai/v1/chat/completions") throw new Error("Unexpected Groq endpoint.");
  if (new Headers(capturedInit?.headers).get("Authorization") !== "Bearer server-groq-secret") throw new Error("Groq secret must remain server-side.");
  if (request.response_format.type !== "json_object" || request.model !== V11_GROQ_MODEL) throw new Error("Expected Groq JSON mode and configured model.");
  if (result.recommendedNodeId !== "node-groq") throw new Error("Groq response was not parsed.");
});

Deno.test("Groq mapping provider rejects invalid JSON and never returns it as an analysis", async () => {
  let rejected = false;
  try {
    await runV11GroqMappingAnalysis("prompt", { apiKey: "server-groq-secret" }, async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: "not-json" } }] }), { status: 200 }));
  } catch { rejected = true; }
  if (!rejected) throw new Error("Invalid Groq JSON must fail closed.");
});
