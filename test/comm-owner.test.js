import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeComm, withStore, createGroup } from "./helpers/comm.js";
import {
  ingestOwnerRequests,
  parseOwnerDocument,
  publishHandoff,
  OWNER_SEED,
} from "../dist/comm/index.js";
import { parseFrontmatterDocument } from "../dist/design/yaml.js";

function readyDocument(overrides = {}) {
  const id = overrides.id ?? "OWN-002";
  const subject = overrides.subject ?? "Approve checkout contract";
  const message = overrides.message ?? "Approve revision 2 with compatibility fields.";
  const relates = overrides.relatesTo ?? "[HO-004, DEC-012]";
  return `---
schema_version: 1
owner_preferences:
  report_progress: milestones
requests:
  - id: ${id}
    type: approval
    priority: high
    status: ready
    relates_to: ${relates}
    subject: "${subject}"
    message: |-
      ${message}
---

# Owner instructions
`;
}

test("the seeded placeholder is a draft and is skipped", async () => {
  const world = await makeComm();
  const ownerPath = join(world.root, "owner.md");
  const parsed = parseOwnerDocument(readFileSync(ownerPath, "utf8"));
  assert.deepEqual(parsed.requests, []);
  assert.deepEqual(parsed.skipped, ["OWN-001"]);
  assert.deepEqual(parsed.errors, []);
  assert.match(OWNER_SEED, /status: draft/);
});

test("flow sequences of scalars parse in owner relates_to", () => {
  const parsed = parseOwnerDocument(readyDocument());
  assert.equal(parsed.requests.length, 1);
  assert.deepEqual(parsed.requests[0].relatesTo, ["HO-004", "DEC-012"]);
});

test("a ready request is ingested once and a reused id with new content is a conflict", async () => {
  const world = await makeComm();
  const ownerPath = join(world.root, "owner.md");
  writeFileSync(ownerPath, readyDocument());
  const first = await withStore(world, (ctx) => {
    const parsed = parseOwnerDocument(readFileSync(ownerPath, "utf8"));
    return ingestOwnerRequests(ctx.store, parsed.requests);
  });
  assert.deepEqual(first.accepted, ["OWN-002"]);

  const second = await withStore(world, (ctx) => {
    const parsed = parseOwnerDocument(readFileSync(ownerPath, "utf8"));
    return ingestOwnerRequests(ctx.store, parsed.requests);
  });
  assert.deepEqual(second.unchanged, ["OWN-002"]);

  writeFileSync(ownerPath, readyDocument({ message: "Approve revision 3 instead." }));
  const third = await withStore(world, (ctx) => {
    const parsed = parseOwnerDocument(readFileSync(ownerPath, "utf8"));
    return ingestOwnerRequests(ctx.store, parsed.requests);
  });
  assert.equal(third.conflicts.length, 1);
  assert.equal(third.conflicts[0].id, "OWN-002");
});

test("malformed YAML and duplicate keys are rejected", () => {
  assert.throws(
    () => parseOwnerDocument("custom-owner-notes-manager.md"),
    (error) => error.code === "invalid_input",
  );
  assert.throws(
    () =>
      parseOwnerDocument(`---
schema_version: 1
schema_version: 2
requests: []
---
`),
    (error) => error.code === "invalid_input",
  );
  assert.throws(
    () =>
      parseOwnerDocument(`---
schema_version: 1
requests:
  - id: OWN-003
    type: instruction
    status: ready
    subject: "x"
    message: |-
      body
    bogus: {a: b}
---
`),
    (error) => error.code === "invalid_input",
  );
});

test("a ready request with an empty subject is reported, not run", () => {
  const parsed = parseOwnerDocument(readyDocument({ subject: "" }));
  assert.equal(parsed.requests.length, 0);
  assert.equal(parsed.errors.length, 1);
  assert.match(parsed.errors[0], /empty subject/);
});

test("handoff publication is valid YAML and agrees with its prose", async () => {
  const world = await makeComm();
  const ownerPath = join(world.root, "owner.md");
  writeFileSync(ownerPath, readyDocument());
  await withStore(world, (ctx) => {
    const parsed = parseOwnerDocument(readFileSync(ownerPath, "utf8"));
    ingestOwnerRequests(ctx.store, parsed.requests);
  });
  const published = await withStore(world, (ctx) => publishHandoff(ctx.store, ctx.paths));
  assert.equal(published.ownerRequests, 1);
  const text = readFileSync(published.path, "utf8");
  const parsed = parseFrontmatterDocument(text, { label: "handoff.md" });
  assert.equal(parsed.data.owner_requests.length, 1);
  assert.equal(parsed.data.owner_requests[0].id, "OWN-002");
  assert.match(parsed.body, /OWN-002/);
  assert.equal(parsed.data.project_id, world.init.context.project.project_id);
});

test("worker agents cannot publish the owner handoff", async () => {
  const world = await makeComm();
  await createGroup(world, "checkout", ["backend-01"]);
  const { dispatchAgent, agentEnv } = await import("./helpers/comm.js");
  const backend = await dispatchAgent(world, "backend-01", "T-001", "checkout");
  const { publishHandoff: publish } = await import("../dist/comm/index.js");
  // The permission gate lives in the CLI; simulate the same guard here.
  const { requireOrchestrator } = await import("../dist/comm/index.js");
  await assert.rejects(
    withStore(
      world,
      async (ctx, identity) => {
        requireOrchestrator(identity);
        return publish(ctx.store, ctx.paths);
      },
      agentEnv(backend.instanceId),
    ),
    (error) => error.code === "unauthorized",
  );
});
