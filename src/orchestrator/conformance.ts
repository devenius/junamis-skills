// Runtime conformance: the checks the orchestrator must pass before it
// dispatches, and the diff check it must pass before a task is merged.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadAgentSettings } from "../agents/config.js";
import { PACKAGE_ROOT } from "../guide.js";
import { isSandbox } from "../sandbox.js";
import { scanPlans } from "./plan-inbox.js";
import type { LoadedRun, OrchestratorContext, PlanInboxSnapshot, PlanSnapshot } from "../types/orchestrator.js";

export type CheckStatus = "pass" | "fail" | "advisory";

export interface ConformanceCheck {
  readonly id: string;
  readonly status: CheckStatus;
  readonly detail: string;
}

export interface PreflightResult {
  readonly ok: boolean;
  readonly branch: string | null;
  readonly sandbox: boolean;
  readonly checks: readonly ConformanceCheck[];
}

function check(id: string, status: CheckStatus, detail: string): ConformanceCheck {
  return { id, status, detail };
}

function normalize(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\.\//, "");
}

/** True when `file` matches one of the allowed entries (exact or `*` glob). */
export function isAllowedFile(file: string, allowed: readonly string[]): boolean {
  const target = normalize(file);
  return allowed.some((entry) => {
    const pattern = normalize(entry);
    if (!pattern.includes("*")) return pattern === target;
    const source = pattern
      .split("*")
      .map((part) => part.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"))
      .join(".*");
    return new RegExp(`^${source}$`).test(target);
  });
}

/** Files changed outside the task's allowed list. */
export function diffViolations(changed: readonly string[], allowed: readonly string[]): string[] {
  if (allowed.length === 0) return [];
  return changed.map(normalize).filter((file) => !isAllowedFile(file, allowed));
}

function branchCheck(branch: string | null, sandbox: boolean): ConformanceCheck {
  if (branch === null || branch.length === 0) {
    return check("branch", sandbox ? "advisory" : "advisory", "no branch supplied; pass --branch <current>");
  }
  if (branch === "main" || branch === "master") {
    return check("branch", sandbox ? "advisory" : "fail", `refusing to work on ${branch}; create task/<slug>`);
  }
  if (!branch.startsWith("task/")) {
    return check("branch", sandbox ? "advisory" : "fail", `branch ${branch} is not a task branch`);
  }
  return check("branch", "pass", branch);
}

function libraryCheck(ctx: OrchestratorContext): ConformanceCheck {
  if (!ctx.libraryRoot) return check("library", "advisory", "no library root configured");
  const required = [
    join(ctx.libraryRoot, "agents", "orchestrator.md"),
    join(ctx.libraryRoot, "skills", "route", "SKILL.md"),
  ];
  const missing = required.filter((path) => !existsSync(path));
  if (missing.length > 0) return check("library", "fail", `missing ${missing.join(", ")}`);
  return check("library", "pass", `${String(required.length)} required files`);
}

function stateCheck(loaded: LoadedRun): ConformanceCheck {
  const status = loaded.run?.run_status ?? null;
  if (status === "BLOCKED_DRIFT" || status === "HALT_CORRUPT") {
    return check("state", "fail", `run status ${status}`);
  }
  return check("state", "pass", status ?? "NEW_RUN");
}

function delegationCheck(ctx: OrchestratorContext, plan: PlanSnapshot | null): ConformanceCheck {
  const tasks = plan?.tasks ?? [];
  const needsDelegation = tasks.length > 1 && tasks.some((task) => (task.allowed_files ?? []).length > 0);
  if (!needsDelegation) return check("delegation", "pass", "not required for this plan");
  const path = join(ctx.stateRoot, "delegation.md");
  if (!existsSync(path)) return check("delegation", "fail", `missing ${path}`);
  const text = readFileSync(path, "utf8");
  const header = text.split("\n").find((line) => line.trim().startsWith("|")) ?? "";
  const required = ["owner", "depends", "worktree", "branch", "allowed", "done"];
  const lower = header.toLowerCase();
  const missing = required.filter((word) => !lower.includes(word));
  if (missing.length > 0) return check("delegation", "fail", `header is missing ${missing.join(", ")}`);
  return check("delegation", "pass", path);
}

async function agentsCheck(ctx: OrchestratorContext, plan: PlanSnapshot | null): Promise<ConformanceCheck> {
  const tasks = plan?.tasks ?? [];
  if (tasks.length === 0) return check("agents", "pass", "no plan yet");
  let settings;
  try {
    settings = await loadAgentSettings({ packageRoot: PACKAGE_ROOT, projectDir: ctx.projectRoot });
  } catch (error) {
    return check("agents", "fail", (error as Error).message);
  }
  const problems: string[] = [];
  for (const task of tasks) {
    const agent = settings.effective[task.owner];
    if (!agent) problems.push(`${task.task_id}: unknown owner "${task.owner}"`);
    else if (!agent.enabled) problems.push(`${task.task_id}: owner "${task.owner}" is disabled`);
  }
  if (problems.length > 0) return check("agents", "fail", problems.join("; "));
  return check("agents", "pass", `${String(Object.keys(settings.effective).length)} agents`);
}

function allowedFilesCheck(plan: PlanSnapshot | null): ConformanceCheck {
  const owners = new Map<string, string>();
  const clashes: string[] = [];
  for (const task of plan?.tasks ?? []) {
    for (const file of task.allowed_files ?? []) {
      const key = normalize(file);
      const owner = owners.get(key);
      if (owner && owner !== task.task_id) clashes.push(`${key} (${owner}, ${task.task_id})`);
      else owners.set(key, task.task_id);
    }
  }
  if (clashes.length > 0) return check("allowed-files", "fail", `claimed twice: ${clashes.join("; ")}`);
  return check("allowed-files", "pass", `${String(owners.size)} files`);
}

async function plansCheck(ctx: OrchestratorContext, provided?: PlanInboxSnapshot | null): Promise<ConformanceCheck> {
  try {
    const plans = provided ?? (await scanPlans({ projectDir: ctx.projectRoot }));
    const outstanding = plans.counts.new + plans.counts.changed;
    if (outstanding === 0) {
      return check("plans", "advisory", `${String(plans.counts.adopted)} adopted; nothing new`);
    }
    return check(
      "plans",
      "advisory",
      `${String(plans.counts.new)} new, ${String(plans.counts.changed)} changed; run plan inbox`,
    );
  } catch (error) {
    return check("plans", "advisory", `unreadable: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function approvalsCheck(loaded: LoadedRun, sandbox: boolean): ConformanceCheck {
  if (sandbox) return check("approvals", "advisory", "waived in the sandbox");
  const events = loaded.journal.events;
  const granted = new Map<string, number>();
  const used = new Map<string, number>();
  for (const event of events) {
    const command = typeof event["command"] === "string" ? event["command"] : null;
    if (command === null) continue;
    if (event.type === "approval_granted") granted.set(command, (granted.get(command) ?? 0) + 1);
    if (event.type === "approval_used") used.set(command, (used.get(command) ?? 0) + 1);
  }
  let unused = 0;
  for (const [command, count] of granted) unused += Math.max(0, count - (used.get(command) ?? 0));
  return check("approvals", "pass", unused === 0 ? "none outstanding" : `${String(unused)} unused approval(s)`);
}

/** Evaluates every check. Appends one preflight event; the caller refreshes. */
export async function runPreflight(
  ctx: OrchestratorContext,
  loaded: LoadedRun,
  branch: string | null,
  plans: PlanInboxSnapshot | null = null,
): Promise<PreflightResult> {
  const sandbox = isSandbox(ctx.projectRoot);
  // A command that was not given --branch inherits the branch the previous
  // preflight saw, so a failed branch check cannot be overwritten by silence.
  const effectiveBranch = branch ?? latestPreflight(loaded)?.branch ?? null;
  const plan = loaded.plan ?? null;
  const checks: ConformanceCheck[] = [
    branchCheck(effectiveBranch, sandbox),
    libraryCheck(ctx),
    stateCheck(loaded),
    delegationCheck(ctx, plan),
    await agentsCheck(ctx, plan),
    allowedFilesCheck(plan),
    await plansCheck(ctx, plans),
    approvalsCheck(loaded, sandbox),
    check("sandbox", "pass", sandbox ? "profile sandbox (unrestricted)" : "profile reviewed"),
  ];
  const ok = checks.every((entry) => entry.status !== "fail");
  if (loaded.run) {
    await loaded.journal.append({
      type: "preflight",
      run_id: loaded.run.run_id,
      session_id: ctx.sessionId,
      branch: effectiveBranch,
      ok,
      checks,
      sandbox,
    });
  }
  return { ok, branch: effectiveBranch, sandbox, checks };
}

/** The latest preflight recorded in this run, if any. */
export function latestPreflight(loaded: LoadedRun): { ok: boolean; branch: string | null } | null {
  for (let i = loaded.journal.events.length - 1; i >= 0; i--) {
    const event = loaded.journal.events[i];
    if (event?.type !== "preflight") continue;
    return {
      ok: event["ok"] === true,
      branch: typeof event["branch"] === "string" ? event["branch"] : null,
    };
  }
  return null;
}

export function prOpened(loaded: LoadedRun): string | null {
  for (let i = loaded.journal.events.length - 1; i >= 0; i--) {
    const event = loaded.journal.events[i];
    if (event?.type === "pr_opened" && typeof event["url"] === "string") return event["url"];
  }
  return null;
}

export function dispatchCount(loaded: LoadedRun): number {
  return loaded.journal.events.filter((event) => event.type === "step_start").length;
}
