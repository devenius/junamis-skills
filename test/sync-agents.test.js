import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { syncAgents } from "../dist/cli.js";
import { loadAgentSettings } from "../dist/agents/config.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function tempDirs() {
  return {
    home: mkdtempSync(join(tmpdir(), "junamis-home-")),
    project: mkdtempSync(join(tmpdir(), "junamis-proj-")),
  };
}

async function withEnv(home, fn) {
  const previous = process.env.HOME;
  process.env.HOME = home;
  try {
    return await fn();
  } finally {
    process.env.HOME = previous;
  }
}

test("syncAgents preserves a user model and adds every managed agent", async () => {
  const { home, project } = tempDirs();
  try {
    await withEnv(home, async () => {
      const path = join(project, "opencode.json");
      writeFileSync(path, JSON.stringify({
        default_agent: "orchestrator",
        agents: { reviewer: { model: "opencode-go/custom", fallback_models: ["opencode-go/backup"] } },
      }));
      const settings = await loadAgentSettings({ packageRoot: ROOT, projectDir: project, includeUserFiles: false });
      const result = await syncAgents({ scope: "project", dir: project, settings });
      assert.equal(result.status, "written");
      const next = JSON.parse(readFileSync(path, "utf8"));
      assert.equal(next.agents.reviewer.model, "opencode-go/custom");
      assert.deepEqual(next.agents.reviewer.fallback_models, ["opencode-go/backup"]);
      assert.equal(next.agents.reviewer.mode, "subagent");
      assert.equal(next.agents.orchestrator.mode, "primary");
      assert.equal(next.agents.maintainer.mode, "subagent");
      assert.ok(existsSync(`${path}.bak`));
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("syncAgents migrates plan permissions and keeps a user model", async () => {
  const { home, project } = tempDirs();
  try {
    await withEnv(home, async () => {
      const path = join(project, "opencode.json");
      writeFileSync(path, JSON.stringify({
        default_agent: "orchestrator",
        agents: {
          plan: {
            mode: "primary",
            model: "opencode-go/custom-plan",
            permissions: [
              { action: "edit", resource: "*", effect: "deny" },
              { action: "edit", resource: "docs/plans/**", effect: "allow" },
            ],
          },
        },
      }));
      const settings = await loadAgentSettings({ packageRoot: ROOT, projectDir: project, includeUserFiles: false });
      const result = await syncAgents({ scope: "project", dir: project, settings });
      assert.equal(result.status, "written");
      const next = JSON.parse(readFileSync(path, "utf8"));
      assert.equal(next.agents.plan.model, "opencode-go/custom-plan");
      const rules = next.agents.plan.permissions;
      assert.equal(rules.some((rule) => rule.action === "edit" && rule.resource === ".opencode/plans/**" && rule.effect === "allow"), true);
      assert.equal(rules.some((rule) => rule.action === "shell" && rule.resource === "cat *"), false);
      assert.equal(rules.some((rule) => rule.action === "read" && rule.resource === "*"), false);
      assert.equal(rules.some((rule) => rule.action === "subagent" && rule.resource === "explore" && rule.effect === "allow"), true);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("syncAgents reports invalid JSON without writing", async () => {
  const { home, project } = tempDirs();
  try {
    await withEnv(home, async () => {
      const path = join(project, "opencode.json");
      writeFileSync(path, "{not json");
      const settings = await loadAgentSettings({ packageRoot: ROOT, projectDir: project, includeUserFiles: false });
      const result = await syncAgents({ scope: "project", dir: project, settings });
      assert.equal(result.status, "invalid");
      assert.equal(readFileSync(path, "utf8"), "{not json");
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});
