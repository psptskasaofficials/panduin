import { isV11SupportedJenjang, V11_GENERATOR_ENABLED } from "../../supabase/functions/_shared/v1_1Flags.ts";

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
