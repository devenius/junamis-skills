import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectAgents, checkAgents, explainAgent, writeInventory } from "../dist/agents/inventory.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function temp() {
  return mkdtempSync(join(tmpdir(), "junamis-agents-inv-"));
}

function writeAgent(path, name, mode = "subagent", description = "Reviews changes") {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, `---\nname: ${name}\nmode: ${mode}\ndescription: ${description}\n---\n\nBody.\n`);
}

test("inventory includes built-ins and user subagents", async () => {
  const project = temp();
  try {
    writeAgent(join(project, ".opencode", "agents", "my-reviewer.md"), "my-reviewer");
    writeAgent(join(project, ".opencode", "agents", "team", "nested.md"), "team/nested");
    const agents = await collectAgents(project, ROOT);
    const ids = agents.map((agent) => agent.id);
    assert.ok(ids.includes("build"));
    assert.ok(ids.includes("general"));
    assert.ok(ids.includes("my-reviewer"));
    assert.ok(ids.includes("team/nested"));
    assert.equal(agents.find((agent) => agent.id === "build").dispatchable, false);
    assert.equal(agents.find((agent) => agent.id === "general").dispatchable, true);
    assert.equal(agents.find((agent) => agent.id === "my-reviewer").dispatchable, true);
    assert.deepEqual(checkAgents(agents), []);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("project agents shadow global agents", async () => {
  const project = temp();
  const home = temp();
  const previous = process.env.HOME;
  process.env.HOME = home;
  try {
    writeAgent(join(home, ".config", "opencode", "agents", "shared.md"), "shared", "subagent", "global");
    writeAgent(join(project, ".opencode", "agents", "shared.md"), "shared", "subagent", "project");
    const agents = await collectAgents(project, ROOT);
    const shared = agents.find((agent) => agent.id === "shared");
    assert.equal(shared.description, "project");
    assert.equal(shared.scope, "project");
    assert.equal(shared.shadowed_by, "opencode-global");
  } finally {
    process.env.HOME = previous;
    rmSync(project, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
  }
});

test("writeInventory and explainAgent produce a dispatch answer", async () => {
  const project = temp();
  try {
    writeAgent(join(project, ".opencode", "agents", "reviewer.md"), "reviewer");
    const result = await writeInventory(project, ROOT);
    assert.ok(result.path.endsWith(".junamis/agents-inventory.json"));
    const routing = { review: "reviewer" };
    const answer = explainAgent(result.agents, routing, "review");
    assert.equal(answer.preferred.id, "reviewer");
    assert.ok(answer.alternatives.some((agent) => agent.id === "general"));
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
