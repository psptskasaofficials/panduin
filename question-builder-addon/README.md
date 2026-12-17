# PANDU TKA Question Builder — Google Docs Add-on prototype

This folder is an isolated Apps Script prototype. It does not change the PANDU TKA exam application or its authentication/database.

## Current prototype

- Adds a **PANDU TKA** menu in Google Docs.
- Opens a sidebar.
- Inserts structured question blocks with stable UUID markers.
- Inserts stimulus blocks with stable UUID markers.
- Performs a basic structural count.
- Does not submit content to PANDU TKA.
- Does not collect teacher credentials or store tokens in the document.

## Install for internal development test

1. Create a standalone Apps Script project at script.google.com.
2. Copy `Code.gs`, `Sidebar.html`, and `appsscript.json` into the project.
3. Save the project.
4. In Apps Script, select **Deploy → Test deployments**.
5. Enable the **Editor add-on** deployment type, choose a Google Doc test file, save the test, then execute it.
6. Verify the menu and sidebar in the test document.

Google's unpublished add-on testing is not a mass-distribution mechanism. Sharing the script for other testers requires editor access and is limited by Google's testing requirements. A general installation flow for teachers using unrelated Gmail/Workspace accounts requires public Marketplace distribution and Google's review.

## Security and integration gate

The PANDU TKA connection is intentionally disabled until the Preview API contract is implemented and verified. The final flow must use a short-lived, one-time linking handshake initiated from an authenticated Guru session in PANDU TKA. The add-on must never ask teachers to type their PANDU TKA password/PIN into Google Docs, and must never put access tokens in document text or document properties.

Before enabling submission, the backend must verify:
- authenticated PANDU TKA staff identity and Guru role;
- active school and school membership;
- document ownership/permission and document identity;
- request replay protection and short-lived authorization;
- payload schema version and question/stimulus IDs;
- draft-only submission into the existing KS review queue.

## Question data contract (draft)

The internal payload should be versioned JSON, not a teacher-facing copy/paste format. Each question has a stable UUID independent of its visible sequence number. Stimulus records have their own IDs and can be referenced by multiple questions. Competency mapping is left to the Admin workflow.

The supported question types in this prototype are only a proposed authoring vocabulary. They must be reconciled with the existing exam renderer and scoring engine before export/submission is enabled.

## Distribution decision

For a limited internal test, use Apps Script **Test deployments**. For broad installation by teachers across different Google accounts, use a public Google Workspace Marketplace listing after the add-on is tested and reviewed. Do not publish or claim a one-click install link until Google has issued a real listing/install URL.
