import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  boot,
  handoffText,
  makeFixture,
  planSet,
  runCli,
  start,
  writeHandoff,
} from "./orchestrator-helpers.js";

function task(overrides = {}) {
  return {
    task_id: "T-001",
    capability: "route",
    depends_on: [],
    resolved_skill: "library/route",
    resolution_source: "internal_override",
    owner: "orchestrator",
    adapter: null,
    idempotent: true,
    ...overrides,
  };
}

function stepOf(startResult) {
  const match = startResult.stdout.match(/^step: (.+)$/m);
  assert.ok(match, `start did not print a step:\n${startResult.stdout}\n${startResult.stderr}`);
  return match[1].trim();
}

test("a preflight on main blocks dispatch", () => {
  const fixture = makeFixture();
  const started = boot(fixture, { env: { ORCH_BRANCH: "main" } });
  assert.equal(started.status, 0, started.stderr);
  assert.equal(planSet(fixture).status, 0);
  const result = start(fixture, "T-001");
  assert.equal(result.status, 5);
  assert.match(result.stderr, /preflight/);
});

test("verify-diff rejects a file outside the allowed list and accepts one inside", () => {
  const fixture = makeFixture({ tasks: [task({ allowed_files: ["src/a.ts"] })] });
  assert.equal(boot(fixture).status, 0);
  const planned = planSet(fixture);
  assert.equal(planned.status, 0, planned.stderr);
  const started = start(fixture, "T-001");
  assert.equal(started.status, 0, started.stderr);

  const rejected = runCli(fixture, ["verify-diff", "--task", "T-001", "--changed", "src/b.ts"]);
  assert.equal(rejected.status, 5, rejected.stderr);

  const accepted = runCli(fixture, ["verify-diff", "--task", "T-001", "--changed", "src/a.ts"]);
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.match(accepted.stdout, /status: verified/);
});

test("a task with allowed_files cannot end without a verified diff", () => {
  const fixture = makeFixture({ tasks: [task({ allowed_files: ["src/a.ts"] })] });
  assert.equal(boot(fixture).status, 0);
  assert.equal(planSet(fixture).status, 0);
  const started = start(fixture, "T-001");
  assert.equal(started.status, 0, started.stderr);
  const step = stepOf(started);
  const handoff = writeHandoff(fixture, "T-001", "route-1.yaml", handoffText({ agent: "route", next: "none" }));
  const ended = runCli(fixture, ["end", "--task", "T-001", "--step", step, "--handoff", handoff]);
  assert.equal(ended.status, 5, ended.stderr);
  assert.match(ended.stderr, /verified diff/);
});

test("dispatch is refused after the pull request is recorded", () => {
  const fixture = makeFixture();
  assert.equal(boot(fixture).status, 0);
  assert.equal(planSet(fixture).status, 0);
  const pr = runCli(fixture, ["pr-opened", "--url", "https://example.com/pull/1"]);
  assert.equal(pr.status, 0, pr.stderr);
  const result = start(fixture, "T-001");
  assert.equal(result.status, 5);
  assert.match(result.stderr, /pull request is already open/);
});

test("a plan naming an unknown owner is rejected", () => {
  const fixture = makeFixture({ tasks: [task({ owner: "nope" })] });
  assert.equal(boot(fixture).status, 0);
  const planned = planSet(fixture);
  assert.notEqual(planned.status, 0);
  assert.match(planned.stderr, /unknown owner "nope"/);
});

test("a settings change mid-run blocks the next boot with drift", () => {
  const fixture = makeFixture();
  assert.equal(boot(fixture).status, 0);
  assert.equal(planSet(fixture).status, 0);

  mkdirSync(join(fixture.project, ".junamis"), { recursive: true });
  writeFileSync(
    join(fixture.project, ".junamis", "agents.json"),
    `${JSON.stringify({ schema_version: 1, agents: { reviewer: { model: "opencode-go/glm-5.3-flash" } } }, null, 2)}\n`,
  );

  const second = boot(fixture);
  assert.equal(second.status, 3, second.stderr);
  assert.match(second.stdout + second.stderr, /drift/i);
});
