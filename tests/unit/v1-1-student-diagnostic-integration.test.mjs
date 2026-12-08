import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('student app mounts the isolated V1.1 portal only behind its explicit UI flag', async () => {
  const app = await read('../../src/App.tsx');
  assert.match(app, /VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI === 'true'/);
  assert.match(app, /V11_DIAGNOSTIC_UI_ENABLED && activeOfficialExam\\.mapel !== 'Bahasa Inggris'/);
  assert.match(app, /<V11StudentDiagnosticPortal[\\s\\S]*?studentSessionToken=\\{studentSessionToken\\}/);
  assert.match(app, /<StudentExamPortal[\\s\\S]*?activeOfficialExam\\.mapel/);
});

test('V1.1 portal uses the authenticated session token for start and assessment token for session actions', async () => {
  const portal = await read('../../src/components/V11StudentDiagnosticPortal.tsx');
  assert.match(portal, /if \\(!nisn \\|\\| !examToken \\|\\| !mapel \\|\\| !studentSessionToken\\)/);
  assert.match(portal, /action: 'start_assessment',[\\s\\S]*?studentSessionToken/);
  for (const action of ['get_assessment', 'save_responses', 'submit_assessment', 'get_result']) {
    assert.ok(portal.includes("action: '" + action + "'") || portal.includes('action: "' + action + '"'), 'Missing ' + action + ' action');
  }
  assert.match(portal, /assessmentToken/);
  assert.match(portal, /serializeV11Answer/);
  assert.match(portal, /decodeV11Answer/);
});

test('student-facing question payload excludes answer keys and browser-side scoring', async () => {
  const edge = await read('../../supabase/functions/pandu-tka-v1-1-assessment/index.ts');
  const payloadStart = edge.indexOf('const safePayload = {');
  const payloadEnd = edge.indexOf('};', payloadStart);
  assert.notEqual(payloadStart, -1, 'Question payload must be explicitly constructed');
  assert.notEqual(payloadEnd, -1, 'Question payload must be closed');
  const safePayload = edge.slice(payloadStart, payloadEnd);
  assert.doesNotMatch(safePayload, /answer_key|correct_answer|correctAnswer/i);
  const portal = await read('../../src/components/V11StudentDiagnosticPortal.tsx');
  assert.match(portal, /All question eligibility, student identity, answer keys, scoring and result ownership[\\s\\S]*?enforced by the V1.1 Edge Function\\/database path/);
  assert.doesNotMatch(portal, /correct_answer|answer_key|scoreAnswer|calculateScore/i);
});

test('V1.1 UI remains outside the English route and legacy portal stays default', async () => {
  const app = await read('../../src/App.tsx');
  assert.match(app, /V11_DIAGNOSTIC_UI_ENABLED && activeOfficialExam\\.mapel !== 'Bahasa Inggris' \\?/);
  assert.match(app, /:\\s*\\(\\s*<StudentExamPortal/);
});
