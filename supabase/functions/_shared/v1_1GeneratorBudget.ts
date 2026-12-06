export type V11GeneratorBudgetConfig = {
  maxPromptChars: number;
  maxOutputTokens: number;
  maxRequestsPerSessionHour: number;
  maxTokensPerSchoolDay: number;
  maxTokensGlobalDay: number;
};

function positiveInt(value: string | undefined): number | null {
  if (!value || !/^\\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Fail-closed configuration loader. These environment values are intentionally
 * separate from the feature flag: enabling the generator without explicit
 * limits must never be sufficient to make a Gemini request.
 */
export function readV11GeneratorBudgetConfig(
  getEnv: (name: string) => string | undefined,
): V11GeneratorBudgetConfig | null {
  if (getEnv("V11_GENERATOR_BUDGET_ENABLED") !== "true") return null;

  const maxPromptChars = positiveInt(getEnv("V11_GENERATOR_MAX_PROMPT_CHARS"));
  const maxOutputTokens = positiveInt(getEnv("V11_GENERATOR_MAX_OUTPUT_TOKENS"));
  const maxRequestsPerSessionHour = positiveInt(getEnv("V11_GENERATOR_SESSION_HOURLY_REQUEST_LIMIT"));
  const maxTokensPerSchoolDay = positiveInt(getEnv("V11_GENERATOR_SCHOOL_DAILY_TOKEN_LIMIT"));
  const maxTokensGlobalDay = positiveInt(getEnv("V11_GENERATOR_GLOBAL_DAILY_TOKEN_LIMIT"));

  if (
    maxPromptChars === null || maxOutputTokens === null ||
    maxRequestsPerSessionHour === null || maxTokensPerSchoolDay === null ||
    maxTokensGlobalDay === null
  ) return null;

  if (maxOutputTokens > maxTokensPerSchoolDay || maxTokensPerSchoolDay > maxTokensGlobalDay) return null;

  return {
    maxPromptChars, maxOutputTokens, maxRequestsPerSessionHour,
    maxTokensPerSchoolDay, maxTokensGlobalDay,
  };
}

/** Conservative preflight estimate; not a provider-reported token count. */
export function estimateV11ReservedTokens(prompt: string, maxOutputTokens: number): number {
  return Math.ceil(prompt.length / 3) + maxOutputTokens;
}
