import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { agentEnv, createGroup as makeGroup, dispatchAgent, makeComm, withStore } from "./helpers/comm.js";
import {
  createGroup,
  initComm,
  listPresence,
  memberAgents,
  openComm,
  readGroup,
  removeMembers,
  resolveToken,
  send,
  setGroupStatus,
} from "../dist/comm/index.js";

test("init is idempotent and keeps a stable project id", async () => {
  const world = await makeComm();
  const first = world.init.context.project.project_id;
  const second = await initComm({ projectDir: world.project, root: world.root });
  second.context.close();
  assert.equal(second.context.project.project_id, first);
  assert.equal(second.ownerCreated, false, "owner.md must not be recreated");
  const ctx = await openComm({ projectDir: world.project, root: world.root });
  ctx.close();
  assert.match(first, /^prj_[0-9A-Z]{26}$/);
});

test("creating a group activates nobody", async () => {
  const world = await makeComm();
  const group = await makeGroup(world, "checkout", ["backend-01", "frontend-01"]);
  assert.deepEqual(group.members.sort(), ["backend-01", "frontend-01", "orchestrator"]);
  assert.equal(group.status, "active");
  const presence = await withStore(world, (ctx, identity) => listPresence(ctx.store, identity));
  assert.equal(presence.length, 0);
});

test("only the orchestrator may create a group", async () => {
  const world = await makeComm();
  await makeGroup(world, "checkout", ["backend-01"]);
  const backend = await dispatchAgent(world, "backend-01", "T-001", "checkout");
  await assert.rejects(
    withStore(
      world,
      (ctx, identity) => createGroup({ store: ctx.store, identity, name: "other", members: ["backend-01"] }),
      agentEnv(backend.instanceId),
    ),
    (error) => error.code === "unauthorized",
  );
});

test("an unknown token is rejected", async () => {
  const world = await makeComm();
  await withStore(world, (ctx) => {
    assert.throws(() => resolveToken(ctx.store, "not-a-token"), (error) => error.code === "unauthorized");
  });
});

test("a non-member cannot read a group", async () => {
  const world = await makeComm();
  await makeGroup(world, "checkout", ["backend-01"]);
  await makeGroup(world, "billing", ["database-01"]);
  const database = await dispatchAgent(world, "database-01", "T-009", "billing");
  await assert.rejects(
    withStore(
      world,
      (ctx, identity) => readGroup({ store: ctx.store, identity, groupRef: "checkout" }),
      agentEnv(database.instanceId),
    ),
    (error) => error.code === "not_a_member",
  );
});

test("membership removal revokes access immediately", async () => {
  const world = await makeComm();
  await makeGroup(world, "checkout", ["backend-01", "frontend-01"]);
  const frontend = await dispatchAgent(world, "frontend-01", "T-001", "checkout");
  await withStore(world, (ctx, identity) =>
    removeMembers({ store: ctx.store, paths: ctx.paths, identity, groupRef: "checkout", members: ["frontend-01"] }),
  );
  await assert.rejects(
    withStore(
      world,
      (ctx, identity) => readGroup({ store: ctx.store, identity, groupRef: "checkout" }),
      agentEnv(frontend.instanceId),
    ),
    (error) => error.code === "not_a_member",
  );
});

test("a closed group rejects new messages", async () => {
  const world = await makeComm();
  await makeGroup(world, "checkout", ["backend-01"]);
  const backend = await dispatchAgent(world, "backend-01", "T-001", "checkout");
  await withStore(world, (ctx, identity) => setGroupStatus(ctx.store, identity, "checkout", "closed"));
  await assert.rejects(
    withStore(
      world,
      (ctx, identity) =>
        send({
          store: ctx.store,
          paths: ctx.paths,
          identity,
          groupRef: "checkout",
          to: ["backend-01"],
          type: "information",
          priority: "normal",
          content: "hello",
        }),
      agentEnv(backend.instanceId),
    ),
    (error) => error.code === "conflict",
  );
});

test("the CLI exposes no --from identity option", () => {
  const source = readFileSync(join(process.cwd(), "src/comm/cli.ts"), "utf8");
  assert.equal(/["']--from["']/.test(source), false);
});

test("the owner is never a group member", async () => {
  const world = await makeComm();
  await makeGroup(world, "checkout", ["backend-01"]);
  const members = await withStore(world, (ctx) => {
    const group = ctx.store.get("SELECT group_id FROM groups LIMIT 1");
    return memberAgents(ctx.store, group.group_id);
  });
  assert.equal(members.includes("owner"), false);
});

test("owner.md content is not overwritten by a second init", async () => {
  const world = await makeComm();
  const path = join(world.root, "owner.md");
  writeFileSync(path, "---\nschema_version: 1\nrequests: []\n---\n\n# Owner notes\n\nCustom content.\n");
  const again = await initComm({ projectDir: world.project, root: world.root });
  again.context.close();
  assert.match(readFileSync(path, "utf8"), /Custom content\./);
  assert.equal(again.ownerCreated, false);
});
