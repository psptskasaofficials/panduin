import { createAssessmentHandler } from "../../supabase/functions/pandu-tka-v1-1-assessment/index.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function makeRequest(body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return new Request("https://example.test/functions/v1/pandu-tka-v1-1-assessment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer public-anon-jwt",
      "apikey": "public-anon-key",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

function makeFakeClient() {
  const queries: Array<{ table: string; filters: Array<[string, unknown]> }> = [];
  const rows: Record<string, unknown> = {
    students: { id: "student-owned-by-token", school_id: "school-1", kelas: "6" },
    schools: { id: "school-1", jenjang: "SD", is_active: true },
    tka_v1_1_diagnostic_results: {
      id: "result-1",
      session_id: "11111111-1111-4111-8111-111111111111",
      student_id: "student-owned-by-token",
      school_id: "school-1",
      mapel: "Bahasa Indonesia",
      result_payload: { evidence: 4, competencies: [] },
    },
  };

  const client = {
    rpc: async (name: string, args: Record<string, unknown>) => {
      assert(name === "student_session_student_id", "Only the canonical student session resolver may identify the student");
      assert(args.p_session_token === "a".repeat(64), "The opaque token must be passed to the server-side resolver");
      return { data: "student-owned-by-token", error: null };
    },
    from: (table: string) => {
      const query = {
        filters: [] as Array<[string, unknown]>,
        select: (_columns: string) => query,
        eq: (column: string, value: unknown) => {
          query.filters.push([column, value]);
          return query;
        },
        order: (_column: string, _options?: unknown) => query,
        limit: (_count: number) => query,
        maybeSingle: async () => {
          queries.push({ table, filters: [...query.filters] });
          return { data: rows[table] ?? null, error: null };
        },
      };
      return query;
    },
  };
  return { client, queries };
}

const enabledEnv = (name: string) => ({
  PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED: "true",
  SUPABASE_ANON_KEY: "public-anon-key",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "server-only-secret",
} as Record<string, string>)[name];

Deno.test("V1.1 assessment endpoint stays disabled unless explicitly enabled", async () => {
  let clientCreated = false;
  const handler = createAssessmentHandler({
    getEnv: () => undefined,
    createClientFactory: () => {
      clientCreated = true;
      throw new Error("database client must not be created while disabled");
    },
  });
  const response = await handler(makeRequest({ action: "get_latest_result", sessionToken: "a".repeat(64) }));
  const payload = await response.json();
  assert(response.status === 503, "Disabled endpoint must return 503");
  assert(payload.code === "V11_DIAGNOSTIC_DISABLED", "Disabled endpoint must return the stable disabled code");
  assert(!clientCreated, "Disabled endpoint must not connect to Supabase");
});

Deno.test("V1.1 assessment endpoint rejects malformed student tokens before database access", async () => {
  let clientCreated = false;
  const handler = createAssessmentHandler({
    getEnv: enabledEnv,
    createClientFactory: () => {
      clientCreated = true;
      throw new Error("database client must not be created for an invalid token");
    },
  });
  const response = await handler(makeRequest({ action: "get_latest_result", sessionToken: "not-a-session-token" }));
  assert(response.status === 401, "Malformed student token must be rejected");
  assert(!clientCreated, "Malformed student token must be rejected before database access");
});

Deno.test("V1.1 latest result is scoped to the student and school resolved from the opaque token", async () => {
  const { client, queries } = makeFakeClient();
  const handler = createAssessmentHandler({
    getEnv: enabledEnv,
    createClientFactory: () => client,
  });
  const response = await handler(makeRequest({
    action: "get_latest_result",
    sessionToken: "a".repeat(64),
    studentId: "attacker-selected-student",
    schoolId: "attacker-selected-school",
  }));
  const payload = await response.json();
  const resultQuery = queries.find((query) => query.table === "tka_v1_1_diagnostic_results");
  assert(response.status === 200, "Owned latest result should be returned");
  assert(payload.result.student_id === "student-owned-by-token", "Returned result must belong to token owner");
  assert(resultQuery?.filters.some(([column, value]) => column === "student_id" && value === "student-owned-by-token"), "Latest result query must filter by server-resolved student ID");
  assert(resultQuery?.filters.some(([column, value]) => column === "school_id" && value === "school-1"), "Latest result query must filter by verified school ID");
  assert(!resultQuery?.filters.some(([column, value]) => column === "student_id" && value === "attacker-selected-student"), "Client-supplied identity must be ignored");
});

Deno.test("V1.1 individual result lookup includes session, student, and school ownership filters", async () => {
  const { client, queries } = makeFakeClient();
  const handler = createAssessmentHandler({
    getEnv: enabledEnv,
    createClientFactory: () => client,
  });
  const response = await handler(makeRequest({
    action: "get_result",
    sessionToken: "a".repeat(64),
    assessmentId: "11111111-1111-4111-8111-111111111111",
    studentId: "attacker-selected-student",
  }));
  const resultQuery = queries.find((query) => query.table === "tka_v1_1_diagnostic_results");
  const filters = resultQuery?.filters ?? [];
  assert(response.status === 200, "Owned assessment result should be returned");
  assert(filters.some(([column, value]) => column === "session_id" && value === "11111111-1111-4111-8111-111111111111"), "Result lookup must bind to the requested assessment session");
  assert(filters.some(([column, value]) => column === "student_id" && value === "student-owned-by-token"), "Result lookup must bind to the authenticated student");
  assert(filters.some(([column, value]) => column === "school_id" && value === "school-1"), "Result lookup must bind to the verified school");
});
