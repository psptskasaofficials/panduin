export type V11GeneratorQuotaRpcClient = {
  rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }>;
};

export type V11GeneratorQuotaReservation = {
  requestId: string;
  reservationId: string;
  estimatedTokens: number;
};

export type V11GeneratorQuotaDecision =
  | { allowed: true; reservation: V11GeneratorQuotaReservation }
  | { allowed: false; reason: string };

function firstRecord(data: unknown): Record<string, unknown> | null {
  const value = Array.isArray(data) ? data[0] : data;
  return value && typeof value === "object" ? value as Record<string, unknown> : null;
}

function nonNegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/**
 * Calls the single transactional reservation RPC. Missing RPCs, malformed
 * responses, and transport errors all deny the generation request.
 */
export async function reserveV11GeneratorQuota(
  client: V11GeneratorQuotaRpcClient,
  input: {
    requestId: string;
    schoolId: string;
    sessionId: string;
    actorId: string;
    estimatedTokens: number;
  },
): Promise<V11GeneratorQuotaDecision> {
  if (!input.requestId || !input.schoolId || !input.sessionId || !input.actorId ||
      !Number.isSafeInteger(input.estimatedTokens) || input.estimatedTokens <= 0) {
    return { allowed: false, reason: "invalid_reservation_input" };
  }

  try {
    const { data, error } = await client.rpc("reserve_ai_generator_quota", {
      p_request_id: input.requestId,
      p_school_id: input.schoolId,
      p_session_id: input.sessionId,
      p_actor_id: input.actorId,
      p_estimated_tokens: input.estimatedTokens,
    });
    if (error) return { allowed: false, reason: "quota_service_unavailable" };
    const record = firstRecord(data);
    if (record?.allowed !== true) {
      const reason = typeof record?.reason === "string" ? record.reason : "quota_denied";
      return { allowed: false, reason };
    }
    const reservationId = typeof record.reservation_id === "string" ? record.reservation_id : "";
    if (!reservationId) return { allowed: false, reason: "invalid_quota_response" };
    return {
      allowed: true,
      reservation: {
        requestId: input.requestId,
        reservationId,
        estimatedTokens: input.estimatedTokens,
      },
    };
  } catch {
    return { allowed: false, reason: "quota_service_unavailable" };
  }
}

/** Provider-reported token counts only; never pass local estimates as actuals. */
export async function settleV11GeneratorQuota(
  client: V11GeneratorQuotaRpcClient,
  reservation: V11GeneratorQuotaReservation,
  actualInputTokens: number,
  actualOutputTokens: number,
): Promise<boolean> {
  if (!reservation.reservationId || !nonNegativeInteger(actualInputTokens) ||
      !nonNegativeInteger(actualOutputTokens)) return false;
  try {
    const { data, error } = await client.rpc("settle_ai_generator_quota", {
      p_request_id: reservation.requestId,
      p_actual_input_tokens: actualInputTokens,
      p_actual_output_tokens: actualOutputTokens,
    });
    if (error) return false;
    const record = firstRecord(data);
    return record?.settled === true;
  } catch {
    return false;
  }
}

/**
 * Release is intentionally explicit. Call only when the provider confirms
 * that the request did not incur usage; ambiguous timeouts must remain held.
 */
export async function releaseV11GeneratorQuota(
  client: V11GeneratorQuotaRpcClient,
  reservation: V11GeneratorQuotaReservation,
  reason: string,
): Promise<boolean> {
  if (!reservation.reservationId || reason.trim().length < 3) return false;
  try {
    const { data, error } = await client.rpc("release_ai_generator_quota", {
      p_request_id: reservation.requestId,
      p_reason: reason.trim().slice(0, 120),
    });
    if (error) return false;
    const record = firstRecord(data);
    return record?.released === true;
  } catch {
    return false;
  }
}
