interface Env { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string }
interface PagesContext { request: Request; env: Env }
const COOKIE_NAME = "__Host-kitapandu_manage_session";

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, private", "Pragma": "no-cache",
  } });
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
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(args),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error("Permintaan pengelolaan akun gagal diproses.");
  return data;
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (!["GET", "POST"].includes(request.method)) return json({ success: false, message: "Metode tidak didukung." }, 405);
  if (request.method === "POST" && !sameOrigin(request)) return json({ success: false, message: "Permintaan lintas-origin ditolak." }, 403);
  const token = cookieToken(request);
  if (!token) return json({ success: false, message: "Sesi Manage tidak ditemukan." }, 401);
  try {
    const session = await rpc(env, "staff_validate_monitoring_session", { p_session_token: token });
    if (session?.success !== true || session?.staff?.is_active !== true || session?.staff?.role !== "super_admin") {
      return json({ success: false, message: "Pengelolaan akun hanya tersedia untuk super_admin aktif." }, 403);
    }
    if (request.method === "GET") {
      const result = await rpc(env, "manage_list_admin_managers", { p_session_token: token });
      return result?.success === true ? json(result) : json(result || { success: false, message: "Daftar Admin Manager gagal dimuat." }, 403);
    }

    let body: any;
    try { body = await request.json(); } catch { return json({ success: false, message: "Format permintaan tidak valid." }, 400); }
    const action = String(body?.action || "");
    let result: any;
    if (action === "create") {
      const loginId = typeof body?.loginId === "string" ? body.loginId.trim() : "";
      const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
      const role = body?.role === "super_admin" ? "super_admin" : body?.role === "admin_manager" ? "admin_manager" : "";
      if (!role) return json({ success: false, message: "Role akun tidak valid." }, 400);
      result = await rpc(env, "manage_create_staff_account", {
        p_session_token: token, p_login_id: loginId, p_full_name: fullName, p_role: role,
      });
    } else if (action === "update") {
      const staffId = typeof body?.staffId === "string" ? body.staffId : "";
      const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(staffId) || typeof body?.isActive !== "boolean") {
        return json({ success: false, message: "Data Admin Manager tidak valid." }, 400);
      }
      result = await rpc(env, "manage_update_admin_manager", {
        p_session_token: token, p_staff_id: staffId, p_full_name: fullName, p_is_active: body.isActive,
      });
    } else if (action === "reset_pin") {
      const staffId = typeof body?.staffId === "string" ? body.staffId : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(staffId)) {
        return json({ success: false, message: "Identitas Admin Manager tidak valid." }, 400);
      }
      result = await rpc(env, "manage_reset_admin_manager_pin", { p_session_token: token, p_staff_id: staffId });
    } else {
      return json({ success: false, message: "Aksi pengelolaan akun tidak dikenali." }, 400);
    }
    if (result?.success !== true) return json(result || { success: false, message: "Perubahan akun ditolak." }, 409);
    return json(result);
  } catch {
    return json({ success: false, message: "Layanan pengelolaan akun belum dapat dihubungi." }, 503);
  }
}
