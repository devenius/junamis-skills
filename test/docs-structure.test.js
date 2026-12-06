import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("docs has the standard folders and standards file", () => {
  for (const folder of ["records", "design", "architecture", "specs", "reviews", "plans", "runbooks", "archive"]) {
    assert.ok(existsSync(join(ROOT, "docs", folder)), `docs/${folder} is missing`);
  }
  assert.ok(existsSync(join(ROOT, "docs", "_standards.md")));
  assert.ok(existsSync(join(ROOT, "docs", "README.md")));
});

test("the plan agent layout is defined", () => {
  const template = readFileSync(join(ROOT, "docs", "plans", "_template.md"), "utf8");
  for (const section of ["Summary", "Goal", "Non-goals", "Context", "Phases", "Risks", "Verification", "Open questions"]) {
    assert.ok(template.includes(`## ${section}`), `plan template is missing ${section}`);
  }
  assert.match(template, /plan_id: PLAN-/);
});

test("runbooks hold the active contracts", () => {
  assert.ok(existsSync(join(ROOT, "docs", "runbooks", "RECONCILE.md")));
  assert.ok(existsSync(join(ROOT, "docs", "runbooks", "sandbox.md")));
  assert.ok(existsSync(join(ROOT, "docs", "runbooks", "typescript.md")));
});
