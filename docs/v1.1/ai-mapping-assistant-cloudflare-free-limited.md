# V1.1 AI Mapping Assistant — Cloudflare-only, Free-only, limited mode

Status: code-only changes on `feat/pandu-tka-v1-1`. No hosted secrets, migrations, deployments, or billing settings are changed.

## Provider and billing policy

- Sole provider: Cloudflare Workers AI.
- Model: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- Required account plan: Cloudflare Workers Free only.
- Cloudflare Free allocation: 10,000 Neurons per account per day, reset at 00:00 UTC (07:00 WIB).
- Cloudflare rejects inference after the daily free allocation is exhausted. The API surfaces a quota message and does not switch providers.
- Paid-only model errors are rejected. No Groq fallback exists.
- Keep the Cloudflare account on Workers Free; do not upgrade or configure paid inference for this feature.
- Account billing/plan is controlled in Cloudflare dashboard, not by this repository. Verify the account remains Free before live use.

The number of questions per day varies with input and output token lengths. No fixed question count is guaranteed.

## Scope and safety

- Admin-only, limited mode, one mapping analysis per explicit request.
- Existing server-side `super_admin` session validation remains mandatory.
- Only eligible SD/SMP content-pass questions and verified framework nodes are analyzed.
- AI output is normalized against server-sourced competency candidate IDs.
- Result is a recommendation only: not persisted, does not edit questions/mappings, and cannot approve/reject.
- No batch endpoint.
- `V11_GENERATOR_ENABLED` remains `false`.
- Image stimuli are not fetched or visually inspected.
- Admin/curator must verify recommendations against the question and official framework before deciding.

## Secrets

Only these Supabase Edge Function secrets are needed when V1.1 environment configuration is explicitly approved:
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

No Groq secret is used. Provider credentials remain server-side.

## Tests

CI mocks Cloudflare responses and verifies model selection, bounded JSON output, success parsing, daily free quota exhaustion, paid-only model rejection, and the feature flags. Tests do not verify live credentials, account plan, quota usage, or model quality.

## Not performed

- No hosted secrets or billing changes.
- No hosted migrations or database queries.
- No Edge Function or production deployment.
- No PR merge or change to `main`.
- No change to active V1 project `ylwvjdvteqsdudrhuosd`.
