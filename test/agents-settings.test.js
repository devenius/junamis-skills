import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAgentSettings, resolveModelForTarget } from "../dist/agents/config.js";
import { renderAgent } from "../dist/agents/render.js";
import { planLibraryInstall } from "../dist/library-install.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function tempDir(prefix) {
  return mkdtempSync(join(tmpdir(), `junamis-agents-${prefix}-`));
}

function writeJson(path, value) {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function globalPath(home) {
  return join(home, ".config", "junamis", "skills", "agents.json");
}

function projectPath(project) {
  return join(project, ".junamis", "agents.json");
}

async function withEnv({ home, global, project, projectDir }, fn) {
  const previousHome = process.env.HOME;
  process.env.HOME = home;
  if (global !== undefined) writeJson(globalPath(home), global);
  if (project !== undefined && projectDir !== undefined) writeJson(projectPath(projectDir), project);
  try {
    return await fn();
  } finally {
    process.env.HOME = previousHome;
  }
}

function load(projectDir) {
  return loadAgentSettings({ packageRoot: ROOT, projectDir });
}

test("defaults come from the library agent frontmatter", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({ home, projectDir: project }, async () => {
      const settings = await load(project);
      assert.equal(Object.keys(settings.effective).length, 9);
      const orchestrator = settings.effective.orchestrator;
      assert.equal(orchestrator.source, "default");
      assert.equal(orchestrator.enabled, true);
      assert.equal(resolveModelForTarget(orchestrator.model, "opencode"), "opencode-go/kimi-k3");
      assert.deepEqual([...orchestrator.fallback_models], ["opencode-go/qwen3.8-max"]);
      // A plain string model is an OpenCode model; other targets get none.
      assert.equal(resolveModelForTarget(orchestrator.model, "claude"), null);
      assert.deepEqual(settings.files, []);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("a global file overrides a model and a project file overrides the global", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({
      home,
      projectDir: project,
      global: { schema_version: 1, agents: { reviewer: { model: "opencode-go/glm-5.3-flash" } } },
      project: { schema_version: 1, agents: { reviewer: { fallback_models: ["opencode-go/minimax-m3.1-flash"] } } },
    }, async () => {
      const settings = await load(project);
      const reviewer = settings.effective.reviewer;
      assert.equal(reviewer.source, "project");
      assert.equal(resolveModelForTarget(reviewer.model, "opencode"), "opencode-go/glm-5.3-flash");
      assert.deepEqual([...reviewer.fallback_models], ["opencode-go/minimax-m3.1-flash"]);
      assert.equal(settings.files.length, 2);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("an agent can be disabled, and a disabled owner cannot be routed to", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({
      home,
      projectDir: project,
      project: { schema_version: 1, agents: { nestjs: { enabled: false } } },
    }, async () => {
      const settings = await load(project);
      assert.equal(settings.effective.nestjs.enabled, false);
      writeJson(projectPath(project), {
        schema_version: 1,
        agents: { nestjs: { enabled: false } },
        routing: { nestjs: "nestjs" },
      });
      await assert.rejects(() => load(project), /disabled agent "nestjs"/);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("the orchestrator cannot be disabled or replaced", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({
      home,
      projectDir: project,
      project: { schema_version: 1, agents: { orchestrator: { enabled: false } } },
    }, async () => {
      await assert.rejects(() => load(project), /orchestrator cannot be disabled/);
    });
    writeJson(projectPath(project), { schema_version: 1, agents: { orchestrator: { source: "./x.md" } } });
    await withEnv({ home, projectDir: project }, async () => {
      await assert.rejects(() => load(project), /orchestrator cannot be replaced/);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("extends inherits a built-in body and skills", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({
      home,
      projectDir: project,
      project: { schema_version: 1, agents: { security: { extends: "reviewer", description: "Security owner." } } },
    }, async () => {
      const settings = await load(project);
      const security = settings.effective.security;
      assert.equal(security.builtin, false);
      assert.equal(security.description, "Security owner.");
      assert.deepEqual([...security.skills], ["security-audit", "perf-budget"]);
      assert.match(security.text, /Read-only review of security and performance/);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("source loads a user agent file relative to the settings file", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    mkdirSync(join(project, ".junamis", "agents"), { recursive: true });
    writeFileSync(
      join(project, ".junamis", "agents", "security.md"),
      "---\ndescription: Project security reviewer.\nskills: [security-audit]\n---\n\nReview this project.\n",
    );
    await withEnv({
      home,
      projectDir: project,
      project: { schema_version: 1, agents: { security: { source: "./agents/security.md" } } },
    }, async () => {
      const settings = await load(project);
      const security = settings.effective.security;
      assert.equal(security.description, "Project security reviewer.");
      assert.deepEqual([...security.skills], ["security-audit"]);
      assert.match(security.text, /Review this project/);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("unknown keys and invalid models are rejected with the file and key", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({
      home,
      projectDir: project,
      project: { schema_version: 1, agents: { reviewer: { modle: "x" } } },
    }, async () => {
      await assert.rejects(() => load(project), /unknown key "modle"/);
    });
    writeJson(projectPath(project), { schema_version: 1, agents: { reviewer: { model: "sonnet" } } });
    await withEnv({ home, projectDir: project }, async () => {
      await assert.rejects(() => load(project), /must be provider\/model for OpenCode/);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("the fingerprint changes when a model changes", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({ home, projectDir: project }, async () => {
      const first = (await load(project)).fingerprint;
      writeJson(projectPath(project), { schema_version: 1, agents: { reviewer: { model: "opencode-go/glm-5.3-flash" } } });
      const second = (await load(project)).fingerprint;
      assert.notEqual(first, second);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("renderAgent emits model and fallback for OpenCode and model only for Claude", () => {
  const text = "---\nname: reviewer\ndescription: Reviews.\nmodel: opencode-go/x\ntemperature: 0.2\n---\n\nBody.\n";
  const opencode = renderAgent(text, {
    name: "reviewer",
    format: "opencode",
    model: "opencode-go/deepseek-v4.1-flash",
    fallbackModels: ["opencode-go/glm-5.3-flash"],
    description: "Overridden.",
  });
  assert.match(opencode, /^---\ndescription: "Overridden\."\nmode: subagent\nmodel: opencode-go\/deepseek-v4\.1-flash\nfallback_models: \["opencode-go\/glm-5\.3-flash"\]\n---\n/);
  assert.doesNotMatch(opencode, /temperature/);
  assert.doesNotMatch(opencode, /skills:/);

  const claude = renderAgent(text, {
    name: "reviewer",
    format: "claude",
    model: "sonnet",
  });
  assert.match(claude, /^---\nname: reviewer\ndescription: "Reviews\."\nmodel: sonnet\n---\n/);
  assert.doesNotMatch(claude, /fallback_models/);
});

test("a disabled agent is not planned, and a custom agent is", async () => {
  const home = tempDir("home");
  const project = tempDir("project");
  try {
    await withEnv({
      home,
      projectDir: project,
      project: { schema_version: 1, agents: { nestjs: { enabled: false }, security: { extends: "reviewer" } } },
    }, async () => {
      const settings = await load(project);
      const plan = await planLibraryInstall({
        packageRoot: ROOT,
        agent: "opencode",
        scope: "project",
        projectDir: project,
        settings,
      });
      const names = plan.files.map((file) => file.path.replace(/\\/g, "/")).filter((path) => path.includes("/agents/"));
      assert.equal(names.some((path) => path.endsWith("/nestjs.md")), false);
      assert.equal(names.some((path) => path.endsWith("/security.md")), true);
      const links = plan.links.map((link) => link.path.replace(/\\/g, "/"));
      assert.equal(links.some((path) => path.endsWith("/nestjs.md")), false);
      assert.equal(links.some((path) => path.endsWith("/security.md")), true);
    });
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});
