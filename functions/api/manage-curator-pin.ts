interface Env { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string }
interface PagesContext { request: Request; env: Env }
const COOKIE_NAME = "__Host-kitapandu_manage_session";

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private", "Pragma": "no-cache" },
  });
}
function cookieToken(request: Request) {
  const part = (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE_NAME + "="));
  const token = part?.slice(COOKIE_NAME.length + 1) || "";
  return /^[a-f0-9]{64}$/i.test(token) ? token : null;
}
function sameOrigin(request: Request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}
async function rpc(env: Env, name: string, args: Record<string, unknown>) {
  const base = env.VITE_SUPABASE_URL?.replace(/\/$/, "");
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("Konfigurasi layanan Manage belum tersedia.");
  const response = await fetch(base + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error("Sesi Manage tidak dapat diverifikasi.");
  return data;
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (request.method !== "POST") return json({ success: false, message: "Metode tidak didukung." }, 405);
  if (!sameOrigin(request)) return json({ success: false, message: "Permintaan lintas-origin ditolak." }, 403);
  const token = cookieToken(request);
  if (!token) return json({ success: false, message: "Sesi Manage tidak ditemukan." }, 401);
  let body: any;
  try { body = await request.json(); } catch { return json({ success: false, message: "Permintaan tidak valid." }, 400); }
  const schoolId = typeof body?.schoolId === "string" ? body.schoolId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(schoolId)) {
    return json({ success: false, message: "Identitas sekolah tidak valid." }, 400);
  }
  try {
    const session = await rpc(env, "staff_validate_monitoring_session", { p_session_token: token });
    if (session?.success !== true || session?.staff?.is_active !== true || session?.staff?.role !== "super_admin") {
      return json({ success: false, message: "Akses ditolak. Sesi super_admin aktif diperlukan." }, 403);
    }
    const base = env.VITE_SUPABASE_URL?.replace(/\/$/, "");
    const key = env.VITE_SUPABASE_ANON_KEY;
    if (!base || !key) return json({ success: false, message: "Konfigurasi layanan Manage belum tersedia." }, 503);
    const response = await fetch(base + "/functions/v1/panduin-api", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "admin_generate_curator_pin", adminSessionToken: token, schoolId }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success !== true || typeof result?.pin !== "string") {
      return json({ success: false, message: result?.message || "Reset PIN gagal. Pastikan sekolah memiliki Premium aktif." }, response.status >= 400 ? response.status : 400);
    }
    return json({ success: true, pin: result.pin, school_name: result.school_name, npsn: result.npsn, message: result.message });
  } catch {
    return json({ success: false, message: "Reset PIN belum dapat diproses. Coba muat ulang sesi Manage." }, 503);
  }
}
