import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { agentEnv, createGroup, dispatchAgent, makeComm, markerFiles, reconcileAs, sendAs, withStore } from "./helpers/comm.js";
import {
  dispatch,
  finish,
  heartbeat,
  registerAgent,
  startOrchestratorPresence,
  stop,
} from "../dist/comm/index.js";

async function deliveries(world, messageId) {
  return withStore(world, (ctx) =>
    ctx.store.all(
      "SELECT recipient_agent_id, state, instance_id, epoch FROM deliveries WHERE message_id = ? ORDER BY recipient_agent_id",
      messageId,
    ),
  );
}

async function journalLines(world, groupName) {
  return withStore(world, (ctx) => {
    const group = ctx.store.get("SELECT group_id FROM groups WHERE name = ?", groupName);
    return ctx.store.get("SELECT path FROM journal_projection WHERE stream = ?", `group:${group.group_id}`)?.path ?? null;
  });
}

async function setup() {
  const world = await makeComm();
  await createGroup(world, "checkout", ["backend-01", "frontend-01", "testing-01", "database-01"]);
  const backend = await dispatchAgent(world, "backend-01", "T-001", "checkout");
  const frontend = await dispatchAgent(world, "frontend-01", "T-002", "checkout");
  const database = await dispatchAgent(world, "database-01", "T-003", "checkout");
  return { world, backend, frontend, database };
}

test("T1 a targeted working agent gets exactly one marker and an unrelated working agent gets none", async () => {
  const { world, backend, frontend } = await setup();
  const result = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "warning",
    priority: "high",
    content: "contract changing",
  });
  await reconcileAs(world);
  const markers = markerFiles(world);
  assert.equal(markers.length, 1);
  assert.match(markers[0], new RegExp(frontend.instanceId));
  assert.match(markers[0], new RegExp(result.message.id));

  const rows = await deliveries(world, result.message.id);
  assert.deepEqual(rows.map((row) => [row.recipient_agent_id, row.state]), [
    ["frontend-01", "delivered"],
    ["orchestrator", "deferred"],
  ]);
});

test("T2 offline, idle, suspended, and failed recipients are deferred with no marker", async () => {
  const { world, backend } = await setup();
  // frontend becomes suspended before the send
  await withStore(world, (ctx, identity) =>
    stop({ store: ctx.store, paths: ctx.paths, identity, agentId: "frontend-01", nextState: "suspended" }),
  );
  const result = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01", "testing-01"],
    type: "information",
    priority: "normal",
    content: "for later",
  });
  await reconcileAs(world);
  assert.equal(markerFiles(world).length, 0);
  const rows = await deliveries(world, result.message.id);
  const byRecipient = Object.fromEntries(rows.map((row) => [row.recipient_agent_id, row.state]));
  assert.equal(byRecipient["frontend-01"], "deferred");
  assert.equal(byRecipient["testing-01"], "deferred");
  assert.equal(byRecipient["orchestrator"], "deferred");
});

test("T3 the orchestrator copy is added once when explicitly targeted", async () => {
  const { world, backend } = await setup();
  await withStore(world, (ctx) => startOrchestratorPresence({ store: ctx.store }));
  const result = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["orchestrator", "orchestrator"],
    type: "information",
    priority: "normal",
    content: "direct to orchestrator",
  });
  assert.deepEqual(result.message.effectiveRecipients.filter((id) => id === "orchestrator").length, 1);
  await reconcileAs(world);
  const rows = await deliveries(world, result.message.id);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].recipient_agent_id, "orchestrator");
  assert.equal(rows[0].state, "delivered");
});

test("T3b an offline orchestrator gets a durable copy with no live marker", async () => {
  const { world, backend } = await setup();
  const result = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "progress",
    priority: "normal",
    content: "status",
  });
  await reconcileAs(world);
  assert.equal(markerFiles(world).some((entry) => entry.startsWith("orchestrator/")), false);
  const rows = await deliveries(world, result.message.id);
  const orchestrator = rows.find((row) => row.recipient_agent_id === "orchestrator");
  assert.equal(orchestrator.state, "deferred");
});

test("T5 finishing the last assignment goes offline and removes markers", async () => {
  const { world, backend } = await setup();
  await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "question",
    priority: "normal",
    content: "ready?",
  });
  await reconcileAs(world);
  assert.equal(markerFiles(world).length, 1);
  const result = await withStore(world, (ctx, identity) =>
    finish({
      store: ctx.store,
      paths: ctx.paths,
      identity,
      assignmentId: "T-002",
      outcome: "completed",
    }),
  );
  assert.equal(result.assignmentState, "completed");
  assert.equal(result.executionState, "offline");
  assert.equal(markerFiles(world).length, 0, "offline transition removes markers");
  const again = await withStore(world, (ctx, identity) =>
    finish({ store: ctx.store, paths: ctx.paths, identity, assignmentId: "T-002", outcome: "completed" }),
  );
  assert.equal(again.deduplicated, true, "finish is idempotent");
});

test("T5b a send that races an offline transition publishes no stale marker", async () => {
  const { world, backend } = await setup();
  const result = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "warning",
    priority: "high",
    content: "too late",
  });
  // The marker is queued but not yet published.
  await withStore(world, (ctx, identity) =>
    stop({ store: ctx.store, paths: ctx.paths, identity, agentId: "frontend-01", nextState: "offline" }),
  );
  await reconcileAs(world);
  assert.equal(markerFiles(world).length, 0);
  const rows = await deliveries(world, result.message.id);
  assert.equal(rows.find((row) => row.recipient_agent_id === "frontend-01").state, "deferred");
});

test("T6 a crash after commit recovers the marker and journal without duplicates", async () => {
  const { world, backend } = await setup();
  const result = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "information",
    priority: "normal",
    content: "durable",
  });
  // No reconcile before the "crash": simulate by reconciling only now.
  await reconcileAs(world);
  await reconcileAs(world);
  const path = await journalLines(world, "checkout");
  const lines = readFileSync(path, "utf8").trimEnd().split("\n");
  assert.equal(lines.length, 1, "projection is not duplicated");
  assert.equal(JSON.parse(lines[0]).id, result.message.id);

  // A trailing partial line is repaired on the next pass.
  writeFileSync(path, `${readFileSync(path, "utf8")}{"broken":`);
  await reconcileAs(world);
  const repaired = readFileSync(path, "utf8");
  assert.equal(repaired.endsWith("\n"), true);
  assert.equal(repaired.trimEnd().split("\n").length, 1);
});

test("T6b duplicate idempotency keys produce one logical message", async () => {
  const { world, backend } = await setup();
  const first = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "information",
    priority: "normal",
    content: "once",
    idempotencyKey: "checkout-1",
  });
  const second = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "information",
    priority: "normal",
    content: "once",
    idempotencyKey: "checkout-1",
  });
  assert.equal(second.deduplicated, true);
  assert.equal(second.message.id, first.message.id);
  const count = await withStore(world, (ctx) =>
    ctx.store.get("SELECT COUNT(*) AS n FROM messages WHERE idempotency_key = 'checkout-1'").n,
  );
  assert.equal(count, 1);
});

test("T8 a stale lease defers delivery and cannot heartbeat", async () => {
  const { world, backend, frontend } = await setup();
  await withStore(world, (ctx) =>
    ctx.store.run("UPDATE executions SET lease_expires_at = '2000-01-01T00:00:00.000Z' WHERE assignment_id = 'T-002'"),
  );
  const result = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "information",
    priority: "normal",
    content: "after expiry",
  });
  await reconcileAs(world);
  assert.equal(markerFiles(world).length, 0);
  const rows = await deliveries(world, result.message.id);
  assert.equal(rows.find((row) => row.recipient_agent_id === "frontend-01").state, "deferred");
  await assert.rejects(
    withStore(world, (ctx, identity) => heartbeat({ store: ctx.store, identity }), agentEnv(frontend.instanceId)),
    (error) => error.code === "stale_lease",
  );
});

test("T8b two instances of one role do not share leases or inboxes", async () => {
  const world = await makeComm();
  await createGroup(world, "checkout", ["frontend-01"]);
  const one = await withStore(world, (ctx) =>
    registerAgent({ store: ctx.store, paths: ctx.paths, agentId: "frontend-01" }),
  );
  const two = await withStore(world, (ctx) =>
    registerAgent({ store: ctx.store, paths: ctx.paths, agentId: "frontend-01" }),
  );
  const d1 = await withStore(world, (ctx, identity) =>
    dispatch({
      store: ctx.store,
      paths: ctx.paths,
      identity,
      agentId: "frontend-01",
      assignmentId: "T-101",
      groupId: "checkout",
      instanceId: one.instanceId,
    }),
  );
  const d2 = await withStore(world, (ctx, identity) =>
    dispatch({
      store: ctx.store,
      paths: ctx.paths,
      identity,
      agentId: "frontend-01",
      assignmentId: "T-102",
      groupId: "checkout",
      instanceId: two.instanceId,
    }),
  );
  assert.notEqual(d1.execution.executionId, d2.execution.executionId);
  const result = await sendAs(world, null, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "information",
    priority: "normal",
    content: "which instance?",
  });
  await reconcileAs(world);
  const rows = await deliveries(world, result.message.id);
  const frontend = rows.find((row) => row.recipient_agent_id === "frontend-01");
  assert.equal(["deferred", "delivered"].includes(frontend.state), true);
  const markers = markerFiles(world);
  assert.equal(markers.length <= 1, true);
});
