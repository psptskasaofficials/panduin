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
  if (!["list", "applications", "mutate", "audit"].includes(String(body?.action))) {
    return json({ success: false, message: "Aksi Manage tidak dikenali." }, 400);
  }
  try {
    const session = await rpc(env, "manage_validate_session", { p_session_token: token });
    if (session?.success !== true || session?.staff?.is_active !== true || !["super_admin", "admin_manager"].includes(session?.staff?.role)) {
      return json({ success: false, message: "Akses ditolak. Sesi super_admin aktif diperlukan." }, 403);
    }
    if (body?.action === "list" && session.staff.role === "admin_manager") {
      const overview = await rpc(env, "manage_list_school_premium_subscriptions", { p_session_token: token });
      if (overview?.success !== true) return json({ success: false, message: "Status Premium gagal dimuat." }, 503);
      return json(overview, 200);
    }
    if (body?.action === "applications") {
      const applications = await rpc(env, "admin_list_school_premium_applications", { p_session_token: token });
      if (applications?.success !== true) return json({ success: false, message: "Daftar pengajuan Premium gagal dimuat." }, 503);
      return json(applications, 200);
    }
    if (body?.action === "mutate") {
      if (session.staff.role !== "super_admin") return json({ success: false, message: "Hanya super_admin yang dapat mengubah status Premium." }, 403);
      const schoolId = typeof body?.schoolId === "string" ? body.schoolId : "";
      const mutation = typeof body?.mutation === "string" ? body.mutation : "";
      const note = typeof body?.internalNote === "string" ? body.internalNote.trim() : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(schoolId)) {
        return json({ success: false, message: "Identitas sekolah tidak valid." }, 400);
      }
      if (!["activate", "extend", "cancel", "reject_application"].includes(mutation)) {
        return json({ success: false, message: "Jenis perubahan Premium tidak valid." }, 400);
      }
      if (["cancel", "reject_application"].includes(mutation) && note.length < 8) {
        return json({ success: false, message: "Alasan pembatalan atau penolakan minimal 8 karakter." }, 400);
      }
      const startsAt = typeof body?.startsAt === "string" ? body.startsAt : null;
      const endsAt = typeof body?.endsAt === "string" ? body.endsAt : null;
      if (mutation === "activate") {
        const startMs = startsAt ? Date.parse(startsAt) : NaN;
        const endMs = endsAt ? Date.parse(endsAt) : NaN;
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs || endMs <= Date.now()) {
          return json({ success: false, message: "Tanggal mulai dan akhir Premium tidak valid." }, 400);
        }
      }
      if (mutation === "extend" && (!endsAt || !Number.isFinite(Date.parse(endsAt)) || Date.parse(endsAt) <= Date.now())) {
        return json({ success: false, message: "Tanggal akhir baru tidak valid." }, 400);
      }
      const result = await rpc(env, "admin_manage_school_premium_subscription", {
        p_session_token: token,
        p_school_id: schoolId,
        p_action: mutation,
        p_starts_at: mutation === "activate" ? startsAt : null,
        p_ends_at: ["activate", "extend"].includes(mutation) ? endsAt : null,
        p_internal_note: note || null,
      });
      if (result?.success !== true) return json(result || { success: false, message: "Perubahan Premium ditolak." }, 409);
      return json(result, 200);
    }
    if (body?.action === "audit") {
      const schoolId = typeof body?.schoolId === "string" ? body.schoolId : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(schoolId)) {
        return json({ success: false, message: "Identitas sekolah tidak valid." }, 400);
      }
      const events = await rpc(env, "admin_list_school_premium_subscription_events", {
        p_session_token: token, p_school_id: schoolId,
      });
      if (events?.success !== true) return json({ success: false, message: "Riwayat Premium gagal dimuat." }, 503);
      return json(events, 200);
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
