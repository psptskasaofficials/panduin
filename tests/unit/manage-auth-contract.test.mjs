import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const session = read("../../functions/api/manage-session.ts");
const premium = read("../../functions/api/manage-premium.ts");
const curatorPin = read("../../functions/api/manage-curator-pin.ts");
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
const panduinApi = read("../../supabase/functions/panduin-api/index.ts");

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

const strictPremiumMigration = read("../../supabase/migrations/20261214143000_strict_premium_gate_independent_practice.sql");

test("Strict Premium predicate requires an active school and bounded current subscription dates", () => {
  assert.match(strictPremiumMigration, /coalesce\(sc\.is_active, false\) = true/);
  assert.match(strictPremiumMigration, /ps\.status = 'active'/);
  assert.match(strictPremiumMigration, /ps\.starts_at IS NOT NULL/);
  assert.match(strictPremiumMigration, /ps\.starts_at <= now\(\)/);
  assert.match(strictPremiumMigration, /ps\.ends_at IS NOT NULL/);
  assert.match(strictPremiumMigration, /ps\.ends_at > now\(\)/);
  assert.doesNotMatch(strictPremiumMigration, /ps\.ends_at IS NULL OR ps\.ends_at > now\(\)/);
});

test("Independent-practice student and public endpoints enforce Premium server-side", () => {
  for (const name of [
    "student_get_practice_schedules_secure",
    "student_start_practice_questions_secure",
    "student_submit_practice_attempt_secure",
    "public_get_school_practice_portal",
  ]) {
    const start = strictPremiumMigration.indexOf("FUNCTION public." + name + "(");
    assert.notEqual(start, -1, name + " definition exists in migration");
    const next = strictPremiumMigration.indexOf("CREATE OR REPLACE FUNCTION public.", start + 20);
    const body = strictPremiumMigration.slice(start, next === -1 ? undefined : next);
    assert.match(body, /school_has_active_premium/ , name + " checks Premium");
    assert.match(body, /PREMIUM_REQUIRED/, name + " returns an explicit entitlement error");
  }
});

test("The Premium gate migration leaves regular TKA authentication functions untouched", () => {
  assert.doesNotMatch(strictPremiumMigration, /CREATE OR REPLACE FUNCTION public\.(student_login|staff_login|student_login_and_profile)/);
});

const curatorPremiumMigration = read("../../supabase/migrations/20261214153000_strict_premium_gate_curator_studio.sql");

test("Every audited curator Studio RPC switches from the legacy checkbox to strict Premium entitlement", () => {
  for (const signature of [
    "curator_login_with_access",
    "curator_login_by_npsn",
    "curator_get_workspace",
    "curator_manage_practice_schedule",
    "curator_submit_draft",
    "curator_change_password",
    "admin_generate_curator_pin",
  ]) {
    assert.ok(curatorPremiumMigration.includes("public." + signature), signature + " is covered");
  }
  assert.match(curatorPremiumMigration, /school_has_active_premium\(v_school\.id\)/);
  assert.match(curatorPremiumMigration, /school_has_active_premium\(s\.id\)/);
  assert.match(curatorPremiumMigration, /Expected authorization predicate not found/);
  assert.match(curatorPremiumMigration, /aborting without partial migration/);
});

test("Studio entitlement migration does not redefine regular TKA login or exam functions", () => {
  assert.doesNotMatch(curatorPremiumMigration, /CREATE OR REPLACE FUNCTION public\.(student_login|staff_login|student_login_and_profile|student_start_exam|student_submit_answer)/);
});

test("Manage-only curator PIN reset requires the HttpOnly super_admin session and same-origin request", () => {
  assert.match(curatorPin, /__Host-kitapandu_manage_session/);
  assert.match(curatorPin, /sameOrigin\(request\)/);
  assert.match(curatorPin, /staff_validate_monitoring_session/);
  assert.match(curatorPin, /session\?\.staff\?\.is_active !== true/);
  assert.match(curatorPin, /session\?\.staff\?\.role !== "super_admin"/);
  assert.match(curatorPin, /admin_generate_curator_pin/);
  assert.doesNotMatch(curatorPin, /return json\(\{[^}]*session_token/);
});

test("Manage displays a one-time PIN only for active Premium schools and warns before replacing it", () => {
  assert.match(manageApp, /resetCuratorPin/);
  assert.match(manageApp, /window\.confirm/);
  assert.match(manageApp, /school\.premium_subscription\?\.status === "active"/);
  assert.match(manageApp, /generatedPin/);
  assert.match(manageApp, /PIN lama dan sesi kurator sebelumnya sudah dicabut/);
  assert.ok(manageApp.includes('setGeneratedPin("");'));
});

test("Legacy Premium activation mutation is blocked in the PANDU API and reserved for Manage", () => {
  assert.match(panduinApi, /action === "admin_set_school_premium_subscription"/);
  assert.match(panduinApi, /hanya dapat dilakukan melalui KITAPANDU Manage/);
  assert.doesNotMatch(panduinApi.match(/const adminMappingActions = \[([^\]]+)\]/)?.[1] || "", /admin_set_school_premium_subscription/);
});

test("Curator PIN reset is removed from the PANDU dashboard and rejects browser-origin Edge Function calls", () => {
  assert.doesNotMatch(hierarchy, /handleGenerateCuratorPin|generatedCuratorPin|Buat\/Reset PIN/);
  assert.match(panduinApi, /PIN reset is server-to-server through KITAPANDU Manage/);
  assert.match(panduinApi, /req\.headers\.get\("Origin"\)/);
  assert.match(panduinApi, /staffSession\?\.staff\?\.is_active !== true/);
});
