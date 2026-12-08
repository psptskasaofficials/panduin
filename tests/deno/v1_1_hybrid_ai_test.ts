import { runV11CloudflareMappingAnalysis, buildV11CloudflareRequest, V11_CLOUDFLARE_MODEL } from "../../supabase/functions/_shared/v1_1CloudflareAI.ts";

Deno.test("mapping analysis is Cloudflare-only and uses the configured 70B model", () => {
  const request = buildV11CloudflareRequest("prompt");
  if (V11_CLOUDFLARE_MODEL !== "@cf/meta/llama-3.3-70b-instruct-fp8-fast") {
    throw new Error("Unexpected Cloudflare model.");
  }
  if (request.max_tokens !== 1300 || request.response_format.type !== "json_object") {
    throw new Error("Cloudflare mapping request must keep bounded JSON output.");
  }
});

Deno.test("Cloudflare mapping returns a valid JSON object", async () => {
  const result = await runV11CloudflareMappingAnalysis("prompt", {
    accountId: "a".repeat(32), apiToken: "cloudflare-secret",
  }, async () => new Response(JSON.stringify({
    success: true, result: { response: { recommendedNodeId: "node-1" } },
  }), { status: 200, headers: { "Content-Type": "application/json" } }));
  if (result.recommendedNodeId !== "node-1") throw new Error("Cloudflare result was not parsed.");
});

Deno.test("Cloudflare free daily quota exhaustion fails closed with a clear message", async () => {
  let rejected = false;
  try {
    await runV11CloudflareMappingAnalysis("prompt", {
      accountId: "a".repeat(32), apiToken: "cloudflare-secret",
    }, async () => new Response(JSON.stringify({
      success: false, errors: [{ code: 3036, message: "daily allocation exhausted" }],
    }), { status: 429, headers: { "Content-Type": "application/json" } }));
  } catch (error) {
    rejected = error instanceof Error && error.message.includes("Kuota gratis Cloudflare");
  }
  if (!rejected) throw new Error("Free quota exhaustion must be surfaced and never trigger a paid fallback.");
});

Deno.test("Cloudflare paid-only model error is rejected under the Free-only policy", async () => {
  let rejected = false;
  try {
    await runV11CloudflareMappingAnalysis("prompt", {
      accountId: "a".repeat(32), apiToken: "cloudflare-secret",
    }, async () => new Response(JSON.stringify({
      success: false, errors: [{ code: 5035, message: "paid plan required" }],
    }), { status: 403, headers: { "Content-Type": "application/json" } }));
  } catch (error) {
    rejected = error instanceof Error && error.message.includes("hanya diizinkan pada paket Free");
  }
  if (!rejected) throw new Error("Paid-only model must fail closed.");
});
