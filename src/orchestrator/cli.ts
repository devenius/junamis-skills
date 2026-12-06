// Command line parser, dispatcher, and stdout contract.

import { existsSync, readFileSync } from "node:fs";
import { hostname } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { homeDir } from "../paths.js";
import {
  checkpoint,
  end,
  finish,
  leaseAcquire,
  leaseHeartbeat,
  leaseRelease,
  leaseStatus,
  planAdopt,
  planInbox,
  planInspect,
  planSet,
  planShow,
  approval,
  approvalUse,
  markPrOpened,
  preflight,
  resolveTask,
  start,
  status,
  verifyDiff,
} from "./commands.js";
import { boot } from "./boot.js";
import { driftSummary } from "./drift.js";
import { EXIT, OrchestratorError, UsageError } from "./errors.js";
import { expandHome } from "./fsx.js";
import { PACKAGE_ROOT } from "../guide.js";
import { isRecord } from "../types/guards.js";
import type { CommandResult, OrchestratorContext, TaskSummary } from "../types/orchestrator.js";
import type { LeaseSummary } from "../types/orchestrator.js";
const HELP = `junamis-orchestrator

Usage:
  junamis-orchestrator boot [--branch <current>] [common]
  junamis-orchestrator preflight --branch <current> [common]
  junamis-orchestrator plan set --file <plan.json> [--replace] [common]
  junamis-orchestrator plan show [common]
  junamis-orchestrator plan inbox [common]
  junamis-orchestrator plan inspect --file <path> [common]
  junamis-orchestrator plan adopt --file <path> [--force] [common]
  junamis-orchestrator start --task <task_id> [--continue] [common]
  junamis-orchestrator end --task <task_id> --step <step_id> --handoff <path> [common]
  junamis-orchestrator end --task <task_id> --step <step_id> --status failed --reason <text> [common]
  junamis-orchestrator verify-diff --task <task_id> --changed <path> [--changed <path>...] [common]
  junamis-orchestrator pr-opened --url <url> [common]
  junamis-orchestrator approval --command <exact> [common]
  junamis-orchestrator approval-use --command <exact> [common]
  junamis-orchestrator resolve --task <task_id> --decision <text> [common]
  junamis-orchestrator status [common]
  junamis-orchestrator checkpoint [common]
  junamis-orchestrator lease acquire|heartbeat|release|status [common]
  junamis-orchestrator finish [common]

Common options:
  --project <dir>        Project root (default: ORCH_PROJECT_ROOT, then cwd)
  --state-root <dir>     State root (default: ORCH_STATE_ROOT, then <project>/.orchestrator)
  --session <id>         Session id (default: ORCH_SESSION_ID, then s- plus 8 hex)
  --library-root <dir>   Directory containing skills/ and agents/
  --manifest <path>      skills-lock.json path
  --design-root <dir>    Design registry root (default: ORCH_DESIGN_ROOT, then <project>/docs/design)
  --json                 Emit exactly one JSON object on stdout
  --quiet                Suppress human output
  --help                 Print this help

Exit codes: 0 ok, 1 usage or I/O, 2 lease, 3 drift, 4 corrupt state, 5 invalid transition or handoff.
`;

const VALUE_OPTIONS = new Set([
  "--project",
  "--state-root",
  "--session",
  "--library-root",
  "--manifest",
  "--design-root",
  "--file",
  "--task",
  "--step",
  "--handoff",
  "--status",
  "--reason",
  "--decision",
  "--branch",
  "--url",
  "--command",
  "--changed",
]);

const FLAG_OPTIONS = new Set(["--json", "--quiet", "--help", "--replace", "--continue", "--force"]);

export interface ParsedOptions {
  json: boolean;
  quiet: boolean;
  replace: boolean;
  project: string | null;
  stateRoot: string | null;
  session: string | null;
  libraryRoot: string | null;
  manifest: string | null;
  designRoot: string | null;
  file: string | null;
  task: string | null;
  step: string | null;
  handoff: string | null;
  status: string | null;
  reason: string | null;
  decision: string | null;
  branch: string | null;
  url: string | null;
  command: string | null;
  changed: string[];
  continue: boolean;
  force: boolean;
}

export type ParsedArgs =
  | { readonly help: true }
  | { readonly help: false; readonly command: string; readonly options: ParsedOptions };

function parseArgs(argv: readonly string[]): ParsedArgs {
  if (argv.includes("--help") || argv[0] === "help" || argv.length === 0) {
    return { help: true };
  }
  const options: ParsedOptions = {
    json: false,
    quiet: false,
    replace: false,
    project: null,
    stateRoot: null,
    session: null,
    libraryRoot: null,
    manifest: null,
    designRoot: null,
    file: null,
    task: null,
    step: null,
    handoff: null,
    status: null,
    reason: null,
    decision: null,
    branch: null,
    url: null,
    command: null,
    changed: [],
    continue: false,
    force: false,
  };

  const first = argv[0];
  let command: string | undefined = first;
  let index = 1;
  if (first === "plan") {
    if (!argv[1]) throw new UsageError("plan needs set, show, inbox, inspect, or adopt");
    command = `plan ${argv[1]}`;
    index = 2;
  } else if (first === "lease") {
    if (!argv[1]) throw new UsageError("lease needs acquire, heartbeat, release, or status");
    command = `lease ${argv[1]}`;
    index = 2;
  }
  const known = new Set([
    "boot",
    "preflight",
    "plan set",
    "plan show",
    "plan inbox",
    "plan inspect",
    "plan adopt",
    "start",
    "end",
    "verify-diff",
    "pr-opened",
    "approval",
    "approval-use",
    "resolve",
    "status",
    "checkpoint",
    "lease acquire",
    "lease heartbeat",
    "lease release",
    "lease status",
    "finish",
  ]);
  if (command === undefined || !known.has(command)) throw new UsageError(`unknown command ${JSON.stringify(command)}`);

  for (let i = index; i < argv.length; i++) {
    const arg = argv[i] as string;
    if (FLAG_OPTIONS.has(arg)) {
      if (arg === "--json") options.json = true;
      else if (arg === "--quiet") options.quiet = true;
      else if (arg === "--replace") options.replace = true;
      else if (arg === "--continue") options.continue = true;
      else if (arg === "--force") options.force = true;
      else return { help: true };
      continue;
    }
    if (VALUE_OPTIONS.has(arg)) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) throw new UsageError(`${arg} needs a value`);
      i += 1;
      switch (arg) {
        case "--project": options.project = value; break;
        case "--state-root": options.stateRoot = value; break;
        case "--session": options.session = value; break;
        case "--library-root": options.libraryRoot = value; break;
        case "--manifest": options.manifest = value; break;
        case "--design-root": options.designRoot = value; break;
        case "--file": options.file = value; break;
        case "--task": options.task = value; break;
        case "--step": options.step = value; break;
        case "--handoff": options.handoff = value; break;
        case "--status": options.status = value; break;
        case "--reason": options.reason = value; break;
        case "--decision": options.decision = value; break;
        case "--branch": options.branch = value; break;
        case "--url": options.url = value; break;
        case "--command": options.command = value; break;
        case "--changed": options.changed.push(value); break;
        default: break;
      }
      continue;
    }
    throw new UsageError(`unexpected argument ${JSON.stringify(arg)}`);
  }
  return { help: false, command, options };
}

function positiveInteger(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

function packageVersion(): string {
  try {
    const parsed: unknown = JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8"));
    return isRecord(parsed) && typeof parsed["version"] === "string" ? parsed["version"] : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function resolveConfig(raw: string | null | undefined, base: string): string | null {
  if (!raw) return null;
  const expanded = expandHome(raw);
  if (expanded === undefined) return null;
  return isAbsolute(expanded) ? resolve(expanded) : resolve(base, expanded);
}

export interface ContextOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly cwd?: string;
}

export function resolveContext(options: ParsedOptions, { env = process.env, cwd = process.cwd() }: ContextOptions = {}): OrchestratorContext {
  const projectRoot = resolveConfig(options.project ?? env["ORCH_PROJECT_ROOT"], cwd) ?? cwd;
  const stateRoot =
    resolveConfig(options.stateRoot ?? env["ORCH_STATE_ROOT"], projectRoot) ??
    join(projectRoot, ".orchestrator");

  const sessionId = options.session ?? env["ORCH_SESSION_ID"] ?? `s-${randomBytes(4).toString("hex")}`;
  if (!/^s-[A-Za-z0-9._-]+$/.test(sessionId)) {
    throw new UsageError(`invalid session id ${JSON.stringify(sessionId)}; expected s- followed by letters, digits, dot, underscore, or dash`);
  }

  let libraryRoot = resolveConfig(options.libraryRoot ?? env["ORCH_LIBRARY_ROOT"], projectRoot);
  if (!libraryRoot) {
    const projectLibrary = join(projectRoot, "library");
    if (existsSync(projectLibrary)) {
      libraryRoot = projectLibrary;
    } else {
      const installed = join(homeDir(), ".config", "junamis", "skills");
      if (existsSync(join(installed, "skills")) || existsSync(join(installed, "agents"))) {
        libraryRoot = installed;
      }
    }
  }

  let manifestPath = resolveConfig(options.manifest ?? env["ORCH_MANIFEST"], projectRoot);
  if (!manifestPath) {
    const projectManifest = join(projectRoot, "skills-lock.json");
    if (existsSync(projectManifest)) {
      manifestPath = projectManifest;
    } else {
      const installed = join(homeDir(), ".config", "junamis", "skills", "skills-lock.json");
      manifestPath = existsSync(installed) ? installed : null;
    }
  }

  const designRoot = resolveConfig(options.designRoot ?? env["ORCH_DESIGN_ROOT"], projectRoot) ?? join(projectRoot, "docs", "design");

  return {
    projectRoot,
    stateRoot,
    sessionId,
    libraryRoot,
    manifestPath,
    designRoot,
    branch: options.branch ?? env["ORCH_BRANCH"] ?? null,
    baseTtl: positiveInteger(env["ORCH_LEASE_TTL_SECONDS"], 60),
    stepTtl: positiveInteger(env["ORCH_STEP_TTL_SECONDS"], 900),
    allowTmp: env["ORCH_TEST_ALLOW_TMP"] === "1",
    packageVersion: packageVersion(),
    host: hostname(),
    pid: process.pid,
    json: options.json,
    quiet: options.quiet,
  };
}

async function dispatch(command: string, options: ParsedOptions, ctx: OrchestratorContext): Promise<CommandResult> {
  switch (command) {
    case "boot":
      return boot(ctx);
    case "plan set":
      return planSet(ctx, { file: options.file, replace: options.replace });
    case "plan show":
      return planShow(ctx);
    case "plan inbox":
      return planInbox(ctx);
    case "plan inspect":
      return planInspect(ctx, { file: options.file });
    case "plan adopt":
      return planAdopt(ctx, { file: options.file, force: options.force });
    case "start":
      return start(ctx, { taskId: options.task, continueAfterLimit: options.continue });
    case "end":
      return end(ctx, {
        taskId: options.task,
        stepId: options.step,
        handoff: options.handoff,
        status: options.status,
        reason: options.reason,
      });
    case "resolve":
      return resolveTask(ctx, { taskId: options.task, decision: options.decision });
    case "preflight":
      return preflight(ctx, { branch: options.branch });
    case "verify-diff":
      return verifyDiff(ctx, { taskId: options.task, changedFiles: options.changed });
    case "pr-opened":
      return markPrOpened(ctx, { url: options.url });
    case "approval":
      return approval(ctx, { command: options.command });
    case "approval-use":
      return approvalUse(ctx, { command: options.command });
    case "status":
      return status(ctx);
    case "checkpoint":
      return checkpoint(ctx);
    case "lease acquire":
      return leaseAcquire(ctx);
    case "lease heartbeat": {
      const value = await leaseHeartbeat(ctx);
      return {
        status: value.status,
        exitCode: 0,
        lease: value.lease,
        run: null,
        plan: null,
        tasks: [],
        runId: null,
        cursor: null,
        tasksSummary: null,
        drift: null,
        reportPath: null,
        reconciliation: null,
      };
    }
    case "lease release": {
      const value = await leaseRelease(ctx);
      return {
        status: value.status,
        exitCode: 0,
        lease: value.lease,
        loaded: value.loaded,
        run: value.loaded?.run ?? null,
        plan: value.loaded?.plan ?? null,
        tasks: value.loaded?.tasks ?? [],
        runId: value.loaded?.run?.run_id ?? null,
        cursor: value.loaded?.run?.cursor ?? null,
        tasksSummary: value.loaded?.run?.tasks_summary ?? null,
        drift: null,
        reportPath: null,
        reconciliation: null,
      };
    }
    case "lease status": {
      const value = await leaseStatus(ctx);
      return {
        status: value.status,
        exitCode: 0,
        lease: value.leases,
        leases: value.leases,
        run: null,
        plan: null,
        tasks: [],
        runId: null,
        cursor: null,
        tasksSummary: null,
        drift: null,
        reportPath: null,
        reconciliation: null,
      };
    }
    case "finish":
      return finish(ctx);
    default:
      throw new UsageError(`unknown command ${command}`);
  }
}

/** One field of a lease-shaped result, whether it is one lease or a list. */
function leaseProp(lease: unknown, key: string): unknown {
  if (Array.isArray(lease) || !isRecord(lease)) return undefined;
  return lease[key];
}

function summaryLine(summary: TaskSummary | null | undefined): string {
  if (!summary) return "none";
  return Object.entries(summary)
    .map(([key, value]) => `${key}=${value}`)
    .join(" ");
}

function emitHuman(command: string, res: CommandResult, ctx: OrchestratorContext): void {
  const lines: string[] = [];
  switch (command) {
    case "boot":
      lines.push(`run: ${res.runId ?? "unknown"}`);
      lines.push(`session: ${ctx.sessionId}`);
      lines.push(`cursor: ${res.cursor?.task_id ?? "none"}`);
      lines.push(`lease: ${res.leaseAction ?? "held"}`);
      if (res.drift && !res.drift.match) lines.push("drift: detected");
      lines.push(`status: ${res.status}`);
      lines.push(`queue: ${res.reconcileStatus ?? "none"}${res.queueHead ? ` (${res.queueHead.candidate_id})` : ""}`);
      if (res.plans) {
        lines.push(`plans: ${res.plans.counts.new} new, ${res.plans.counts.changed} changed, ${res.plans.counts.adopted} adopted`);
      }
      lines.push(`report: ${res.reportPath}`);
      break;
    case "plan set":
      lines.push(`plan: ${res.checksum}`);
      lines.push(`tasks: ${res.plan?.tasks.length ?? 0}`);
      lines.push(`status: ${res.status}`);
      break;
    case "plan show":
      lines.push(`plan: ${res.checksum ?? "none"}`);
      lines.push(`tasks: ${res.plan?.tasks?.length ?? 0}`);
      for (const task of res.plan?.tasks ?? []) {
        lines.push(`task: ${task.task_id} ${task.capability} -> ${task.resolved_skill}`);
      }
      break;
    case "plan inbox": {
      const plans = res.plans;
      lines.push(`root: ${plans?.root ?? "unknown"}`);
      lines.push(`new: ${plans?.counts.new ?? 0}`);
      lines.push(`changed: ${plans?.counts.changed ?? 0}`);
      lines.push(`deleted: ${plans?.counts.deleted ?? 0}`);
      lines.push(`adopted: ${plans?.counts.adopted ?? 0}`);
      for (const entry of plans?.entries ?? []) {
        if (entry.state === "new" || entry.state === "changed" || entry.state === "deleted") {
          lines.push(`${entry.state}: ${entry.path} ${entry.sha256}`);
        }
      }
      break;
    }
    case "plan inspect":
      lines.push(`file: ${res.planFile ?? "none"}`);
      lines.push(`sha256: ${res.planHash ?? "none"}`);
      lines.push(`content:`);
      lines.push(res.planContent ?? "");
      break;
    case "plan adopt":
      lines.push(`file: ${res.planFile ?? "none"}`);
      lines.push(`sha256: ${res.planHash ?? "none"}`);
      lines.push(`promoted: ${res.promotedPath ?? "not promoted"}`);
      lines.push(`status: ${res.status}`);
      break;
    case "start":
      lines.push(`task: ${res.task}`);
      lines.push(`step: ${res.step}`);
      lines.push(`attempt: ${res.attempt}`);
      lines.push(`idempotent: ${res.idempotent}`);
      lines.push("status: started");
      break;
    case "end":
      lines.push(`task: ${res.task}`);
      lines.push(`step: ${res.step}`);
      lines.push(`status: ${res.status}`);
      lines.push(`handoff: ${res.handoff ?? "none"}`);
      lines.push(`next: ${res.next}`);
      break;
    case "resolve":
      lines.push(`task: ${res.task}`);
      lines.push(`decision: ${res.decision}`);
      lines.push("status: pending");
      break;
    case "preflight": {
      lines.push(`status: ${res.status}`);
      const checks = res["checks"];
      if (Array.isArray(checks)) {
        for (const entry of checks) {
          if (isRecord(entry)) lines.push(`${String(entry["id"])}: ${String(entry["status"])} - ${String(entry["detail"])}`);
        }
      }
      break;
    }
    case "verify-diff":
      lines.push(`task: ${String(res["task"] ?? "")}`);
      lines.push(`status: ${res.status}`);
      if (Array.isArray(res["changedFiles"])) {
        for (const file of res["changedFiles"]) lines.push(`changed: ${String(file)}`);
      }
      if (Array.isArray(res["violations"])) {
        for (const file of res["violations"]) lines.push(`not allowed: ${String(file)}`);
      }
      break;
    case "pr-opened":
      lines.push(`url: ${String(res["url"] ?? "")}`);
      lines.push("status: pr_opened");
      break;
    case "approval":
    case "approval-use":
      lines.push(`command: ${String(res["command"] ?? "")}`);
      lines.push(`status: ${res.status}`);
      break;
    case "status":
      lines.push(`run: ${res.runId ?? "none"}`);
      lines.push(`status: ${res.status}`);
      lines.push(`cursor: ${res.cursor?.task_id ?? "none"}`);
      lines.push(`tasks: ${summaryLine(res.tasksSummary)}`);
      lines.push(`lease: ${(res.leases ?? []).map((lease: LeaseSummary) => `${lease.session_id ?? "invalid"}:${lease.live ? "live" : "stale"}`).join(",") || "none"}`);
      lines.push(`drift: ${res.drift && !res.drift.match ? "detected" : "none"}`);
      lines.push(`checkpoint: ${res.checkpoint ?? "none"}`);
      lines.push(`journal: seq=${res.journalHead?.seq ?? 0}`);
      if (res.plans) lines.push(`plans: ${res.plans.counts.new} new, ${res.plans.counts.changed} changed, ${res.plans.counts.adopted} adopted`);
      lines.push(`report: ${res.reportPath}`);
      break;
    case "checkpoint":
      lines.push(`checkpoint: ${res.path}`);
      lines.push(`seq: ${res.seq}`);
      lines.push(`journal: seq=${res.run?.journal_head?.seq ?? 0}`);
      lines.push("status: checkpointed");
      break;
    case "lease acquire":
      lines.push(`lease: ${res.action}`);
      lines.push(`session: ${ctx.sessionId}`);
      lines.push(`ttl: ${leaseProp(res.lease, "ttl_seconds") ?? "unknown"}`);
      break;
    case "lease heartbeat":
      lines.push("lease: renewed");
      lines.push(`session: ${ctx.sessionId}`);
      lines.push(`heartbeat: ${leaseProp(res.lease, "heartbeat_at") ?? "unknown"}`);
      break;
    case "lease release":
      lines.push("lease: released");
      lines.push(`session: ${ctx.sessionId}`);
      break;
    case "lease status": {
      const leases = res.leases ?? [];
      if (leases.length === 0) lines.push("lease: none");
      for (const lease of leases) {
        lines.push(
          `lease: ${lease.session_id ?? "invalid"} ${lease.live ? "live" : "stale"} owner=${lease.pid ?? "unknown"} heartbeat=${lease.heartbeat_at ?? "unknown"} ttl=${lease.ttl_seconds ?? "unknown"}`,
        );
      }
      break;
    }
    case "finish":
      lines.push(`run: ${res.runId ?? "unknown"}`);
      lines.push("status: COMPLETE");
      lines.push(`report: ${res.reportPath}`);
      break;
    default:
      break;
  }
  if (!ctx.quiet && lines.length > 0) process.stdout.write(`${lines.join("\n")}\n`);
}

const JSON_EXTRA_KEYS = [
  "task",
  "step",
  "attempt",
  "idempotent",
  "handoff",
  "next",
  "checksum",
  "plan",
  "leases",
  "checkpoint",
  "journalHead",
  "path",
  "seq",
  "action",
  "plans",
  "planFile",
  "planHash",
  "planContent",
  "promotedPath",
  "deduplicated",
] as const;

function jsonResult(command: string | null, res: CommandResult | null, ctx: OrchestratorContext | null, error: OrchestratorError | null): Record<string, unknown> {
  const resolved: CommandResult = res ?? { status: "", exitCode: 0 };
  const drift = resolved.drift ? driftSummary(resolved.drift) : null;
  const out: Record<string, unknown> = {
    ok: !error && (resolved.exitCode ?? 0) === 0,
    command,
    status: resolved.status ?? null,
    exitCode: error?.exitCode ?? resolved.exitCode ?? 0,
    runId: resolved.runId ?? resolved.run?.run_id ?? null,
    sessionId: ctx?.sessionId ?? null,
    projectRoot: ctx?.projectRoot ?? null,
    stateRoot: ctx?.stateRoot ?? null,
    reportPath: resolved.reportPath ?? null,
    cursor: resolved.cursor ?? resolved.run?.cursor ?? null,
    tasksSummary: resolved.tasksSummary ?? resolved.run?.tasks_summary ?? null,
    drift,
    lease: resolved.lease ?? resolved.leases ?? null,
    workQueue: resolved.workQueue ?? null,
    workQueuePath: resolved.workQueuePath ?? null,
    reconcileReportPath: resolved.reconcileReportPath ?? null,
    reconcileStatus: resolved.reconcileStatus ?? null,
    queueHead: resolved.queueHead ?? null,
    error: error
      ? {
          reason: error.code ?? "error",
          detail: error.detail ?? error.message,
          halt: error.halt ?? null,
        }
      : null,
  };
  for (const key of JSON_EXTRA_KEYS) {
    if (resolved[key] !== undefined) out[key] = resolved[key];
  }
  return out;
}

export interface RunOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly cwd?: string;
}

export async function run(argv: readonly string[], { env = process.env, cwd = process.cwd() }: RunOptions = {}): Promise<number> {
  let parsed: ParsedArgs;
  try {
    parsed = parseArgs(argv);
  } catch (error) {
    const wantsJson = argv.includes("--json");
    return finishWithError(error, wantsJson, null, null);
  }
  if (parsed.help) {
    process.stdout.write(HELP);
    return EXIT.OK;
  }

  let ctx: OrchestratorContext;
  try {
    ctx = resolveContext(parsed.options, { env, cwd });
  } catch (error) {
    return finishWithError(error, parsed.options.json, null, null);
  }

  try {
    const res = await dispatch(parsed.command, parsed.options, ctx);
    const exitCode = res?.exitCode ?? EXIT.OK;
    if (ctx.json) {
      process.stdout.write(`${JSON.stringify(jsonResult(parsed.command, res, ctx, null))}\n`);
    } else {
      emitHuman(parsed.command, res, ctx);
    }
    if (exitCode !== 0) {
      if (ctx.json) {
        // The single JSON object already carries the halt in status/error.
      } else {
        if (res?.halt) process.stderr.write(`halt: ${res.halt}\n`);
        if (res?.reportPath) process.stderr.write(`report: ${res.reportPath}\n`);
      }
    }
    process.exitCode = exitCode;
    return exitCode;
  } catch (error) {
    return finishWithError(error, ctx.json, ctx, parsed.command);
  }
}

function finishWithError(
  error: unknown,
  json: boolean,
  ctx: OrchestratorContext | null,
  command: string | null,
): number {
  const typed = error instanceof OrchestratorError
    ? error
    : new OrchestratorError(error instanceof Error ? error.message : String(error), { code: "unexpected", exitCode: EXIT.ERROR });
  const exitCode = typed.exitCode ?? EXIT.ERROR;
  if (json) {
    process.stdout.write(`${JSON.stringify(jsonResult(command, null, ctx, typed))}\n`);
  } else {
    if (typed.halt) {
      process.stderr.write(`halt: ${typed.halt}\n`);
      if (isRecord(typed.detail) && typeof typed.detail["owner"] === "string") {
        process.stderr.write(`owner: ${typed.detail["owner"]}\n`);
      }
    } else {
      process.stderr.write(`error: ${typed.code ?? "error"}: ${typed.message}\n`);
    }
  }
  process.exitCode = exitCode;
  return exitCode;
}
