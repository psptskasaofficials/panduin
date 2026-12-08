import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('official SD/SMP mapping analysis is available independently of content release gate', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const start = api.indexOf('if (action === "admin_analyze_v1_1_mapping")');
  const end = api.indexOf('if (action === "admin_list_school_premium_subscriptions")', start);
  const block = api.slice(start, end);
  assert.ok(start >= 0 && end > start, 'mapping analysis action must exist');
  assert.match(block, /question\.is_official_exam !== true/);
  assert.match(block, /\["SD", "SMP"\]/);
  assert.doesNotMatch(block, /tka_v1_1_question_release_gate/);
  assert.match(block, /persisted: false/);
});

test('mapping queue exposes parent-node proposals and carries the separate content gate status', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const start = api.indexOf('if (action === "admin_list_v1_1_mapping_approvals")');
  const end = api.indexOf('if (action === "admin_list_v1_1_mapping_competency_options")', start);
  const block = api.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /eq\("is_official_exam", true\)/);
  assert.match(block, /\.in\("id", nodeIds\),/);
  assert.match(block, /contentGateStatus:/);
  assert.doesNotMatch(block, /gateIds\.has/);
});

test('Admin may edit official question mapping proposals before content pass, but cannot approve them', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const editStart = api.indexOf('if (action === "admin_edit_v1_1_mapping")');
  const reviewStart = api.indexOf('if (action === "admin_review_v1_1_mapping")', editStart);
  const editBlock = api.slice(editStart, reviewStart);
  const reviewEnd = api.indexOf('if (action === "admin_', reviewStart + 10);
  const reviewBlock = api.slice(reviewStart, reviewEnd > reviewStart ? reviewEnd : undefined);
  assert.match(editBlock, /question\.is_official_exam !== true/);
  assert.doesNotMatch(editBlock, /tka_v1_1_question_release_gate/);
  assert.match(reviewBlock, /question\\.is_official_exam !== true/);
  assert.match(reviewBlock, /tka_v1_1_question_release_gate/);
  assert.match(reviewBlock, /gate\?\.review_status !== "content_pass"/);
});

test('mapping UI shows the actual gate status and disables approval while content is not passed', async () => {
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  assert.match(ui, /Gate konten: \{item\.contentGateStatus/);
  assert.match(ui, /item\.contentGateStatus !== "content_pass"/);
  assert.match(ui, /Mapping saat ini menunjuk node induk/);
});
