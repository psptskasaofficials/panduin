# V1.1 AI Mapping Assistant — hybrid limited mode

Status: code-only implementation on `feat/pandu-tka-v1-1`. No hosted secrets, migrations, or deployments are changed by this commit series.

## Scope and safety

- Provider order: Cloudflare Workers AI primary; Groq fallback.
- Mode: `limited`.
- Entry point: existing Admin mapping review panel, one proposed mapping per explicit request.
- Server authorization: existing `staff_validate_monitoring_session` check and `super_admin` role gate remain mandatory.
- Server data gate: active SD/SMP question, Bahasa Indonesia or Matematika, `content_pass`, exactly one verified framework, proposed primary mapping, and candidate IDs sourced from that framework.
- AI result is normalized against the server-supplied candidate IDs. Unknown node IDs are rejected.
- AI analysis is returned only to the Admin UI. It is not persisted, does not edit question or mapping rows, and cannot approve/reject.
- No batch endpoint is added.
- `V11_GENERATOR_ENABLED` remains `false`; generator actions remain hard-disabled.

## Provider configuration

Set these as Supabase Edge Function secrets only when the dedicated V1.1 environment is explicitly approved for configuration:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`
- `GROQ_API_KEY`
- Optional `GROQ_MAPPING_MODEL` (defaults to `openai/gpt-oss-120b`).

Never place provider keys in `.env`, `.env.local`, frontend variables, source files, GitHub commits, or browser requests. The frontend sends only question and mapping IDs plus the Admin session token; provider credentials are read inside `panduin-api`.

Cloudflare is attempted first when both Cloudflare secrets exist. If Cloudflare is not configured or the request fails, Groq is attempted when its key exists. A failed or malformed response from both providers fails closed. Provider requests have a 20-second timeout and JSON-only output parsing. The UI reports which provider produced the result and whether fallback was used.

Groq default model: `openai/gpt-oss-120b`, using the Chat Completions JSON object mode. Confirm the model remains available in the Groq account before configuring the secret.

## Limited-mode operational boundaries

- Only an authenticated `super_admin` may invoke the analysis action.
- Analysis is one question/mapping at a time and must be explicitly requested from the existing panel.
- Only eligible SD/SMP content-pass questions and verified framework nodes are sent.
- The prompt explicitly prohibits creating or rewriting questions or inventing competency nodes.
- Stimulus image URLs are not fetched or visually interpreted; the prompt receives an explicit image-not-inspected marker.
- Confidence is an AI self-assessment, not a calibrated probability or validity score.
- Admin must compare the recommendation against the original question, complete stimulus, official framework source, and evidence before deciding manually.
- Do not use AI output as an approved mapping or diagnostic evidence.

## Tests

CI adds offline tests for:
- Cloudflare-first provider order.
- Groq fallback after Cloudflare failure.
- Groq-only configuration when Cloudflare credentials are absent.
- Fail-closed behavior when no provider is configured.
- Groq JSON mode, server-side bearer header, response parsing, and malformed JSON rejection.
- Mapping assistant remains in limited mode and question generator remains disabled.

These tests use mocked fetch/provider runners. They do not validate live credentials, provider quotas, or actual model quality.

## Not performed

- No Supabase hosted secret changes.
- No Supabase hosted migrations or database queries.
- No Edge Function deployment.
- No production deployment.
- No PR merge or change to `main`.
- No changes to the active V1 project `ylwvjdvteqsdudrhuosd`.
