# GitHub question-stimulus assets (V1.1)

## Purpose
Admin uploads question images from the PANDU TKA bank-question editor. The browser resizes and encodes the image as WebP; a Cloudflare Pages Function writes the binary to the V1.1 development branch. The browser never receives the GitHub token.

## Storage layout
- Repository: `psptskasaofficials/panduin`
- Branch: `feat/pandu-tka-v1-1` (hard-coded allowlist in the endpoint; never writes to `main`)
- Files: `public/assets/question-stimuli/<sha256>.webp`
- Public URL path stored in the question: `/assets/question-stimuli/<sha256>.webp`

The SHA-256 filename deduplicates identical images. Existing images are not deleted when a question changes its stimulus.

## Cloudflare Pages environment
Add the following **secret** to the V1.1 Pages project:
- `GITHUB_ASSET_TOKEN`: fine-grained GitHub token restricted to `psptskasaofficials/panduin`, with Contents: Read and write. Do not put this token in Vite variables, source files, browser storage, or chat.

The Pages runtime must already have:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

After setting the secret, create a new V1.1 preview deployment so the Pages Function receives it. This is not a production deployment.

## Security
- Endpoint accepts only same-origin POST requests.
- Requires the HttpOnly `__Host-pandu_staff_session` cookie.
- Revalidates the session with `staff_validate_monitoring_session` and permits only active `super_admin`.
- Enforces WebP MIME/signature and a 2 MB output limit.
- GitHub repository and target branch are fixed in code; no client-supplied path or branch is accepted.

## Image quality
Browser conversion uses WebP quality 0.92 and a maximum dimension of 1800 px. The admin must inspect charts, tables, and small text before saving the question. SVG diagrams that need crisp vector text should remain SVG unless the WebP preview is confirmed readable.

## Existing bank images
The migration inventory is separate from this upload endpoint. External Pusmendik images must not be mirrored into the public repository until the applicable reuse/distribution permission is confirmed. Existing data-URI diagrams remain unchanged until a verified conversion and visual comparison is completed.
