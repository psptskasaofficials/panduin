import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('unknown or missing staff roles fail closed instead of inheriting teacher access', async () => {
  const dashboard = await read('../../src/components/StaffHierarchyDashboard.tsx');
  assert.match(dashboard, /const role: string = staff\?\.role \|\| ''/);
  assert.match(dashboard, /const allowedStaffRoles = \['super_admin', 'supervisor', 'headmaster', 'teacher'\]/);
  assert.match(dashboard, /if \(!allowedStaffRoles\.includes\(role\)\)/);
  assert.match(dashboard, /Akses staf tidak dikenali/);
});

test('Admin-only question review, mapping approval and school-question queue stay gated', async () => {
  const dashboard = await read('../../src/components/StaffHierarchyDashboard.tsx');
  for (const tab of ['content_review_v1_1', 'mapping_v1_1']) {
    assert.ok(
      dashboard.includes(`activeTab === '${tab}' && role === 'super_admin'`),
      `Admin-only surface must remain guarded: ${tab}`,
    );
  }
  assert.match(dashboard, /activeTab === 'content_review_v1_1' && role === 'super_admin'/);
  assert.match(dashboard, /<V11ContentReviewPanel/);
  assert.doesNotMatch(dashboard, /AdminPremiumQuestionQueue/);
});

test('Korwil, headmaster and teacher receive only their role-specific workflow surfaces', async () => {
  const dashboard = await read('../../src/components/StaffHierarchyDashboard.tsx');
  assert.match(dashboard, /role === 'supervisor' \\|\\| role === 'headmaster' \\|\\| role === 'teacher'/);
  assert.match(dashboard, /role === 'teacher' \\|\\| role === 'headmaster'/);
  assert.ok(dashboard.includes("role === 'supervisor' && ("));
  assert.ok(dashboard.includes("role === 'headmaster' && ("));
  assert.ok(dashboard.includes("role === 'teacher' && ("));
  assert.ok(dashboard.includes("{role === 'headmaster' && ("));
  assert.ok(dashboard.includes(">Review Soal</button>"));
  assert.ok(dashboard.includes(">Soal Mandiri</button>"));
  assert.match(dashboard, /school_submit_premium_application'[\s\S]*?p_action: 'status'/);
  assert.match(dashboard, /premiumStatusChecked && schoolPremiumActive/);
  assert.match(dashboard, /if \(role === 'headmaster' && premiumStatusChecked && !schoolPremiumActive/);
  assert.ok(dashboard.includes("<span>Bank Soal</span>"));
  assert.ok(dashboard.includes("<span>Jurnal Pendampingan</span>"));
  assert.ok(dashboard.includes("<span>Mapping</span>"));
  const headmasterMenu = dashboard.slice(dashboard.indexOf("{role === 'headmaster' && (", dashboard.indexOf("NAVIGASI ROLE KS / GURU")), dashboard.indexOf("{role === 'teacher' && (", dashboard.indexOf("Jurnal Pendampingan")));
  assert.ok(headmasterMenu.indexOf("<span>Premium</span>") < headmasterMenu.indexOf("<span>Bank Soal</span>"));
  const teacherMenu = dashboard.slice(dashboard.indexOf("{role === 'teacher' && (", dashboard.indexOf("Jurnal Pendampingan")) - 20);
  assert.ok(dashboard.includes("premiumStatusChecked && schoolPremiumActive"));
  assert.ok(dashboard.includes("role === 'teacher' && ("));
  assert.ok(dashboard.includes("activeTab === 'school_review' && role === 'headmaster'"));
  assert.ok(dashboard.includes("activeTab === 'school_practice' && role === 'headmaster'"));
  assert.ok(dashboard.includes("activeTab === 'checkin' && role === 'teacher'"));
  assert.ok(dashboard.includes("role === 'teacher' && activeTab === 'master' && staffSession?.session_token"));
  assert.ok(dashboard.includes("role === 'headmaster' && staffSession?.session_token"));
});

test('student, parent and curator remain separate portal entry points', async () => {
  const app = await read('../../src/App.tsx');
  assert.match(app, /studentData && \(/);
  assert.match(app, /parentSession && \(/);
  assert.match(app, /staffSession && \(/);
  assert.match(app, /curatorPortalOpen/);
  const studentPortal = await read('../../src/components/V11StudentDiagnosticPortal.tsx');
  assert.match(studentPortal, /studentSessionToken/);
  assert.match(studentPortal, /action: 'start_assessment'/);
});
