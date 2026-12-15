import {
  buildV11CloudflareRequest,
  runV11CloudflareMappingAnalysis,
  V11_CLOUDFLARE_MODEL,
} from "../../supabase/functions/_shared/v1_1CloudflareAI.ts";

Deno.test("Cloudflare mapping request uses bounded JSON mode and no generator behavior", () => {
  const request = buildV11CloudflareRequest("Analisis pemetaan soal.");
  if (request.response_format.type !== "json_object" || request.max_tokens !== 1300) {
    throw new Error("Expected bounded JSON response.");
  }
  if (V11_CLOUDFLARE_MODEL !== "@cf/meta/llama-3.3-70b-instruct-fp8-fast") {
    throw new Error("Unexpected Workers AI model.");
  }
});

Deno.test("Cloudflare mapping call uses server-side credentials and parses structured response", async () => {
  let capturedUrl = "";
  let capturedInit: RequestInit | undefined;
  const result = await runV11CloudflareMappingAnalysis(
    "Prompt uji",
    { accountId: "a".repeat(32), apiToken: "server-secret" },
    async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(JSON.stringify({
        success: true,
        result: { response: { recommendedNodeId: "node-1", confidence: 0.8 } },
        errors: [],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    },
  );
  if (!capturedUrl.includes("/accounts/" + "a".repeat(32) + "/ai/run/")) {
    throw new Error("Expected Cloudflare account-scoped endpoint.");
  }
  if (new Headers(capturedInit?.headers).get("Authorization") !== "Bearer server-secret") {
    throw new Error("Expected bearer token to remain server-side.");
  }
  if (result.recommendedNodeId !== "node-1") throw new Error("Structured response was not parsed.");
});

Deno.test("Cloudflare mapping call rejects invalid account configuration before network access", async () => {
  let called = false;
  let rejected = false;
  try {
    await runV11CloudflareMappingAnalysis("Prompt", { accountId: "invalid", apiToken: "x" }, async () => {
      called = true;
      return new Response("{}");
    });
  } catch {
    rejected = true;
  }
  if (!rejected || called) throw new Error("Invalid configuration must fail before network access.");
});

Deno.test("Cloudflare mapping call fails closed when provider returns an error", async () => {
  let rejected = false;
  try {
    await runV11CloudflareMappingAnalysis(
      "Prompt",
      { accountId: "b".repeat(32), apiToken: "server-secret" },
      async () => new Response(JSON.stringify({ success: false, errors: [{ message: "quota" }] }), { status: 200 }),
    );
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Provider errors must not produce an analysis.");
});
