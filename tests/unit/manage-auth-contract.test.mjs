import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const session = read("../../functions/api/manage-session.ts");
const premium = read("../../functions/api/manage-premium.ts");
const entry = read("../../src/main.tsx");

test("Manage uses a host-only HttpOnly session cookie", () => {
  assert.match(session, /__Host-kitapandu_manage_session/);
  assert.match(session, /HttpOnly; Secure; SameSite=Lax/);
  assert.doesNotMatch(session, /Domain=/);
});

test("Manage login accepts only an active super_admin and revokes rejected sessions", () => {
  assert.match(session, /staff_login_with_pin/);
  assert.match(session, /result\.staff\.role !== "super_admin"/);
  assert.match(session, /result\.staff\.is_active !== true/);
  assert.match(session, /staff_revoke_monitoring_session/);
});

test("Manage session token is not returned to browser JavaScript", () => {
  assert.match(session, /Set-Cookie/);
  assert.doesNotMatch(session, /return json\(\{\s*success:\s*true,\s*session_token:/);
});

test("Manage Premium proxy validates role and exposes read-only listing only", () => {
  assert.match(premium, /staff_validate_monitoring_session/);
  assert.match(premium, /session\?\.staff\?\.role !== "super_admin"/);
  assert.match(premium, /body\?\.action !== "list" && body\?\.action !== "applications"/);
  assert.doesNotMatch(premium, /admin_set_school_premium_subscription/);
});

test("Manage surface is isolated from the existing PANDU TKA App component", () => {
  assert.match(entry, /hostname === 'manage\.kitapandu\.id'/);
  assert.match(entry, /isManageSurface \? <ManageApp \/> : <App \/>/);
});

const applicationMigration = read("../../supabase/migrations/20261214100000_school_premium_application_ks_only.sql");
const applicationPanel = read("../../src/components/PremiumApplicationPanel.tsx");
const manageApp = read("../../src/manage/ManageApp.tsx");
const hierarchy = read("../../src/components/StaffHierarchyDashboard.tsx");

test("Premium applications are submitted only by the authenticated headmaster's linked active school", () => {
  assert.match(applicationMigration, /role', ''\)\) <> 'headmaster'/);
  assert.match(applicationMigration, /FROM public\.staff_accounts sa/);
  assert.match(applicationMigration, /v_school\.is_active/);
  assert.match(applicationMigration, /school_application/);
  assert.match(applicationMigration, /ADD CONSTRAINT school_premium_subscriptions_activation_source_check/);
  assert.match(applicationMigration, /school_premium_one_pending_per_school_idx/);
  assert.match(applicationMigration, /PENDING_EXISTS/);
  assert.match(applicationMigration, /application_details jsonb/);
});

test("KS application form is mounted only for the headmaster role and derives school identity server-side", () => {
  assert.match(hierarchy, /role === 'headmaster' && <PremiumApplicationPanel/);
  assert.match(applicationPanel, /p_action: 'submit'/);
  assert.match(applicationPanel, /p_session_token: staffSession\?\.session_token/);
  assert.doesNotMatch(applicationPanel, /p_school_id|p_npsn/);
});

test("Manage reads pending KS applications without enabling activation mutations", () => {
  assert.match(premium, /admin_list_school_premium_applications/);
  assert.match(manageApp, /Pengajuan dari Kepala Sekolah/);
  assert.match(manageApp, /action: "applications"/);
  assert.match(premium, /body\?\.action !== "list" && body\?\.action !== "applications"/);
  assert.doesNotMatch(premium, /admin_set_school_premium_subscription/);
});
