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
  assert.match(premium, /body\?\.action !== "list"/);
  assert.doesNotMatch(premium, /admin_set_school_premium_subscription/);
});

test("Manage surface is isolated from the existing PANDU TKA App component", () => {
  assert.match(entry, /hostname === 'manage\.kitapandu\.id'/);
  assert.match(entry, /isManageSurface \? <ManageApp \/> : <App \/>/);
});
