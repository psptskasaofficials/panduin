# V1.1 AI Mapping Assistant — Cloudflare-only, Free-only, limited mode

Status: code-only implementation on `feat/pandu-tka-v1-1`. No hosted secrets, migrations, or deployments are changed by this commit series.

## Provider and billing policy

- Sole provider: Cloudflare Workers AI.
- Model: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- Required account plan: Cloudflare Workers Free only.
- Daily free allocation: 10,000 Neurons per account per day; Cloudflare resets the allocation at 00:00 UTC (07:00 WIB).
- When the free allocation is exhausted, Cloudflare rejects further inference requests. The Edge Function surfaces a clear quota message and does not switch to another provider.
- A model/response that indicates a paid-only requirement is rejected.
- Do not upgrade the Cloudflare Workers plan or configure paid inference/billing for this feature. The Cloudflare account must remain on Workers Free.
- Cloudflare plan/billing selection is an account-level setting and is not changed or verifiable by this repository code. Confirm it in the Cloudflare dashboard before enabling live use.

The model's documented pricing is $0.293 per million input tokens and $2.253 per million output tokens; the Free allocation is measured in Neurons, so actual daily question count depends on prompt and response size. Do not treat a fixed number of questions as guaranteed.

## Scope and safety

- Mode: `limited`.
- Entry point: existing Admin mapping review panel, one proposed mapping per explicit request.
- Server authorization: existing `staff_validate_monitoring_session` check and `super_admin` role gate remain mandatory.
- Server data gate: active SD/SMP question, Bahasa Indonesia or Matematika, `content_pass`, exactly one verified framework, proposed primary mapping, and candidate IDs sourced from that framework.
- AI result is normalized against the server-supplied candidate IDs. Unknown node IDs are rejected.
- AI analysis is returned only to the Admin UI. It is not persisted, does not edit question or mapping rows, and cannot approve/reject.
- No batch endpoint is added.
- `V11_GENERATOR_ENABLED` remains `false`; generator actions remain hard-disabled.
- Other existing AI workflows (if any) are outside this Mapping Assistant provider change and are not activated by it.

## Provider configuration

Set these as Supabase Edge Function secrets only when the dedicated V1.1 environment is explicitly approved for configuration:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

No Groq secret or fallback is used. Never place provider keys in frontend variables, source files, GitHub commits, or browser requests. Provider credentials are read only inside `panduin-api`.

## Limited-mode operational boundaries

- Only an authenticated `super_admin` may invoke the analysis action.
- Analysis is one question/mapping at a time and must be explicitly requested from the existing panel.
- Only eligible SD/SMP content-pass questions and verified framework nodes are sent.
- The prompt prohibits creating or rewriting questions or inventing competency nodes.
- Stimulus image URLs are not fetched or visually interpreted; the prompt receives an explicit image-not-inspected marker.
- Confidence is an AI self-assessment, not a calibrated probability or validity score.
- Admin must compare the recommendation against the original question, complete stimulus, official framework source, and evidence before deciding manually.
- Do not use AI output as an approved mapping or diagnostic evidence.

## Tests

CI uses mocked provider responses and does not call live Cloudflare APIs. It verifies:
- Cloudflare 70B model and bounded JSON output.
- Successful Cloudflare response parsing.
- Free daily quota exhaustion fails closed with a clear message.
- Paid-only model errors fail closed; there is no paid fallback.
- Mapping assistant remains in limited mode and question generator remains disabled.

These tests do not validate live credentials, actual plan configuration, provider quotas, or model quality.

## Not performed

- No Supabase hosted secret changes.
- No Supabase hosted migrations or database queries.
- No Edge Function deployment.
- No production deployment.
- No PR merge or change to `main`.
- No changes to the active V1 project `ylwvjdvteqsdudrhuosd`.
