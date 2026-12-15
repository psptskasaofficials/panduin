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
  const withdrawStart = api.indexOf('if (action === "admin_withdraw_v1_1_mapping")', editStart);
  const reviewStart = api.indexOf('if (action === "admin_review_v1_1_mapping")', withdrawStart);
  const editBlock = api.slice(editStart, withdrawStart);
  const reviewEnd = api.indexOf('if (action === "admin_', reviewStart + 10);
  const reviewBlock = api.slice(reviewStart, reviewEnd > reviewStart ? reviewEnd : undefined);
  assert.ok(editStart >= 0 && withdrawStart > editStart && reviewStart > withdrawStart);
  assert.match(editBlock, /question\.is_official_exam !== true/);
  assert.doesNotMatch(editBlock, /tka_v1_1_question_release_gate/);
  assert.match(reviewBlock, /question\.is_official_exam !== true/);
  assert.match(reviewBlock, /tka_v1_1_question_release_gate/);
  assert.match(reviewBlock, /gate\?\.review_status !== "content_pass"/);
});

test('mapping UI shows the actual gate status and disables approval while content is not passed', async () => {
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  assert.match(ui, /Gate konten: \{item\.contentGateStatus/);
  assert.match(ui, /item\.contentGateStatus !== "content_pass"/);
  assert.match(ui, /Mapping saat ini menunjuk node induk/);
});


test('mapping rationale, evidence, and edit notes have no minimum character threshold', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const createStart = api.indexOf('if (action === "admin_create_v1_1_mapping")');
  const editStart = api.indexOf('if (action === "admin_edit_v1_1_mapping")');
  const reviewStart = api.indexOf('if (action === "admin_review_v1_1_mapping")');
  const withdrawStart = api.indexOf('if (action === "admin_withdraw_v1_1_mapping")');
  const createBlock = api.slice(createStart, editStart);
  const editBlock = api.slice(editStart, withdrawStart);
  assert.doesNotMatch(createBlock, /rationale\.length\s*</);
  assert.doesNotMatch(createBlock, /evidenceNote\.length\s*</);
  assert.doesNotMatch(createBlock, /reviewNote\.length\s*</);
  assert.doesNotMatch(editBlock, /rationale\.length\s*</);
  assert.doesNotMatch(editBlock, /evidenceNote\.length\s*</);
  assert.doesNotMatch(editBlock, /reviewNote\.length\s*</);
});

test('Admin approve/reject notes are optional; withdrawal still requires a 12-character note', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  const reviewStart = api.indexOf('if (action === "admin_review_v1_1_mapping")');
  const withdrawStart = api.indexOf('if (action === "admin_withdraw_v1_1_mapping")');
  const reviewBlock = api.slice(reviewStart, api.indexOf('if (action === "admin_', reviewStart + 10));
  const withdrawBlock = api.slice(withdrawStart, reviewStart);
  assert.doesNotMatch(reviewBlock, /reviewNote\.length < 12/);
  assert.match(withdrawBlock, /reviewNote\.length < 12/);
  const decideStart = ui.indexOf("const decide = async");
  const decideEnd = ui.indexOf("const questionText", decideStart);
  const decideBlock = ui.slice(decideStart, decideEnd);
  const withdrawUiStart = ui.indexOf("const withdrawMapping = async");
  const withdrawUiEnd = ui.indexOf("const decide = async", withdrawUiStart);
  const withdrawUiBlock = ui.slice(withdrawUiStart, withdrawUiEnd);
  assert.doesNotMatch(decideBlock, /reviewNote\.length < 12/);
  assert.match(withdrawUiBlock, /reviewNote\.length < 12/);
  assert.match(ui, /Catatan Admin \(opsional untuk approve\/tolak/);
  assert.match(ui, /onClick=\{\(\) => void decide\(item, "rejected"\)\}/);
  assert.match(reviewBlock, /reviewNote \|\|/);
  assert.match(reviewBlock, /if \(decision === "approved"\)\s*\{/);
});


test('bulk mapping approval is Admin-session protected, bounded, and revalidates every mapping', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  assert.match(api, /adminMappingActions\s*=\s*\[[^\]]*admin_bulk_review_v1_1_mapping/s);
  const start = api.indexOf('if (action === "admin_bulk_review_v1_1_mapping")');
  const end = api.indexOf('if (action === "admin_review_v1_1_mapping")', start);
  const block = api.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /mappingIds\.length > 25/);
  assert.match(block, /mapping\.mapping_status !== "proposed"/);
  assert.match(block, /gate\?\.review_status !== "content_pass"/);
  assert.match(block, /framework\.status|\.eq\("status", "verified"\)/);
  assert.match(ui, /admin_bulk_review_v1_1_mapping/);
  assert.match(ui, /Approve Terpilih/);
});

test('editing approved or rejected mappings returns them to proposed', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const editStart = api.indexOf('if (action === "admin_edit_v1_1_mapping")');
  const withdrawStart = api.indexOf('if (action === "admin_withdraw_v1_1_mapping")');
  const block = api.slice(editStart, withdrawStart);
  assert.match(block, /\["proposed", "approved", "rejected"\]/);
  assert.match(block, /mapping_status:\s*"proposed"/);
  const migration = await read('../../supabase/migrations/20261209170000_v1_1_reopen_mapping_after_revision.sql');
  assert.match(migration, /OLD\.mapping_status NOT IN \('proposed', 'approved', 'rejected'\)/);
  assert.match(migration, /NEW\.mapping_status <> 'proposed'/);
});
