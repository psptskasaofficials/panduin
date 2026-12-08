import { isV11SupportedJenjang, V11_GENERATOR_ENABLED, V11_MAPPING_ASSIST_ENABLED, V11_MAPPING_ASSIST_MODE, V11_MAPPING_ASSIST_PROVIDER, V11_MAPPING_ASSIST_BILLING } from "../../supabase/functions/_shared/v1_1Flags.ts";

Deno.test("V1.1 only supports SD and SMP", () => {
  if (!isV11SupportedJenjang("SD")) throw new Error("SD must be supported");
  if (!isV11SupportedJenjang(" smp ")) throw new Error("SMP normalization must be supported");
  for (const value of ["SMA", "SMK", "MA", "MAK", "", null, undefined, 7]) {
    if (isV11SupportedJenjang(value)) throw new Error("Out-of-scope jenjang accepted: " + String(value));
  }
});

Deno.test("V1.1 question generator remains disabled", () => {
  if (V11_GENERATOR_ENABLED !== false) throw new Error("V1.1 generator must remain disabled until explicitly reactivated");
});

Deno.test("Admin mapping assistant is separate from the disabled question generator", () => {
  if (V11_MAPPING_ASSIST_ENABLED !== true) throw new Error("Admin mapping assistant should be enabled");
  if (V11_MAPPING_ASSIST_MODE !== "limited") throw new Error("Mapping assistant must remain in limited mode");
  if (V11_MAPPING_ASSIST_PROVIDER !== "cloudflare") throw new Error("Mapping assistant must use Cloudflare only");
  if (V11_MAPPING_ASSIST_BILLING !== "free_only") throw new Error("Mapping assistant must remain Free-only");
  if (V11_GENERATOR_ENABLED !== false) throw new Error("Question generator must remain disabled");
});
