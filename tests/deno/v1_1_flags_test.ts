import { isV11SupportedJenjang, V11_GENERATOR_ENABLED, V11_MAPPING_ASSIST_ENABLED } from "../../supabase/functions/_shared/v1_1Flags.ts";

Deno.test("V1.1 supports SD, SMP, SMA and SMK", () => {
  if (!isV11SupportedJenjang("SD")) throw new Error("SD must be supported");
  if (!isV11SupportedJenjang(" smp ")) throw new Error("SMP normalization must be supported");
  if (!isV11SupportedJenjang("SMA")) throw new Error("SMA must be supported");
  if (!isV11SupportedJenjang("SMK")) throw new Error("SMK must be supported");
  for (const value of ["MA", "MAK", "SMA/SMK", "", null, undefined, 7]) {
    if (isV11SupportedJenjang(value)) throw new Error("Out-of-scope jenjang accepted: " + String(value));
  }
});

Deno.test("V1.1 question generator remains disabled", () => {
  if (V11_GENERATOR_ENABLED !== false) throw new Error("V1.1 generator must remain disabled until explicitly reactivated");
});

Deno.test("Admin mapping assistant is separate from the disabled question generator", () => {
  if (V11_MAPPING_ASSIST_ENABLED !== true) throw new Error("Admin mapping assistant should be enabled");
  if (V11_GENERATOR_ENABLED !== false) throw new Error("Question generator must remain disabled");
});
