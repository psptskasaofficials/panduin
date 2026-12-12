#!/usr/bin/env node
/**
 * Fail-closed readiness guard for the PANDU TKA V1.1 migration chain.
 *
 * This is deliberately not a migration runner. It prevents a green validation
 * workflow from being mistaken for hosted-migration readiness while the
 * canonical schema-only bootstrap is absent or migration versions collide.
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const migrationDir = "supabase/migrations";
const baselinePath = "supabase/schema.sql";
const errors = [];

let migrationFiles = [];
try {
  migrationFiles = (await readdir(migrationDir))
    .filter((name) => name.endsWith(".sql"))
    .sort();
} catch (error) {
  errors.push(`Cannot read ${migrationDir}: ${error.message}`);
}

if (migrationFiles.length === 0) {
  errors.push(`No SQL migration files found in ${migrationDir}.`);
}

// These active authentication/session contracts are required for a clean
// V1.1 bootstrap. A GRANT statement is not a function implementation.
const requiredFunctions = [
  "staff_login_with_pin",
  "staff_validate_monitoring_session",
  "curator_manage_practice_schedule",
  "curator_logout",
  "staff_require_role_session",
];
const sqlSources = [];
for (const file of migrationFiles) {
  sqlSources.push({
    name: `${migrationDir}/${file}`,
    content: await readFile(join(migrationDir, file), "utf8"),
  });
}
try {
  sqlSources.push({ name: baselinePath, content: await readFile(baselinePath, "utf8") });
} catch {
  // The missing baseline is reported below; continue checking migration-only definitions.
}
const sqlCorpus = sqlSources.map((source) => source.content).join("\n");
for (const functionName of requiredFunctions) {
  const definition = new RegExp(
    `\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?FUNCTION\\s+(?:public\\.)?${functionName}\\s*\\(`,
    "i",
  );
  if (!definition.test(sqlCorpus)) {
    errors.push(
      `Required session RPC definition is absent from the baseline and migrations: ${functionName}(). Do not substitute a GRANT, stub, or UI-only check.`,
    );
  }
}

const versions = new Map();
for (const file of migrationFiles) {
  const match = file.match(/^(\d+)_/);
  if (!match) {
    errors.push(`Migration filename has no numeric version prefix: ${file}`);
    continue;
  }
  const version = match[1];
  const files = versions.get(version) ?? [];
  files.push(file);
  versions.set(version, files);
}

for (const [version, files] of versions) {
  if (files.length > 1) {
    errors.push(`Duplicate migration version "${version}": ${files.join(", ")}`);
  }
}

try {
  const baseline = await readFile(baselinePath, "utf8");
  if (!baseline.trim()) {
    errors.push(`${baselinePath} exists but is empty.`);
  } else if (!baseline.includes("PANDU TKA V1.1 canonical schema-only bootstrap")) {
    errors.push(
      `${baselinePath} is missing the required schema-only bootstrap header marker.`,
    );
  }
} catch {
  errors.push(
    `Missing canonical schema-only bootstrap: ${baselinePath}. It must define the complete approved empty-database schema; test fixtures and upgrade migrations are not substitutes.`,
  );
}

const requiredSeedFiles = [
  "20261207042611_seed_official_questions_batch_1.sql",
  "20261207042618_seed_official_questions_batch_2.sql",
  "20261207042625_seed_official_questions_batch_3.sql",
  "20261207042631_seed_official_questions_batch_4.sql",
  "20261207042648_seed_official_questions_batch_5.sql",
  "20261207042654_seed_official_questions_batch_6.sql",
  "20261207042702_seed_official_questions_batch_7a.sql",
  "20261207042711_seed_official_questions_batch_7b.sql",
  "20261207042721_seed_official_questions_batch_7c.sql",
  "20261207042729_seed_official_questions_batch_7d.sql",
  "20261207042736_seed_official_questions_batch_8.sql",
  "20261207042741_seed_official_questions_batch_9.sql",
  "20261207042756_v1_1_framework_mapping_gate_seed.sql",
];
for (const file of requiredSeedFiles) {
  if (!migrationFiles.includes(file)) {
    errors.push(`Required sanitized official reference-data seed is missing: ${file}`);
  }
}

if (!migrationFiles.includes("20261207042251_enable_rls_on_legacy_tables.sql")) {
  errors.push("Required RLS hardening migration is missing.");
}
if (!migrationFiles.includes("20261207042442_revoke_browser_table_privileges.sql")) {
  errors.push("Required browser table/sequence privilege revocation migration is missing.");
}

try {
  const canonicalSchema = await readFile(baselinePath, "utf8");
  const baselineMigration = await readFile(
    join(migrationDir, "20261207041943_v1_1_schema_baseline.sql"),
    "utf8",
  );
  if (canonicalSchema !== baselineMigration) {
    errors.push("supabase/schema.sql and the canonical baseline migration have diverged.");
  }
} catch {
  errors.push("The canonical baseline migration file is missing.");
}

console.log(`Inspected ${migrationFiles.length} SQL migration files.`);
if (errors.length) {
  console.error("\nV1.1 MIGRATION READINESS: BLOCKED");
  for (const error of errors) console.error(`- ${error}`);
  console.error(
    "\nDo not apply migrations to the hosted V1.1 target until the baseline is authoritative, versions are unique, and a separate full-chain PostgreSQL 17 replay passes twice on fresh databases.",
  );
  process.exitCode = 1;
} else {
  console.log(
    "Structural preconditions passed. This check does NOT replace full-chain clean-room replay, security tests, or browser E2E.",
  );
}
