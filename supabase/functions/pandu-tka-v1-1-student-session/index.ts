import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

/**
 * V1.1-only student session boundary.
 *
 * The browser sends the opaque token returned by student_login_and_profile.
 * The token is never logged, persisted by this function, or returned to the caller.
 * This endpoint deliberately does not touch legacy exam RPCs or student history.
 */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, message: "Method tidak didukung." }, 405);

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) {
    return json({ success: false, message: "Kredensial aplikasi tidak tersedia." }, 401);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 2048) return json({ success: false, message: "Permintaan terlalu besar." }, 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid_body");
  } catch {
    return json({ success: false, message: "Format permintaan tidak valid." }, 400);
  }

  if (body.action !== "validate_student_session") {
    return json({ success: false, message: "Aksi tidak dikenal." }, 400);
  }

  const sessionToken = typeof body.sessionToken === "string" ? body.sessionToken.trim() : "";
  // student_login_and_profile issues 32 random bytes encoded as 64 lowercase hex chars.
  if (!/^[a-f0-9]{64}$/i.test(sessionToken)) {
    return json({ success: false, message: "Sesi murid tidak valid atau telah berakhir." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ success: false, message: "Layanan sesi V1.1 belum dikonfigurasi." }, 503);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // This RPC hashes the opaque token and checks revocation + expiry in the database.
  // The V1.1 migration grants EXECUTE to service_role only; no function body is changed.
  const { data: studentId, error: sessionError } = await admin.rpc("student_session_student_id", {
    p_session_token: sessionToken,
  });
  if (sessionError) {
    // Fail closed while the isolated V1.1 permission migration is still pending.
    return json({ success: false, code: "V11_SESSION_VALIDATION_NOT_READY", message: "Validasi sesi V1.1 belum diaktifkan pada lingkungan ini." }, 503);
  }
  if (typeof studentId !== "string" || !studentId) {
    return json({ success: false, message: "Sesi murid tidak valid atau telah berakhir." }, 401);
  }

  const { data: student, error: studentError } = await admin.from("students")
    .select("id,school_id,kelas")
    .eq("id", studentId)
    .maybeSingle();
  if (studentError) {
    return json({ success: false, message: "Profil murid belum dapat diverifikasi." }, 503);
  }
  if (!student?.school_id) {
    return json({ success: false, message: "Profil murid tidak aktif." }, 403);
  }

  const { data: school, error: schoolError } = await admin.from("schools")
    .select("id,jenjang,is_active")
    .eq("id", student.school_id)
    .maybeSingle();
  if (schoolError) {
    return json({ success: false, message: "Data sekolah belum dapat diverifikasi." }, 503);
  }
  if (!school || school.is_active !== true) {
    return json({ success: false, message: "Sekolah tidak aktif." }, 403);
  }

  const jenjang = String(school.jenjang || "").trim().toUpperCase();
  if (!["SD", "SMP"].includes(jenjang)) {
    return json({ success: false, message: "Diagnosis V1.1 saat ini hanya tersedia untuk SD dan SMP." }, 403);
  }

  return json({
    success: true,
    student: {
      id: student.id,
      schoolId: student.school_id,
      kelas: student.kelas,
      jenjang,
    },
    session: { valid: true },
  });
});
