// The authored-plan inbox.
//
// The built-in plan agent writes free-form Markdown under `.opencode/plans/`.
// We impose no format on it. This module watches that directory deterministically:
// one sha256 per file, a stable index, and new/changed/deleted transitions. It
// never invokes a model and never dispatches work.
//
// The plan root lives in the main checkout (parent of the shared Git dir), so a
// session running in a linked worktree still sees plans authored there.

import { createHash } from "node:crypto";
import { promises as fsp } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { mainCheckout } from "../paths.js";
import { TransitionError, UsageError } from "./errors.js";
import {
  assertPathInside,
  atomicWriteFile,
  ensureDir,
  listDir,
  readBuffer,
  readJsonFile,
  readText,
  statSafe,
  toPosixPath,
} from "./fsx.js";
import { nowIso } from "./time.js";
import { isRecord } from "../types/guards.js";
import type {
  PlanAdoptResult,
  PlanInboxCounts,
  PlanInboxEntry,
  PlanInboxSkipped,
  PlanInboxSnapshot,
  PlanInboxState,
} from "../types/orchestrator.js";

export const PLAN_INDEX_SCHEMA_VERSION = 1;
export const MAX_PLAN_BYTES = 1024 * 1024;
const PLAN_EXTENSIONS = new Set([".md", ".markdown"]);

export interface PlanInboxInput {
  readonly projectDir: string;
  readonly plansRoot?: string | undefined;
  readonly indexPath?: string | undefined;
  readonly env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

export function resolvePlansRoot(
  projectDir: string,
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
  override?: string | undefined,
): string {
  const fromFlag = override?.trim();
  if (fromFlag) return resolve(fromFlag);
  const fromEnv = env["JUN_PLANS_ROOT"];
  if (typeof fromEnv === "string" && fromEnv.trim().length > 0) return resolve(fromEnv.trim());
  return join(mainCheckout(projectDir), ".opencode", "plans");
}

export function resolvePlanIndexPath(projectDir: string, override?: string | undefined): string {
  const fromFlag = override?.trim();
  if (fromFlag) return resolve(fromFlag);
  return join(mainCheckout(projectDir), ".junamis", "plans.index.json");
}

interface StoredEntry {
  readonly sha256: string;
  readonly size: number;
  readonly mtime: string;
  readonly first_seen: string;
  readonly last_seen: string;
  readonly state: PlanInboxState;
  readonly adopted_at: string | null;
}

interface StoredIndex {
  readonly schema_version: number;
  readonly root: string;
  readonly aggregate_sha256: string;
  readonly scanned_at: string;
  readonly entries: Record<string, StoredEntry>;
}

const EMPTY_INDEX: StoredIndex = {
  schema_version: PLAN_INDEX_SCHEMA_VERSION,
  root: "",
  aggregate_sha256: "",
  scanned_at: "",
  entries: {},
};

function sha256(data: string | Uint8Array): string {
  return `sha256:${createHash("sha256").update(data).digest("hex")}`;
}

function isPlanFile(name: string): boolean {
  if (name.startsWith(".")) return false;
  return PLAN_EXTENSIONS.has(extname(name).toLowerCase());
}

function asStoredEntry(value: unknown): StoredEntry | null {
  if (!isRecord(value)) return null;
  const sha = value["sha256"];
  const state = value["state"];
  if (typeof sha !== "string" || !sha.startsWith("sha256:")) return null;
  if (state !== "new" && state !== "seen" && state !== "changed" && state !== "adopted" && state !== "deleted") return null;
  return {
    sha256: sha,
    size: typeof value["size"] === "number" ? value["size"] : 0,
    mtime: typeof value["mtime"] === "string" ? value["mtime"] : "",
    first_seen: typeof value["first_seen"] === "string" ? value["first_seen"] : "",
    last_seen: typeof value["last_seen"] === "string" ? value["last_seen"] : "",
    state,
    adopted_at: typeof value["adopted_at"] === "string" ? value["adopted_at"] : null,
  };
}

interface IndexRead {
  readonly index: StoredIndex;
  readonly rebuilt: boolean;
}

async function readIndex(path: string, root: string): Promise<IndexRead> {
  const read = await readJsonFile(path);
  if (!read.exists) return { index: { ...EMPTY_INDEX, root }, rebuilt: false };
  if (read.error || !isRecord(read.value)) return { index: { ...EMPTY_INDEX, root }, rebuilt: true };
  const value = read.value;
  const version = typeof value["schema_version"] === "number" ? value["schema_version"] : 0;
  if (version !== PLAN_INDEX_SCHEMA_VERSION) return { index: { ...EMPTY_INDEX, root }, rebuilt: true };
  const recordedRoot = typeof value["root"] === "string" ? value["root"] : "";
  const entries: Record<string, StoredEntry> = {};
  const rawEntries = value["entries"];
  if (isRecord(rawEntries)) {
    for (const [key, entry] of Object.entries(rawEntries)) {
      const parsed = asStoredEntry(entry);
      if (parsed) entries[key] = parsed;
    }
  }
  return {
    index: {
      schema_version: PLAN_INDEX_SCHEMA_VERSION,
      root: recordedRoot,
      aggregate_sha256: typeof value["aggregate_sha256"] === "string" ? value["aggregate_sha256"] : "",
      scanned_at: typeof value["scanned_at"] === "string" ? value["scanned_at"] : "",
      entries,
    },
    // A moved checkout invalidates paths; treat the old entries as unknown.
    rebuilt: recordedRoot !== root,
  };
}

async function writeIndex(path: string, index: StoredIndex): Promise<void> {
  await ensureDir(dirname(path));
  await atomicWriteFile(path, `${JSON.stringify(index, null, 2)}\n`);
}

function countsOf(entries: readonly PlanInboxEntry[]): PlanInboxCounts {
  const counts = { new: 0, seen: 0, changed: 0, adopted: 0, deleted: 0 };
  for (const entry of entries) counts[entry.state] += 1;
  return counts;
}

function aggregateOf(entries: readonly PlanInboxEntry[]): string {
  const present = entries
    .filter((entry) => entry.state !== "deleted")
    .map((entry) => `${entry.path}:${entry.sha256}`)
    .sort();
  return sha256(present.join("\n"));
}

export interface ScanPlansInput extends PlanInboxInput {}

/**
 * Scan the plan directory and reconcile the index. The index is written only
 * when something changed, so an idle boot does not churn the filesystem.
 */
export async function scanPlans({
  projectDir,
  plansRoot,
  indexPath,
  env = process.env,
}: ScanPlansInput): Promise<PlanInboxSnapshot> {
  const root = resolvePlansRoot(projectDir, env, plansRoot);
  const indexFile = resolvePlanIndexPath(projectDir, indexPath);
  const scannedAt = nowIso();
  const { index: stored, rebuilt } = await readIndex(indexFile, root);

  const entries: PlanInboxEntry[] = [];
  const skipped: PlanInboxSkipped[] = [];
  const seen = new Set<string>();
  const newlyNew: string[] = [];
  const newlyChanged: string[] = [];
  const dirEntries = await listDir(root);

  for (const dirent of dirEntries) {
    const name = dirent.name;
    if (!isPlanFile(name)) continue;
    if (dirent.isSymbolicLink()) {
      skipped.push({ path: name, reason: "symlink" });
      continue;
    }
    if (!dirent.isFile()) continue;
    const absolute = join(root, name);
    const stat = await statSafe(absolute);
    if (!stat) {
      skipped.push({ path: name, reason: "unreadable" });
      continue;
    }
    if (stat.size > MAX_PLAN_BYTES) {
      skipped.push({ path: name, reason: `larger than ${String(MAX_PLAN_BYTES)} bytes` });
      continue;
    }
    const buffer = await readBuffer(absolute);
    if (!buffer) {
      skipped.push({ path: name, reason: "unreadable" });
      continue;
    }
    seen.add(name);
    const digest = sha256(buffer);
    const previous = stored.entries[name];
    let state: PlanInboxState;
    if (!previous) {
      state = "new";
      newlyNew.push(name);
    } else if (previous.sha256 !== digest) {
      state = "changed";
      newlyChanged.push(name);
    } else if (previous.state === "adopted") {
      state = "adopted";
    } else if (previous.state === "new" || previous.state === "changed") {
      // Sticky until adopted: a scan must not silently consume an unread plan.
      state = previous.state;
    } else {
      state = "seen";
    }
    entries.push({
      path: name,
      sha256: digest,
      size: stat.size,
      mtime: stat.mtime.toISOString(),
      firstSeen: previous?.first_seen ?? scannedAt,
      lastSeen: scannedAt,
      state,
      adoptedAt: previous?.adopted_at ?? null,
    });
  }

  let deleted = 0;
  for (const [name, previous] of Object.entries(stored.entries)) {
    if (seen.has(name)) continue;
    const alreadyDeleted = previous.state === "deleted";
    if (!alreadyDeleted) deleted += 1;
    entries.push({
      path: name,
      sha256: previous.sha256,
      size: previous.size,
      mtime: previous.mtime,
      firstSeen: previous.first_seen,
      lastSeen: previous.last_seen,
      state: "deleted",
      adoptedAt: previous.adopted_at,
    });
  }

  entries.sort((left, right) => left.path.localeCompare(right.path));
  const aggregate = aggregateOf(entries);
  const nextEntries: Record<string, StoredEntry> = {};
  for (const entry of entries) {
    nextEntries[entry.path] = {
      sha256: entry.sha256,
      size: entry.size,
      mtime: entry.mtime,
      first_seen: entry.firstSeen,
      last_seen: entry.lastSeen,
      state: entry.state,
      adopted_at: entry.adoptedAt,
    };
  }

  const changed =
    rebuilt ||
    stored.aggregate_sha256 !== aggregate ||
    newlyNew.length > 0 ||
    newlyChanged.length > 0 ||
    deleted > 0;

  if (changed) {
    await writeIndex(indexFile, {
      schema_version: PLAN_INDEX_SCHEMA_VERSION,
      root,
      aggregate_sha256: aggregate,
      scanned_at: scannedAt,
      entries: nextEntries,
    });
  }

  return {
    schemaVersion: 1,
    root,
    indexPath: indexFile,
    scannedAt,
    aggregateSha256: aggregate,
    entries,
    counts: countsOf(entries),
    skipped,
    indexChanged: changed,
    indexRebuilt: rebuilt,
  };
}

export interface ReadPlanInput extends PlanInboxInput {
  readonly path: string;
}

export interface ReadPlanResult {
  readonly path: string;
  readonly sha256: string;
  readonly size: number;
  readonly content: string;
}

async function resolvePlanFile(root: string, path: string): Promise<string> {
  if (path.trim().length === 0) throw new UsageError("--file is required");
  const absolute = resolve(root, path);
  const contained = await assertPathInside(root, absolute, { label: "plan file" });
  const stat = await statSafe(contained);
  if (!stat) throw new UsageError(`plan file does not exist: ${path}`);
  if (stat.size > MAX_PLAN_BYTES) throw new UsageError(`plan file is larger than ${String(MAX_PLAN_BYTES)} bytes`);
  return contained;
}

/** Read one authored plan. Symlinks that escape the root are rejected. */
export async function readPlan({
  projectDir,
  path,
  plansRoot,
  env = process.env,
}: ReadPlanInput): Promise<ReadPlanResult> {
  const root = resolvePlansRoot(projectDir, env, plansRoot);
  const absolute = await resolvePlanFile(root, path);
  const lstat = await fsp.lstat(absolute);
  if (lstat.isSymbolicLink()) throw new UsageError("plan file must not be a symlink");
  const content = await readText(absolute);
  if (content === null) throw new UsageError(`plan file does not exist: ${path}`);
  return {
    path: toPosixPath(relative(root, absolute)),
    sha256: sha256(content),
    size: Buffer.byteLength(content, "utf8"),
    content,
  };
}

export interface AdoptPlanInput extends PlanInboxInput {
  readonly path: string;
  readonly force?: boolean | undefined;
  readonly promote?: boolean | undefined;
}

function slugFor(path: string): string {
  const stem = basename(path, extname(path)).toLowerCase();
  const slug = stem.replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : "plan";
}

/**
 * Mark one authored plan as adopted and promote it into `docs/plans/`.
 *
 * Adoption is explicit. Re-adopting the same content is a no-op; changed
 * content must be adopted again, and a different existing archive file needs
 * `--force`.
 */
export async function adoptPlan({
  projectDir,
  path,
  plansRoot,
  indexPath,
  force = false,
  promote = true,
  env = process.env,
}: AdoptPlanInput): Promise<PlanAdoptResult> {
  const plan = await readPlan({ projectDir, path, plansRoot, env });
  const root = resolvePlansRoot(projectDir, env, plansRoot);
  const indexFile = resolvePlanIndexPath(projectDir, indexPath);
  const adoptedAt = nowIso();

  // Establish the index from disk first, so the aggregate and entry set are current.
  await scanPlans({ projectDir, plansRoot, indexPath, env });
  const { index: stored } = await readIndex(indexFile, root);
  const previous = stored.entries[plan.path];
  const deduplicated = previous?.state === "adopted" && previous.sha256 === plan.sha256;

  let promotedPath: string | null = null;
  if (promote) {
    const target = join(projectDir, "docs", "plans", `${slugFor(plan.path)}.md`);
    await ensureDir(dirname(target));
    const existing = await readText(target);
    if (existing !== null && existing !== plan.content) {
      if (!force) {
        throw new TransitionError(
          `${relative(projectDir, target)} already exists with different content; pass --force to replace it`,
        );
      }
    }
    if (existing !== plan.content) {
      await atomicWriteFile(target, plan.content);
    }
    promotedPath = target;
  }

  if (!deduplicated) {
    const now = adoptedAt;
    const entry: StoredEntry = {
      sha256: plan.sha256,
      size: plan.size,
      mtime: previous?.mtime ?? now,
      first_seen: previous?.first_seen ?? now,
      last_seen: now,
      state: "adopted",
      adopted_at: now,
    };
    const entries = { ...stored.entries, [plan.path]: entry };
    await writeIndex(indexFile, {
      schema_version: PLAN_INDEX_SCHEMA_VERSION,
      root,
      aggregate_sha256: stored.aggregate_sha256,
      scanned_at: now,
      entries,
    });
  }

  return {
    path: plan.path,
    sha256: plan.sha256,
    promotedPath,
    deduplicated,
    adoptedAt: previous?.adopted_at ?? adoptedAt,
  };
}
