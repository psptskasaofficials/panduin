import {
  estimateV11ReservedTokens,
  readV11GeneratorBudgetConfig,
} from "../../supabase/functions/_shared/v1_1GeneratorBudget.ts";

const completeEnv: Record<string, string> = {
  V11_GENERATOR_BUDGET_ENABLED: "true",
  V11_GENERATOR_MAX_PROMPT_CHARS: "12000",
  V11_GENERATOR_MAX_OUTPUT_TOKENS: "1400",
};

Deno.test("generator per-request budget fails closed when disabled or incomplete", () => {
  if (readV11GeneratorBudgetConfig(() => undefined) !== null) throw new Error("Missing config must fail closed");
  if (readV11GeneratorBudgetConfig((key) => key === "V11_GENERATOR_BUDGET_ENABLED" ? "false" : completeEnv[key]) !== null) {
    throw new Error("Explicitly disabled budget must fail closed");
  }
  if (readV11GeneratorBudgetConfig((key) => key === "V11_GENERATOR_MAX_OUTPUT_TOKENS" ? undefined : completeEnv[key]) !== null) {
    throw new Error("Incomplete budget must fail closed");
  }
});

Deno.test("generator per-request budget accepts complete positive limits", () => {
  const config = readV11GeneratorBudgetConfig((key) => completeEnv[key]);
  if (!config || config.maxOutputTokens !== 1400 || config.maxPromptChars !== 12000) {
    throw new Error("Valid per-request budget config was not accepted");
  }
});

Deno.test("generator budget rejects zero, non-integer, and unsafe limits", () => {
  for (const value of ["0", "-1", "1.5", "999999999999999999999"]) {
    const config = readV11GeneratorBudgetConfig((key) =>
      key === "V11_GENERATOR_MAX_OUTPUT_TOKENS" ? value : completeEnv[key]
    );
    if (config !== null) throw new Error("Invalid limit accepted: " + value);
  }
});

Deno.test("reserved token estimate includes prompt and output ceiling", () => {
  const estimated = estimateV11ReservedTokens("a".repeat(300), 100);
  if (estimated !== 200) throw new Error("Expected conservative estimate of 200, got " + estimated);
});
