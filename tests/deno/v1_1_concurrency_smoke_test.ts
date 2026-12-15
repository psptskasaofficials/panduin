import { createAssessmentHandler } from "../../supabase/functions/pandu-tka-v1-1-assessment/index.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const env = (name: string) => ({
  PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED: "true",
  SUPABASE_ANON_KEY: "public-anon-key",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "server-only-secret",
} as Record<string, string>)[name];

async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, "0")).join("");
}

function makeClient(studentNumber: number, tokenHash: string) {
  const studentId = `student-${studentNumber}`;
  const schoolId = `school-${studentNumber}`;
  const sessionId = `session-${studentNumber}`;
  const session = {
    id: sessionId, student_id: studentId, school_id: schoolId, jenjang: "SD",
    mapel: "Matematika", status: "submitted", expires_at: null,
  };
  const student = { id: studentId, school_id: schoolId, kelas: "5" };
  const school = { id: schoolId, jenjang: "SD", is_active: true };
  const result = {
    id: `result-${studentNumber}`, session_id: sessionId, student_id: studentId,
    school_id: schoolId, jenjang: "SD", mapel: "Matematika",
    eligible_evidence: 3, is_preliminary: true, result_payload: { eligibleEvidence: 3, competencies: [] },
    created_at: new Date(0).toISOString(),
  };
  return {
    rpc: async () => ({ data: null, error: null }),
    from: (table: string) => {
      const filters: Array<[string, unknown]> = [];
      const query: any = {
        select: (_columns: string) => query,
        eq: (column: string, value: unknown) => { filters.push([column, value]); return query; },
        order: (_column: string, _options?: unknown) => query,
        limit: (_count: number) => query,
        maybeSingle: async () => {
          if (table === "tka_v1_1_student_assessment_sessions") {
            const match = filters.some(([key, value]) => key === "session_token_hash" && value === tokenHash);
            return { data: match ? session : null, error: null };
          }
          if (table === "students") return { data: student, error: null };
          if (table === "schools") return { data: school, error: null };
          if (table === "tka_v1_1_diagnostic_results") {
            const owner = filters.some(([key, value]) => key === "student_id" && value === studentId);
            const schoolOwner = filters.some(([key, value]) => key === "school_id" && value === schoolId);
            return { data: owner && schoolOwner ? result : null, error: null };
          }
          return { data: null, error: null };
        },
        then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
          Promise.resolve({ data: null, error: null }).then(resolve, reject),
      };
      return query;
    },
  };
}

function makeRequest(token: string) {
  return new Request("https://example.test/functions/v1/pandu-tka-v1-1-assessment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer public-anon-jwt",
      apikey: "public-anon-key",
    },
    body: JSON.stringify({ action: "get_latest_result", assessmentToken: token }),
  });
}

for (const concurrency of [1, 5, 10, 20]) {
  Deno.test(`V1.1 concurrent endpoint smoke: ${concurrency} synthetic students remain isolated`, async () => {
    const cases = await Promise.all(Array.from({ length: concurrency }, async (_, index) => {
      const token = (index + 1).toString(16).padStart(64, "0");
      const tokenHash = await digest(token);
      const client = makeClient(index + 1, tokenHash);
      const handler = createAssessmentHandler({
        getEnv: env,
        createClientFactory: () => client as any,
      });
      const response = await handler(makeRequest(token));
      const payload = await response.json();
      return { status: response.status, payload, expectedStudent: `student-${index + 1}` };
    }));

    assert(cases.every((item) => item.status === 200), "All synthetic concurrent requests must succeed");
    assert(cases.every((item) => item.payload.result.student_id === item.expectedStudent),
      "A response must never cross student ownership boundaries");
    assert(new Set(cases.map((item) => item.payload.result.id)).size === concurrency,
      "Every synthetic student must receive only their own result");
  });
}
