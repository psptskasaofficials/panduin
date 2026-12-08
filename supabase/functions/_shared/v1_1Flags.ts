export const V11_GENERATOR_ENABLED = false;

// Separate Admin-only analysis capability; never creates or edits question content.
export const V11_MAPPING_ASSIST_ENABLED = true;

export function isV11SupportedJenjang(value: unknown): boolean {
  return typeof value === "string" && ["SD", "SMP", "SMA", "SMK"].includes(value.trim().toUpperCase());
}
