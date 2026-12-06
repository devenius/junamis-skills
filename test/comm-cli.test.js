import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";

const ROOT = process.cwd();
const CLI = join(ROOT, "scripts", "comm.mjs");

function makeWorld() {
  const base = mkdtempSync(join(tmpdir(), "comm-cli-"));
  const project = join(base, "project");
  mkdirSync(project, { recursive: true });
  return { base, project, root: join(base, "comm") };
}

function cli(world, args, env = {}) {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    encoding: "utf8",
    cwd: world.project,
    env: {
      ...process.env,
      JUN_COMM_ROOT: world.root,
      JUN_PROJECT_ROOT: world.project,
      ...env,
    },
  });
  let json = null;
  const line = (result.stdout ?? "").trim().split("\n").filter(Boolean).pop();
  if (line) {
    try {
      json = JSON.parse(line);
    } catch {
      json = null;
    }
  }
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "", json };
}

test("CLI init, group create, dispatch, send, and inbox round-trip", () => {
  const world = makeWorld();
  const init = cli(world, ["init", "--json"]);
  assert.equal(init.status, 0, init.stderr);
  assert.equal(init.json.ok, true);
  assert.match(init.json.projectId, /^prj_/);

  const group = cli(world, ["group", "create", "--name", "checkout", "--members", "frontend-01", "--json"]);
  assert.equal(group.status, 0, group.stderr);
  assert.deepEqual(group.json.group.members.sort(), ["frontend-01", "orchestrator"]);

  const dispatched = cli(world, ["agent", "dispatch", "--agent", "frontend-01", "--assignment", "T-001", "--group", "checkout", "--json"]);
  assert.equal(dispatched.status, 0, dispatched.stderr);
  const instanceId = dispatched.json.instanceId;

  const sent = cli(
    world,
    ["send", "--group", "checkout", "--to", "orchestrator", "--type", "information", "--message", "hello", "--json"],
    { JUN_COMM_INSTANCE: instanceId },
  );
  assert.equal(sent.status, 0, sent.stderr);
  assert.equal(sent.json.message.sender, "frontend-01");
  assert.equal(sent.json.deliveries.length, 1);

  const inbox = cli(world, ["inbox", "--json"], { JUN_COMM_INSTANCE: instanceId });
  assert.equal(inbox.status, 0, inbox.stderr);
  assert.equal(inbox.json.items.length, 0, "the orchestrator copy is not the sender's inbox");

  const status = cli(world, ["status", "--json"]);
  assert.equal(status.status, 0, status.stderr);
  assert.equal(status.json.projectId, init.json.projectId);
});

test("CLI refuses an agent that tries to publish the owner handoff", () => {
  const world = makeWorld();
  cli(world, ["init", "--json"]);
  cli(world, ["group", "create", "--name", "checkout", "--members", "frontend-01", "--json"]);
  const dispatched = cli(world, ["agent", "dispatch", "--agent", "frontend-01", "--assignment", "T-001", "--group", "checkout", "--json"]);
  const blocked = cli(world, ["handoff", "publish", "--json"], { JUN_COMM_INSTANCE: dispatched.json.instanceId });
  assert.equal(blocked.status, 2, blocked.stdout);
  assert.equal(blocked.json.code, "unauthorized");
});

test("CLI exit codes are stable for usage and not-found errors", () => {
  const world = makeWorld();
  cli(world, ["init", "--json"]);
  const unknown = cli(world, ["nonsense", "--json"]);
  assert.equal(unknown.status, 1);
  assert.equal(unknown.json.code, "usage");

  const missing = cli(world, ["group", "info", "--group", "nope", "--json"]);
  assert.equal(missing.status, 6);
  assert.equal(missing.json.code, "not_found");

  const badSend = cli(world, ["send", "--group", "nope", "--to", "a", "--message", "x", "--json"]);
  assert.equal(badSend.status, 6);
});

test("CLI help exits zero", () => {
  const world = makeWorld();
  const help = cli(world, ["--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /junamis-comm/);
});
