import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../../src/App.tsx', import.meta.url), 'utf8');
const curator = await readFile(new URL('../../src/components/CuratorPortal.tsx', import.meta.url), 'utf8');
const staffDashboard = await readFile(new URL('../../src/components/StaffHierarchyDashboard.tsx', import.meta.url), 'utf8');
const questionBank = await readFile(new URL('../../src/components/QuestionBankManager.tsx', import.meta.url), 'utf8');
const scopedReport = await readFile(new URL('../../src/components/ScopedReportPanel.tsx', import.meta.url), 'utf8');

test('student password is stripped before browser auth persistence', () => {
  assert.match(app, /function sanitizeStoredAuthPayload\([\s\S]*?delete studentData\.activePassword;[\s\S]*?return \{ \.\.\.payload, studentData \};/);
  assert.match(app, /const safePayload = sanitizeStoredAuthPayload\(payload\);[\s\S]*?JSON\.stringify\(safePayload\)/);
});

test('legacy persisted student password is removed during auth restoration', () => {
  assert.match(app, /const safePayload = sanitizeStoredAuthPayload\(parsed as StoredAuthPayload\);[\s\S]*?JSON\.stringify\(safePayload\) !== JSON\.stringify\(parsed\)[\s\S]*?localStorage\.setItem\(AUTH_STORAGE_KEY, JSON\.stringify\(safePayload\)\)/);
});

test('staff credentials are not part of the persisted auth payload contract', () => {
  const payload = app.match(/interface StoredAuthPayload \{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(payload, /role: ActiveRoleTab/);
  assert.doesNotMatch(payload, /staffCreds|staffSession|staffPin|sessionToken/i);
});

test('curator bearer token is not restored from or written to browser storage', () => {
  assert.match(curator, /const \[sessionToken, setSessionToken\] = useState<string>\(''\)/);
  assert.doesNotMatch(curator, /sessionStorage\.(?:getItem|setItem)\s*\(/);
});

test('parent sessions and reusable access codes stay out of browser storage', () => {
  assert.ok(app.includes("if (payload.role === 'parent')"));
  assert.ok(app.includes('return null;'));
  assert.ok(app.includes('const [parentSession, setParentSession] = useState<any | null>(null)'));
  assert.ok(app.includes("fetch('/api/parent-session'"));
  assert.ok(app.includes('method: \'POST\''));
  assert.ok(app.includes('body: JSON.stringify({ nisn: cleanNisn, accessCode: cleanCode })'));
  assert.ok(!app.includes("stored.role === 'parent'"));
  assert.ok(!app.includes('stored.parentCreds'));
  assert.ok(!app.includes('parentCreds'));
  assert.ok(app.includes('const safePayload = sanitizeStoredAuthPayload(payload);'));
  assert.ok(app.includes('if (!safePayload) {'));
  assert.ok(app.includes('localStorage.removeItem(AUTH_STORAGE_KEY)'));
});

test('staff logout requests server session revocation before clearing local state', () => {
  const start = app.indexOf('const handleLogout = async () => {');
  const end = app.indexOf('\n  };', start);
  assert.notEqual(start, -1, 'staff logout handler must be present');
  assert.notEqual(end, -1, 'staff logout handler must be closed');
  const handler = app.slice(start, end);
  const revokeCall = handler.indexOf("fetch('/api/staff-session'");
  const deleteMethod = handler.indexOf("method: 'DELETE'", revokeCall);
  const localClear = handler.indexOf('setStaffSession(null)');
  assert.ok(revokeCall >= 0, 'staff logout must call the server session endpoint');
  assert.ok(deleteMethod > revokeCall, 'staff logout must send DELETE to revoke the server session');
  assert.ok(localClear > deleteMethod, 'local staff state must clear after the revocation attempt');
  assert.match(handler, /finally\s*\{/);
  assert.match(handler, /catch\s*\{/);
  assert.match(handler, /staffRevokeFailed/);
});

test('staff dashboard privileged writes use token-bound RPCs instead of browser actor IDs', () => {
  const legacyNames = [
    'admin_upsert_supervisor',
    'admin_delete_supervisor',
    // Announcement management is not implemented in StaffHierarchyDashboard;
    // keep this guard focused on RPCs that this component actually invokes.
    'supervisor_upsert_school_ks',
    'supervisor_delete_school_ks',
    'ks_upsert_teacher',
    'ks_delete_teacher',
    'teacher_upsert_student',
    'teacher_delete_student',
    'teacher_bulk_import_students',
    'supervisor_manage_cycle',
    'ks_create_exam_schedule_v2',
    'ks_manage_exam_schedule',
    'teacher_generate_exam_token',
    'teacher_toggle_exam_token',
    'teacher_reply_checkin',
    'teacher_create_journal_entry',
    'supervisor_submit_report',
    'admin_review_supervisor_report',
  ];
  const secureNameOverrides = {
    // Token issuance now has distinct token-validity and exam-duration inputs.
    teacher_generate_exam_token: 'teacher_generate_exam_token_with_windows_secure',
  };
  for (const name of legacyNames) {
    const secureName = secureNameOverrides[name] || `${name}_secure`;
    assert.ok(
      !staffDashboard.includes(`supabase.rpc('${name}'`),
      `legacy actor-ID RPC must not be called directly: ${name}`,
    );
    assert.ok(
      staffDashboard.includes(`supabase.rpc('${secureName}'`),
      `session-bound RPC must be used: ${secureName}`,
    );
  }
  assert.match(staffDashboard, /p_session_token:\s*staffSession\?\.session_token/);
  assert.doesNotMatch(
    staffDashboard,
    /p_(?:admin_id|supervisor_id|ks_id|teacher_id):\s*staff\.id/,
  );
});

test('question bank privileged writes and reads use token-bound RPCs', () => {
  const pairs = [
    ['staff_get_questions_v2', 'staff_get_questions_v2_secure'],
    ['staff_upsert_question_v3', 'staff_upsert_question_v3_secure'],
    ['staff_delete_question', 'staff_delete_question_secure'],
  ];
  for (const [legacyName, secureName] of pairs) {
    assert.ok(!questionBank.includes(`supabase.rpc('${legacyName}'`));
    assert.ok(questionBank.includes(`supabase.rpc('${secureName}'`));
  }
  assert.match(questionBank, /p_session_token:\s*staffSession\?\.session_token/);
  assert.doesNotMatch(questionBank, /p_staff_id:\s*staff\.id/);
});


test('scoped report reads use validated staff sessions, not browser-supplied staff IDs', () => {
  assert.ok(scopedReport.includes("supabase.rpc('staff_get_scoped_report_secure'"));
  assert.ok(scopedReport.includes('p_session_token: sessionToken'));
  assert.ok(!scopedReport.includes("supabase.rpc('staff_get_scoped_report'"));
  assert.ok(!scopedReport.includes('p_staff_id: staffId'));
});

test('admin navigation uses the role sidebar with a compact, simplified category structure', () => {
  assert.match(staffDashboard, /title: 'Data Wilayah'/);
  assert.match(staffDashboard, /label: 'Data Korwil'/);
  assert.doesNotMatch(staffDashboard, /Admin Dinas|Pengawas Sekolah/);
  assert.match(staffDashboard, /title: 'Monitoring & Laporan'/);
  assert.match(staffDashboard, /title: 'Bank Soal'/);
  assert.match(staffDashboard, /title: 'Informasi'/);
  assert.match(staffDashboard, /<RoleSidebar/);
  for (const key of ['dashboard', 'master', 'sekolah_npsn', 'monitoring', 'laporan', 'content_review_v1_1', 'mapping_v1_1', 'pengumuman']) {
    assert.ok(staffDashboard.includes(`key: '${key}'`), `admin navigation item remains accessible: ${key}`);
  }
  assert.doesNotMatch(staffDashboard, /key: 'premium_school_questions'/);
});


test('expired official exams are finalized from server-saved progress without a browser', async () => {
  const migration = await readFile(new URL('../../supabase/migrations/20261218103000_official_exam_server_auto_finalization.sql', import.meta.url), 'utf8');
  assert.match(migration, /question_ids jsonb/);
  assert.match(migration, /student_finalize_expired_official_exam_sessions/);
  assert.match(migration, /student_complete_official_exam_secure_impl/);
  assert.match(migration, /for update skip locked/i);
  assert.match(migration, /create extension if not exists pg_cron/i);
  assert.match(migration, /cron\.schedule/i);
  assert.match(migration, /120 seconds/);
  assert.match(migration, /completed_auto/);
  assert.match(migration, /needs_review/);
  assert.match(migration, /already_finalized/);

  const resumeMigration = await readFile(new URL('../../supabase/migrations/20261218104500_allow_resume_after_token_window.sql', import.meta.url), 'utf8');
  assert.match(resumeMigration, /resume_existing_session/);
  assert.match(resumeMigration, /student_exam_monitoring_sessions/);
  assert.match(resumeMigration, /finalization_status/);

  const dashboard = await readFile(new URL('../../src/components/StaffHierarchyDashboard.tsx', import.meta.url), 'utf8');
  const adminRecovery = await readFile(new URL('../../src/components/ExamRecoveryAdminPanel.tsx', import.meta.url), 'utf8');
  assert.match(dashboard, /Selesai otomatis karena waktu habis/);
  assert.match(dashboard, /Perlu pemeriksaan/);
  assert.match(adminRecovery, /Selesai otomatis karena waktu habis/);
  assert.match(adminRecovery, /Perlu pemeriksaan/);
});
