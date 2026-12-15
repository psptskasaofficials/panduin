import {
  releaseV11GeneratorQuota,
  reserveV11GeneratorQuota,
  settleV11GeneratorQuota,
  type V11GeneratorQuotaRpcClient,
} from "../../supabase/functions/_shared/v1_1GeneratorQuota.ts";

const input = {
  requestId: "req-001",
  schoolId: "school-001",
  sessionId: "session-001",
  actorId: "actor-001",
  estimatedTokens: 900,
};

Deno.test("quota reservation fails closed on RPC error or malformed response", async () => {
  const errorClient: V11GeneratorQuotaRpcClient = {
    rpc: async () => ({ data: null, error: new Error("offline") }),
  };
  const malformedClient: V11GeneratorQuotaRpcClient = {
    rpc: async () => ({ data: { allowed: true }, error: null }),
  };
  if ((await reserveV11GeneratorQuota(errorClient, input)).allowed) throw new Error("RPC error must deny");
  if ((await reserveV11GeneratorQuota(malformedClient, input)).allowed) throw new Error("Malformed response must deny");
});

Deno.test("quota reservation passes exact request once and returns reservation identity", async () => {
  let calls = 0;
  const client: V11GeneratorQuotaRpcClient = {
    rpc: async (name, args) => {
      calls++;
      if (name !== "reserve_ai_generator_quota" || args.p_request_id !== input.requestId ||
          args.p_estimated_tokens !== 900) throw new Error("Unexpected RPC contract");
      return { data: { allowed: true, reservation_id: "reservation-001" }, error: null };
    },
  };
  const result = await reserveV11GeneratorQuota(client, input);
  if (!result.allowed || result.reservation.reservationId !== "reservation-001" || calls !== 1) {
    throw new Error("Expected exactly one successful reservation");
  }
});

Deno.test("quota reservation rejects invalid inputs before calling RPC", async () => {
  let calls = 0;
  const client: V11GeneratorQuotaRpcClient = {
    rpc: async () => { calls++; return { data: null, error: null }; },
  };
  const result = await reserveV11GeneratorQuota(client, { ...input, estimatedTokens: 0 });
  if (result.allowed || calls !== 0) throw new Error("Invalid reservation must not call RPC");
});

Deno.test("settle uses provider token counts and fails closed on errors", async () => {
  const seen: { value: Record<string, unknown> | null } = { value: null };
  const client: V11GeneratorQuotaRpcClient = {
    rpc: async (name, args) => {
      if (name !== "settle_ai_generator_quota") throw new Error("Unexpected RPC");
      seen.value = args;
      return { data: { settled: true }, error: null };
    },
  };
  const reservation = { requestId: input.requestId, reservationId: "reservation-001", estimatedTokens: 900 };
  if (!await settleV11GeneratorQuota(client, reservation, 400, 250)) throw new Error("Expected settlement");
  if (seen.value?.p_actual_input_tokens !== 400 || seen.value?.p_actual_output_tokens !== 250) {
    throw new Error("Provider token counts were not forwarded");
  }
  if (await settleV11GeneratorQuota(client, reservation, -1, 0)) throw new Error("Negative usage must be rejected");
});

Deno.test("quota release requires explicit reason and successful RPC confirmation", async () => {
  let calls = 0;
  const client: V11GeneratorQuotaRpcClient = {
    rpc: async () => { calls++; return { data: { released: true }, error: null }; },
  };
  const reservation = { requestId: input.requestId, reservationId: "reservation-001", estimatedTokens: 900 };
  if (await releaseV11GeneratorQuota(client, reservation, "  ")) throw new Error("Blank reason must be rejected");
  if (!await releaseV11GeneratorQuota(client, reservation, "provider_confirmed_no_usage")) throw new Error("Expected release");
  if (calls !== 1) throw new Error("Release should call RPC exactly once");
});
