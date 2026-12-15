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
  assert.match(dashboard, /role === 'supervisor' && \\(/);
  assert.match(dashboard, /role === 'headmaster' && \\(/);
  assert.match(dashboard, /role === 'teacher' && \\(/);
  assert.match(dashboard, /role === 'headmaster' && \\(\\s*<button[\\s\\S]*?<span>Bank Soal<\\/span>/);
  assert.match(dashboard, /role === 'teacher' && \\(\\s*<button[\\s\\S]*?<span>Jurnal Pendampingan<\\/span>/);
  assert.match(dashboard, /<span>Mapping<\\/span>/);
  assert.match(dashboard, /activeTab === 'bank_soal' && \\(role === 'headmaster' \\|\\| role === 'super_admin'\\)/);
  assert.match(dashboard, /activeTab === 'checkin' && role === 'teacher'/);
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
