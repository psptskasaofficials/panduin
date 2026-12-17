import { createClient } from "npm:@supabase/supabase-js@2";
import { normalizeV11AnswerKey } from "../../../src/lib/v1_1AssessmentAnswers.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

const createOpaqueToken = (): string => {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
};

const hashOpaqueToken = async (token: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
};

const supportedSubjects = ["Bahasa Indonesia", "Matematika"] as const;
type SupportedSubject = typeof supportedSubjects[number];

function getJakartaScheduleEnd(examDate: unknown, endTime: unknown): number | null {
  const date = typeof examDate === "string" ? examDate.trim() : "";
  const time = typeof endTime === "string" ? endTime.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(time)) {
    return null;
  }
  const normalizedTime = time.split(".")[0];
  const timestamp = Date.parse(`${date}T${normalizedTime}+07:00`);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function calculateAssessmentDeadline(
  nowMs: number,
  durationMinutes: unknown,
  tokenValidUntil: unknown,
  scheduleEndMs: number,
): string | null {
  const duration = Number(durationMinutes);
  if (!Number.isInteger(duration) || duration < 1 || duration > 240 || !Number.isFinite(nowMs) ||
      !Number.isFinite(scheduleEndMs)) return null;
  const limits = [nowMs + duration * 60_000, scheduleEndMs];
  if (tokenValidUntil != null) {
    const tokenExpiry = Date.parse(String(tokenValidUntil));
    if (!Number.isFinite(tokenExpiry)) return null;
    limits.push(tokenExpiry);
  }
  const deadline = Math.min(...limits);
  return deadline > nowMs ? new Date(deadline).toISOString() : null;
}

function safeOptions(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.slice(0, 12);
  if (value && typeof value === "object") {
    const candidate = (value as Record<string, unknown>).options;
    if (Array.isArray(candidate)) return candidate.slice(0, 12);
  }
  return [];
}

function shuffle<T>(values: T[]): T[] {
  const result = [...values];
  const random = new Uint32Array(1);
  for (let i = result.length - 1; i > 0; i--) {
    crypto.getRandomValues(random);
    const j = random[0] % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const MASTERY_LEVELS = [
  { key: "intervensi", label: "Intervensi" },
  { key: "level_0", label: "Level 0" },
  { key: "level_1_2", label: "Level 1–2" },
  { key: "cakap", label: "Cakap" },
  { key: "mahir", label: "Mahir" },
] as const;

async function buildMasterySnapshot(db: any, sessionId: string) {
  const [itemsResult, responsesResult] = await Promise.all([
    db.from("tka_v1_1_student_assessment_items")
      .select("id,question_id,question_payload").eq("session_id", sessionId),
    db.from("tka_v1_1_student_responses")
      .select("assessment_item_id,is_correct").eq("session_id", sessionId),
  ]);
  if (itemsResult.error || responsesResult.error) return null;

  const items = itemsResult.data || [];
  const responses = new Map<string, boolean | null>((responsesResult.data || []).map((row: any) => [String(row.assessment_item_id), row.is_correct] as [string, boolean | null]));
  const missingQuestionIds = [...new Set(items
    .filter((item: any) => !item.question_payload?.levelCode && item.question_id)
    .map((item: any) => item.question_id))];
  let questionLevels = new Map<string, string>();
  if (missingQuestionIds.length) {
    const levelsResult = await db.from("question_bank")
      .select("id,level_code,level,cognitive_level").in("id", missingQuestionIds);
    if (!levelsResult.error) {
      questionLevels = new Map<string, string>((levelsResult.data || []).map((row: any) => [
        String(row.id), String(row.level_code || row.level || row.cognitive_level || ""),
      ] as [string, string]));
    }
  }

  const aliases: Record<string, string> = {
    prasyarat: "intervensi", warrior: "intervensi",
    master: "level_0",
    level_1: "level_1_2", epic: "level_1_2",
    legend: "cakap",
    mythic: "mahir",
  };
  const counts = new Map<string, { total: number; correct: number }>(
    MASTERY_LEVELS.map((level) => [level.key, { total: 0, correct: 0 }] as [string, { total: number; correct: number }]),
  );
  for (const item of items) {
    const rawLevel = String(item.question_payload?.levelCode || questionLevels.get(String(item.question_id)) || "").trim().toLowerCase();
    const level = aliases[rawLevel] || rawLevel;
    if (!counts.has(level)) continue;
    const answerCorrect = responses.get(String(item.id));
    if (answerCorrect !== true && answerCorrect !== false) continue;
    const count = counts.get(level)!;
    count.total += 1;
    if (answerCorrect === true) count.correct += 1;
  }

  const levelBreakdown = MASTERY_LEVELS.map((level) => {
    const count = counts.get(level.key)!;
    const accuracyPct = count.total ? Math.round((count.correct / count.total) * 100) : null;
    return {
      key: level.key, label: level.label, total: count.total, correct: count.correct,
      accuracyPct, passed: count.total >= 2 && count.correct >= Math.ceil(count.total * 0.5),
    };
  });
  const hasEvidence = levelBreakdown.some((level) => level.total > 0);
  let masteryRank: string | null = null;
  if (hasEvidence) {
    if (!levelBreakdown[0].passed) masteryRank = "intervensi";
    else if (!levelBreakdown[1].passed) masteryRank = "level_0";
    else if (!levelBreakdown[2].passed) masteryRank = "level_1_2";
    else if (!levelBreakdown[3].passed) masteryRank = "cakap";
    else masteryRank = levelBreakdown[4].passed && levelBreakdown[4].correct > 0 ? "mahir" : "cakap";
  }
  return { levelBreakdown, masteryRank };
}


/**
 * Isolated V1.1 assessment delivery endpoint.
 *
 * This endpoint is intentionally disabled unless an operator explicitly enables
 * PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED in a dedicated V1.1 environment.
 * It does not call or modify any V1 exam RPC or history table.
 */
export function createAssessmentHandler(deps: {
  getEnv: (name: string) => string | undefined;
  createClientFactory?: (...args: any[]) => any;
}) {
  const readEnv = deps.getEnv;
  const makeClient = deps.createClientFactory ?? createClient;
  return async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, message: "Method tidak didukung." }, 405);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 65536) return json({ success: false, message: "Permintaan terlalu besar." }, 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid_body");
  } catch {
    return json({ success: false, message: "Format permintaan tidak valid." }, 400);
  }

  const action = body.action;
  if (!["validate_student_session", "verify_exam_token", "get_staff_reports", "start_assessment", "get_assessment", "save_responses", "submit_assessment", "get_result", "get_latest_result", "validate_assessment_session"].includes(String(action))) {
    return json({ success: false, message: "Aksi belum didukung." }, 400);
  }
  if (!["validate_student_session", "verify_exam_token", "get_staff_reports"].includes(String(action)) && readEnv("PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED") !== "true") {
    return json({ success: false, code: "V11_DIAGNOSTIC_DISABLED", message: "Asesmen diagnosis V1.1 belum diaktifkan." }, 503);
  }

  // Supabase publishable keys identify the project at the API gateway; they are
  // public identifiers, not user credentials. Do not require a Supabase Auth JWT
  // here: student access is authorized below by the opaque, database-validated
  // student/assessment session tokens. Keep the header-presence check as a guard
  // against malformed direct requests; the Supabase gateway validates the key.
  const apiKey = req.headers.get("apikey") || "";
  if (!apiKey) {
    return json({ success: false, message: "Kredensial aplikasi tidak valid." }, 401);
  }

  const supabaseUrl = readEnv("SUPABASE_URL");
  const serviceRoleKey = readEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ success: false, message: "Layanan asesmen V1.1 belum dikonfigurasi." }, 503);
  }

  const db = makeClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (action === "get_staff_reports") {
    const staffSessionToken = typeof body.staffSessionToken === "string" ? body.staffSessionToken.trim() : "";
    const isUuid = (value: unknown): value is string =>
      typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
    const supervisorId = isUuid(body.supervisorId) ? body.supervisorId : null;
    const schoolId = isUuid(body.schoolId) ? body.schoolId : null;
    const cycleId = isUuid(body.cycleId) ? body.cycleId : null;
    const scheduleId = isUuid(body.scheduleId) ? body.scheduleId : null;
    if (!/^[a-f0-9]{64}$/i.test(staffSessionToken)) {
      return json({ success: false, message: "Sesi staf tidak valid. Silakan masuk kembali." }, 401);
    }
    if (
      (body.supervisorId != null && body.supervisorId !== "" && !supervisorId) ||
      (body.schoolId != null && body.schoolId !== "" && !schoolId) ||
      (body.cycleId != null && body.cycleId !== "" && !cycleId) ||
      (body.scheduleId != null && body.scheduleId !== "" && !scheduleId)
    ) {
      return json({ success: false, message: "Filter laporan tidak valid." }, 400);
    }
    const staffTokenHash = await hashOpaqueToken(staffSessionToken);
    const { data: staffSession, error: staffSessionError } = await db.from("staff_monitoring_sessions")
      .select("staff_id")
      .eq("token_hash", `\\x${staffTokenHash}`)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (staffSessionError) return json({ success: false, message: "Sesi staf belum dapat diverifikasi." }, 503);
    if (!staffSession?.staff_id) return json({ success: false, message: "Sesi staf berakhir. Silakan masuk kembali." }, 401);

    const { data: staff, error: staffError } = await db.from("staff_accounts")
      .select("id,role,nama_lengkap,school_id,kelas_binaan,is_active")
      .eq("id", staffSession.staff_id).eq("is_active", true).maybeSingle();
    if (staffError || !staff || !["super_admin", "supervisor", "headmaster", "teacher"].includes(staff.role)) {
      return json({ success: false, message: "Akun staf tidak memiliki akses laporan." }, 403);
    }
    if (staff.role === "supervisor" && supervisorId && supervisorId !== staff.id) {
      return json({ success: false, message: "Filter wilayah berada di luar cakupan Pengawas." }, 403);
    }
    if (["headmaster", "teacher"].includes(staff.role) && schoolId && schoolId !== staff.school_id) {
      return json({ success: false, message: "Filter sekolah berada di luar satuan pendidikan Anda." }, 403);
    }

    const fetchAllRows = async (buildQuery: () => any) => {
      const rows: any[] = [];
      for (let offset = 0; offset < 50000; offset += 1000) {
        const { data, error } = await buildQuery().range(offset, offset + 999);
        if (error) return { data: null, error };
        const page = data || [];
        rows.push(...page);
        if (page.length < 1000) return { data: rows, error: null };
      }
      return { data: null, error: new Error("report_row_limit_exceeded") };
    };

    const schoolsResult = await fetchAllRows(() => {
      let query = db.from("schools")
        .select("id,npsn,nama_sekolah,jenjang,kecamatan,supervisor_id")
        .order("nama_sekolah", { ascending: true });
      if (staff.role === "supervisor") query = query.eq("supervisor_id", staff.id);
      if (staff.role === "headmaster" || staff.role === "teacher") query = query.eq("id", staff.school_id);
      if (staff.role === "super_admin" && supervisorId) query = query.eq("supervisor_id", supervisorId);
      if (schoolId) query = query.eq("id", schoolId);
      return query;
    });
    if (schoolsResult.error) return json({ success: false, message: "Daftar sekolah dalam cakupan laporan belum dapat dimuat." }, 503);
    const scopedSchools = schoolsResult.data || [];
    const schoolIds = scopedSchools.map((school: any) => school.id);
    if (!schoolIds.length) {
      return json({ success: true, meta: { role: staff.role, generatedAt: new Date().toISOString() }, students: [] });
    }

    if (scheduleId) {
      const { data: schedule, error: scheduleError } = await db.from("school_exam_schedules")
        .select("id,school_id,cycle_id").eq("id", scheduleId).maybeSingle();
      if (scheduleError) return json({ success: false, message: "Jadwal laporan belum dapat diverifikasi." }, 503);
      if (!schedule || !schoolIds.includes(schedule.school_id)) {
        return json({ success: false, message: "Jadwal berada di luar cakupan laporan Anda." }, 403);
      }
      if (cycleId && schedule.cycle_id && schedule.cycle_id !== cycleId) {
        return json({ success: false, message: "Filter siklus dan jadwal tidak sesuai." }, 400);
      }
    }

    const studentsResult = await fetchAllRows(() => db.from("students")
      .select("id,nama_siswa,kelas,school_id,teacher_id")
      .in("school_id", schoolIds)
      .order("kelas", { ascending: true }).order("nama_siswa", { ascending: true }));
    if (studentsResult.error) return json({ success: false, message: "Daftar murid dalam cakupan laporan belum dapat dimuat." }, 503);
    let scopedStudents = studentsResult.data || [];
    if (staff.role === "teacher") {
      scopedStudents = scopedStudents.filter((student: any) =>
        student.teacher_id === staff.id || !student.teacher_id ||
        (staff.kelas_binaan && student.kelas === staff.kelas_binaan)
      );
    }

    const supervisorIds = [...new Set(scopedSchools.map((school: any) => school.supervisor_id).filter(Boolean))];
    const supervisorNames = new Map<string, string>();
    if (supervisorIds.length) {
      const supervisorResult = await fetchAllRows(() => db.from("staff_accounts")
        .select("id,nama_lengkap").in("id", supervisorIds));
      if (supervisorResult.error) return json({ success: false, message: "Nama Pengawas belum dapat dimuat." }, 503);
      for (const row of supervisorResult.data || []) supervisorNames.set(String(row.id), String(row.nama_lengkap || ""));
    }
    const schoolById = new Map<string, any>(scopedSchools.map((school: any): [string, any] => [String(school.id), school]));
    const reportsByStudent = new Map<string, any[]>();
    const studentIds = scopedStudents.map((student: any) => String(student.id));

    for (let offset = 0; offset < studentIds.length; offset += 100) {
      const batchIds = studentIds.slice(offset, offset + 100);
      const diagnosticResult = await fetchAllRows(() => db.from("tka_v1_1_diagnostic_results")
        .select("id,session_id,student_id,school_id,jenjang,mapel,eligible_evidence,is_preliminary,result_payload,created_at")
        .in("student_id", batchIds));
      if (diagnosticResult.error) return json({ success: false, message: "Hasil diagnosis V1.1 belum dapat dimuat." }, 503);
      const resultRows = diagnosticResult.data || [];
      const sessionIds = [...new Set(resultRows.map((row: any) => row.session_id).filter(Boolean))];
      const sessionById = new Map<string, any>();
      for (let sessionOffset = 0; sessionOffset < sessionIds.length; sessionOffset += 100) {
        const sessionBatch = sessionIds.slice(sessionOffset, sessionOffset + 100);
        const sessionResult = await fetchAllRows(() => db.from("tka_v1_1_student_assessment_sessions")
          .select("id,cycle_id,schedule_id,submitted_at,status")
          .in("id", sessionBatch));
        if (sessionResult.error) return json({ success: false, message: "Riwayat sesi diagnosis V1.1 belum dapat dimuat." }, 503);
        for (const row of sessionResult.data || []) sessionById.set(String(row.id), row);
      }
      for (const result of resultRows) {
        const session = sessionById.get(String(result.session_id));
        if (!session || session.status !== "submitted") continue;
        if (cycleId && session.cycle_id !== cycleId) continue;
        if (scheduleId && session.schedule_id !== scheduleId) continue;
        const rows = reportsByStudent.get(String(result.student_id)) || [];
        const masterySnapshot = result.is_preliminary === true
          ? null
          : await buildMasterySnapshot(db, String(result.session_id));
        rows.push({
          id: result.id,
          mapel: result.mapel,
          jenjang: result.jenjang,
          eligibleEvidence: Number(result.eligible_evidence || 0),
          isPreliminary: result.is_preliminary === true,
          result: { ...(result.result_payload || {}), ...(masterySnapshot || {}) },
          submittedAt: session.submitted_at || result.created_at,
        });
        reportsByStudent.set(String(result.student_id), rows);
      }
    }

    const reportStudents = scopedStudents.map((student: any) => {
      const school = schoolById.get(String(student.school_id));
      const sessions = (reportsByStudent.get(String(student.id)) || [])
        .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
      return {
        id: student.id,
        nama_siswa: student.nama_siswa,
        kelas: student.kelas,
        school_id: student.school_id,
        nama_sekolah: school?.nama_sekolah || "",
        npsn: school?.npsn || "",
        jenjang: school?.jenjang || "",
        kecamatan: school?.kecamatan || "",
        supervisor_id: school?.supervisor_id || null,
        supervisor_nama: school?.supervisor_id
          ? supervisorNames.get(String(school.supervisor_id)) || (staff.role === "supervisor" ? staff.nama_lengkap : "")
          : "",
        sessions,
      };
    });
    return json({
      success: true,
      meta: {
        role: staff.role,
        generatedAt: new Date().toISOString(),
        cycleId: cycleId || null,
        scheduleId: scheduleId || null,
        schoolCount: scopedSchools.length,
        studentCount: reportStudents.length,
      },
      schools: scopedSchools.map((school: any) => ({
        id: school.id,
        npsn: school.npsn,
        nama_sekolah: school.nama_sekolah,
        jenjang: school.jenjang,
        kecamatan: school.kecamatan,
        supervisor_id: school.supervisor_id || null,
        supervisor_nama: school.supervisor_id ? supervisorNames.get(String(school.supervisor_id)) || "" : "",
      })),
      students: reportStudents,
    });
  }

  let studentId: string;
  let student: any;
  let school: any;
  let jenjang: string;
  let assessmentToken: string | null = null;
  let authenticatedAssessmentId: string | null = null;
  let examTokenId: string | null = null;
  let scheduleId: string | null = null;
  let cycleId: string | null = null;
  let expiresAt = "";

  if (action === "validate_student_session") {
    const nisn = typeof body.nisn === "string" ? body.nisn.trim() : "";
    const studentSessionToken = typeof body.studentSessionToken === "string" ? body.studentSessionToken.trim() : "";
    if (!/^[0-9]{5,20}$/.test(nisn)) {
      return json({ success: false, message: "NISN murid tidak valid." }, 400);
    }
    if (!/^[a-f0-9]{64}$/i.test(studentSessionToken)) {
      return json({ success: false, code: "STUDENT_LOGIN_REQUIRED", message: "Sesi login murid tidak valid. Silakan masuk kembali." }, 401);
    }

    // The opaque login token is stored as a SHA-256 bytea digest in Postgres.
    const loginTokenHash = await hashOpaqueToken(studentSessionToken);
    const { data: loginSession, error: loginSessionError } = await db
      .from("student_auth_sessions")
      .select("student_id,expires_at")
      .eq("token_hash", `\\x${loginTokenHash}`)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (loginSessionError) {
      return json({ success: false, code: "STUDENT_SESSION_VALIDATION_NOT_READY", message: "Validasi sesi login murid belum siap pada layanan V1.1." }, 503);
    }
    if (!loginSession?.student_id || !loginSession.expires_at) {
      return json({ success: false, code: "STUDENT_LOGIN_REQUIRED", message: "Sesi login murid tidak ditemukan, sudah berakhir, atau telah dicabut. Silakan masuk kembali." }, 401);
    }

    const { data: foundStudent, error: studentError } = await db.from("students")
      .select("id,school_id")
      .eq("nisn", nisn)
      .maybeSingle();
    if (studentError || !foundStudent?.id || String(foundStudent.id) !== String(loginSession.student_id) || !foundStudent.school_id) {
      return json({ success: false, code: "STUDENT_SESSION_MISMATCH", message: "Profil dan sesi login murid tidak cocok." }, 403);
    }
    const { data: foundSchool, error: schoolError } = await db.from("schools")
      .select("id,is_active")
      .eq("id", foundStudent.school_id)
      .maybeSingle();
    if (schoolError || !foundSchool || foundSchool.is_active !== true) {
      return json({ success: false, message: "Sekolah tidak aktif. Murid tidak dapat melanjutkan sesi." }, 403);
    }

    return json({
      success: true,
      student_id: foundStudent.id,
      expires_at: loginSession.expires_at,
    });
  }

  if (action === "verify_exam_token") {
    const nisn = typeof body.nisn === "string" ? body.nisn.trim() : "";
    const studentSessionToken = typeof body.studentSessionToken === "string" ? body.studentSessionToken.trim() : "";
    const examToken = typeof body.examToken === "string" ? body.examToken.trim().toUpperCase() : "";
    const requestedMapel = typeof body.mapel === "string" ? body.mapel.trim() : "";
    if (!/^[0-9]{5,20}$/.test(nisn) || !examToken || !supportedSubjects.includes(requestedMapel as SupportedSubject)) {
      return json({ success: false, message: "NISN, token ujian, atau mata pelajaran tidak valid." }, 400);
    }
    if (!/^[a-f0-9]{64}$/i.test(studentSessionToken)) {
      return json({ success: false, code: "STUDENT_LOGIN_REQUIRED", message: "Sesi login murid tidak valid. Silakan masuk kembali." }, 401);
    }

    // Resolve the student identity from the active login session before checking the exam token.
    const loginTokenHash = await hashOpaqueToken(studentSessionToken);
    const { data: loginSession, error: loginSessionError } = await db
      .from("student_auth_sessions")
      .select("student_id")
      .eq("token_hash", `\\x${loginTokenHash}`)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (loginSessionError) {
      return json({ success: false, code: "STUDENT_SESSION_VALIDATION_NOT_READY", message: "Validasi sesi login murid belum siap pada layanan V1.1." }, 503);
    }
    if (!loginSession?.student_id) {
      return json({ success: false, code: "STUDENT_LOGIN_REQUIRED", message: "Sesi login murid tidak ditemukan, sudah berakhir, atau telah dicabut. Silakan masuk kembali." }, 401);
    }

    const { data: verified, error: verifyError } = await db.rpc("student_verify_exam_token", {
      p_nisn: nisn,
      p_token_code: examToken,
      p_mapel: requestedMapel,
    });
    if (verifyError) {
      return json({
        success: false,
        code: "TOKEN_VERIFICATION_UNAVAILABLE",
        message: "Layanan verifikasi token sedang mengalami gangguan. Silakan coba kembali beberapa saat lagi.",
      }, 503);
    }
    if (!verified?.success) {
      const verificationMessage = String(
        verified?.message || "Token tidak valid, belum memasuki masa berlaku, atau tidak sesuai jadwal."
      );
      const normalizedMessage = verificationMessage.toLocaleLowerCase("id-ID");
      // The database verification RPC returns one specific reason. Keep its
      // closed-vs-expired classification intact for the student-facing message.
      const isExpired =
        /masa aktif token (telah|sudah) berakhir|masa berlaku token (telah|sudah) berakhir|token .*kedaluwarsa|token .*kadaluarsa|token .*expired/.test(normalizedMessage);
      const code = /token tidak ditemukan|token .*sudah terhapus/.test(normalizedMessage)
        ? "EXAM_TOKEN_NOT_FOUND"
        : isExpired
          ? "EXAM_TOKEN_EXPIRED"
          : /token sesi ujian (telah|sudah) ditutup|token .*ditutup/.test(normalizedMessage)
            ? "EXAM_TOKEN_CLOSED"
            : "EXAM_TOKEN_NOT_ELIGIBLE";
      return json({ success: false, code, message: verificationMessage });
    }

    const { data: foundStudent, error: studentError } = await db.from("students")
      .select("id,school_id")
      .eq("nisn", nisn)
      .maybeSingle();
    if (studentError || !foundStudent?.id || String(foundStudent.id) !== String(loginSession.student_id) || !foundStudent.school_id) {
      return json({ success: false, code: "STUDENT_SESSION_MISMATCH", message: "Login dan identitas murid pada token ujian tidak cocok." }, 403);
    }
    const { data: foundSchool, error: schoolError } = await db.from("schools")
      .select("id,is_active")
      .eq("id", foundStudent.school_id)
      .maybeSingle();
    if (schoolError || !foundSchool || foundSchool.is_active !== true) {
      return json({ success: false, message: "Sekolah tidak aktif. Murid tidak dapat memulai tes." }, 403);
    }

    return json({
      success: true,
      token_id: verified.token_id,
      schedule_id: verified.schedule_id,
      cycle_id: verified.cycle_id,
    });
  }

  if (action === "start_assessment") {
    const nisn = typeof body.nisn === "string" ? body.nisn.trim() : "";
    const studentSessionToken = typeof body.studentSessionToken === "string" ? body.studentSessionToken.trim() : "";
    const examToken = typeof body.examToken === "string" ? body.examToken.trim().toUpperCase() : "";
    const requestedMapel = typeof body.mapel === "string" ? body.mapel.trim() : "";
    if (!/^[0-9]{5,20}$/.test(nisn) || !examToken || !supportedSubjects.includes(requestedMapel as SupportedSubject)) {
      return json({ success: false, message: "NISN, token ujian, atau mata pelajaran tidak valid." }, 400);
    }
    if (!/^[a-f0-9]{64}$/i.test(studentSessionToken)) {
      return json({ success: false, code: "STUDENT_LOGIN_REQUIRED", message: "Sesi login murid tidak valid. Silakan masuk kembali." }, 401);
    }

    // Resolve identity from the login session digest. Never trust a client-supplied
    // student ID or NISN as proof of identity; the session token must be active.
    const loginTokenHash = await hashOpaqueToken(studentSessionToken);
    const { data: loginSession, error: loginSessionError } = await db
      .from("student_auth_sessions")
      .select("student_id")
      .eq("token_hash", `\\x${loginTokenHash}`)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (loginSessionError) {
      return json({ success: false, code: "STUDENT_SESSION_VALIDATION_NOT_READY", message: "Validasi sesi login murid belum siap pada layanan V1.1." }, 503);
    }
    if (!loginSession?.student_id) {
      return json({ success: false, code: "STUDENT_LOGIN_REQUIRED", message: "Sesi login murid tidak ditemukan, sudah berakhir, atau telah dicabut. Silakan masuk kembali." }, 401);
    }
    const authenticatedStudentId = String(loginSession.student_id);

    const { data: foundStudent, error: studentError } = await db.from("students")
      .select("id,school_id,kelas")
      .eq("nisn", nisn)
      .maybeSingle();
    if (studentError || !foundStudent?.id || !foundStudent.school_id) {
      return json({ success: false, message: "Profil murid atau sekolah belum dapat diverifikasi." }, 403);
    }
    if (String(foundStudent.id) !== authenticatedStudentId) {
      return json({ success: false, code: "STUDENT_SESSION_MISMATCH", message: "Login dan identitas pada token ujian tidak cocok." }, 403);
    }
    const { data: foundSchool, error: schoolError } = await db.from("schools")
      .select("id,jenjang,is_active")
      .eq("id", foundStudent.school_id)
      .maybeSingle();
    if (schoolError || !foundSchool || foundSchool.is_active !== true) {
      return json({ success: false, message: "Sekolah tidak aktif. Murid tidak dapat memulai tes." }, 403);
    }

    studentId = foundStudent.id;
    student = foundStudent;
    school = foundSchool;
    jenjang = String(school.jenjang || "").trim().toUpperCase();

    const { data: verified, error: verifyError } = await db.rpc("student_verify_exam_token", {
      p_nisn: nisn,
      p_token_code: examToken,
      p_mapel: requestedMapel,
    });
    let admission = verified;
    if (verifyError || !admission?.success) {
      // A previously admitted V1.1 session may be resumed after the token's
      // admission window closes. The exact token, student, school, subject and
      // existing session must all match; this path never creates a new session.
      const { data: priorToken, error: priorTokenError } = await db.from("exam_tokens")
        .select("id,school_id,mapel_scope,schedule_id,cycle_id")
        .eq("token_code", examToken)
        .maybeSingle();
      if (priorTokenError) {
        return json({ success: false, message: "Token ujian dan sesi sebelumnya belum dapat diverifikasi." }, 503);
      }
      const tokenMatchesStudent = priorToken &&
        (!priorToken.school_id || String(priorToken.school_id) === String(foundStudent.school_id)) &&
        String(priorToken.mapel_scope || "").trim().toLocaleLowerCase("id-ID") === requestedMapel.toLocaleLowerCase("id-ID");
      if (!tokenMatchesStudent) {
        return json({ success: false, message: admission?.message || "Token ujian belum dapat diverifikasi." }, 403);
      }
      const { data: priorSession, error: priorSessionError } = await db.from("tka_v1_1_student_assessment_sessions")
        .select("id,status")
        .eq("student_id", studentId)
        .eq("mapel", requestedMapel)
        .eq("exam_token_id", priorToken.id)
        .in("status", ["in_progress", "submitted"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (priorSessionError) {
        return json({ success: false, message: "Sesi ujian sebelumnya belum dapat diperiksa." }, 503);
      }
      if (!priorSession) {
        return json({ success: false, message: admission?.message || "Token ujian belum dapat diverifikasi." }, 403);
      }
      admission = {
        success: true,
        token_id: priorToken.id,
        schedule_id: priorToken.schedule_id,
        cycle_id: priorToken.cycle_id,
        resume_existing_session: true,
      };
    }

    examTokenId = typeof admission.token_id === "string" ? admission.token_id : null;
    scheduleId = typeof admission.schedule_id === "string" ? admission.schedule_id : null;
    cycleId = typeof admission.cycle_id === "string" ? admission.cycle_id : null;
    if (!examTokenId) return json({ success: false, message: "Identitas token ujian belum dapat diverifikasi." }, 503);
    if (!["SD", "SMP"].includes(jenjang)) {
      return json({ success: false, message: "Asesmen V1.1 hanya tersedia untuk SD dan SMP." }, 403);
    }

    assessmentToken = createOpaqueToken();
    const tokenHash = await hashOpaqueToken(assessmentToken);
    const { data: existing, error: existingError } = await db.from("tka_v1_1_student_assessment_sessions")
      .select("id,status,exam_token_id,expires_at,session_token_hash")
      .eq("student_id", studentId).eq("mapel", requestedMapel).eq("exam_token_id", examTokenId)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (existingError) return json({ success: false, message: "Status tes sebelumnya belum dapat diperiksa." }, 503);
    if (existing && existing.status === "submitted") {
      let rotateQuery = db.from("tka_v1_1_student_assessment_sessions")
        .update({ session_token_hash: tokenHash, updated_at: new Date().toISOString() })
        .eq("id", existing.id).eq("student_id", studentId).eq("status", "submitted");
      rotateQuery = existing.session_token_hash
        ? rotateQuery.eq("session_token_hash", existing.session_token_hash)
        : rotateQuery.is("session_token_hash", null);
      const { data: rotated, error: rotateError } = await rotateQuery.select("id").maybeSingle();
      if (rotateError) return json({ success: false, message: "Sesi tes sebelumnya belum dapat dipulihkan." }, 503);
      if (!rotated) return json({ success: false, code: "SESSION_REFRESHED_RETRY", message: "Sesi tes baru saja diperbarui dari perangkat lain. Masukkan kembali token ujian untuk melanjutkan." }, 409);
      return json({ success: true, alreadySubmitted: true, resumed: true, assessmentId: existing.id, assessmentToken });
    }
    if (existing && existing.status === "in_progress" &&
        existing.expires_at &&
        new Date(existing.expires_at).getTime() + 120_000 <= Date.now()) {
      const { error: finalizeError } = await db.rpc("tka_v1_1_submit_saved_assessment", {
        p_session_id: existing.id,
        p_student_id: studentId,
        p_after_grace: true,
      });
      if (finalizeError) {
        return json({ success: false, message: "Penyelesaian otomatis tes sebelumnya sedang diproses. Coba kembali sesaat lagi." }, 503);
      }
      return json({ success: true, alreadySubmitted: true, resumed: true, assessmentId: existing.id, assessmentToken });
    }
    if (existing && existing.status === "in_progress") {
      let rotateQuery = db.from("tka_v1_1_student_assessment_sessions")
        .update({ session_token_hash: tokenHash, updated_at: new Date().toISOString() })
        .eq("id", existing.id).eq("student_id", studentId).eq("status", "in_progress");
      rotateQuery = existing.session_token_hash
        ? rotateQuery.eq("session_token_hash", existing.session_token_hash)
        : rotateQuery.is("session_token_hash", null);
      const { data: rotated, error: rotateError } = await rotateQuery.select("id").maybeSingle();
      if (rotateError) return json({ success: false, message: "Jawaban tes sebelumnya belum dapat dipulihkan." }, 503);
      if (!rotated) return json({ success: false, code: "SESSION_REFRESHED_RETRY", message: "Sesi tes baru saja diperbarui dari perangkat lain. Masukkan kembali token ujian untuk melanjutkan." }, 409);
      return json({ success: true, resumed: true, assessmentId: existing.id, assessmentToken });
    }

    // Do not silently create a second open test for the same student and subject.
    // The partial unique index is the final concurrency guard; this preflight gives
    // students a recoverable explanation when the open session uses another token.
    const { data: otherOpenSession, error: otherOpenError } = await db.from("tka_v1_1_student_assessment_sessions")
      .select("id,exam_token_id,expires_at")
      .eq("student_id", studentId).eq("mapel", requestedMapel).eq("status", "in_progress")
      .maybeSingle();
    if (otherOpenError) return json({ success: false, message: "Status tes aktif belum dapat diperiksa." }, 503);
    if (otherOpenSession && otherOpenSession.expires_at &&
        new Date(otherOpenSession.expires_at).getTime() + 120_000 <= Date.now()) {
      const { error: finalizeError } = await db.rpc("tka_v1_1_submit_saved_assessment", {
        p_session_id: otherOpenSession.id,
        p_student_id: studentId,
        p_after_grace: true,
      });
      if (finalizeError) return json({ success: false, message: "Penyelesaian otomatis tes sebelumnya sedang diproses." }, 503);
    } else if (otherOpenSession) {
      return json({ success: false, code: "OTHER_OPEN_ASSESSMENT", message: "Masih ada tes yang sedang berlangsung untuk mata pelajaran ini. Gunakan token ujian yang sama seperti sebelumnya agar jawaban tersimpan dapat dilanjutkan." }, 409);
    }

    // Resolve the deadline from the verified token and its own school schedule.
    // Existing sessions returned above keep their original expires_at on resume.
    const { data: examTokenRow, error: examTokenError } = await db.from("exam_tokens")
      .select("exam_duration_minutes,valid_until,schedule_id,school_id")
      .eq("id", examTokenId).eq("school_id", student.school_id).maybeSingle();
    if (examTokenError || !examTokenRow ||
        String(examTokenRow.schedule_id || "") !== String(scheduleId || "")) {
      return json({ success: false, code: "EXAM_DURATION_UNAVAILABLE", message: "Pengaturan durasi token ujian belum dapat diverifikasi. Hubungi Guru." }, 503);
    }
    const durationMinutes = Number(examTokenRow.exam_duration_minutes);
    if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 240) {
      return json({ success: false, code: "EXAM_DURATION_UNAVAILABLE", message: "Durasi ujian pada token belum valid. Hubungi Guru." }, 503);
    }
    const { data: examSchedule, error: scheduleError } = await db.from("school_exam_schedules")
      .select("exam_date,end_time,school_id,is_active")
      .eq("id", scheduleId).eq("school_id", student.school_id).maybeSingle();
    if (scheduleError || !examSchedule || examSchedule.is_active === false) {
      return json({ success: false, code: "EXAM_SCHEDULE_UNAVAILABLE", message: "Jadwal ujian sekolah tidak dapat diverifikasi." }, 503);
    }
    const scheduleEndMs = getJakartaScheduleEnd(examSchedule.exam_date, examSchedule.end_time);
    if (scheduleEndMs == null) {
      return json({ success: false, code: "EXAM_SCHEDULE_UNAVAILABLE", message: "Batas akhir jadwal ujian belum valid." }, 503);
    }
    const resolvedExpiresAt = calculateAssessmentDeadline(
      Date.now(), durationMinutes, examTokenRow.valid_until, scheduleEndMs,
    );
    if (!resolvedExpiresAt) {
      return json({ success: false, code: "EXAM_WINDOW_ENDED", message: "Waktu ujian atau masa berlaku token telah berakhir." }, 409);
    }
    expiresAt = resolvedExpiresAt;
  } else {
    const suppliedToken = typeof body.assessmentToken === "string" ? body.assessmentToken.trim() : "";
    if (!/^[a-f0-9]{64}$/i.test(suppliedToken)) {
      return json({ success: false, message: "Sesi tes tidak valid. Masukkan kembali token ujian untuk melanjutkan." }, 401);
    }
    const tokenHash = await hashOpaqueToken(suppliedToken);
    const { data: session, error: sessionError } = await db.from("tka_v1_1_student_assessment_sessions")
      .select("id,student_id,school_id,jenjang,mapel,status,expires_at")
      .eq("session_token_hash", tokenHash).maybeSingle();
    if (sessionError) return json({ success: false, message: "Validasi sesi tes sementara terganggu." }, 503);
    if (!session) return json({ success: false, code: "ASSESSMENT_SESSION_REPLACED", message: "Sesi tes telah diperbarui dari tab atau perangkat lain." }, 401);
    if (!["in_progress", "submitted"].includes(session.status)) {
      return json({ success: false, message: "Sesi tes tidak lagi aktif." }, 409);
    }
    // The opaque assessment token remains valid for the locked grace-period
    // submit and server finalization. Answer editing is enforced separately by
    // the autosave RPC, which rejects writes at expires_at.
    authenticatedAssessmentId = session.id;
    studentId = session.student_id;
    const { data: foundStudent, error: studentError } = await db.from("students")
      .select("id,school_id,kelas").eq("id", studentId).maybeSingle();
    if (studentError || !foundStudent || foundStudent.school_id !== session.school_id) {
      return json({ success: false, message: "Profil murid tidak dapat diverifikasi." }, 403);
    }
    const { data: foundSchool, error: schoolError } = await db.from("schools")
      .select("id,jenjang,is_active").eq("id", session.school_id).maybeSingle();
    if (schoolError || !foundSchool || foundSchool.is_active !== true) {
      return json({ success: false, message: "Sekolah tidak aktif. Akses tes dihentikan." }, 403);
    }
    student = foundStudent;
    school = foundSchool;
    jenjang = String(foundSchool.jenjang || "").trim().toUpperCase();
    assessmentToken = suppliedToken;
  }

  if (!["SD", "SMP"].includes(jenjang)) {
    return json({ success: false, message: "Asesmen V1.1 hanya tersedia untuk SD dan SMP." }, 403);
  }

  if (action === "validate_assessment_session") {
    const requestedAssessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    if (!authenticatedAssessmentId || requestedAssessmentId !== authenticatedAssessmentId) {
      return json({ success: false, code: "ASSESSMENT_SESSION_REPLACED", message: "Sesi tes tidak lagi menjadi sesi aktif." }, 409);
    }
    const { data: activeSession, error: activeSessionError } = await db.from("tka_v1_1_student_assessment_sessions")
      .select("id,status,expires_at").eq("id", authenticatedAssessmentId).eq("student_id", studentId).maybeSingle();
    if (activeSessionError) return json({ success: false, message: "Validasi sesi ujian sementara terganggu." }, 503);
    if (!activeSession) {
      return json({ success: false, code: "ASSESSMENT_SESSION_ENDED", message: "Sesi ujian tidak ditemukan." }, 409);
    }
    if (activeSession.status === "submitted") {
      // A scheduled or browser-triggered finalizer may have completed the
      // assessment while this tab is still showing its grace-period screen.
      return json({ success: true, valid: true, submitted: true });
    }
    if (activeSession.status !== "in_progress") {
      return json({ success: false, code: "ASSESSMENT_SESSION_ENDED", message: "Sesi ujian tidak lagi aktif." }, 409);
    }
    // Expiry locks answer editing; the session remains valid through the
    // 120-second submission grace window and until server finalization.
    return json({ success: true, valid: true });
  }

  if (action === "get_latest_result") {
    const { data: result, error } = await db.from("tka_v1_1_diagnostic_results")
      .select("id,session_id,student_id,school_id,jenjang,mapel,eligible_evidence,is_preliminary,result_payload,created_at")
      .eq("session_id", authenticatedAssessmentId)
      .eq("student_id", studentId).eq("school_id", student.school_id).maybeSingle();
    if (error) return json({ success: false, message: "Hasil diagnosis terakhir belum dapat dimuat." }, 503);
    if (!result) return json({ success: false, code: "NO_DIAGNOSTIC_RESULT", message: "Belum ada hasil diagnosis yang tersimpan." }, 404);
    return json({ success: true, result });
  }

  if (action === "get_result") {
    const requestedAssessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    if (authenticatedAssessmentId && requestedAssessmentId !== authenticatedAssessmentId) {
      return json({ success: false, message: "Asesmen tidak ditemukan untuk sesi tes ini." }, 404);
    }
    const assessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(assessmentId)) {
      return json({ success: false, message: "ID asesmen tidak valid." }, 400);
    }
    const { data: result, error } = await db.from("tka_v1_1_diagnostic_results")
      .select("id,session_id,student_id,school_id,jenjang,mapel,eligible_evidence,is_preliminary,result_payload,created_at")
      .eq("session_id", assessmentId).eq("student_id", studentId)
      .eq("school_id", student.school_id).maybeSingle();
    if (error) return json({ success: false, message: "Hasil diagnosis belum dapat dimuat." }, 503);
    if (!result) return json({ success: false, message: "Hasil diagnosis belum tersedia." }, 404);
    const masterySnapshot = await buildMasterySnapshot(db, assessmentId);
    const resultPayload = masterySnapshot
      ? { ...(result.result_payload || {}), ...masterySnapshot }
      : result.result_payload;
    return json({ success: true, result: { ...result, result_payload: resultPayload } });
  }

  if (action === "save_responses") {
    const requestedAssessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    if (authenticatedAssessmentId && requestedAssessmentId !== authenticatedAssessmentId) {
      return json({ success: false, message: "Asesmen tidak ditemukan untuk sesi tes ini." }, 404);
    }
    const assessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    const answers = body.answers;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(assessmentId)) {
      return json({ success: false, message: "ID asesmen tidak valid." }, 400);
    }
    if (!Array.isArray(answers) || answers.length > 60) {
      return json({ success: false, message: "Format jawaban belum valid." }, 400);
    }
    const { data: saved, error: saveError } = await db.rpc("tka_v1_1_save_student_assessment_responses", {
      p_session_id: assessmentId,
      p_student_id: studentId,
      p_answers: answers,
    });
    if (saveError) {
      const message = saveError.message || "";
      if (message.includes("assessment_not_found")) return json({ success: false, message: "Asesmen tidak ditemukan." }, 404);
      if (message.includes("assessment_not_in_progress")) return json({ success: false, message: "Asesmen tidak lagi dapat menerima jawaban." }, 409);
      if (message.includes("expired")) return json({ success: false, code: "ASSESSMENT_EXPIRED", message: "Waktu asesmen telah berakhir." }, 409);
      return json({ success: false, message: "Jawaban sementara belum dapat disimpan." }, 503);
    }
    if (saved?.expired) {
      return json({ success: false, code: "ASSESSMENT_EXPIRED", message: "Waktu asesmen telah berakhir." }, 409);
    }
    return json({ success: true, savedCount: saved?.savedCount ?? 0, savedAt: new Date().toISOString() });
  }

  if (action === "submit_assessment") {
    const requestedAssessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    if (authenticatedAssessmentId && requestedAssessmentId !== authenticatedAssessmentId) {
      return json({ success: false, message: "Asesmen tidak ditemukan untuk sesi tes ini." }, 404);
    }
    const assessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    const answers = body.answers;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(assessmentId)) {
      return json({ success: false, message: "ID asesmen tidak valid." }, 400);
    }
    if (!Array.isArray(answers) || answers.length > 60) {
      return json({ success: false, message: "Format jawaban tidak valid." }, 400);
    }

    const { data: submissionSession, error: submissionSessionError } = await db
      .from("tka_v1_1_student_assessment_sessions")
      .select("id,status,expires_at")
      .eq("id", assessmentId)
      .eq("student_id", studentId)
      .maybeSingle();
    if (submissionSessionError) {
      return json({ success: false, message: "Status pengiriman ujian belum dapat diverifikasi." }, 503);
    }
    if (!submissionSession) {
      return json({ success: false, message: "Asesmen tidak ditemukan." }, 404);
    }

    let submitted: any = null;
    let submitError: any = null;
    const deadlineMs = new Date(submissionSession.expires_at).getTime();
    if (!Number.isFinite(deadlineMs)) {
      return json({ success: false, message: "Batas waktu asesmen tidak valid." }, 503);
    }

    if (submissionSession.status === "submitted") {
      // Replay-safe: the canonical RPC returns the existing stored result.
      const replay = await db.rpc("tka_v1_1_submit_student_assessment", {
        p_session_id: assessmentId,
        p_student_id: studentId,
        p_answers: [],
      });
      submitted = replay.data;
      submitError = replay.error;
    } else if (submissionSession.status !== "in_progress") {
      return json({ success: false, code: "ASSESSMENT_SESSION_ENDED", message: "Asesmen tidak lagi dapat dikirim." }, 409);
    } else if (Date.now() >= deadlineMs) {
      // At/after the deadline the browser payload is ignored. The RPC submits
      // only the last answer snapshot committed before expires_at.
      const afterGrace = Date.now() >= deadlineMs + 120_000;
      const savedSubmit = await db.rpc("tka_v1_1_submit_saved_assessment", {
        p_session_id: assessmentId,
        p_student_id: studentId,
        p_after_grace: afterGrace,
      });
      submitted = savedSubmit.data;
      submitError = savedSubmit.error;
    } else {
      if (answers.some((answer: any) => answer && answer.isFlagged === true)) {
        return json({ success: false, code: "UNRESOLVED_DOUBT_FLAGS", message: "Masih ada jawaban yang ragu, periksa kembali." }, 409);
      }
      const normalSubmit = await db.rpc("tka_v1_1_submit_student_assessment", {
        p_session_id: assessmentId,
        p_student_id: studentId,
        p_answers: answers,
      });
      submitted = normalSubmit.data;
      submitError = normalSubmit.error;
    }

    if (submitError) {
      const message = submitError.message || "";
      if (message.includes("unresolved_doubt_flags")) return json({ success: false, code: "UNRESOLVED_DOUBT_FLAGS", message: "Masih ada jawaban yang ragu, periksa kembali." }, 409);
      if (message.includes("assessment_not_found")) {
        return json({ success: false, message: "Asesmen tidak ditemukan." }, 404);
      }
      if (message.includes("assessment_not_in_progress")) {
        return json({ success: false, message: "Asesmen tidak dapat dikirim dalam status saat ini." }, 409);
      }
      if (message.includes("assessment_grace_not_finished")) {
        return json({ success: false, code: "ASSESSMENT_GRACE_ACTIVE", message: "Masa toleransi pengiriman masih berlangsung." }, 409);
      }
      if (message.includes("assessment_not_in_grace_window")) {
        return json({ success: false, code: "ASSESSMENT_NOT_EXPIRED", message: "Batas waktu utama belum tercapai pada server. Coba kembali sesaat lagi." }, 409);
      }
      if (message.includes("assessment_item_package_incomplete")) {
        return json({ success: false, message: "Paket asesmen tidak lengkap; hubungi Guru." }, 409);
      }
      if (message.includes("assessment") && message.includes("expired")) {
        return json({ success: false, code: "ASSESSMENT_GRACE_EXPIRED", message: "Masa pengiriman jawaban telah berakhir." }, 409);
      }
      if (message.includes("duplicate") || message.includes("malformed") ||
          message.includes("not_in_assessment") || message.includes("too_large") ||
          submitError.code === "22023") {
        return json({ success: false, message: "Data jawaban tidak valid." }, 400);
      }
      return json({ success: false, message: "Jawaban belum dapat diproses. Pastikan migrasi toleransi V1.1 telah diterapkan." }, 503);
    }
    if (submitted?.expired) {
      return json({ success: false, code: "ASSESSMENT_GRACE_EXPIRED", message: "Masa pengiriman jawaban telah berakhir." }, 409);
    }
    return json({
      success: true,
      alreadySubmitted: submitted?.alreadySubmitted === true,
      result: submitted?.result ?? null,
    }, submitted?.alreadySubmitted === true ? 200 : 201);
  }

  if (action === "get_assessment") {
    const requestedAssessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    if (authenticatedAssessmentId && requestedAssessmentId !== authenticatedAssessmentId) {
      return json({ success: false, message: "Asesmen tidak ditemukan untuk sesi tes ini." }, 404);
    }
    const assessmentId = typeof body.assessmentId === "string" ? body.assessmentId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(assessmentId)) {
      return json({ success: false, message: "ID asesmen tidak valid." }, 400);
    }
    const { data: assessment, error } = await db.from("tka_v1_1_student_assessment_sessions")
      .select("id,student_id,school_id,jenjang,mapel,framework_version_id,status,started_at,expires_at,submitted_at")
      .eq("id", assessmentId).eq("student_id", studentId).maybeSingle();
    if (error) return json({ success: false, message: "Data asesmen belum tersedia." }, 503);
    if (!assessment || assessment.school_id !== student.school_id) {
      return json({ success: false, message: "Asesmen tidak ditemukan." }, 404);
    }
    if (assessment.status !== "in_progress") {
      return json({ success: false, message: "Asesmen sudah berakhir." }, 409);
    }
    const assessmentDeadlineMs = new Date(assessment.expires_at).getTime();
    if (!Number.isFinite(assessmentDeadlineMs)) {
      return json({ success: false, message: "Batas waktu asesmen tidak valid." }, 503);
    }
    if (Date.now() >= assessmentDeadlineMs + 120_000) {
      const { error: finalizeError } = await db.rpc("tka_v1_1_submit_saved_assessment", {
        p_session_id: assessment.id,
        p_student_id: studentId,
        p_after_grace: true,
      });
      if (finalizeError) {
        return json({ success: false, message: "Penyelesaian otomatis asesmen sedang diproses." }, 503);
      }
      return json({ success: false, code: "ASSESSMENT_GRACE_ENDED", message: "Masa toleransi telah berakhir dan jawaban tersimpan sedang difinalisasi." }, 409);
    }
    // Keep the session loadable after the answer deadline only during the
    // 120-second locked grace window so the student can review and confirm.
    const { data: items, error: itemError } = await db.from("tka_v1_1_student_assessment_items")
      .select("id,position,question_id,mapping_id,competency_node_id,question_payload").eq("session_id", assessment.id).order("position");
    if (itemError) return json({ success: false, message: "Butir asesmen belum dapat dimuat." }, 503);
    const itemRows = items || [];
    if (!itemRows.length) {
      return json({ success: false, message: "Paket asesmen tidak memiliki butir yang dapat disajikan." }, 409);
    }

    // Recheck every release predicate immediately before question delivery. A gate,
    // mapping, framework, or question-status change cancels the whole undelivered session.
    const questionIds = [...new Set(itemRows.map((item: any) => item.question_id))];
    const mappingIds = [...new Set(itemRows.map((item: any) => item.mapping_id))];
    const nodeIds = [...new Set(itemRows.map((item: any) => item.competency_node_id))];
    const [gatesResult, mappingsResult, questionsResult, nodesResult, frameworkResult] = await Promise.all([
      db.from("tka_v1_1_question_release_gate").select("question_id")
        .in("question_id", questionIds).eq("review_status", "content_pass")
        .eq("jenjang", assessment.jenjang).eq("mapel", assessment.mapel),
      db.from("tka_question_competency_mappings").select("id,question_id,competency_node_id")
        .in("id", mappingIds).eq("mapping_role", "primary").eq("mapping_status", "approved"),
      db.from("question_bank").select("id")
        .in("id", questionIds).eq("jenjang", assessment.jenjang).eq("mapel", assessment.mapel)
        .eq("is_active", true).eq("is_official_exam", true).is("school_id", null),
      db.from("tka_competency_nodes").select("id,framework_version_id")
        .in("id", nodeIds).in("node_type", ["subkompetensi", "subelemen"]),
      db.from("tka_framework_versions").select("id")
        .eq("id", assessment.framework_version_id).eq("jenjang", assessment.jenjang)
        .eq("mapel", assessment.mapel).eq("status", "verified").maybeSingle(),
    ]);
    if (gatesResult.error || mappingsResult.error || questionsResult.error ||
        nodesResult.error || frameworkResult.error) {
      return json({ success: false, message: "Status kelayakan paket belum dapat diverifikasi." }, 503);
    }

    const releasedSet = new Set((gatesResult.data || []).map((row: any) => row.question_id));
    const mappingById = new Map((mappingsResult.data || []).map((row: any) => [row.id, row]));
    const activeQuestionSet = new Set((questionsResult.data || []).map((row: any) => row.id));
    const nodeById = new Map((nodesResult.data || []).map((row: any) => [row.id, row]));
    const packageStillEligible = Boolean(frameworkResult.data) && itemRows.every((item: any) => {
      const mapping: any = mappingById.get(item.mapping_id);
      const node: any = nodeById.get(item.competency_node_id);
      return releasedSet.has(item.question_id) &&
        activeQuestionSet.has(item.question_id) &&
        mapping?.question_id === item.question_id &&
        mapping?.competency_node_id === item.competency_node_id &&
        node?.framework_version_id === assessment.framework_version_id;
    });

    if (!packageStillEligible) {
      const { error: cancelError } = await db.from("tka_v1_1_student_assessment_sessions")
        .update({ status: "cancelled" }).eq("id", assessment.id).eq("student_id", studentId)
        .eq("status", "in_progress");
      if (cancelError) return json({ success: false, message: "Paket asesmen tidak dapat disajikan." }, 503);
      await db.from("tka_v1_1_diagnostic_events").insert({
        session_id: assessment.id, student_id: studentId, event_type: "session_cancelled",
        event_payload: { reason: "eligibility_changed_before_delivery" },
      });
      return json({ success: false, code: "ASSESSMENT_RELEASE_REVOKED", message: "Kelayakan salah satu butir berubah. Sesi dibatalkan dan soal tidak disajikan." }, 409);
    }

    const { data: savedRows, error: savedRowsError } = await db.from("tka_v1_1_student_responses")
      .select("assessment_item_id,answer_payload,is_flagged")
      .eq("session_id", assessment.id);
    if (savedRowsError) return json({ success: false, message: "Jawaban tersimpan belum dapat dipulihkan." }, 503);
    const savedAnswers = (savedRows || [])
      .map((row: any) => ({ itemId: row.assessment_item_id, answer: row.answer_payload, isFlagged: row.is_flagged === true }));

    return json({
      success: true,
      assessment: {
        id: assessment.id, mapel: assessment.mapel, jenjang: assessment.jenjang,
        startedAt: assessment.started_at, expiresAt: assessment.expires_at,
        items: itemRows.map((item: any) => ({ itemId: item.id, position: item.position, ...item.question_payload })),
      },
      savedAnswers,
    });
  }

  const mapel = typeof body.mapel === "string" ? body.mapel.trim() : "";
  if (!supportedSubjects.includes(mapel as SupportedSubject)) {
    return json({ success: false, message: "Mata pelajaran tidak didukung." }, 400);
  }

  // Start from approved primary mappings only. The release gate, framework provenance,
  // official shared-bank status, and school/level/subject scope are all checked server-side.
  const { data: mappings, error: mappingError } = await db.from("tka_question_competency_mappings")
    .select("id,question_id,competency_node_id")
    .eq("mapping_role", "primary").eq("mapping_status", "approved");
  if (mappingError) return json({ success: false, message: "Pemetaan kompetensi belum dapat diverifikasi." }, 503);
  if (!mappings?.length) return json({ success: false, code: "NO_ELIGIBLE_QUESTIONS", message: "Belum tersedia soal yang memenuhi seluruh syarat diagnosis." }, 409);

  const nodeIds = [...new Set(mappings.map((m: any) => m.competency_node_id))];
  const { data: nodes, error: nodeError } = await db.from("tka_competency_nodes")
    .select("id,node_type,label,framework_version_id")
    .in("id", nodeIds).in("node_type", ["subkompetensi", "subelemen"]);
  if (nodeError) return json({ success: false, message: "Kerangka kompetensi belum dapat diverifikasi." }, 503);
  const frameworkIds = [...new Set((nodes || []).map((n: any) => n.framework_version_id))];
  const { data: frameworks, error: frameworkError } = await db.from("tka_framework_versions")
    .select("id,jenjang,mapel,status").in("id", frameworkIds)
    .eq("jenjang", jenjang).eq("mapel", mapel).eq("status", "verified");
  if (frameworkError) return json({ success: false, message: "Status kerangka resmi belum dapat diverifikasi." }, 503);

  // One assessment stores one framework version. If several verified versions
  // exist for the same level/subject, do not mix them or guess which is current.
  if ((frameworks || []).length !== 1) {
    return json({
      success: false, code: "V11_FRAMEWORK_VERSION_AMBIGUOUS",
      message: "Versi kerangka terverifikasi belum tunggal untuk mata pelajaran ini.",
    }, 409);
  }
  const nodeById = new Map((nodes || []).map((n: any) => [n.id, n]));
  const validFrameworkIds = new Set((frameworks || []).map((f: any) => f.id));
  const validMappings = mappings.filter((m: any) => {
    const node: any = nodeById.get(m.competency_node_id);
    return node && validFrameworkIds.has(node.framework_version_id);
  });
  if (!validMappings.length) {
    return json({ success: false, code: "NO_ELIGIBLE_QUESTIONS", message: "Belum tersedia soal yang memenuhi seluruh syarat diagnosis." }, 409);
  }
  const mappingCounts = new Map<string, number>();
  for (const mapping of validMappings) {
    mappingCounts.set(mapping.question_id, (mappingCounts.get(mapping.question_id) || 0) + 1);
  }
  if ([...mappingCounts.values()].some((count) => count !== 1)) {
    return json({
      success: false, code: "V11_PRIMARY_MAPPING_AMBIGUOUS",
      message: "Sebagian soal memiliki lebih dari satu primary mapping yang disetujui.",
    }, 409);
  }

  const questionIds = [...new Set(validMappings.map((m: any) => m.question_id))];
  const { data: gates, error: gateError } = await db.from("tka_v1_1_question_release_gate")
    .select("question_id").in("question_id", questionIds).eq("review_status", "content_pass")
    .eq("jenjang", jenjang).eq("mapel", mapel);
  if (gateError) return json({ success: false, message: "Gate kelayakan soal belum dapat diverifikasi." }, 503);
  const releasedIds = new Set((gates || []).map((g: any) => g.question_id));
  const eligibleMappings = validMappings.filter((m: any) => releasedIds.has(m.question_id));
  const eligibleQuestionIds = [...new Set(eligibleMappings.map((m: any) => m.question_id))];
  if (!eligibleQuestionIds.length) {
    return json({ success: false, code: "NO_ELIGIBLE_QUESTIONS", message: "Belum tersedia soal yang memenuhi seluruh syarat diagnosis." }, 409);
  }

  const { data: questions, error: questionError } = await db.from("question_bank")
    .select("id,jenjang,mapel,question_type,level_code,cognitive_level,stimulus_type,question_text,options_json,stimulus_content,stimulus_data,stimulus_payload,correct_answer,explanation_text,is_active,is_official_exam,school_id")
    .in("id", eligibleQuestionIds).eq("jenjang", jenjang).eq("mapel", mapel)
    .eq("is_active", true).eq("is_official_exam", true).is("school_id", null);
  if (questionError) return json({ success: false, message: "Bank soal belum dapat dimuat." }, 503);

  const mappingByQuestion = new Map(eligibleMappings.map((m: any) => [m.question_id, m]));
  const nodeLabelById = new Map((nodes || []).map((n: any) => [n.id, n.label]));
  const supportedQuestions = (questions || []).filter((q: any) => {
    const options = safeOptions(q.options_json);
    return options.length >= 2 && options.length <= 12 &&
      options.every((option) => typeof option === "string") &&
      normalizeV11AnswerKey(q.question_type, q.correct_answer, options.length) !== null;
  });
  const targetQuestionCount = 30;
  if (supportedQuestions.length < targetQuestionCount) {
    return json({
      success: false, code: "INSUFFICIENT_ELIGIBLE_QUESTIONS",
      message: `Paket ujian membutuhkan 30 soal layak, tetapi baru tersedia ${supportedQuestions.length}. Ujian belum dimulai agar hasil diagnosis tidak bias.`,
      requiredCount: targetQuestionCount, availableCount: supportedQuestions.length,
    }, 409);
  }
  const prepared = shuffle(supportedQuestions).slice(0, targetQuestionCount).map((q: any, index: number) => {
      const mapping: any = mappingByQuestion.get(q.id);
      const node: any = mapping && nodeById.get(mapping.competency_node_id);
      const safePayload = {
        questionId: q.id, questionType: q.question_type, levelCode: q.level_code || q.cognitive_level || null, stimulusType: q.stimulus_type,
        stimulus: q.stimulus_content ?? q.stimulus_data ?? q.stimulus_payload ?? null, questionText: q.question_text ?? "",
        options: safeOptions(q.options_json), competencyNodeId: mapping?.competency_node_id,
        competencyLabel: nodeLabelById.get(mapping?.competency_node_id) || "",
      };
      return {
        questionId: q.id, mappingId: mapping.id, competencyNodeId: mapping.competency_node_id,
        position: index + 1, question_payload: safePayload,
        answer_key: normalizeV11AnswerKey(q.question_type, q.correct_answer, safeOptions(q.options_json).length),
      };
    });
  if (!prepared.length) {
    return json({ success: false, code: "NO_ELIGIBLE_QUESTIONS", message: "Belum tersedia soal siap pakai untuk asesmen." }, 409);
  }

  const frameworkId = (nodeById.get(prepared[0].competencyNodeId) as any)?.framework_version_id;
  // expiresAt is calculated from the verified token duration and schedule above.
  const itemRows = prepared.map((item) => ({
    question_id: item.questionId,
    mapping_id: item.mappingId,
    competency_node_id: item.competencyNodeId,
    position: item.position,
    question_payload: item.question_payload,
    answer_key: item.answer_key,
  }));
  const { data: created, error: createError } = await db.rpc("tka_v1_1_create_student_assessment", {
    p_session: {
      student_id: studentId, school_id: student.school_id, jenjang, mapel,
      framework_version_id: frameworkId, expires_at: expiresAt,
      exam_token_id: examTokenId, schedule_id: scheduleId, cycle_id: cycleId,
      session_token_hash: assessmentToken ? await hashOpaqueToken(assessmentToken) : null,
    },
    p_items: itemRows,
  });
  const assessment = created?.session;
  const insertedItems = created?.items;
  if (createError || !assessment || !Array.isArray(insertedItems) || insertedItems.length !== itemRows.length) {
    const message = createError?.message || "";
    if (message.includes("duplicate") || message.includes("unique") || createError?.code === "23505") {
      return json({ success: false, message: "Sesi asesmen belum dapat dibuat. Periksa apakah masih ada sesi terbuka." }, 409);
    }
    return json({ success: false, message: "Sesi dan butir asesmen gagal disiapkan secara utuh. Silakan coba kembali." }, 503);
  }

  return json({
    success: true,
    assessment: {
      id: assessment.id, mapel, jenjang, startedAt: assessment.started_at, expiresAt: assessment.expires_at,
    },
    assessmentToken,
  }, 201);
};
}

const assessmentHandler = createAssessmentHandler({
  getEnv: (name) => Deno.env.get(name),
  createClientFactory: createClient,
});

if (import.meta.main) Deno.serve(assessmentHandler);
