export type V11GeneratorBudgetConfig = {
  maxPromptChars: number;
  maxOutputTokens: number;
};

function positiveInt(value: string | undefined): number | null {
  if (!value || !/^\\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Fail-closed per-request limits. This does not replace atomic daily/session
 * quota enforcement; that requires the private database reservation RPC.
 */
export function readV11GeneratorBudgetConfig(
  getEnv: (name: string) => string | undefined,
): V11GeneratorBudgetConfig | null {
  if (getEnv("V11_GENERATOR_BUDGET_ENABLED") !== "true") return null;
  const maxPromptChars = positiveInt(getEnv("V11_GENERATOR_MAX_PROMPT_CHARS"));
  const maxOutputTokens = positiveInt(getEnv("V11_GENERATOR_MAX_OUTPUT_TOKENS"));
  if (maxPromptChars === null || maxOutputTokens === null) return null;
  return { maxPromptChars, maxOutputTokens };
}

/** Conservative preflight estimate; not a provider-reported token count. */
export function estimateV11ReservedTokens(prompt: string, maxOutputTokens: number): number {
  return Math.ceil(prompt.length / 3) + maxOutputTokens;
}
