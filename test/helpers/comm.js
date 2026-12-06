// Shared harness for the CACC tests.
//
// Every test builds its own project directory and communication root under a
// temporary directory. Nothing touches the repository.

import { existsSync, mkdirSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initComm, openComm, resolveIdentity } from "../../dist/comm/index.js";

export async function makeComm() {
  const base = mkdtempSync(join(tmpdir(), "comm-test-"));
  const project = join(base, "project");
  const root = join(base, "comm");
  mkdirSync(project, { recursive: true });
  const init = await initComm({ projectDir: project, root });
  init.context.close();
  return { base, project, root, init };
}

export async function withStore(world, fn, env = {}) {
  const ctx = await openComm({ projectDir: world.project, root: world.root, env });
  try {
    const identity = resolveIdentity({ store: ctx.store, paths: ctx.paths, env });
    return await fn(ctx, identity);
  } finally {
    ctx.close();
  }
}

export function orchestratorEnv() {
  return {};
}

export function agentEnv(instanceId) {
  return { JUN_COMM_INSTANCE: instanceId };
}

export async function createGroup(world, name, members) {
  const { createGroup } = await import("../../dist/comm/index.js");
  return withStore(world, (ctx, identity) => createGroup({ store: ctx.store, identity, name, members }));
}

export async function dispatchAgent(world, agentId, assignmentId, groupRef) {
  const { dispatch } = await import("../../dist/comm/index.js");
  const result = await withStore(world, (ctx, identity) =>
    dispatch({
      store: ctx.store,
      paths: ctx.paths,
      identity,
      agentId,
      assignmentId,
      groupId: groupRef ?? null,
    }),
  );
  return { instanceId: result.instanceId, execution: result.execution, credentialPath: result.credentialPath };
}

export async function sendAs(world, instanceId, input) {
  const { send } = await import("../../dist/comm/index.js");
  const env = instanceId === null ? {} : agentEnv(instanceId);
  return withStore(
    world,
    (ctx, identity) => send({ store: ctx.store, paths: ctx.paths, identity, ...input }),
    env,
  );
}

export async function reconcileAs(world, instanceId = null) {
  const { reconcile } = await import("../../dist/comm/index.js");
  const env = instanceId === null ? {} : agentEnv(instanceId);
  return withStore(world, (ctx) => reconcile(ctx.store, ctx.paths), env);
}

export function markerFiles(world) {
  const out = [];
  const agents = join(world.root, "agents");
  const orchestrator = join(world.root, "orchestrator", "notifications");
  if (existsSync(orchestrator)) {
    for (const name of readdirSync(orchestrator)) if (name.endsWith(".new")) out.push(`orchestrator/${name}`);
  }
  if (existsSync(agents)) {
    for (const agent of readdirSync(agents)) {
      const dir = join(agents, agent, "notifications");
      if (!existsSync(dir)) continue;
      for (const name of readdirSync(dir)) if (name.endsWith(".new")) out.push(`${agent}/${name}`);
    }
  }
  return out.sort();
}
