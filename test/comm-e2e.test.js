import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { agentEnv, createGroup, dispatchAgent, makeComm, markerFiles, reconcileAs, sendAs, withStore } from "./helpers/comm.js";
import {
  finish,
  inbox,
  ingestOwnerRequests,
  parseOwnerDocument,
  propose,
  publishHandoff,
  resume,
  respond,
  startOrchestratorPresence,
  stop,
} from "../dist/comm/index.js";

test("E2E a three-worker feature cycle with an offline recipient and an unrelated agent", async () => {
  const world = await makeComm();
  await createGroup(world, "checkout", ["backend-01", "frontend-01", "testing-01", "database-01"]);
  const backend = await dispatchAgent(world, "backend-01", "T-001", "checkout");
  const frontend = await dispatchAgent(world, "frontend-01", "T-002", "checkout");
  const database = await dispatchAgent(world, "database-01", "T-004", "checkout");
  // testing-01 is never dispatched: offline for this phase.
  await withStore(world, (ctx) => startOrchestratorPresence({ store: ctx.store }));

  // 1. A targeted warning. Only the working, targeted agents get a marker.
  const warning = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01", "testing-01"],
    type: "warning",
    priority: "high",
    content: "The checkout response contract is changing. Do not update the client until we agree.",
    assignmentId: "T-001",
  });
  await reconcileAs(world);
  const markers = markerFiles(world);
  assert.equal(markers.length, 2, "frontend + orchestrator");
  assert.equal(markers.some((entry) => entry.includes(frontend.instanceId)), true);
  assert.equal(markers.some((entry) => entry.startsWith("orchestrator/")), true);
  assert.equal(markers.some((entry) => entry.includes(database.instanceId)), false, "unrelated agent gets none");

  const states = await withStore(world, (ctx) =>
    ctx.store.all("SELECT recipient_agent_id, state FROM deliveries WHERE message_id = ?", warning.message.id),
  );
  assert.equal(states.find((row) => row.recipient_agent_id === "testing-01").state, "deferred");
  assert.equal(states.find((row) => row.recipient_agent_id === "orchestrator").state, "delivered");
  assert.equal(states.find((row) => row.recipient_agent_id === "database-01"), undefined);

  // 2. A decision: proposed by backend, approved by frontend, published to the owner.
  const proposal = await withStore(world, (ctx, identity) =>
    propose({
      store: ctx.store,
      paths: ctx.paths,
      identity,
      groupRef: "checkout",
      subject: "Adopt checkout contract revision 2",
      summary: "Keep mobile compatibility fields.",
      responders: ["frontend-01"],
      resources: ["api/checkout"],
    }),
    agentEnv(backend.instanceId),
  );
  const approved = await withStore(
    world,
    (ctx, identity) =>
      respond({
        store: ctx.store,
        identity,
        decisionId: proposal.decision.decisionId,
        revision: 1,
        response: "approve",
        comment: "compat kept",
      }),
    agentEnv(frontend.instanceId),
  );
  assert.equal(approved.state, "approved");

  // 3. An owner request is ingested and acknowledged in handoff.md.
  const ownerDoc = `---
schema_version: 1
requests:
  - id: OWN-010
    type: approval
    priority: high
    status: ready
    relates_to: [DEC-012]
    subject: "Approve contract revision"
    message: |-
      Approve revision 2 with mobile compatibility.
---
`;
  await withStore(world, async (ctx) => {
    const parsed = parseOwnerDocument(ownerDoc);
    ingestOwnerRequests(ctx.store, parsed.requests);
    return publishHandoff(ctx.store, ctx.paths);
  });
  const handoffText = readFileSync(join(world.root, "handoff.md"), "utf8");
  assert.match(handoffText, /OWN-010/);
  assert.match(handoffText, /Adopt checkout contract revision 2/);

  // 4. Frontend finishes and goes offline; its markers are gone.
  const finished = await withStore(
    world,
    (ctx, identity) =>
      finish({ store: ctx.store, paths: ctx.paths, identity, assignmentId: "T-002", outcome: "completed" }),
    agentEnv(frontend.instanceId),
  );
  assert.equal(finished.executionState, "offline");
  await reconcileAs(world);
  assert.equal(markerFiles(world).some((entry) => entry.includes(frontend.instanceId)), false);

  // 5. Explicit resume of the offline testing recipient returns the deferred backlog.
  await dispatchAgent(world, "testing-01", "T-003", "checkout");
  await withStore(world, (ctx, identity) =>
    stop({ store: ctx.store, paths: ctx.paths, identity, agentId: "testing-01", nextState: "offline" }),
  );
  const resumed = await withStore(world, (ctx, identity) =>
    resume({ store: ctx.store, identity, agentId: "testing-01", assignmentId: "T-003" }),
  );
  assert.equal(resumed.backlog.length, 1);
  assert.equal(resumed.backlog[0].message.id, warning.message.id);
  assert.equal(resumed.backlog[0].deliveryState, "deferred");
  assert.equal(
    markerFiles(world).some((entry) => entry.includes(resumed.execution.instanceId)),
    false,
    "resume does not burst historical markers",
  );

  // 6. The resuming agent can read its inbox through the service.
  const testingInbox = await withStore(world, (ctx, identity) => inbox({ store: ctx.store, identity }), agentEnv(resumed.execution.instanceId));
  assert.equal(testingInbox.length, 1);
});

test("E2E transport code contains no model invocation", () => {
  const dir = join(process.cwd(), "dist", "comm");
  const files = readdirSync(dir).filter((name) => name.endsWith(".js"));
  assert.ok(files.length > 5);
  const forbidden = /openai|anthropic|generateText|chat\.completions|@ai-sdk|langchain/i;
  for (const file of files) {
    const text = readFileSync(join(dir, file), "utf8");
    assert.equal(forbidden.test(text), false, `${file} must not reference a model client`);
  }
});

test("E2E one logical message produces one journal line", async () => {
  const world = await makeComm();
  await createGroup(world, "checkout", ["backend-01", "frontend-01"]);
  const backend = await dispatchAgent(world, "backend-01", "T-001", "checkout");
  await dispatchAgent(world, "frontend-01", "T-002", "checkout");
  const sent = await sendAs(world, backend.instanceId, {
    groupRef: "checkout",
    to: ["frontend-01"],
    type: "information",
    priority: "normal",
    content: "one line",
  });
  await reconcileAs(world);
  await reconcileAs(world);
  const path = await withStore(world, (ctx) => {
    const group = ctx.store.get("SELECT group_id FROM groups WHERE name = 'checkout'");
    return join(world.root, "communication", "groups", group.group_id, "messages.jsonl");
  });
  const lines = readFileSync(path, "utf8").trimEnd().split("\n");
  assert.equal(lines.length, 1);
  assert.equal(JSON.parse(lines[0]).id, sent.message.id);
});
