import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AGENTS = join(ROOT, "library", "agents");

test("every agent applies the closest AGENTS.md", () => {
  for (const file of readdirSync(AGENTS).filter((name) => name.endsWith(".md"))) {
    const text = readFileSync(join(AGENTS, file), "utf8");
    assert.match(text, /## Directory instructions/, `${file}: missing Directory instructions`);
    assert.match(text, /closest `AGENTS\.md`/i, `${file}: must name the closest AGENTS.md`);
    assert.match(text, /wins over any parent or global/i, `${file}: must state precedence`);
  }
});

test("the always-loaded rule list carries R-AGENTS", () => {
  const text = readFileSync(join(ROOT, "library", "ORCHESTRATOR.md"), "utf8");
  assert.match(text, /## R-AGENTS — the closest AGENTS\.md wins/);
  assert.match(text, /closest file wins/i);
});
