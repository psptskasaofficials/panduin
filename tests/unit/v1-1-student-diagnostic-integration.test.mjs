import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('student app mounts the isolated V1.1 portal only behind its explicit UI flag', async () => {
  const app = await read('../../src/App.tsx');
  assert.ok(app.includes("VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI === 'true'"));
  assert.ok(app.includes("V11_DIAGNOSTIC_UI_ENABLED && activeOfficialExam.mapel !== 'Bahasa Inggris'"));
  assert.ok(app.includes('<V11StudentDiagnosticPortal'));
  assert.ok(app.includes('studentSessionToken={studentSessionToken}'));
  assert.ok(app.includes('<StudentExamPortal'));
});

test('V1.1 portal uses the authenticated login token for start and the assessment token for session actions', async () => {
  const portal = await read('../../src/components/V11StudentDiagnosticPortal.tsx');
  assert.ok(portal.includes('!studentSessionToken'));
  assert.ok(portal.includes("action: 'start_assessment'"));
  for (const action of ['get_assessment', 'save_responses', 'submit_assessment', 'get_result']) {
    assert.ok(portal.includes("action: '" + action + "'"), 'Missing ' + action + ' action');
  }
  assert.ok(portal.includes('assessmentToken'));
  assert.ok(portal.includes('serializeV11Answer'));
  assert.ok(portal.includes('decodeV11Answer'));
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
  assert.ok(portal.includes('All question eligibility, student identity, answer keys, scoring and result ownership'));
  assert.ok(portal.includes('enforced by the V1.1 Edge Function/database path'));
  assert.doesNotMatch(portal, /correct_answer|answer_key|scoreAnswer|calculateScore/i);
});

test('V1.1 UI remains outside the English route and legacy portal stays default', async () => {
  const app = await read('../../src/App.tsx');
  assert.ok(app.includes("V11_DIAGNOSTIC_UI_ENABLED && activeOfficialExam.mapel !== 'Bahasa Inggris' ?"));
  assert.ok(app.includes('<StudentExamPortal'));
});
