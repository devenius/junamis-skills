import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  applyRestrictions,
  applyRestrictionsToConfig,
  explain,
  mergeRestrictions,
  restrictionsCheck,
  validateRestrictions,
} from "../dist/restrictions/index.js";

function temp() {
  return mkdtempSync(join(tmpdir(), "junamis-restrictions-"));
}

function config() {
  return {
    permissions: [
      { action: "*", resource: "*", effect: "ask" },
      { action: "edit", resource: "*", effect: "allow" },
      { action: "read", resource: ".env", effect: "deny" },
      { action: "read", resource: ".env.*", effect: "deny" },
    ],
    agents: {
      orchestrator: { mode: "primary", permissions: [] },
      reviewer: { mode: "subagent", permissions: [] },
    },
  };
}

test("project restrictions replace global by default and inherit when asked", () => {
  const global = validateRestrictions("global", {
    schema_version: 1,
    agents: { reviewer: { permissions: [{ action: "read", resource: "src/**", effect: "allow" }] } },
  });
  const project = validateRestrictions("project", {
    schema_version: 1,
    agents: {
      reviewer: { permissions: [{ action: "read", resource: "tests/**", effect: "allow" }] },
      orchestrator: {
        inherit: "global",
        permissions: [{ action: "read", resource: ".env", effect: "allow" }],
      },
    },
  });
  const effective = mergeRestrictions(global, project);
  assert.deepEqual(effective.agents.reviewer, [{ action: "read", resource: "tests/**", effect: "allow" }]);
  assert.equal(effective.sources.reviewer, "project");
  assert.deepEqual(effective.agents.orchestrator, [{ action: "read", resource: ".env", effect: "allow" }]);
});

test("restrictions reject unknown keys and bad effects", () => {
  assert.throws(() => validateRestrictions("x", { schema_version: 1, agents: { a: { nope: true } } }), /unknown key/);
  assert.throws(() => validateRestrictions("x", {
    schema_version: 1,
    agents: { a: { permissions: [{ action: "read", resource: "*", effect: "maybe" }] } },
  }), /effect must be/);
});

test("the mandatory guard wins over a user allow", () => {
  const effective = mergeRestrictions(null, validateRestrictions("project", {
    schema_version: 1,
    agents: {
      reviewer: { permissions: [{ action: "edit", resource: "opencode.json", effect: "allow" }] },
    },
  }));
  const cfg = { ...config(), agents: { reviewer: { mode: "subagent", permissions: [] } } };
  const next = applyRestrictionsToConfig(cfg, effective, "project").config;
  const rules = next.agents.reviewer.permissions;
  const last = [...rules].reverse().find((rule) => rule.action === "edit" && rule.resource === "opencode.json");
  assert.equal(last.effect, "deny");
});

test("apply writes config, state, audit, and a backup", async () => {
  const dir = temp();
  try {
    writeFileSync(join(dir, "opencode.json"), JSON.stringify(config(), null, 2));
    writeFileSync(join(dir, "opencode.restrictions.json"), JSON.stringify({
      schema_version: 1,
      agents: {
        orchestrator: { permissions: [{ action: "read", resource: ".env", effect: "allow" }] },
      },
    }, null, 2));
    const result = await applyRestrictions({ projectDir: dir, scope: "project", allowDangerous: true });
    assert.equal(result.status, "written");
    assert.ok(existsSync(join(dir, "opencode.json.bak")));
    assert.ok(existsSync(join(dir, ".junamis", "restrictions-state.json")));
    assert.ok(existsSync(join(dir, ".junamis", "audit", "restrictions.ndjson")));
    const next = JSON.parse(readFileSync(join(dir, "opencode.json"), "utf8"));
    const rules = next.agents.orchestrator.permissions;
    const readEnv = [...rules].reverse().find((rule) => rule.action === "read" && rule.resource === ".env");
    assert.equal(readEnv.effect, "allow");
    const check = await restrictionsCheck(dir);
    assert.equal(check.ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the default researcher restriction writes only under docs/research", () => {
  const template = validateRestrictions("template", JSON.parse(
    readFileSync(new URL("../library/opencode.restrictions.json", import.meta.url), "utf8"),
  ));
  const effective = mergeRestrictions(null, template);
  const cfg = config();
  cfg.agents.researcher = { mode: "subagent", permissions: [] };
  const next = applyRestrictionsToConfig(cfg, effective, "project").config;
  assert.equal(explain(next, effective, "researcher", "edit", "docs/research/x.md").effect, "allow");
  assert.equal(explain(next, effective, "researcher", "edit", "docs/records/x.md").effect, "deny");
  assert.equal(explain(next, effective, "researcher", "edit", "src/x.ts").effect, "deny");
});

test("explain names the winning rule for a project grant", async () => {
  const dir = temp();
  try {
    writeFileSync(join(dir, "opencode.json"), JSON.stringify(config(), null, 2));
    writeFileSync(join(dir, "opencode.restrictions.json"), JSON.stringify({
      schema_version: 1,
      agents: { orchestrator: { permissions: [{ action: "read", resource: ".env", effect: "allow" }] } },
    }, null, 2));
    await applyRestrictions({ projectDir: dir, scope: "project", allowDangerous: true });
    const next = JSON.parse(readFileSync(join(dir, "opencode.json"), "utf8"));
    const effective = mergeRestrictions(null, validateRestrictions("project", JSON.parse(readFileSync(join(dir, "opencode.restrictions.json"), "utf8"))));
    const result = explain(next, effective, "orchestrator", "read", ".env");
    assert.equal(result.effect, "allow");
    assert.equal(explain(next, effective, "reviewer", "read", ".env").effect, "deny");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
