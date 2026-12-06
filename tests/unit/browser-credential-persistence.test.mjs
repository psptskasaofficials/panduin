import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../../src/App.tsx', import.meta.url), 'utf8');
const curator = await readFile(new URL('../../src/components/CuratorPortal.tsx', import.meta.url), 'utf8');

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

test('parent dashboard sessions and reusable access codes are memory-only', () => {
  assert.match(app, /if \(payload\.role === 'parent'\)[\s\S]*?return null;/);
  assert.match(app, /const \[parentCreds, setParentCreds\] = useState<\{ nisn: string; accessCode: string \} \| null>\(null\)/);
  assert.match(app, /const \[parentSession, setParentSession\] = useState<any \| null>\(null\)/);
  assert.doesNotMatch(app, /stored\.role === 'parent'|stored\.parentCreds/);
  assert.match(app, /const safePayload = sanitizeStoredAuthPayload\(payload\);[\s\S]*?if \(!safePayload\) \{[\s\S]*?localStorage\.removeItem\(AUTH_STORAGE_KEY\)/);
});
