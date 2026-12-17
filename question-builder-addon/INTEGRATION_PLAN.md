# Studio Kurator integration plan

## Studio Kurator card

Add a card titled **PANDU TKA Question Builder** with:
- Status: Prototype / internal testing.
- Description: Create structured TKA questions in Google Docs.
- Action: **Panduan uji internal** (opens the installation guide).
- A disabled **Install untuk Guru** action until a real public Marketplace listing exists.

Do not link the public-facing card to an Apps Script editor URL or a test deployment URL. Neither is a safe/general installer for all teachers.

## Later public distribution

When the prototype passes testing:
1. Link the Apps Script project to a standard Google Cloud project.
2. Configure OAuth consent and the minimum scopes.
3. Complete Google Workspace Marketplace SDK configuration.
4. Submit the public listing for review.
5. Store the resulting verified listing URL in Studio Kurator configuration.
6. Enable the Install button only after the listing is live.

## PANDU TKA account linking

The add-on must open a secure browser authorization flow. The user signs in to PANDU TKA using the existing Guru account. The backend returns a short-lived, one-time code bound to the teacher, school, and add-on session. The add-on exchanges that code server-side and stores only a revocable session credential in user properties, never in the document. This flow is a design requirement, not yet implemented.

## Boundaries

- No changes to exam login, exam delivery, scoring, or student sessions.
- No access to the V1 production database.
- Preview-only integration testing.
- No automatic publication; all submissions remain drafts for KS review.
