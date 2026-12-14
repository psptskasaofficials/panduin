interface Env { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string }
interface PagesContext { request: Request; env: Env }
const COOKIE_NAME = "__Host-kitapandu_manage_session";

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private" } });
}
function cookieToken(request: Request) {
  const part = (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE_NAME + "="));
  const token = part?.slice(COOKIE_NAME.length + 1) || "";
  return /^[a-f0-9]{64}$/i.test(token) ? token : null;
}
async function rpc(env: Env, name: string, args: Record<string, unknown>) {
  const base = env.VITE_SUPABASE_URL?.replace(/\/$/, "");
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("Konfigurasi layanan belum tersedia.");
  const response = await fetch(base + "/rest/v1/rpc/" + name, {
    method: "POST", headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error("Sesi tidak dapat diverifikasi.");
  return data;
}
export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) return json({ success: false, message: "Permintaan lintas-origin ditolak." }, 403);
    } catch {
      return json({ success: false, message: "Origin permintaan tidak valid." }, 403);
    }
  }
  if (request.method !== "POST") return json({ success: false, message: "Metode tidak didukung." }, 405);
  const token = cookieToken(request);
  if (!token) return json({ success: false, message: "Sesi Manage tidak ditemukan." }, 401);
  let body: any;
  try { body = await request.json(); } catch { return json({ success: false, message: "Permintaan tidak valid." }, 400); }
  // Mutations stay disabled until the atomic Premium transaction and audit migration are reviewed.
  if (body?.action !== "list" && body?.action !== "applications") return json({ success: false, message: "Perubahan status Premium belum dibuka pada Preview ini." }, 409);
  try {
    const session = await rpc(env, "staff_validate_monitoring_session", { p_session_token: token });
    if (session?.success !== true || session?.staff?.is_active !== true || session?.staff?.role !== "super_admin") {
      return json({ success: false, message: "Akses ditolak. Sesi super_admin aktif diperlukan." }, 403);
    }
    if (body?.action === "applications") {
      const applications = await rpc(env, "admin_list_school_premium_applications", { p_session_token: token });
      if (applications?.success !== true) return json({ success: false, message: "Daftar pengajuan Premium gagal dimuat." }, 503);
      return json(applications, 200);
    }
    const base = env.VITE_SUPABASE_URL?.replace(/\/$/, "");
    const key = env.VITE_SUPABASE_ANON_KEY;
    if (!base || !key) return json({ success: false, message: "Konfigurasi layanan belum tersedia." }, 503);
    const response = await fetch(base + "/functions/v1/panduin-api", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "admin_list_school_premium_subscriptions", adminSessionToken: token }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) return json({ success: false, message: "Daftar Premium gagal dimuat." }, 503);
    return json(data || { success: false, message: "Respons layanan tidak valid." }, 200);
  } catch {
    return json({ success: false, message: "Layanan Manage belum dapat dihubungi." }, 503);
  }
}
