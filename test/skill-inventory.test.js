import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const route = readFileSync(join(ROOT, "library", "skills", "route", "SKILL.md"), "utf8");
const external = readFileSync(join(ROOT, "library", "skills", "route-external", "SKILL.md"), "utf8");
const safety = readFileSync(join(ROOT, "library", "SAFETY.md"), "utf8");

test("route inventories global and project skills before classifying", () => {
  assert.match(route, /## Skill inventory/);
  for (const root of [
    ".config/junamis/skills/skills",
    "~/.config/junamis/skills/skills",
    "<project>/.agents/skills",
    "~/.agents/skills",
    "<project>/.claude/skills",
    "<project>/.opencode/skills",
  ]) {
    assert.ok(route.includes(root), `route inventory is missing ${root}`);
  }
  assert.match(route, /Project scope beats global scope/);
  assert.match(route, /Internal beats external/);
  assert.match(route, /skills-inventory\.json/);
  assert.match(route, /closest `AGENTS\.md`/);
});

test("route-external handles lock, project, and user skills", () => {
  for (const field of ["scope", "source", "installed_path", "skill_sha256", "trust", "safety_status"]) {
    assert.ok(external.includes(`${field}:`), `adapter is missing ${field}`);
  }
  assert.match(external, /trust: untrusted/);
  assert.match(external, /idempotent: false/);
  assert.match(external, /safety_status: required/);
  assert.match(external, /project-<name>\.md/);
  assert.match(external, /global-<name>\.md/);
});

test("SAFETY gates user-installed skills", () => {
  assert.match(safety, /## User-installed skills/);
  assert.match(safety, /untrusted/);
  assert.match(safety, /never auto-install/i);
});
