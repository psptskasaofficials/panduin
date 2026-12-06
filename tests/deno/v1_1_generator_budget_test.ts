import {
  estimateV11ReservedTokens,
  readV11GeneratorBudgetConfig,
} from "../../supabase/functions/_shared/v1_1GeneratorBudget.ts";

const completeEnv: Record<string, string> = {
  V11_GENERATOR_BUDGET_ENABLED: "true",
  V11_GENERATOR_MAX_PROMPT_CHARS: "12000",
  V11_GENERATOR_MAX_OUTPUT_TOKENS: "1400",
  V11_GENERATOR_SESSION_HOURLY_REQUEST_LIMIT: "4",
  V11_GENERATOR_SCHOOL_DAILY_TOKEN_LIMIT: "12000",
  V11_GENERATOR_GLOBAL_DAILY_TOKEN_LIMIT: "50000",
};

Deno.test("generator budget config fails closed when disabled or incomplete", () => {
  if (readV11GeneratorBudgetConfig(() => undefined) !== null) throw new Error("Missing config must fail closed");
  if (readV11GeneratorBudgetConfig((key) => key === "V11_GENERATOR_BUDGET_ENABLED" ? "false" : completeEnv[key]) !== null) {
    throw new Error("Explicitly disabled budget must fail closed");
  }
  if (readV11GeneratorBudgetConfig((key) => key === "V11_GENERATOR_GLOBAL_DAILY_TOKEN_LIMIT" ? undefined : completeEnv[key]) !== null) {
    throw new Error("Incomplete budget must fail closed");
  }
});

Deno.test("generator budget config accepts complete positive limits", () => {
  const config = readV11GeneratorBudgetConfig((key) => completeEnv[key]);
  if (!config || config.maxOutputTokens !== 1400 || config.maxRequestsPerSessionHour !== 4) {
    throw new Error("Valid budget config was not accepted");
  }
});

Deno.test("generator budget rejects inconsistent limits", () => {
  const config = readV11GeneratorBudgetConfig((key) =>
    key === "V11_GENERATOR_SCHOOL_DAILY_TOKEN_LIMIT" ? "60000" : completeEnv[key]
  );
  if (config !== null) throw new Error("School budget must not exceed global budget");
});

Deno.test("reserved token estimate includes prompt and output ceiling", () => {
  const estimated = estimateV11ReservedTokens("a".repeat(300), 100);
  if (estimated !== 200) throw new Error("Expected conservative estimate of 200, got " + estimated);
});
