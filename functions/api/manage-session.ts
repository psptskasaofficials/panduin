interface Env {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}
interface PagesContext { request: Request; env: Env }

const COOKIE_NAME = "__Host-kitapandu_manage_session";
const MAX_AGE = 60 * 60 * 8;

function json(body: Record<string, unknown>, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private", "Pragma": "no-cache", ...headers },
  });
}
function readCookie(request: Request): string | null {
  const raw = request.headers.get("Cookie") || "";
  const part = raw.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE_NAME + "="));
  const token = part?.slice(COOKIE_NAME.length + 1) || "";
  return /^[a-f0-9]{64}$/i.test(token) ? token : null;
}
function setCookie(token: string) {
  return COOKIE_NAME + "=" + token + "; Path=/; Max-Age=" + MAX_AGE + "; HttpOnly; Secure; SameSite=Lax";
}
function clearCookie() {
  return COOKIE_NAME + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax";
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
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(args),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error("Layanan autentikasi tidak dapat memverifikasi sesi.");
  return data;
}
async function validate(env: Env, token: string) {
  const session = await rpc(env, "staff_validate_monitoring_session", { p_session_token: token });
  if (session?.success !== true || session?.staff?.is_active !== true || !["super_admin", "admin_manager"].includes(session?.staff?.role)) return null;
  return session.staff;
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  const method = request.method.toUpperCase();
  if ((method === "POST" || method === "DELETE") && !sameOrigin(request)) {
    return json({ success: false, message: "Permintaan lintas-origin ditolak." }, 403);
  }
  if (method === "GET") {
    const token = readCookie(request);
    if (!token) return json({ success: false, message: "Sesi Manage belum ada." }, 401);
    try {
      const staff = await validate(env, token);
      if (!staff) {
        await rpc(env, "staff_revoke_monitoring_session", { p_session_token: token }).catch(() => null);
        return json({ success: false, message: "Sesi Manage tidak valid atau role tidak diizinkan." }, 401, { "Set-Cookie": clearCookie() });
      }
      return json({ success: true, staff });
    } catch {
      return json({ success: false, message: "Sesi belum dapat diverifikasi. Coba muat ulang." }, 503);
    }
  }
  if (method === "POST") {
    let body: any;
    try { body = await request.json(); } catch { return json({ success: false, message: "Format login tidak valid." }, 400); }
    const loginId = typeof body?.loginId === "string" ? body.loginId.trim() : "";
    const pin = typeof body?.pin === "string" ? body.pin.trim() : "";
    if (!loginId || !pin || loginId.length > 30 || pin.length > 32) return json({ success: false, message: "ID Login atau PIN tidak sesuai." }, 400);
    try {
      const result = await rpc(env, "staff_login_with_pin", { p_login_id: loginId, p_pin: pin });
      const token = typeof result?.session_token === "string" ? result.session_token : "";
      if (result?.success !== true || !/^[a-f0-9]{64}$/i.test(token) || !result?.staff?.id) {
        return json({ success: false, message: result?.message || "ID Login atau PIN tidak sesuai." }, 401);
      }
      if (!["super_admin", "admin_manager"].includes(result.staff.role) || result.staff.is_active !== true) {
        await rpc(env, "staff_revoke_monitoring_session", { p_session_token: token }).catch(() => null);
        return json({ success: false, message: "Akses Manage hanya tersedia untuk super_admin atau admin_manager aktif." }, 403);
      }
      return json({ success: true, staff: result.staff }, 200, { "Set-Cookie": setCookie(token) });
    } catch {
      return json({ success: false, message: "Login Manage gagal diverifikasi oleh server." }, 503);
    }
  }
  if (method === "DELETE") {
    const token = readCookie(request);
    if (!token) return json({ success: true }, 200, { "Set-Cookie": clearCookie() });
    try {
      await rpc(env, "staff_revoke_monitoring_session", { p_session_token: token });
      return json({ success: true }, 200, { "Set-Cookie": clearCookie() });
    } catch {
      return json({ success: false, message: "Cookie dihapus, tetapi pencabutan sesi server belum terkonfirmasi." }, 503, { "Set-Cookie": clearCookie() });
    }
  }
  return json({ success: false, message: "Metode tidak didukung." }, 405, { Allow: "GET, POST, DELETE" });
}
