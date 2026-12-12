import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('Admin unmapped queue is restricted to active official SD/SMP questions and returns verified leaf choices', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const start = api.indexOf('if (action === "admin_list_v1_1_unmapped_questions")');
  const end = api.indexOf('if (action === "admin_create_v1_1_mapping")', start);
  const block = api.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /eq\("is_active", true\)/);
  assert.match(block, /eq\("is_official_exam", true\)/);
  assert.match(block, /\.is\("school_id", null\)/);
  assert.match(block, /\.in\("jenjang", \["SD", "SMP"\]\)/);
  assert.match(block, /\.in\("node_type", \["subkompetensi", "subelemen"\]\)/);
  assert.match(block, /!mappedIds\.has\(question\.id\)/);
});

test('Admin can create only a proposed primary mapping after validating official scope and framework match', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const start = api.indexOf('if (action === "admin_create_v1_1_mapping")');
  const end = api.indexOf('if (action === "admin_list_v1_1_mapping_approvals")', start);
  const block = api.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /question\.is_official_exam !== true/);
  assert.match(block, /question\.school_id !== null/);
  assert.match(block, /framework\.status/);
  assert.match(block, /framework\.mapel !== question\.mapel/);
  assert.match(block, /mapping_status: "proposed"/);
  assert.doesNotMatch(block, /mapping_status: "approved"/);
});

test('Admin UI includes unmapped questions in a separate one-by-one queue', async () => {
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  assert.match(ui, /admin_list_v1_1_unmapped_questions/);
  assert.match(ui, /Belum dipetakan/);
  assert.match(ui, /Buat Usulan Mapping/);
  assert.match(ui, /Status yang dibuat hanya proposed/);
});

test('official cognitive classification has a separate audit schema and is not equated with student mastery', async () => {
  const migration = await read('../../supabase/migrations/20261208230000_v1_1_question_cognitive_classification.sql');
  assert.match(migration, /tka_question_cognitive_classifications/);
  assert.match(migration, /tka_question_cognitive_classification_events/);
  assert.match(migration, /q\.mapel = 'Matematika' and n\.node_type <> 'level_kognitif'/);
  assert.match(migration, /q\.mapel = 'Bahasa Indonesia' and n\.node_type <> 'kompetensi'/);
  assert.match(migration, /official_cognitive_node_id/);
  assert.match(migration, /gate_status <> 'content_pass'/);
  assert.match(migration, /approved_primary_count <> 1/);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /force row level security/i);
  assert.match(migration, /Cognitive classification audit events are immutable/);
});

test('Admin unmapped queue and create actions pass the same server-side Admin session guard', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const guard = api.match(/const adminMappingActions = \[([^\]]+)\]/)?.[1] || '';
  assert.match(guard, /"admin_list_v1_1_unmapped_questions"/);
  assert.match(guard, /"admin_create_v1_1_mapping"/);
  assert.match(api, /if \(adminMappingActions\.includes\(String\(action\)\)\)\s*\{[\s\S]*?staff_validate_monitoring_session/);
});


test('Supabase client provides a gateway JWT header for Edge Function requests', async () => {
  const client = await read('../../src/lib/supabase.ts');
  assert.match(client, /global:\s*\{\s*headers:\s*\{\s*Authorization:\s*`Bearer \$\{supabaseAnonKey\}`/);
});


test('confirmed Admin mapping decision moves the item out of Usulan and returns the UI to the proposed queue', async () => {
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  const start = ui.indexOf('const decide = async');
  const end = ui.indexOf('const toggleMappingSelection', start);
  const block = ui.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /data\?\.mapping\?\.mapping_status !== decision/);
  assert.match(block, /mapping_status: decision/);
  assert.match(block, /setStatusFilter\("proposed"\);[\s\S]*?await load\(\);[\s\S]*?setStatusFilter\("proposed"\);/);
  assert.doesNotMatch(block, /setStatusFilter\(decision\)/);
});


test('bulk mapping approval sends every selected proposed mapping and preserves per-item partial success', async () => {
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const start = ui.indexOf('const approveSelected = async');
  const end = ui.indexOf('const questionText', start);
  const block = ui.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /item\.mapping_status === "proposed"/);
  assert.doesNotMatch(block, /item\.contentGateStatus === "content_pass"/);
  assert.match(block, /mappingIds: selected\.map\(\(item\) => item\.id\)/);
  assert.match(block, /failed\.length/);
  assert.match(block, /await load\(\)/);
  const apiStart = api.indexOf('if (action === "admin_bulk_review_v1_1_mapping")');
  const apiEnd = api.indexOf('if (action === "admin_review_v1_1_mapping")', apiStart);
  const apiBlock = api.slice(apiStart, apiEnd);
  assert.ok(apiStart >= 0 && apiEnd > apiStart);
  assert.match(apiBlock, /Promise\.all\(chunk\.map/);
  assert.match(apiBlock, /return \{ mappingId, success: false/);
  assert.match(apiBlock, /mapping_status: "approved"/);
  assert.match(apiBlock, /results\.push\(\.\.\.chunkResults\)/);
});

test('mapping approval clearly explains why an item remains in Usulan when its content gate is not passed', async () => {
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  assert.match(ui, /Belum dapat di-approve: gerbang konten belum lulus/);
  assert.match(ui, /Menunggu Gate Konten/);
  assert.match(ui, /content_pass/);
  assert.match(ui, /Tidak aktif: soal harus lulus Review Content/);
});

test('editing competency updates the visible competency details and returns revised mapping to Usulan', async () => {
  const ui = await read('../../src/components/V11MappingApprovalPanel.tsx');
  const start = ui.indexOf('const saveEdit = async');
  const end = ui.indexOf('const withdrawMapping', start);
  const block = ui.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /const savedNode = editOptions\.find/);
  assert.match(block, /competency: savedNode/);
  assert.match(block, /mapping_status: "proposed"/);
  assert.match(block, /setStatusFilter\("proposed"\)/);
  assert.match(block, /await load\(\)/);
});

test('mapping gate action opens Review Konten focused on the selected question', async () => {
  const mapping = await read('../../src/components/V11MappingApprovalPanel.tsx');
  const dashboard = await read('../../src/components/StaffHierarchyDashboard.tsx');
  const review = await read('../../src/components/V11ContentReviewPanel.tsx');
  assert.match(mapping, /onOpenContentReview\?\.\(String\(q\.id/);
  assert.match(mapping, /Buka Review Konten untuk soal ini/);
  assert.match(dashboard, /setContentReviewQuestionId\(questionId\)/);
  assert.match(dashboard, /setActiveTab\('content_review_v1_1'\)/);
  assert.match(dashboard, /initialQuestionId=\{contentReviewQuestionId\}/);
  assert.match(review, /setSearchQuery\(initialQuestionId\)/);
  assert.match(review, /Soal dengan ID/);
});

test('content review queue includes mapped official questions without a release-gate record', async () => {
  const api = await read('../../supabase/functions/panduin-api/index.ts');
  const start = api.indexOf('if (action === "admin_list_v1_1_content_reviews")');
  const end = api.indexOf('if (action === "admin_review_v1_1_question_content")', start);
  const block = api.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(block, /tka_question_competency_mappings/);
  assert.match(block, /missingGateIds/);
  assert.match(block, /review_status: "missing"/);
  assert.match(block, /row\.review_status !== "content_pass"/);
  assert.match(block, /gate\.review_status === "content_pass"/);
  assert.match(block, /hold_visual/);
});
