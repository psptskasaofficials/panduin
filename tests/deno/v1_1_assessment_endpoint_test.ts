import { calculateAssessmentDeadline, createAssessmentHandler } from "../../supabase/functions/pandu-tka-v1-1-assessment/index.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function makeRequest(body: Record<string, unknown>) {
  return new Request("https://example.test/functions/v1/pandu-tka-v1-1-assessment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Supabase publishable keys are project identifiers, not user JWTs.
      "apikey": "sb_publishable-test-key",
    },
    body: JSON.stringify(body),
  });
}

const env = (name: string) => ({
  PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED: "true",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "server-only-secret",
} as Record<string, string>)[name];

async function hashToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}

function makeFakeClient(options: {
  schoolActive?: boolean;
  existingSession?: Record<string, unknown> | null;
  tokenSession?: Record<string, unknown> | null;
  result?: Record<string, unknown> | null;
  activeSession?: Record<string, unknown> | null;
  rotateConflict?: boolean;
  authSession?: Record<string, unknown> | null;
  authSessionError?: boolean;
  verifyTokenResult?: Record<string, unknown> | null;
  verifyTokenError?: boolean;
  assessment?: Record<string, unknown>;
  assessmentItems?: Array<Record<string, unknown>>;
  approvedMappings?: Array<Record<string, unknown>>;
  releaseState?: { gate?: boolean; mapping?: boolean; question?: boolean; node?: boolean; framework?: boolean };
} = {}) {
  const queries: Array<{ table: string; filters: Array<[string, unknown]>; operation: string; payload?: unknown }> = [];
  const rpcCalls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const updates: Array<{ table: string; payload: unknown; filters: Array<[string, unknown]> }> = [];
  const student = { id: "student-from-server", school_id: "school-1", kelas: "6" };
  const school = { id: "school-1", jenjang: "SD", is_active: options.schoolActive ?? true };
  const authSession = options.authSession === undefined
    ? { student_id: student.id, expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString() }
    : options.authSession;
  const result = options.result ?? {
    id: "result-1",
    session_id: "11111111-1111-4111-8111-111111111111",
    student_id: student.id,
    school_id: school.id,
    mapel: "Matematika",
    result_payload: { eligibleEvidence: 3, competencies: [] },
  };

  const client = {
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcCalls.push({ name, args });
      if (name === "student_verify_exam_token") {
        return {
          data: options.verifyTokenResult === undefined
            ? { success: true, token_id: "exam-token-1", schedule_id: "schedule-1", cycle_id: "cycle-1" }
            : options.verifyTokenResult,
          error: options.verifyTokenError ? new Error("verification_rpc_unavailable") : null,
        };
      }
      if (name === "tka_v1_1_save_student_assessment_responses") {
        return { data: { expired: false, savedCount: 2 }, error: null };
      }
      if (name === "tka_v1_1_submit_student_assessment") {
        return {
          data: { alreadySubmitted: false, result: { eligibleEvidence: 3, competencies: [] } },
          error: null,
        };
      }
      if (name === "tka_v1_1_submit_saved_assessment") {
        return { data: { success: true, alreadySubmitted: false }, error: null };
      }
      if (name === "tka_v1_1_create_student_assessment") {
        return {
          data: {
            session: {
              id: "created-session-1",
              started_at: new Date().toISOString(),
              expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
            },
            items: [{ id: "created-item-1", position: 1, question_payload: { questionText: "fixture" } }],
          },
          error: null,
        };
      }
      throw new Error("Unexpected RPC " + name);
    },
    from: (table: string) => {
      let operation = "select";
      let payload: unknown;
      const filters: Array<[string, unknown]> = [];
      const query: any = {
        select: (_columns: string) => query,
        eq: (column: string, value: unknown) => { filters.push([column, value]); return query; },
        in: (column: string, value: unknown) => { filters.push([column, value]); return query; },
        is: (column: string, value: unknown) => { filters.push([column, value]); return query; },
        gt: (column: string, value: unknown) => { filters.push([column, value]); return query; },
        order: (_column: string, _options?: unknown) => query,
        limit: (_count: number) => query,
        update: (value: unknown) => { operation = "update"; payload = value; return query; },
        insert: (value: unknown) => { operation = "insert"; payload = value; return query; },
        maybeSingle: async () => {
          queries.push({ table, filters: [...filters], operation, payload });
          if (table === "student_auth_sessions") {
            const revoked = filters.some(([key, value]) => key === "revoked_at" && value === null) &&
              Boolean((authSession as any)?.revoked_at);
            const expiryFilter = filters.some(([key]) => key === "expires_at");
            const expired = expiryFilter && Boolean((authSession as any)?.expires_at) &&
              new Date(String((authSession as any).expires_at)).getTime() <= Date.now();
            return {
              data: options.authSessionError || revoked || expired ? null : authSession,
              error: options.authSessionError ? new Error("student_auth_sessions_unavailable") : null,
            };
          }
          if (table === "students") return { data: student, error: null };
          if (table === "schools") return { data: school, error: null };
          if (table === "exam_tokens") return {
            data: {
              exam_duration_minutes: 60,
              valid_until: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
              schedule_id: "schedule-1",
              school_id: "school-1",
            },
            error: null,
          };
          if (table === "school_exam_schedules") return {
            data: {
              exam_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
              end_time: "23:59:59",
              school_id: "school-1",
              is_active: true,
            },
            error: null,
          };
          if (table === "tka_v1_1_student_assessment_sessions") {
            if (operation === "update") {
              updates.push({ table, payload, filters: [...filters] });
              return { data: options.rotateConflict ? null : { id: options.existingSession?.id ?? "session-1" }, error: null };
            }
            if (filters.some(([key]) => key === "session_token_hash")) return { data: options.tokenSession ?? null, error: null };
            if (filters.some(([key]) => key === "id")) return { data: options.assessment ?? null, error: null };
            if (filters.some(([key]) => key === "exam_token_id")) return { data: options.existingSession ?? null, error: null };
            if (filters.some(([key, value]) => key === "status" && value === "in_progress")) {
              return { data: options.activeSession ?? null, error: null };
            }
          }
          if (table === "tka_framework_versions") {
            return { data: options.releaseState?.framework === false ? null : { id: "framework-1" }, error: null };
          }
          if (table === "tka_v1_1_diagnostic_results") {
            const studentFilter = filters.find(([key]) => key === "student_id");
            const schoolFilter = filters.find(([key]) => key === "school_id");
            const sessionFilter = filters.find(([key]) => key === "session_id");
            const matches = (!studentFilter || studentFilter[1] === result.student_id) &&
              (!schoolFilter || schoolFilter[1] === result.school_id) &&
              (!sessionFilter || sessionFilter[1] === result.session_id);
            return { data: matches ? result : null, error: null };
          }
          return { data: null, error: null };
        },
        then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) => {
          queries.push({ table, filters: [...filters], operation, payload });
          if (operation === "update") updates.push({ table, payload, filters: [...filters] });
          const releaseState = options.releaseState ?? {};
          const rowsByTable: Record<string, unknown[]> = {
            tka_v1_1_student_assessment_items: options.assessmentItems ?? [{
              id: "item-1", position: 1, question_id: "question-1", mapping_id: "mapping-1",
              competency_node_id: "node-1", question_payload: { questionText: "fixture" },
            }],
            tka_v1_1_question_release_gate: releaseState.gate === false ? [] : [{ question_id: "question-1" }],
            tka_question_competency_mappings: releaseState.mapping === false ? [] : (options.approvedMappings ?? [{
              id: "mapping-1", question_id: "question-1", competency_node_id: "node-1",
              mapping_role: "primary", mapping_status: "approved",
            }]),
            question_bank: releaseState.question === false ? [] : [{ id: "question-1" }],
            tka_competency_nodes: releaseState.node === false ? [] : [{
              id: "node-1", framework_version_id: "framework-1",
            }],
            tka_v1_1_student_responses: [],
            tka_v1_1_diagnostic_events: [],
          };
          return Promise.resolve({ data: rowsByTable[table] ?? [], error: null }).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return { client, queries, rpcCalls, updates };
}

Deno.test("Assessment deadline respects token duration, token validity, and school schedule end", () => {
  const now = Date.parse("2026-12-17T12:00:00.000Z");
  const durationOnly = calculateAssessmentDeadline(now, 30, null, now + 120 * 60 * 1000);
  assert(durationOnly === new Date(now + 30 * 60 * 1000).toISOString(), "30 minutes must remain 30 minutes");

  const tokenCapped = calculateAssessmentDeadline(now, 60, new Date(now + 20 * 60 * 1000).toISOString(), now + 120 * 60 * 1000);
  assert(tokenCapped === new Date(now + 20 * 60 * 1000).toISOString(), "Token validity must cap the deadline");

  const scheduleCapped = calculateAssessmentDeadline(now, 60, null, now + 15 * 60 * 1000);
  assert(scheduleCapped === new Date(now + 15 * 60 * 1000).toISOString(), "Schedule end must cap the deadline");

  assert(calculateAssessmentDeadline(now, 0, null, now + 60 * 60 * 1000) === null, "Invalid duration must fail closed");
  assert(calculateAssessmentDeadline(now, 30, null, now - 1) === null, "An ended schedule must fail closed");
});

Deno.test("V1.1 assessment endpoint remains disabled unless explicitly enabled", async () => {
  let clientCreated = false;
  const handler = createAssessmentHandler({
    getEnv: () => undefined,
    createClientFactory: () => {
      clientCreated = true;
      throw new Error("Database client must not be created while disabled");
    },
  });
  const response = await handler(makeRequest({ action: "start_assessment" }));
  const payload = await response.json();
  assert(response.status === 503, "Disabled endpoint must return 503");
  assert(payload.code === "V11_DIAGNOSTIC_DISABLED", "Disabled endpoint must return stable disabled code");
  assert(!clientCreated, "Disabled endpoint must not connect to Supabase");
});

Deno.test("V1.1 staff report endpoint rejects malformed staff sessions before database reads", async () => {
  const { client, queries } = makeFakeClient();
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "get_staff_reports",
    staffSessionToken: "not-a-valid-staff-session",
  }));
  const payload = await response.json();
  assert(response.status === 401 && payload.success === false,
    "A malformed staff session must not access diagnostic reports");
  assert(queries.length === 0, "Malformed staff session must be rejected before any database reads");
});

Deno.test("Normal login is not required to create or validate a student session token", async () => {
  const { client, queries, rpcCalls } = makeFakeClient();
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({ action: "get_latest_result", assessmentToken: "not-a-test-token" }));
  assert(response.status === 401, "Malformed test token must be rejected");
  assert(queries.length === 0, "Malformed test token must be rejected before data access");
  assert(rpcCalls.length === 0, "No login-session RPC may be called");
});


Deno.test("Student session restore validates the persisted token without asking for a password", async () => {
  const studentSessionToken = "a".repeat(64);
  const { client, queries, rpcCalls } = makeFakeClient();
  const handler = createAssessmentHandler({
    getEnv: (name) => name === "PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED" ? undefined : env(name),
    createClientFactory: () => client,
  });
  const response = await handler(makeRequest({
    action: "validate_student_session",
    nisn: "1234567890",
    studentSessionToken,
  }));
  const payload = await response.json();
  const sessionQuery = queries.find((query) => query.table === "student_auth_sessions");
  assert(response.status === 200 && payload.success === true, "A valid login session should restore while diagnostic UI is disabled");
  assert(payload.student_id === "student-from-server", "Restored identity must come from the server session");
  assert(typeof payload.expires_at === "string", "The server must return the authoritative session expiry");
  const expectedByteaHash = `\\x${await hashToken(studentSessionToken)}`;
  assert(sessionQuery?.filters.some(([column, value]) => column === "token_hash" && value === expectedByteaHash),
    "The SHA-256 digest must use Postgres bytea hex encoding");
  assert(sessionQuery?.filters.some(([column, value]) => column === "revoked_at" && value === null),
    "Revoked sessions must not be restored");
  assert(sessionQuery?.filters.some(([column]) => column === "expires_at"),
    "Expired sessions must not be restored");
  assert(rpcCalls.length === 0, "Session restore must not re-run password login or any login RPC");
});

Deno.test("Student session restore rejects a token that belongs to a different cached NISN", async () => {
  const { client, queries } = makeFakeClient({
    authSession: {
      student_id: "different-student-id",
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "validate_student_session",
    nisn: "1234567890",
    studentSessionToken: "b".repeat(64),
  }));
  const payload = await response.json();
  assert(response.status === 403 && payload.code === "STUDENT_SESSION_MISMATCH",
    "A cached profile must not be restored with another student's token");
  assert(queries.some((query) => query.table === "students"),
    "The server must bind the supplied NISN to the session owner");
});

Deno.test("Exam-token verification uses the active student session through the server endpoint", async () => {
  const { client, queries, rpcCalls } = makeFakeClient();
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "verify_exam_token",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 200 && payload.success === true, "A valid student session and exam token should verify");
  assert(rpcCalls.some((call) => call.name === "student_verify_exam_token"), "Token verification must run server-side");
  assert(queries.some((query) => query.table === "student_auth_sessions"), "The login session must be checked before token verification");
  assert(queries.some((query) => query.table === "students"), "The NISN must be bound to the authenticated student");
});

Deno.test("Invalid exam token returns the specific server validation message as a normal response", async () => {
  const { client } = makeFakeClient({
    verifyTokenResult: { success: false, message: "Token sesi ujian telah ditutup oleh Guru." },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "verify_exam_token",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 200, "A token validation failure should remain a normal JSON response");
  assert(payload.success === false && payload.code === "EXAM_TOKEN_CLOSED", "Closed token must return its specific stable code");
  assert(payload.message === "Token sesi ujian telah ditutup oleh Guru.", "The specific validation reason must be preserved");
});

Deno.test("Expired exam token returns a distinct code and the server validation message", async () => {
  const { client } = makeFakeClient({
    verifyTokenResult: { success: false, message: "Masa aktif token sudah berakhir. Hubungi Guru untuk token sesi berikutnya." },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "verify_exam_token",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-EXPIRED",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 200 && payload.code === "EXAM_TOKEN_EXPIRED", "Expired token must have its own code");
  assert(payload.message === "Masa aktif token sudah berakhir. Hubungi Guru untuk token sesi berikutnya.", "Expired token reason must be preserved exactly as returned by the database");
});

Deno.test("Unknown exam token returns a distinct code and the server validation message", async () => {
  const { client } = makeFakeClient({
    verifyTokenResult: { success: false, message: "Token tidak ditemukan atau sudah terhapus karena di luar jadwal." },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "verify_exam_token",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-UNKNOWN",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 200 && payload.code === "EXAM_TOKEN_NOT_FOUND", "Unknown token must have its own code");
  assert(payload.message.includes("Token tidak ditemukan"), "Unknown token reason must be preserved");
});

Deno.test("Exam-token verification infrastructure failure is distinct from an invalid token", async () => {
  const { client } = makeFakeClient({ verifyTokenError: true });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "verify_exam_token",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 503, "A verification service failure must return 503");
  assert(payload.code === "TOKEN_VERIFICATION_UNAVAILABLE", "Infrastructure failure must not be mislabeled as invalid token");
});

Deno.test("Exam-token verification rejects a session belonging to another student", async () => {
  const { client, queries, rpcCalls } = makeFakeClient({
    authSession: { student_id: "different-student-id" },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "verify_exam_token",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 403 && payload.code === "STUDENT_SESSION_MISMATCH", "A mismatched student session must be rejected");
  assert(rpcCalls.length === 1, "Only the token check may run; no assessment session may be created");
  assert(!queries.some((query) => query.table === "tka_v1_1_student_assessment_sessions"), "Verification must not create an assessment session");
});

Deno.test("V1.1 assessment start requires an active student login session", async () => {
  const { client, queries } = makeFakeClient();
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 401 && payload.code === "STUDENT_LOGIN_REQUIRED",
    "Assessment start without a login token must be rejected");
  assert(queries.length === 0, "Invalid login token must be rejected before database access");
});


Deno.test("V1.1 assessment start fails closed when student session storage is unavailable", async () => {
  const { client } = makeFakeClient({ authSessionError: true });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 503 && payload.code === "STUDENT_SESSION_VALIDATION_NOT_READY",
    "Missing session storage or permissions must fail closed as a service readiness error");
});

Deno.test("V1.1 assessment start binds the exam NISN to the authenticated student session", async () => {
  const { client, queries } = makeFakeClient({
    authSession: { student_id: "different-student-id" },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 403 && payload.code === "STUDENT_SESSION_MISMATCH",
    "A valid login token for another student must not start this exam");
  assert(!queries.some((query) => query.table === "tka_v1_1_student_assessment_sessions"),
    "A mismatched login session must not create or resume an assessment");
});

Deno.test("Tokenized test start rejects schools that are not explicitly active", async () => {
  const { client, queries, rpcCalls } = makeFakeClient({ schoolActive: false });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  assert(response.status === 403, "Inactive school must block test start");
  assert(!rpcCalls.some((call) => call.name === "student_verify_exam_token"), "Inactive schools must be rejected before exam-token verification");
  assert(!queries.some((query) => query.table === "tka_v1_1_student_assessment_sessions"), "No test session may be created for an inactive school");
});

Deno.test("A test-scoped opaque token is issued only after exam-token verification and resumes the same open test", async () => {
  const { client, queries, rpcCalls, updates } = makeFakeClient({
    existingSession: {
      id: "11111111-1111-4111-8111-111111111111",
      status: "in_progress",
      exam_token_id: "exam-token-1",
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 200 && payload.resumed === true, "Open test must resume instead of starting over");
  assert(/^[a-f0-9]{64}$/.test(payload.assessmentToken), "A fresh opaque test-scoped token must be issued");
  assert(payload.assessmentId === "11111111-1111-4111-8111-111111111111", "The same assessment must be resumed");
  assert(rpcCalls.some((call) => call.name === "student_verify_exam_token"), "Exam token must be checked before session creation");
  const loginQuery = queries.find((query) => query.table === "student_auth_sessions");
  assert(loginQuery?.filters.some(([column, value]) => column === "revoked_at" && value === null),
    "Revoked login sessions must be excluded");
  assert(loginQuery?.filters.some(([column]) => column === "expires_at"),
    "Expired login sessions must be excluded");
  assert(updates.some((update) => update.table === "tka_v1_1_student_assessment_sessions" &&
    (update.payload as any).session_token_hash !== payload.assessmentToken), "Only a hash of the test token may be stored");
});


Deno.test("A different exam token cannot create a second open test for the same subject", async () => {
  const { client, rpcCalls } = makeFakeClient({
    activeSession: {
      id: "22222222-2222-4222-8222-222222222222",
      exam_token_id: "another-exam-token",
      expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 409 && payload.code === "OTHER_OPEN_ASSESSMENT", "A different open test must be reported as a recoverable conflict");
  assert(!rpcCalls.some((call) => call.name === "tka_v1_1_create_student_assessment"), "No second session may be created through the atomic RPC");
});

Deno.test("Concurrent session recovery uses compare-and-swap and rejects a stale rotation", async () => {
  const { client, updates } = makeFakeClient({
    existingSession: {
      id: "11111111-1111-4111-8111-111111111111",
      status: "in_progress",
      exam_token_id: "exam-token-1",
      session_token_hash: "previous-token-hash",
    },
    rotateConflict: true,
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    studentSessionToken: "a".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 409 && payload.code === "SESSION_REFRESHED_RETRY", "A stale concurrent token rotation must not return an unusable token");
  assert(updates.some((update) => update.filters.some(([column, value]) => column === "session_token_hash" && value === "previous-token-hash")), "Rotation must compare against the previously observed token hash");
});

Deno.test("Saved responses are written using the student identity resolved from the test-scoped token", async () => {
  const assessmentToken = "a".repeat(64);
  const { client, rpcCalls } = makeFakeClient({
    tokenSession: {
      id: "11111111-1111-4111-8111-111111111111",
      student_id: "student-from-server",
      school_id: "school-1",
      jenjang: "SD",
      mapel: "Matematika",
      status: "in_progress",
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "save_responses",
    assessmentToken,
    assessmentId: "11111111-1111-4111-8111-111111111111",
    studentId: "attacker-selected-student",
    answers: [{ itemId: "80000000-0000-4000-8000-000000000001", answer: 1 }],
  }));
  const payload = await response.json();
  const saveCall = rpcCalls.find((call) => call.name === "tka_v1_1_save_student_assessment_responses");
  assert(response.status === 200 && payload.savedCount === 2, "Draft responses should be persisted");
  assert(saveCall?.args.p_student_id === "student-from-server", "Save RPC must use server-resolved student identity");
  assert(saveCall?.args.p_session_id === "11111111-1111-4111-8111-111111111111", "Save RPC must be bound to the authenticated test session");
});

Deno.test("Latest result lookup is scoped to the student and school bound to the test token", async () => {
  const assessmentToken = "b".repeat(64);
  const tokenHash = await hashToken(assessmentToken);
  const { client, queries } = makeFakeClient({
    tokenSession: {
      id: "11111111-1111-4111-8111-111111111111",
      student_id: "student-from-server",
      school_id: "school-1",
      jenjang: "SD",
      mapel: "Matematika",
      status: "submitted",
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "get_latest_result",
    assessmentToken,
    studentId: "attacker-selected-student",
    schoolId: "attacker-selected-school",
  }));
  const payload = await response.json();
  const sessionQuery = queries.find((query) => query.table === "tka_v1_1_student_assessment_sessions");
  const resultQuery = queries.find((query) => query.table === "tka_v1_1_diagnostic_results");
  assert(response.status === 200, "Latest result for the test token owner should be returned");
  assert(payload.result.student_id === "student-from-server", "Returned result must belong to token owner");
  assert(sessionQuery?.filters.some(([column, value]) => column === "session_token_hash" && value === tokenHash), "Session must be resolved from the token hash");
  assert(resultQuery?.filters.some(([column, value]) => column === "student_id" && value === "student-from-server"), "Result query must filter by server-resolved student");
  assert(resultQuery?.filters.some(([column, value]) => column === "school_id" && value === "school-1"), "Result query must filter by verified school");
  assert(resultQuery?.filters.some(([column, value]) => column === "session_id" && value === "11111111-1111-4111-8111-111111111111"), "Latest result lookup must remain bound to the exact assessment session token");
  assert(!resultQuery?.filters.some(([column, value]) => column === "student_id" && value === "attacker-selected-student"), "Client-supplied identity must be ignored");
});

Deno.test("A test token cannot retrieve a different assessment result for the same student", async () => {
  const assessmentToken = "c".repeat(64);
  const { client, queries } = makeFakeClient({
    tokenSession: {
      id: "11111111-1111-4111-8111-111111111111",
      student_id: "student-from-server",
      school_id: "school-1",
      jenjang: "SD",
      mapel: "Matematika",
      status: "submitted",
    },
    result: {
      id: "result-from-another-session",
      session_id: "22222222-2222-4222-8222-222222222222",
      student_id: "student-from-server",
      school_id: "school-1",
      mapel: "Matematika",
      result_payload: { eligibleEvidence: 3, competencies: [] },
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({ action: "get_latest_result", assessmentToken }));
  const payload = await response.json();
  const resultQuery = queries.find((query) => query.table === "tka_v1_1_diagnostic_results");
  assert(resultQuery?.filters.some(([column, value]) => column === "session_id" && value === "11111111-1111-4111-8111-111111111111"),
    "Result lookup must be scoped to the token's assessment session");
  assert(response.status === 404 && payload.success === false,
    "A token must not retrieve another assessment result, even for the same student");
});


Deno.test("Assessment submit is bound to the session owner and returns the server result", async () => {
  const assessmentId = "11111111-1111-4111-8111-111111111111";
  const assessmentToken = "c".repeat(64);
  const { client, rpcCalls } = makeFakeClient({
    tokenSession: {
      id: assessmentId,
      student_id: "student-from-server",
      school_id: "school-1",
      jenjang: "SD",
      mapel: "Matematika",
      status: "in_progress",
      expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    },
    assessment: {
      id: assessmentId,
      student_id: "student-from-server",
      school_id: "school-1",
      jenjang: "SD",
      mapel: "Matematika",
      status: "in_progress",
      expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "submit_assessment",
    assessmentToken,
    assessmentId,
    studentId: "attacker-selected-student",
    answers: [{ itemId: "item-1", answer: 1 }],
  }));
  const payload = await response.json();
  const submitCall = rpcCalls.find((call) => call.name === "tka_v1_1_submit_student_assessment");
  assert(response.status === 201 && payload.success === true, "A valid owner must be able to submit the assessment");
  assert(payload.result?.eligibleEvidence === 3, "The endpoint must return the server-calculated result");
  assert(submitCall?.args.p_student_id === "student-from-server", "Submit must use the student identity resolved from the session token");
  assert(submitCall?.args.p_session_id === assessmentId, "Submit must be bound to the authenticated assessment session");
});

Deno.test("An assessment token cannot submit a different assessment ID", async () => {
  const { client, rpcCalls } = makeFakeClient({
    tokenSession: {
      id: "11111111-1111-4111-8111-111111111111",
      student_id: "student-from-server",
      school_id: "school-1",
      jenjang: "SD",
      mapel: "Matematika",
      status: "in_progress",
      expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "submit_assessment",
    assessmentToken: "d".repeat(64),
    assessmentId: "22222222-2222-4222-8222-222222222222",
    answers: [{ itemId: "item-1", answer: 1 }],
  }));
  assert(response.status === 404, "A token must not submit another assessment");
  assert(!rpcCalls.some((call) => call.name === "tka_v1_1_submit_student_assessment"),
    "A mismatched assessment ID must be rejected before scoring or persistence");
});

Deno.test("Assessment start fails closed when no approved primary mapping is available", async () => {
  const { client, rpcCalls } = makeFakeClient({ approvedMappings: [] });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "start_assessment",
    studentSessionToken: "e".repeat(64),
    nisn: "1234567890",
    examToken: "TKA-TEST-123",
    mapel: "Matematika",
  }));
  const payload = await response.json();
  assert(response.status === 409 && payload.code === "NO_ELIGIBLE_QUESTIONS",
    "No proposed/rejected/unmapped question may enter a diagnostic package");
  assert(!rpcCalls.some((call) => call.name === "tka_v1_1_create_student_assessment"),
    "An assessment must not be created without an approved eligible question");
});


Deno.test("Assessment delivery cancels the session when any release predicate changes", async () => {
  const assessmentId = "11111111-1111-4111-8111-111111111111";
  const assessmentToken = "c".repeat(64);
  const scenarios = [
    ["content release gate", { gate: false }],
    ["approved primary mapping", { mapping: false }],
    ["active official question", { question: false }],
    ["leaf competency node", { node: false }],
    ["verified framework", { framework: false }],
  ] as const;

  for (const [label, releaseState] of scenarios) {
    const { client, queries, updates } = makeFakeClient({
      tokenSession: {
        id: assessmentId, student_id: "student-from-server", school_id: "school-1",
        jenjang: "SD", mapel: "Matematika", status: "in_progress",
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      },
      assessment: {
        id: assessmentId, student_id: "student-from-server", school_id: "school-1",
        jenjang: "SD", mapel: "Matematika", framework_version_id: "framework-1",
        status: "in_progress", expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      },
      releaseState: { ...releaseState },
    });
    const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
    const response = await handler(makeRequest({
      action: "get_assessment", assessmentToken, assessmentId,
    }));
    const payload = await response.json();
    assert(response.status === 409 && payload.code === "ASSESSMENT_RELEASE_REVOKED",
      `A changed ${label} must cancel delivery`);
    assert(!payload.assessment, `No question payload may be returned after ${label} changes`);
    assert(updates.some((update) => update.table === "tka_v1_1_student_assessment_sessions" &&
      (update.payload as any).status === "cancelled"),
      `The session must be cancelled after ${label} changes`);
    assert(queries.some((query) => query.table === "tka_v1_1_diagnostic_events"),
      `A cancellation event must be recorded after ${label} changes`);
  }
});

Deno.test("Assessment sessions beyond the grace window are finalized without delivering questions", async () => {
  const assessmentId = "11111111-1111-4111-8111-111111111111";
  const expiredAt = new Date(Date.now() - 180 * 1000).toISOString();
  const { client, rpcCalls, queries } = makeFakeClient({
    tokenSession: {
      id: assessmentId,
      student_id: "student-from-server", school_id: "school-1",
      jenjang: "SD", mapel: "Matematika", status: "in_progress",
      expires_at: expiredAt,
    },
    assessment: {
      id: assessmentId,
      student_id: "student-from-server", school_id: "school-1",
      jenjang: "SD", mapel: "Matematika", status: "in_progress",
      expires_at: expiredAt,
    },
  });
  const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
  const response = await handler(makeRequest({
    action: "get_assessment", assessmentToken: "d".repeat(64),
    assessmentId: "11111111-1111-4111-8111-111111111111",
  }));
  const payload = await response.json();
  assert(response.status === 409 && payload.code === "ASSESSMENT_GRACE_ENDED",
    "An assessment beyond the grace window must be finalized and locked");
  assert(rpcCalls.some((call) => call.name === "tka_v1_1_submit_saved_assessment" &&
    call.args.p_session_id === assessmentId && call.args.p_after_grace === true),
    "The server must finalize the last saved answer snapshot after the grace window");
  assert(!queries.some((query) => query.table === "tka_v1_1_student_assessment_items"),
    "No question payload may be delivered after the grace window");
});


Deno.test("Revoked and expired student login sessions cannot be restored", async () => {
  const scenarios = [
    ["revoked", {
      student_id: "student-from-server",
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      revoked_at: new Date().toISOString(),
    }],
    ["expired", {
      student_id: "student-from-server",
      expires_at: new Date(Date.now() - 60 * 1000).toISOString(),
      revoked_at: null,
    }],
  ] as const;

  for (const [label, authSession] of scenarios) {
    const { client, queries } = makeFakeClient({ authSession: { ...authSession } });
    const handler = createAssessmentHandler({ getEnv: env, createClientFactory: () => client });
    const response = await handler(makeRequest({
      action: "validate_student_session",
      nisn: "1234567890",
      studentSessionToken: "f".repeat(64),
    }));
    const payload = await response.json();
    assert(response.status === 401 && payload.code === "STUDENT_LOGIN_REQUIRED",
      `A ${label} login session must not be restored`);
    assert(queries.some((query) => query.table === "student_auth_sessions"),
      `The server must check the ${label} session against persisted state`);
  }
});
