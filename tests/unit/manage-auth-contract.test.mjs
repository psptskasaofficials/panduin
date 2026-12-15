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

test("Manage login accepts active Super Admin and Admin Manager accounts", () => {
  assert.match(session, /manage_login_with_pin/);
  assert.match(session, /manage_validate_session/);
  assert.match(session, /manage_revoke_session/);
  assert.match(session, /!\["super_admin", "admin_manager"\]\.includes\(result\.staff\.role\)/);
  assert.match(session, /result\.staff\.is_active !== true/);
  assert.match(session, /manage_revoke_session/);
  assert.match(session, /admin_manager/);
});

test("Manage session token is not returned to browser JavaScript", () => {
  assert.match(session, /Set-Cookie/);
  assert.doesNotMatch(session, /return json\(\{\s*success:\s*true,\s*session_token:/);
});

test("Manage Premium proxy validates the session before read, mutation, and audit actions", () => {
  assert.match(premium, /manage_validate_session/);
  assert.match(premium, /!\["super_admin", "admin_manager"\]\.includes\(session\?\.staff\?\.role\)/);
  assert.match(premium, /session\.staff\.role !== "super_admin"/);
  assert.match(premium, /Hanya super_admin yang dapat mengubah status Premium/);
  assert.match(premium, /\["list", "applications", "mutate", "audit"\]/);
  assert.match(premium, /admin_manage_school_premium_subscription/);
  assert.match(premium, /admin_list_school_premium_subscription_events/);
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

test("Manage can approve or reject pending KS applications through the atomic transaction", () => {
  assert.match(premium, /admin_list_school_premium_applications/);
  assert.match(manageApp, /Pengajuan dari Kepala Sekolah/);
  assert.match(manageApp, /action: "applications"/);
  assert.match(premium, /\["list", "applications", "mutate", "audit"\]/);
  assert.match(premium, /admin_manage_school_premium_subscription/);
  assert.doesNotMatch(premium, /admin_set_school_premium_subscription/);
});

const grantorHistoryMigration = read("../../supabase/migrations/20261214162000_preserve_premium_grantor_history.sql");

test("Grantor identity is preserved while extension, cancellation, and rejection actors remain in audit events", () => {
  assert.match(grantorHistoryMigration, /granted_by_staff_id = v_staff_id/);
  assert.match(grantorHistoryMigration, /Expected exactly one extension grantor assignment/);
  assert.match(grantorHistoryMigration, /Expected exactly two cancellation\/rejection grantor assignments/);
  assert.match(grantorHistoryMigration, /EXECUTE v_updated/);
});

const atomicPremiumMigration = read("../../supabase/migrations/20261214160000_manage_premium_atomic_audit.sql");

test("Premium activation, extension, cancellation, and rejection are atomic and audited", () => {
  assert.match(atomicPremiumMigration, /CREATE TABLE IF NOT EXISTS public\.school_premium_subscription_events/);
  assert.match(atomicPremiumMigration, /school_premium_subscription_events_immutable/);
  assert.match(atomicPremiumMigration, /BEFORE UPDATE OR DELETE/);
  assert.match(atomicPremiumMigration, /school_premium_one_active_per_school_idx/);
  assert.match(atomicPremiumMigration, /pg_advisory_xact_lock/);
  assert.match(atomicPremiumMigration, /staff_validate_monitoring_session/);
  assert.match(atomicPremiumMigration, /super_admin/);
  assert.match(atomicPremiumMigration, /'activate', 'extend', 'cancel', 'reject_application'/);
  assert.match(atomicPremiumMigration, /INSERT INTO public\.school_premium_subscription_events/);
  assert.match(atomicPremiumMigration, /school_has_active_premium\(p_school_id\)/);
  assert.match(atomicPremiumMigration, /GRANT EXECUTE ON FUNCTION public\.admin_manage_school_premium_subscription/);
});

test("An already-started independent-practice session can finish after Premium expiry", () => {
  assert.match(strictPremiumMigration, /ADD COLUMN IF NOT EXISTS premium_authorized_at_start timestamptz/);
  assert.match(strictPremiumMigration, /question_ids,expires_at,premium_authorized_at_start/);
  const submitStart = strictPremiumMigration.indexOf("FUNCTION public.student_submit_practice_attempt_secure(");
  const submitBody = strictPremiumMigration.slice(submitStart);
  const sessionLookup = submitBody.indexOf("select * into v_session");
  const sessionEntitlement = submitBody.indexOf("v_session.premium_authorized_at_start is null");
  assert.ok(sessionLookup >= 0 && sessionEntitlement > sessionLookup, "submission checks session snapshot after loading the active session");
  assert.match(submitBody, /Sesi ini tidak dimulai saat Premium sekolah aktif/);
});

test("PANDU school Premium controls are read-only and the old checkbox mutation path is removed", () => {
  assert.match(hierarchy, /Status Premium \(hanya dapat diubah melalui KITAPANDU Manage\)/);
  assert.match(hierarchy, /aria-label="Status Premium readonly"/);
  assert.doesNotMatch(hierarchy, /handleToggleSchoolCuratorAccess|toggle_curator_access/);
  assert.match(panduinApi, /const allowedSchoolActions = \["upsert", "toggle_active"\]/);
  assert.match(panduinApi, /p_curator_access_active: currentCuratorAccess/);
  assert.match(atomicPremiumMigration, /p_action = 'toggle_curator_access'/);
  assert.match(atomicPremiumMigration, /MANAGE_ONLY/);
  assert.match(atomicPremiumMigration, /REVOKE ALL ON FUNCTION public\.admin_manage_school_npsn_secure/);
  assert.match(atomicPremiumMigration, /public\.school_has_active_premium\(sc\.id\)/);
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
    if (name === "student_submit_practice_attempt_secure") {
      assert.match(body, /premium_authorized_at_start/, name + " validates the entitlement snapshot from session start");
    } else {
      assert.match(body, /school_has_active_premium/ , name + " checks current Premium");
    }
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

test("Studio Kurasi login verifies the exact shared PIN hash generated by KITAPANDU Manage", () => {
  assert.match(sharedSchoolPinMigration, /FROM public\\.curator_access_credentials/);
  assert.match(sharedSchoolPinMigration, /extensions\\.crypt\\(v_credential, v_pin_hash\\)/);
  assert.doesNotMatch(sharedSchoolPinMigration, /FROM public\\.staff_accounts/);
  assert.match(sharedSchoolPinMigration, /public\\.school_has_active_premium\\(v_school\\.id\\)/);
});

test("Manage-only curator PIN reset requires the HttpOnly super_admin session and same-origin request", () => {
  assert.match(curatorPin, /__Host-kitapandu_manage_session/);
  assert.match(curatorPin, /sameOrigin\(request\)/);
  assert.match(curatorPin, /manage_validate_session/);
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

test("Manage subscription listing excludes legacy manual pending records from the KS application queue", () => {
  assert.match(panduinApi, /status\.neq\.pending,activation_source\.eq\.school_application/);
});

test("Old PANDU Premium package manager and curator application path are removed", () => {
  assert.doesNotMatch(hierarchy, /AdminPremiumPackageManager|premium_packages/);
  assert.match(panduinApi, /action === "school_request_premium"/);
  assert.match(panduinApi, /USE_KS_APPLICATION/);
  assert.doesNotMatch(panduinApi, /activation_source: "admin_manual", internal_note: "Pengajuan Premium sekolah melalui portal kurator/);
  assert.match(panduinApi, /\.not\("ends_at", "is", null\)\.gt\("ends_at", nowIso\)/);
  assert.match(panduinApi, /\.eq\("is_active", true\)/);
});

test("Legacy non-atomic Premium mutation path is absent and explicitly blocked", () => {
  assert.match(panduinApi, /action === "admin_set_school_premium_subscription"/);
  assert.match(panduinApi, /hanya dapat dilakukan melalui KITAPANDU Manage/);
  assert.doesNotMatch(panduinApi, /const \{ error: closeError \} = await admin\.from\("school_premium_subscriptions"\)/);
  assert.doesNotMatch(panduinApi, /const \{ error: createError \} = await admin\.from\("school_premium_subscriptions"\)/);
});

test("Curator PIN reset is removed from the PANDU dashboard and rejects browser-origin Edge Function calls", () => {
  assert.doesNotMatch(hierarchy, /handleGenerateCuratorPin|generatedCuratorPin|Buat\/Reset PIN/);
  assert.match(panduinApi, /PIN reset is server-to-server through KITAPANDU Manage/);
  assert.match(panduinApi, /req\.headers\.get\("Origin"\)/);
  assert.match(panduinApi, /staffSession\?\.staff\?\.is_active !== true/);
});


const manageAdmins = read("../../functions/api/manage-admins.ts");
const staffSession = read("../../functions/api/staff-session.ts");
const adminMigration = read("../../supabase/migrations/20261214113000_manage_admin_manager_accounts.sql");
const isolatedSessionsMigration = read("../../supabase/migrations/20261214120500_manage_isolated_admin_sessions.sql");
const sharedSchoolPinMigration = read("../../supabase/migrations/20261215140000_v12_curator_login_uses_shared_school_pin.sql");

test("Admin Manager may sign in to Manage but cannot use PANDU TKA staff session", () => {
  assert.match(session, /admin_manager/);
  assert.match(staffSession, /Akun Admin Manager hanya dapat digunakan melalui KITAPANDU Manage/);
  assert.match(staffSession, /staff_revoke_monitoring_session/);
});

test("Admin Manager management endpoint is Super Admin-only and uses server-side cookie validation", () => {
  assert.match(manageAdmins, /__Host-kitapandu_manage_session/);
  assert.match(manageAdmins, /manage_validate_session/);
  assert.match(manageAdmins, /session\?\.staff\?\.role !== "super_admin"/);
  assert.match(manageAdmins, /manage_create_staff_account/);
  assert.match(manageAdmins, /manage_update_admin_manager/);
  assert.match(manageAdmins, /manage_reset_admin_manager_pin/);
  assert.match(manageAdmins, /sameOrigin\(request\)/);
});

test("Admin Manager role is constrained and account PINs are generated and bcrypt-hashed server-side", () => {
  assert.match(adminMigration, /'admin_manager'/);
  assert.match(adminMigration, /extensions\.gen_random_bytes\(8\)/);
  assert.match(adminMigration, /extensions\.crypt\(v_pin, extensions\.gen_salt\('bf', 12\)\)/);
  assert.match(adminMigration, /manage_staff_audit_immutable_trigger/);
  assert.match(adminMigration, /BEFORE UPDATE OR DELETE/);
  assert.match(adminMigration, /GRANT EXECUTE ON FUNCTION public\.manage_create_staff_account/);
});

test("Only Super Admin can create or manage Admin Managers and can provision a Super Admin account", () => {
  assert.match(manageAdmins, /body\?\.role === "super_admin"/);
  assert.match(adminMigration, /p_role NOT IN \('admin_manager', 'super_admin'\)/);
  assert.match(adminMigration, /sa\.role = 'super_admin'/);
  assert.match(adminMigration, /WHERE id = p_staff_id AND role = 'admin_manager'/);
});

test("Admin Manager UI is read-only for Premium and account administration is Super Admin-only", () => {
  assert.match(manageApp, /staff\.role === "super_admin" && <button/);
  assert.match(manageApp, /staff\.role === "super_admin" \?/);
  assert.match(manageApp, /activeTab === "admins" && staff\.role === "super_admin"/);
  assert.match(manageApp, /PIN ditampilkan satu kali/);
});


test("Admin Manager receives a separate Manage session and cannot obtain a PANDU TKA staff session", () => {
  assert.match(isolatedSessionsMigration, /CREATE TABLE IF NOT EXISTS public\.manage_admin_sessions/);
  assert.match(isolatedSessionsMigration, /staff_login_with_pin_legacy/);
  assert.match(isolatedSessionsMigration, /role = 'admin_manager'/);
  assert.match(isolatedSessionsMigration, /manage_login_with_pin/);
  assert.match(isolatedSessionsMigration, /manage_validate_session/);
  assert.match(isolatedSessionsMigration, /manage_revoke_session/);
  assert.match(isolatedSessionsMigration, /sa\.role = 'admin_manager'/);
});

test("Admin Manager Premium overview is read-only and validated through Manage sessions", () => {
  assert.match(premium, /manage_validate_session/);
  assert.match(premium, /'admin_manager'/);
  assert.match(premium, /manage_list_school_premium_subscriptions/);
  assert.match(premium, /body\?\.action === "list" && session\.staff\.role === "admin_manager"/);
  assert.match(manageApp, /staff\.role === "super_admin" && <section/);
});


test("Manage login rejects non-Manage staff roles without treating valid credentials as a failed PIN attempt", () => {
  assert.match(isolatedSessionsMigration, /role IN \('super_admin', 'admin_manager'\)/);
  assert.match(isolatedSessionsMigration, /Akun Admin Manager hanya dapat digunakan melalui KITAPANDU Manage/);
});
