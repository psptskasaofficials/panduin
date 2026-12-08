import { runV11CloudflareMappingAnalysis, buildV11CloudflareRequest, V11_CLOUDFLARE_MODEL } from "../../supabase/functions/_shared/v1_1CloudflareAI.ts";

Deno.test("mapping analysis uses Cloudflare only and the configured 70B model", () => {
  const request = buildV11CloudflareRequest("prompt");
  if (V11_CLOUDFLARE_MODEL !== "@cf/meta/llama-3.3-70b-instruct-fp8-fast") throw new Error("Unexpected Cloudflare model.");
  if (request.max_tokens !== 1300 || request.response_format.type !== "json_object") throw new Error("Expected bounded JSON output.");
});

Deno.test("Cloudflare mapping returns a valid JSON object", async () => {
  const result = await runV11CloudflareMappingAnalysis("prompt", { accountId: "a".repeat(32), apiToken: "secret" },
    async () => new Response(JSON.stringify({ success: true, result: { response: { recommendedNodeId: "node-1" } } }), { status: 200 }));
  if (result.recommendedNodeId !== "node-1") throw new Error("Cloudflare result was not parsed.");
});

Deno.test("Cloudflare Free daily quota exhaustion fails closed without paid fallback", async () => {
  let rejected = false;
  try {
    await runV11CloudflareMappingAnalysis("prompt", { accountId: "a".repeat(32), apiToken: "secret" },
      async () => new Response(JSON.stringify({ success: false, errors: [{ code: 3036 }] }), { status: 429 }));
  } catch (error) {
    rejected = error instanceof Error && error.message.includes("Kuota gratis Cloudflare");
  }
  if (!rejected) throw new Error("Free quota exhaustion must be surfaced and fail closed.");
});

Deno.test("paid-only model error is rejected under Free-only policy", async () => {
  let rejected = false;
  try {
    await runV11CloudflareMappingAnalysis("prompt", { accountId: "a".repeat(32), apiToken: "secret" },
      async () => new Response(JSON.stringify({ success: false, errors: [{ code: 5035 }] }), { status: 403 }));
  } catch (error) {
    rejected = error instanceof Error && error.message.includes("hanya diizinkan pada paket Free");
  }
  if (!rejected) throw new Error("Paid-only model must fail closed.");
});

Deno.test("Cloudflare temporary capacity error is not mislabeled as daily quota exhaustion", async () => {
  let message = "";
  try {
    await runV11CloudflareMappingAnalysis("prompt", { accountId: "a".repeat(32), apiToken: "secret" },
      async () => new Response(JSON.stringify({ success: false, errors: [{ code: 3040 }] }), { status: 429 }));
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  if (!message.includes("Kapasitas Cloudflare") || message.includes("Kuota gratis")) {
    throw new Error("Temporary capacity must be distinguished from daily free quota exhaustion.");
  }
});
