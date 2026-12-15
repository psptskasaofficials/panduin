# PANDU TKA V1.1 — isolated load and recovery test plan

Status: **planned; not executed against a live Supabase environment**  
Branch: `feat/pandu-tka-v1-1`  
Scope: SD/SMP, Bahasa Indonesia and Matematika only.

## Safety boundary

- Do not run load tests against the active shared Supabase project or production.
- Do not create a paid Supabase branch or project without explicit cost approval.
- Use a dedicated, disposable V1.1 environment with synthetic schools, students, exam schedules, tokens, questions and answer keys.
- Never use real student NISN, credentials, responses or identifiable data.
- Keep the V1.1 feature flag and generator disabled outside the isolated test environment.
- Do not apply the draft schema or login replacement to the active shared database as part of this plan.
- Destroy only the synthetic test fixtures after recording aggregate metrics; never truncate shared or production data.

## Workload model

The current student client is designed to:
- create or resume one assessment session per student and subject;
- retrieve the bounded assessment question set;
- debounce answer autosave (about 1.8 seconds) and send only dirty answer items;
- serialize autosave requests;
- send the complete final answer set on submit, even when a debounce is pending;
- retrieve the stored result without re-scoring on repeated reads.

Use realistic synthetic sessions with a mix of single-choice, multi-select and category questions. Keep question count within the application cap (maximum 60 per assessment). Do not generate continuous polling or Realtime traffic; neither is part of the design.

## Staged test sequence

Run stages in order. Stop immediately on data loss, cross-student access, repeated session creation, unexpected writes, sustained 5xx responses, or resource saturation.

| Stage | Concurrent synthetic students | Duration | Purpose |
|---|---:|---:|---|
| Smoke | 1 | 3 minutes | Verify start, retrieve, autosave, submit, result |
| Low | 5 | 5 minutes | Establish baseline latency and database writes |
| Moderate | 10 | 5 minutes | Observe autosave and submit contention |
| Upper test | 20 | 5 minutes | Check bounded concurrency and resource headroom |

Do not increase concurrency beyond 20 in the first pass. A higher ceiling requires review of observed database utilization and an explicit decision.

## Recovery and security scenarios

1. Interrupt a browser after some answers are autosaved; re-enter the same exam token and verify the same assessment is resumed with saved answers.
2. Change an answer, trigger autosave, then submit immediately; verify the final submitted answer matches the latest client answer.
3. Submit the same assessment twice; verify one stored result and no duplicate attempt.
4. Start with a different exam token while the same student has an open assessment for that subject; verify a recoverable conflict and no second session insert.
5. Simulate two simultaneous resume requests; verify compare-and-swap prevents a stale token from being returned as valid.
6. Attempt to use a test token against another assessment ID and another student's assessment; verify rejection.
7. Deactivate the synthetic school during the test; verify subsequent protected operations stop.
8. Change a synthetic question's release eligibility after session creation; verify question delivery/submission revalidation prevents use of an ineligible item.
9. Send malformed, duplicate, oversized and cross-session response payloads; verify rejection without partial scoring.
10. Re-run autosave with an empty dirty set; verify zero response-row writes.

## Metrics to collect

Collect aggregate metrics only:
- requests per action and per completed assessment;
- p50/p95/p99 latency for start, question retrieval, autosave, submit and result;
- HTTP status distribution and Edge Function error rate;
- Postgres CPU, memory, active connections, query latency and transaction conflicts, where available;
- response-row writes per student and autosave payload size;
- count of sessions, responses and results before/after the run;
- duplicate session/result count and failed ownership checks.

Do not log tokens, NISN, answer contents, answer keys or full request bodies.

## Initial acceptance gates

- Zero lost answers after a successful autosave acknowledgement.
- Zero cross-student or cross-session reads/writes.
- Exactly one assessment session per student and subject while the one-open-session rule applies.
- Exactly one durable result per submitted assessment; repeat submit is idempotent.
- No autosave writes when the dirty set is empty.
- No unexpected writes to V1 tables or unrelated data.
- No sustained 5xx responses or resource saturation.
- Latency and resource usage remain stable between the 10- and 20-student stages; record actual measurements before setting permanent production SLOs.

Any failure blocks enablement. Fix and repeat the affected stage in the disposable environment before considering activation.

## No-cost validation path (Free tier)

A paid Supabase development branch is not approved. Use the repository's GitHub Actions runner and its disposable PostgreSQL 17 service as the no-cost-to-Supabase alternative:

1. Run endpoint authentication/ownership and session-recovery tests with synthetic identities.
2. Run a bounded concurrent endpoint smoke at 1, 5, 10 and 20 synthetic students. Each request has an independent synthetic token/session/result; assert successful responses and strict student-result isolation.
3. Run the existing disposable PostgreSQL migration and transactional-submit tests, including dirty-only autosave, resume, answer validation and idempotent submit.
4. Record CI duration, pass/fail counts and any deterministic contention/ownership failures. Do not record tokens, NISN or answer payloads.

**Interpretation limit:** this free path validates handler behavior under concurrent invocation and database logic on disposable PostgreSQL. The endpoint smoke uses mocked database clients; it does not measure real Supabase Edge Runtime, network latency, Postgres CPU/memory, connection saturation or production capacity. Therefore it is a correctness/concurrency smoke test, not a full runtime load test, and must not be presented as proof of production throughput.

## Current readiness

CI validates the code, type checks, endpoint concurrency smoke, and disposable PostgreSQL transaction tests. A real Supabase runtime load test remains unavailable without an isolated Supabase environment; do not run load against the active shared project. No paid branch/project, production deployment, active-database migration, feature-flag activation or PR merge is authorized by this plan.
