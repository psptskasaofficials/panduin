export const V11_GENERATOR_ENABLED = false;

// Separate Admin-only analysis capability; never creates or edits question content.
export const V11_MAPPING_ASSIST_ENABLED = true;
// Limited mode: Admin-only, one-question-at-a-time analysis; no batch or automatic persistence.
export const V11_MAPPING_ASSIST_MODE = "limited" as const;

export function isV11SupportedJenjang(value: unknown): boolean {
  return typeof value === "string" && ["SD", "SMP"].includes(value.trim().toUpperCase());
}
