// Opening the communication service.
//
// One call resolves the root, reads or creates project.json, opens the store,
// and hands back the paths. Initialization also seeds the orchestrator
// credential, owner.md, and handoff.md without overwriting owner content.

import { ensureProject, resolveCommRoot, commPaths } from "./paths.js";
import { CommStore } from "./store.js";
import { ensureOrchestrator, resolveIdentity } from "./identity.js";
import { ensureOwnerFile, OWNER_SEED } from "./owner.js";
import { ensureHandoffFile } from "./handoff.js";
import { reconcile } from "./delivery.js";
import type { CommPaths, ProjectFile } from "./paths.js";
import type { CommIdentity } from "../types/comm.js";

export interface OpenCommInput {
  readonly projectDir: string;
  readonly root?: string | undefined;
  readonly env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

export interface CommContext {
  readonly paths: CommPaths;
  readonly project: ProjectFile;
  readonly store: CommStore;
  readonly root: string;
  close(): void;
}

export async function openComm({ projectDir, root, env = process.env }: OpenCommInput): Promise<CommContext> {
  const resolved = resolveCommRoot({ projectDir, env, override: root });
  const opened = await ensureProject(resolved);
  const store = CommStore.open(opened.paths, opened.project.project_id);
  return {
    paths: opened.paths,
    project: opened.project,
    store,
    root: resolved,
    close: () => store.close(),
  };
}

export interface InitResult {
  readonly context: CommContext;
  readonly orchestratorCredential: string | null;
  readonly ownerFile: string;
  readonly ownerCreated: boolean;
  readonly handoffFile: string;
}

export async function initComm(input: OpenCommInput): Promise<InitResult> {
  const context = await openComm(input);
  const orchestrator = await ensureOrchestrator({ store: context.store, paths: context.paths });
  const owner = await ensureOwnerFile(context.paths);
  const handoffPath = context.paths.handoffFile;
  await ensureHandoffFile(context.paths);
  await reconcile(context.store, context.paths);
  return {
    context,
    orchestratorCredential: orchestrator === null ? null : context.paths.orchestrator,
    ownerFile: owner.path,
    ownerCreated: owner.created,
    handoffFile: handoffPath,
  };
}

export function identityFor(context: CommContext, env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env): CommIdentity {
  return resolveIdentity({ store: context.store, paths: context.paths, env });
}

export { commPaths, OWNER_SEED };
