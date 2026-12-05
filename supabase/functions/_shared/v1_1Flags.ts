export const V11_GENERATOR_ENABLED = false;

export function isV11SupportedJenjang(value: unknown): boolean {
  return typeof value === "string" && ["SD", "SMP"].includes(value.trim().toUpperCase());
}
