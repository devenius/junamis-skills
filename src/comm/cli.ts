// The `junamis-comm` command line.
//
// Every command is non-interactive when an argument is missing. Human output is
// a few lines; `--json` emits exactly one object. Exit codes come from
// COMM_EXIT and never leak a stack trace.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { COMM_EXIT, CommError, UsageError, isCommError } from "./errors.js";
import { initComm, identityFor, openComm } from "./service.js";
import type { CommContext } from "./service.js";
import { addMembers, createGroup, groupView, listGroups, removeMembers, requireOrchestrator, setGroupStatus } from "./groups.js";
import { dispatch, expireStaleExecutions, finish, heartbeat, listPresence, resume, startOrchestratorPresence, stop } from "./presence.js";
import { ack, inbox, readChannel, readGroup, send, watch } from "./messages.js";
import { reconcile, waitForDelivery } from "./delivery.js";
import { propose, getDecision, listDecisions, respond, reviseDecision, transitionDecision } from "./decisions.js";
import { claim, listClaims, releaseClaim, renewClaim } from "./claims.js";
import { handoffHistory, publishHandoff, readHandoff } from "./handoff.js";
import { ingestOwnerRequests, readOwner, ensureOwnerFile } from "./owner.js";
import { registerAgent } from "./identity.js";
import { ORCHESTRATOR_AGENT_ID } from "../types/comm.js";
import type { CommIdentity, DeliveryState, DecisionState, ClaimMode } from "../types/comm.js";

const HELP = `junamis-comm

Usage:
  junamis-comm init [--project <dir>] [--root <dir>]
  junamis-comm group create --name <name> --members <a,b> [--description <text>]
  junamis-comm group list|info|add|remove|close|archive ...
  junamis-comm send --group <id> --to <agents> --type <type> [--priority <p>] --message <text>
  junamis-comm direct --to <agents> --message <text> [--type <type>]
  junamis-comm reply --message <id> --to <agents> --content <text>
  junamis-comm read --group <id> [--after <seq>] [--limit <n>]
  junamis-comm inbox [--unread] [--limit <n>] [--json]
  junamis-comm ack <message-id>
  junamis-comm watch --group <id> [--after <seq>] [--follow]
  junamis-comm wait --message <id> [--timeout <30s>]
  junamis-comm propose --group <id> --subject <text> --responders <a,b>
  junamis-comm approve|object --decision <id> [--revision <n>] [--comment <text>]
  junamis-comm escalate --decision <id> --rationale <text>
  junamis-comm decision list --group <id>
  junamis-comm decision show --decision <id>
  junamis-comm decision transition --decision <id> --state <state>
  junamis-comm claim --resource <key> --mode shared|exclusive --purpose <text>
  junamis-comm renew|release --claim <id>
  junamis-comm claims list [--resource <key>]
  junamis-comm agent register --agent <id>
  junamis-comm agent dispatch --agent <id> --assignment <task> [--group <id>]
  junamis-comm agent resume --agent <id> --assignment <task>
  junamis-comm agent heartbeat
  junamis-comm agent finish --assignment <task> --outcome <outcome> [--report-file <path>]
  junamis-comm agent suspend|stop --agent <id> [--assignment <task>]
  junamis-comm status [--json]
  junamis-comm owner init|paths|check [--ingest]
  junamis-comm handoff publish|history
  junamis-comm reconcile

Common options:
  --project <dir>   Project root (default: JUN_PROJECT_ROOT, then cwd)
  --root <dir>      Communication root (default: JUN_COMM_ROOT, then <checkout>/.junamis/comm)
  --json            Emit exactly one JSON object on stdout
  --help            Print this help

Exit codes: 0 ok, 1 usage or I/O, 2 unauthorized, 3 conflict, 4 invalid transition,
5 invalid input, 6 not found, 7 stale lease or fencing lost.
`;

interface Parsed {
  readonly command: string;
  readonly positionals: readonly string[];
  readonly values: ReadonlyMap<string, readonly string[]>;
  readonly flags: ReadonlySet<string>;
  readonly help: boolean;
}

const VALUE_KEYS = new Set([
  "project",
  "root",
  "name",
  "members",
  "description",
  "group",
  "to",
  "type",
  "priority",
  "message",
  "message-file",
  "responders",
  "reply-to",
  "thread",
  "decision",
  "idempotency-key",
  "assignment",
  "agent",
  "instance",
  "outcome",
  "report-file",
  "phase",
  "ttl",
  "limit",
  "after",
  "timeout",
  "resource",
  "mode",
  "purpose",
  "claim",
  "subject",
  "summary",
  "rationale",
  "revision",
  "comment",
  "state",
  "request",
  "response",
  "interval",
  "channel",
  "deadline",
]);

const FLAG_KEYS = new Set([
  "json",
  "help",
  "unread",
  "include-archived",
  "follow",
  "ingest",
  "requires-response",
  "direct",
  "force",
  "quiet",
]);

const TWO_WORD_COMMANDS = new Set(["group", "agent", "owner", "handoff", "decision", "claims", "orchestrator"]);

function parse(argv: readonly string[]): Parsed {
  const positionals: string[] = [];
  const values = new Map<string, string[]>();
  const flags = new Set<string>();
  let help = false;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] ?? "";
    if (token === "--help" || token === "-h") {
      help = true;
      continue;
    }
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }
    const eq = token.indexOf("=");
    const key = eq === -1 ? token.slice(2) : token.slice(2, eq);
    if (eq !== -1) {
      const value = token.slice(eq + 1);
      values.set(key, [...(values.get(key) ?? []), value]);
      continue;
    }
    if (!VALUE_KEYS.has(key)) {
      if (!FLAG_KEYS.has(key)) throw new UsageError(`unknown option --${key}`);
      flags.add(key);
      continue;
    }
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      throw new UsageError(`--${key} needs a value`);
    }
    values.set(key, [...(values.get(key) ?? []), next]);
    i += 1;
  }
  const head = positionals[0] ?? "";
  const usesSubcommand = TWO_WORD_COMMANDS.has(head) && positionals.length > 1;
  const command = usesSubcommand ? `${head} ${positionals[1] ?? ""}`.trim() : head;
  return {
    command,
    positionals: positionals.slice(usesSubcommand ? 2 : 1),
    values,
    flags,
    help,
  };
}

class Args {
  private readonly values: ReadonlyMap<string, readonly string[]>;
  private readonly flags: ReadonlySet<string>;

  constructor(parsed: Parsed) {
    this.values = parsed.values;
    this.flags = parsed.flags;
  }

  str(key: string): string | null {
    return this.values.get(key)?.[0] ?? null;
  }

  required(key: string): string {
    const value = this.str(key);
    if (value === null || value.length === 0) throw new UsageError(`--${key} is required`);
    return value;
  }

  list(key: string): string[] {
    return (this.values.get(key) ?? []).flatMap((value) => value.split(",")).map((value) => value.trim()).filter((value) => value.length > 0);
  }

  num(key: string, fallback: number): number {
    const value = this.str(key);
    if (value === null) return fallback;
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) throw new UsageError(`--${key} must be a number`);
    return parsed;
  }

  bool(key: string): boolean {
    return this.flags.has(key);
  }

  duration(key: string, fallbackMs: number): number {
    const value = this.str(key);
    if (value === null) return fallbackMs;
    const match = /^(\d+)(ms|s|m|h)?$/.exec(value.trim());
    if (!match) throw new UsageError(`--${key} must look like 500ms, 30s, 5m, or 1h`);
    const amount = Number.parseInt(match[1] ?? "0", 10);
    const unit = match[2] ?? "s";
    const factor = unit === "ms" ? 1 : unit === "s" ? 1000 : unit === "m" ? 60_000 : 3_600_000;
    return amount * factor;
  }

  content(): string {
    const file = this.str("message-file");
    if (file !== null) return readFileSync(resolve(file), "utf8");
    return this.required("message");
  }
}

interface CommandOutput {
  readonly payload: Record<string, unknown>;
  readonly human: readonly string[];
}

function projectDirArg(args: Args): string {
  return resolve(args.str("project") ?? process.env["JUN_PROJECT_ROOT"] ?? process.cwd());
}

function rootArg(args: Args): string | undefined {
  const value = args.str("root");
  return value === null ? undefined : resolve(value);
}

async function contextFor(args: Args): Promise<CommContext> {
  return openComm({ projectDir: projectDirArg(args), root: rootArg(args) });
}

function requireOrch(identity: CommIdentity): void {
  requireOrchestrator(identity);
}

function deliveriesSummary(ctx: CommContext): Readonly<Record<DeliveryState, number>> {
  const base: Record<DeliveryState, number> = {
    deferred: 0,
    pending: 0,
    delivered: 0,
    processing: 0,
    acknowledged: 0,
    cancelled: 0,
  };
  const rows = ctx.store.all<{ state: DeliveryState; count: number }>(
    "SELECT state, COUNT(*) AS count FROM deliveries GROUP BY state",
  );
  for (const row of rows) base[row.state] = row.count;
  return base;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => {
    setTimeout(resolveSleep, ms);
  });
}

async function handle(ctx: CommContext, identity: CommIdentity, parsed: Parsed, args: Args): Promise<CommandOutput> {
  const command = parsed.command;
  const json = args.bool("json");

  switch (command) {
    case "group create": {
      const view = createGroup({
        store: ctx.store,
        identity,
        name: args.required("name"),
        description: args.str("description") ?? undefined,
        members: args.list("members"),
      });
      return { payload: { group: view }, human: [`group: ${view.name} (${view.groupId}) members: ${view.members.join(", ")}`] };
    }
    case "group list": {
      const groups = listGroups(ctx.store, identity, args.bool("include-archived"));
      return {
        payload: { groups },
        human: groups.length === 0 ? ["no groups"] : groups.map((group) => `${group.name} (${group.groupId}) ${group.status} [${group.members.join(", ")}]`),
      };
    }
    case "group info": {
      const group = groupView(ctx.store, args.required("group"));
      return { payload: { group }, human: [`${group.name} (${group.groupId}) ${group.status} members: ${group.members.join(", ")}`] };
    }
    case "group add": {
      const group = await addMembers({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        groupRef: args.required("group"),
        members: args.list("members"),
      });
      return { payload: { group }, human: [`added; members: ${group.members.join(", ")}`] };
    }
    case "group remove": {
      const group = await removeMembers({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        groupRef: args.required("group"),
        members: args.list("members"),
      });
      await reconcile(ctx.store, ctx.paths);
      return { payload: { group }, human: [`removed; members: ${group.members.join(", ")}`] };
    }
    case "group close":
    case "group archive": {
      const group = setGroupStatus(ctx.store, identity, args.required("group"), command === "group close" ? "closed" : "archived");
      return { payload: { group }, human: [`${group.name} is ${group.status}`] };
    }
    case "send":
    case "direct": {
      const direct = command === "direct" || args.bool("direct");
      const to = args.list("to");
      const result = send({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        groupRef: direct ? undefined : args.str("group") ?? undefined,
        channelTo: direct ? to : undefined,
        to,
        type: args.str("type") ?? "information",
        priority: args.str("priority") ?? "normal",
        content: args.content(),
        requiresResponse: args.bool("requires-response"),
        responders: args.list("responders"),
        idempotencyKey: args.str("idempotency-key") ?? undefined,
        assignmentId: args.str("assignment") ?? undefined,
      });
      const summary = await reconcile(ctx.store, ctx.paths);
      return {
        payload: {
          message: result.message,
          deliveries: result.deliveries,
          deduplicated: result.deduplicated,
          reconciled: summary,
        },
        human: [
          `sent ${result.message.id} seq ${String(result.message.sequence)}${result.deduplicated ? " (deduplicated)" : ""}`,
          `deliveries: ${result.deliveries.map((entry) => `${entry.recipient}=${entry.state}`).join(", ") || "none"}`,
          `markers: ${String(summary.markersWritten)} written, ${String(summary.markersSkipped)} deferred`,
        ],
      };
    }
    case "reply": {
      const result = send({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        groupRef: args.str("group") ?? undefined,
        to: args.list("to"),
        type: args.str("type") ?? "response",
        priority: args.str("priority") ?? "normal",
        content: args.required("content"),
        replyTo: args.required("message"),
        idempotencyKey: args.str("idempotency-key") ?? undefined,
      });
      const summary = await reconcile(ctx.store, ctx.paths);
      return {
        payload: { message: result.message, deliveries: result.deliveries, reconciled: summary },
        human: [`replied ${result.message.id} in thread ${result.message.threadId}`],
      };
    }
    case "read": {
      const groupRef = args.required("group");
      const after = args.num("after", 0);
      const limit = args.num("limit", 50);
      const messages = readGroup({ store: ctx.store, identity, groupRef, after, limit });
      const human = messages.map((message) => `${String(message.sequence)} ${message.sender} ${message.type}: ${message.content.slice(0, 80)}`);
      return { payload: { messages }, human: human.length === 0 ? ["no messages"] : human };
    }
    case "inbox": {
      const items = inbox({ store: ctx.store, identity, unread: true, limit: args.num("limit", 50) });
      const human = items.map((item) => `${item.message.id} ${item.message.type} ${item.deliveryState} from ${item.message.sender}`);
      return { payload: { items }, human: human.length === 0 ? ["inbox empty"] : human };
    }
    case "ack": {
      const messageId = parsed.positionals[0] ?? args.str("message");
      if (!messageId) throw new UsageError("ack needs a message id");
      const result = await ack({ store: ctx.store, paths: ctx.paths, identity, messageId });
      return { payload: { ...result }, human: [`acknowledged ${messageId}`] };
    }
    case "watch": {
      const groupRef = args.required("group");
      const after = args.num("after", 0);
      const limit = args.num("limit", 50);
      if (!args.bool("follow")) {
        const messages = watch({ store: ctx.store, identity, groupRef, after, limit });
        return { payload: { messages }, human: messages.map((message) => `${String(message.sequence)} ${message.id}`) };
      }
      const interval = args.duration("interval", 1000);
      let cursor = after;
      for (;;) {
        const messages = watch({ store: ctx.store, identity, groupRef, after: cursor, limit });
        for (const message of messages) {
          process.stdout.write(`${JSON.stringify(message)}\n`);
          cursor = message.sequence;
        }
        await sleep(interval);
      }
    }
    case "wait": {
      const messageId = args.required("message");
      const timeoutMs = args.duration("timeout", 30_000);
      const state = await waitForDelivery(ctx.store, messageId, identity.agentId, timeoutMs, sleep);
      return { payload: { messageId, state }, human: [`${messageId}: ${state}`] };
    }
    case "propose": {
      const result = propose({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        groupRef: args.required("group"),
        subject: args.required("subject"),
        summary: args.str("summary") ?? undefined,
        rationale: args.str("rationale") ?? undefined,
        resources: args.list("resource"),
        responders: args.list("responders"),
        deadline: args.str("deadline") ?? undefined,
        recipients: args.list("to").length > 0 ? args.list("to") : undefined,
      });
      await reconcile(ctx.store, ctx.paths);
      return {
        payload: { decision: result.decision, messageId: result.messageId },
        human: [`proposed ${result.decision.decisionId} (rev ${String(result.decision.revision)})`],
      };
    }
    case "approve":
    case "object": {
      const decisionId = args.required("decision");
      const revision = args.num("revision", getDecision(ctx.store, decisionId, identity).revision);
      const view = respond({
        store: ctx.store,
        identity,
        decisionId,
        revision,
        response: command === "approve" ? "approve" : "object",
        comment: args.str("comment") ?? undefined,
      });
      return { payload: { decision: view }, human: [`${view.decisionId} is ${view.state}`] };
    }
    case "escalate": {
      const view = transitionDecision({
        store: ctx.store,
        identity,
        decisionId: args.required("decision"),
        to: "escalated",
        rationale: args.str("rationale") ?? undefined,
      });
      return { payload: { decision: view }, human: [`${view.decisionId} escalated`] };
    }
    case "decision list": {
      const decisions = listDecisions(ctx.store, identity, args.required("group"));
      return {
        payload: { decisions },
        human: decisions.map((decision) => `${decision.decisionId} rev ${String(decision.revision)} ${decision.state} ${decision.subject}`),
      };
    }
    case "decision show": {
      const decision = getDecision(ctx.store, args.required("decision"), identity);
      return { payload: { decision }, human: [`${decision.decisionId} rev ${String(decision.revision)} ${decision.state}`] };
    }
    case "decision transition": {
      const view = transitionDecision({
        store: ctx.store,
        identity,
        decisionId: args.required("decision"),
        to: args.required("state") as DecisionState,
        rationale: args.str("rationale") ?? undefined,
      });
      return { payload: { decision: view }, human: [`${view.decisionId} is ${view.state}`] };
    }
    case "decision revise": {
      const view = reviseDecision(ctx.store, identity, args.required("decision"), {
        summary: args.str("summary") ?? undefined,
        rationale: args.str("rationale") ?? undefined,
      });
      return { payload: { decision: view }, human: [`${view.decisionId} rev ${String(view.revision)}`] };
    }
    case "claim": {
      const view = claim({
        store: ctx.store,
        identity,
        resource: args.required("resource"),
        mode: (args.str("mode") ?? "exclusive") as ClaimMode,
        purpose: args.required("purpose"),
        assignmentId: args.str("assignment") ?? undefined,
        ttlMs: args.duration("ttl", 30 * 60 * 1000),
      });
      return { payload: { claim: view }, human: [`claimed ${view.resourceKey} (${view.mode})`] };
    }
    case "renew": {
      const view = renewClaim(ctx.store, identity, args.required("claim"), args.duration("ttl", 30 * 60 * 1000));
      return { payload: { claim: view }, human: [`renewed ${view.claimId}`] };
    }
    case "release": {
      const view = releaseClaim(ctx.store, identity, args.required("claim"));
      return { payload: { claim: view }, human: [`released ${view.claimId}`] };
    }
    case "claims list": {
      const claims = listClaims(ctx.store, identity, args.str("resource") ?? undefined);
      return {
        payload: { claims },
        human: claims.map((entry) => `${entry.claimId} ${entry.resourceKey} ${entry.mode} ${entry.status} ${entry.ownerAgentId}`),
      };
    }
    case "agent register": {
      requireOrch(identity);
      const registered = await registerAgent({ store: ctx.store, paths: ctx.paths, agentId: args.required("agent") });
      return {
        payload: { ...registered },
        human: [`registered ${registered.agentId} as ${registered.instanceId}`, `credential: ${registered.credentialPath}`],
      };
    }
    case "agent dispatch": {
      const result = await dispatch({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        agentId: args.required("agent"),
        assignmentId: args.required("assignment"),
        groupId: args.str("group") ?? null,
        phase: args.str("phase") ?? "implementing",
        instanceId: args.str("instance") ?? undefined,
        ttlMs: args.duration("ttl", 120_000),
      });
      await reconcile(ctx.store, ctx.paths);
      return {
        payload: { execution: result.execution, instanceId: result.instanceId, credentialPath: result.credentialPath },
        human: [
          `dispatched ${result.execution.agentId} -> ${result.execution.state}`,
          `instance: ${result.instanceId}`,
          ...(result.credentialPath ? [`credential: ${result.credentialPath}`] : []),
        ],
      };
    }
    case "agent resume": {
      const result = resume({
        store: ctx.store,
        identity,
        agentId: args.required("agent"),
        assignmentId: args.required("assignment"),
        ttlMs: args.duration("ttl", 120_000),
      });
      await reconcile(ctx.store, ctx.paths);
      return {
        payload: result,
        human: [`resumed ${result.execution.agentId}`, `backlog: ${String(result.backlog.length)}`],
      };
    }
    case "agent heartbeat": {
      const presence = heartbeat({ store: ctx.store, identity, ttlMs: args.duration("ttl", 120_000) });
      return { payload: { presence }, human: [`heartbeat ${presence.executionId} until ${presence.leaseExpiresAt ?? "?"}`] };
    }
    case "agent finish": {
      const assignmentId = args.required("assignment");
      const result = await finish({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        assignmentId,
        outcome: args.required("outcome"),
        reportPath: args.str("report-file") ?? undefined,
      });
      await reconcile(ctx.store, ctx.paths);
      return { payload: { ...result }, human: [`${assignmentId} ${result.assignmentState}; execution ${result.executionState}`] };
    }
    case "agent suspend":
    case "agent stop": {
      const presence = await stop({
        store: ctx.store,
        paths: ctx.paths,
        identity,
        agentId: args.required("agent"),
        nextState: command === "agent suspend" ? "suspended" : "offline",
        assignmentId: args.str("assignment") ?? undefined,
      });
      await reconcile(ctx.store, ctx.paths);
      return { payload: { presence }, human: [`${presence.agentId} is ${presence.state}`] };
    }
    case "status": {
      expireStaleExecutions(ctx.store);
      const presence = listPresence(ctx.store, identity);
      const groups = listGroups(ctx.store, identity, true);
      const payload = {
        projectId: ctx.store.projectId,
        root: ctx.root,
        presence,
        groups,
        deliveries: deliveriesSummary(ctx),
      };
      return {
        payload,
        human: [
          `project: ${ctx.store.projectId}`,
          `root: ${ctx.root}`,
          `groups: ${String(groups.length)}`,
          ...presence.map((entry) => `${entry.agentId} ${entry.state}${entry.live ? " (live)" : ""}`),
        ],
      };
    }
    case "owner init": {
      requireOrch(identity);
      const owner = await readOwner(ctx.paths).catch(() => null);
      const view = owner === null ? await initOwnerSafe(ctx) : { path: ctx.paths.ownerFile, created: false };
      return { payload: { owner: view }, human: [`owner.md: ${view.path}`] };
    }
    case "owner paths": {
      return {
        payload: { ownerFile: ctx.paths.ownerFile, handoffFile: ctx.paths.handoffFile, root: ctx.root },
        human: [`owner: ${ctx.paths.ownerFile}`, `handoff: ${ctx.paths.handoffFile}`],
      };
    }
    case "owner check": {
      if (args.bool("ingest")) requireOrch(identity);
      const parsedOwner = await readOwner(ctx.paths);
      const ingestion = args.bool("ingest") ? ingestOwnerRequests(ctx.store, parsedOwner.requests) : null;
      if (ingestion) await publishHandoff(ctx.store, ctx.paths);
      return {
        payload: {
          path: parsedOwner.path,
          schemaVersion: parsedOwner.schemaVersion,
          ready: parsedOwner.requests.map((request) => request.id),
          skipped: parsedOwner.skipped,
          errors: parsedOwner.errors,
          ingestion,
        },
        human: [
          `owner.md: ${parsedOwner.path}`,
          `ready: ${parsedOwner.requests.map((request) => request.id).join(", ") || "none"}`,
          ...parsedOwner.errors.map((error) => `error: ${error}`),
          ...(ingestion ? [`accepted: ${ingestion.accepted.join(", ") || "none"}`] : []),
          ...(ingestion ? ingestion.conflicts.map((conflict) => `conflict: ${conflict.id} - ${conflict.reason}`) : []),
        ],
      };
    }
    case "handoff publish": {
      requireOrch(identity);
      const published = await publishHandoff(ctx.store, ctx.paths);
      return { payload: { handoff: published }, human: [`published ${published.path}`] };
    }
    case "handoff history": {
      requireOrch(identity);
      const history = handoffHistory(ctx.store, ctx.paths);
      return { payload: { history }, human: history.entries.map((entry) => `${entry.createdAt} ${entry.kind} ${entry.entryId}`) };
    }
    case "reconcile": {
      expireStaleExecutions(ctx.store);
      const summary = await reconcile(ctx.store, ctx.paths);
      return { payload: { reconciled: summary }, human: [`markers: ${String(summary.markersWritten)} written, ${String(summary.markersRemoved)} removed`, `journal lines: ${String(summary.journalLines)}`] };
    }
    case "orchestrator start": {
      requireOrch(identity);
      const presence = startOrchestratorPresence({ store: ctx.store, ttlMs: args.duration("ttl", 120_000) });
      return { payload: { presence }, human: [`orchestrator ${presence.state} (${presence.executionId})`] };
    }
    default:
      throw new UsageError(command.length === 0 ? "a command is required; run --help" : `unknown command ${command}`);
  }
}

async function initOwnerSafe(ctx: CommContext): Promise<{ path: string; created: boolean }> {
  return ensureOwnerFile(ctx.paths);
}

export interface RunOptions {
  readonly stdout?: (text: string) => void;
  readonly stderr?: (text: string) => void;
  readonly env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

export async function run(argv: readonly string[], options: RunOptions = {}): Promise<number> {
  const stdout = options.stdout ?? ((text: string) => process.stdout.write(text));
  const stderr = options.stderr ?? ((text: string) => process.stderr.write(text));
  let parsed: Parsed;
  try {
    parsed = parse(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr(`error: ${message}\n`);
    return COMM_EXIT.ERROR;
  }
  if (parsed.help || parsed.command === "") {
    stdout(HELP);
    return parsed.help ? COMM_EXIT.OK : COMM_EXIT.ERROR;
  }
  const args = new Args(parsed);
  const json = args.bool("json");
  const env = options.env ?? process.env;

  try {
    if (parsed.command === "init") {
      const result = await initComm({ projectDir: projectDirArg(args), root: rootArg(args), env });
      try {
        const payload = {
          ok: true,
          command: "init",
          root: result.context.root,
          projectId: result.context.project.project_id,
          ownerFile: result.ownerFile,
          ownerCreated: result.ownerCreated,
          handoffFile: result.handoffFile,
          orchestratorCredential: result.context.paths.orchestrator,
          createdOrchestrator: result.orchestratorCredential !== null,
        };
        if (json) stdout(`${JSON.stringify(payload)}\n`);
        else
          stdout(
            [
              `communication root: ${result.context.root}`,
              `project id: ${result.context.project.project_id}`,
              `owner: ${result.ownerFile}${result.ownerCreated ? " (created)" : ""}`,
              `handoff: ${result.handoffFile}`,
              `orchestrator credential: ${result.context.paths.orchestrator}`,
            ].join("\n") + "\n",
          );
      } finally {
        result.context.close();
      }
      return COMM_EXIT.OK;
    }

    const context = await openComm({ projectDir: projectDirArg(args), root: rootArg(args), env });
    try {
      const identity = identityFor(context, env);
      const output = await handle(context, identity, parsed, args);
      const payload = { ok: true, command: parsed.command, ...output.payload };
      if (json) stdout(`${JSON.stringify(payload)}\n`);
      else if (!args.bool("quiet")) stdout(`${output.human.join("\n")}\n`);
      return COMM_EXIT.OK;
    } finally {
      context.close();
    }
  } catch (error) {
    if (isCommError(error)) {
      const commError: CommError = error;
      if (json) {
        stdout(
          `${JSON.stringify({
            ok: false,
            command: parsed.command,
            code: commError.code,
            message: commError.message,
            details: commError.detail ?? null,
          })}\n`,
        );
      } else {
        stderr(`error: ${commError.code}: ${commError.message}\n`);
      }
      return commError.exitCode;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (json) stdout(`${JSON.stringify({ ok: false, command: parsed.command, code: "error", message })}\n`);
    else stderr(`error: ${message}\n`);
    return COMM_EXIT.ERROR;
  }
}
