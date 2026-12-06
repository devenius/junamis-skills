---
title: Central Agent Communication Center (CACC)
status: active
owner: maintainer
updated: 2026-12-06
---

# Central Agent Communication Center (CACC)

**Schema version:** 1
**Companion contracts:** `RESUME.md` (run persistence), `HANDOFF.md` (step output), `DESIGN.md` (design registry), `RECONCILE.md` (work queue), `ORCHESTRATOR.md` (rule list), `SAFETY.md` (approval gate)
**Implementation:** `src/comm/`, `src/types/comm.ts`, `junamis-comm`

## Summary

A local-first, durable coordination channel for independently executing agents working on one project. Agents exchange targeted messages, record decisions, claim shared resources, and recover context. The orchestrator remains the sole coordination authority and the sole interface between the project owner and the agent workforce.

The CACC is a transport and record system, not an AI system. It never invokes a model. A message is a record, a notification is a delivery signal, and an AI invocation is a separate orchestrator action.

## Goals

- Let agents coordinate feature work with explicit, targeted messages that persist even when recipients are offline.
- Keep live notification limited to agents that are genuinely working under a valid execution lease.
- Preserve the orchestrator as the single coordination authority and the owner's only interface.
- Provide durable decisions, resource claims, and recoverable context without repeatedly invoking models.
- Reuse the state-engine primitives and repository conventions instead of building a parallel stack.

## Non-goals

- No model invocation, prompt storage, or reasoning trace.
- No replacement of `RESUME.md`, `HANDOFF.md`, `DESIGN.md`, or `RECONCILE.md`.
- No second task model: `assignment_id` is the state-engine task ID.
- No owner chat UI and no separate owner notification system.
- No Git bypass, merge authority, or production action.
- No strong isolation claim in non-sandbox mode.

## Design

### Invariants

1. **C1 - Orchestrator-only membership.** Every feature group contains the orchestrator. The project owner is never a group member, agent identity, notification recipient, or participant.
2. **C2 - Explicit recipients.** Every outgoing message names one or more intended recipients. No implicit broadcast and no implicit wake-up.
3. **C3 - Orchestrator copy.** Every agent-originated message reaches the orchestrator's durable view once, deduplicated if already targeted. Orchestrator sends do not self-notify.
4. **C4 - Working-only live notification.** Only a targeted recipient with a live `working` execution, a valid lease, and membership receives a `.new` marker. Offline, idle, suspended, failed, or expired recipients get a durable deferred delivery and no marker.
5. **C5 - Explicit lifecycle.** An agent finishes by submitting its final status and going offline when no active assignment remains. Only an explicit orchestrator dispatch or resume activates an agent.
6. **C6 - Persistence is not delivery.** Messages persist for offline recipients. Persistence, notification, and model execution are independent.
7. **C7 - Owner channel.** The owner uses `owner.md`; the orchestrator answers in `handoff.md`. The owner has no CACC identity or membership.
8. **C8 - One record per message.** One sender, recipient set, sequence, thread, and audit trail. Deliveries are rows, not copies.
9. **C9 - No main bypass.** No message, decision, owner request, or runtime mode authorizes a commit or push to `main`.
10. **C10 - No model in transport.** Sending, reading, watching, waiting, reconciling, and presence checks never invoke a model.

### Trust boundary and identity

```
Owner --writes owner.md--> Orchestrator --dispatches--> Agent instances
      <--reads handoff.md--      |
                                 +-- CACC service (groups, messages, deliveries, decisions, claims)
```

- Sender identity comes only from a runtime credential: `JUN_COMM_TOKEN`, or `JUN_COMM_INSTANCE` selecting a credential file. The CLI has no `--from` option and a message body can never change identity.
- Credentials are `0600` files. The database stores only a token hash.
- Every operation checks the project, group membership, channel participation, and role.
- In sandbox mode, expose the authenticated CLI and the agent's own notification directory. In non-sandbox mode under one OS identity, file modes are advisory isolation, not a security boundary; this is documented, not hidden.
- The orchestrator may inspect every group and channel in its project. Ordinary agents cannot read other projects or groups, and errors, metrics, file names, and claims never leak private content.

### Runtime layout

Resolution order for the communication root:

1. `JUN_COMM_ROOT`.
2. `<main-checkout>/.junamis/comm/`, where the main checkout is the parent of the shared Git directory. Linked worktrees share it.
3. `<project>/.junamis/comm/` when the project is not a Git repository.

`.junamis/` is gitignored by this repository.

```
<comm-root>/
├── project.json                  # stable project_id
├── owner.md                      # owner -> orchestrator, owner-authored
├── handoff.md                    # orchestrator -> owner, orchestrator-only writer
├── communication/
│   ├── state.sqlite              # transactional source of truth
│   ├── decisions.jsonl
│   ├── audit/events.jsonl
│   ├── groups/<group-id>/{group.json,messages.jsonl}
│   └── direct/<channel-id>/messages.jsonl
├── agents/<instance-id>/{credentials.json,notifications/<message-id>.new}
└── orchestrator/{credentials.json,notifications/}
```

`project_id` is generated once and stored, so it survives a move or rename. Group and channel directories use opaque IDs.

### Storage

One SQLite database per project through the Node built-in `node:sqlite` module. WAL, `busy_timeout`, foreign keys, `synchronous = NORMAL`, `PRAGMA user_version` migrations, a backup before a migration, and refusal to open a newer schema.

Tables: `projects` (as `meta`), `agents`, `instances`, `tokens`, `groups`, `group_members`, `assignments`, `executions`, `messages`, `message_recipients`, `deliveries`, `responses`, `channels`, `decisions`, `decision_responses`, `claims`, `owner_requests`, `handoff_entries`, `outbox`, `journal_projection`, `audit_events`.

IDs are prefixed ULIDs generated server-side. Group sequences are allocated inside the message insert transaction. Timestamps are server-side. A client-supplied id, sequence, or timestamp is never trusted.

### Groups

Only the authenticated orchestrator creates or mutates groups.

- Creation adds the orchestrator and named members; it activates nobody.
- Removal revokes access immediately, cancels undelivered group deliveries (rows kept), and removes that group's markers. History remains auditable.
- `closed` is read-only; `archived` is hidden from default lists.
- The orchestrator cannot be removed while a group exists.
- Adding a member sends no history and creates no marker.

### Presence and leases

| Execution state | Meaning | New marker? |
|---|---|---|
| `working` | Explicitly dispatched, valid lease | Yes, if targeted |
| `idle` | Available, no assignment | No |
| `offline` | No active execution | No |
| `suspended` | Explicitly paused | No |
| `failed` | Ended unexpectedly | No |

Work phase: `implementing`, `reviewing`, `testing`, `blocked`, `completed`, `cancelled`, `failed`. A working agent may be `blocked` while its lease stays valid.

Lifecycle: `agent dispatch` creates the assignment and execution and starts the lease; `agent heartbeat` extends it from the runtime, never a model; `agent resume` reactivates and returns a bounded backlog; `agent suspend|stop` increments the fencing epoch, revokes the lease, and removes markers; `agent finish` records the final report, releases claims, completes the assignment, and goes offline in one idempotent transaction when nothing else is active. Stale leases expire to `failed` and never restart.

### Messages

Required: `--to`, `--type`, and content. Types: `information`, `question`, `response`, `proposal`, `decision`, `warning`, `conflict`, `dependency`, `blocking`, `approval`, `objection`, `progress`, `handoff`, `completion`, `instruction`. Priorities: `low`, `normal`, `high`. Content limit 64 KiB, 100 recipients.

`requiresResponse` and `requiredResponders` are distinct from effective recipients. The orchestrator receives every copy but need not answer every message. `reply` requires the parent message and explicit `--to`, and preserves the thread.

One logical message is stored; `requestedRecipients`, `effectiveRecipients`, and `requiredResponders` are separate sets. The orchestrator is appended to effective recipients once for agent-originated messages.

### Delivery and fencing

In the same transaction as the message insert, each effective recipient other than the sender gets one delivery row, set to `pending` or `deferred` from the recipient's membership, execution state, lease, and epoch. A marker outbox row is queued only for `pending`.

A serialized reconciler re-checks the fence (delivery still pending, membership active, execution working, lease valid, epoch unchanged) in its own transaction, then writes the marker atomically (temp, fsync, rename, directory fsync) and marks the delivery delivered. A stale worker cannot publish after an offline transition because the epoch changed.

Offline, suspend, and stop increment the epoch and remove markers; unread deliveries remain. Pending deliveries whose execution is no longer eligible fall back to `deferred`. Acknowledgment happens only through `comm ack` and is not the same as answering.

Markers carry references only. Agents never delete markers directly.

Delivery states: `deferred`/`pending` -> `delivered` -> `processing` -> `acknowledged`; `cancelled` is terminal for revoked membership. Deduplication is per recipient and message; processing is at-least-once with idempotent operations.

### Journals

`messages.jsonl`, `decisions.jsonl`, and `audit/events.jsonl` are projections. Agents never append. One projector per stream appends committed rows in sequence order, tracks `last_sequence`, repairs a partial trailing line, and never duplicates a line after a restart. The database commit is the acceptance point.

### Direct channels

`comm direct --to <agents>` reuses or creates a channel keyed by the sorted participant set. The orchestrator is a participant for visibility and gets a durable copy. Only participants and the orchestrator can read it.

### Decisions and claims

Decisions are revisioned: `proposed` -> `under_review` -> `approved` -> `implementing` -> `implemented`, with `objected`, `escalated`, `rejected`, and `superseded`. Approvals and objections are per revision; a material edit invalidates earlier responses. Only the orchestrator may override an unresolved decision. Owner-required decisions are published in `handoff.md` and resolved through a matching `owner.md` request.

Claims are advisory reservations with normalized resource keys, `shared` or `exclusive` mode, expiry, and overlap detection. Conflict output names the resource and owner only. The orchestrator coordinates cross-group conflicts. A claim is not an enforced lock unless the write layer enforces it.

### Owner protocol (`owner.md`)

YAML front matter is the request queue; prose is a guide. Parsing reuses the strict dependency-free YAML subset from the design registry (duplicate keys, anchors, aliases, tags, and flow mappings rejected; block and flow sequences of scalars supported).

- Request types: `instruction`, `question`, `approval`, `rejection`, `clarification`, `priority_change`, `pause`, `resume`, `cancel`, `feedback`.
- Owner statuses: `draft`, `ready`, `withdrawn`. Outcomes: `accepted`, `in_progress`, `completed`, `rejected`, `blocked`, `withdrawn`, `invalid`.
- The owner is the only writer. The orchestrator never rewrites owner text and never marks a request processed by editing it.
- Deduplication is `(project_id, request_id)` plus a canonical content hash. A reused id with changed content is a conflict; ask for a new id.
- Blank and `draft` placeholders are skipped. `ready` requires a subject and message.
- Malformed YAML keeps the last valid ingestion state and executes nothing partial.
- An approval must reference the request id and the decision revision it concerns.

### Handoff protocol (`handoff.md`)

The orchestrator is the only writer. Typed collections: `owner_requests`, `decisions`, `blockers`, `approval_requests`, `handoffs`, plus `orchestrator` state and a `summary`. The YAML and the prose summary are rendered from the same rows, so they cannot contradict each other. Publication is atomic and preserves the last valid file. Older history stays in `handoff_entries` and is available through `comm handoff history`.

### CLI

Convention: one bin per subsystem. The CACC is `junamis-comm`, a thin launcher over `dist/comm/cli.js`.

```
junamis-comm init
junamis-comm group create|list|info|add|remove|close|archive
junamis-comm send --group <id> --to <agents> --type <type> --message <text>
junamis-comm direct --to <agents> --message <text>
junamis-comm reply --message <id> --to <agents> --content <text>
junamis-comm read --group <id> [--after <seq>] [--limit N]
junamis-comm inbox [--json]
junamis-comm ack <message-id>
junamis-comm watch --group <id> [--follow]
junamis-comm wait --message <id> [--timeout 30s]
junamis-comm propose|approve|object|escalate
junamis-comm decision list|show|transition|revise
junamis-comm claim|renew|release; claims list
junamis-comm agent register|dispatch|resume|heartbeat|finish|suspend|stop
junamis-comm orchestrator start
junamis-comm status
junamis-comm owner init|paths|check [--ingest]
junamis-comm handoff publish|history
junamis-comm reconcile
```

Every command supports `--json`. Agent commands never prompt. Exit codes: `0` ok, `1` usage/IO, `2` unauthorized, `3` conflict, `4` invalid transition, `5` invalid input, `6` not found, `7` stale lease or fencing lost.

### State-engine integration

- `assignment_id` is the state-engine `task_id`; there is no second task model.
- Dispatch wraps `start` -> `comm agent dispatch` -> sub-agent -> `end` -> `comm agent finish`.
- The state engine owns task status; the CACC owns presence, delivery, and coordination. Neither infers the other silently.
- A bounded bootstrap/checkpoint bundle returns the assignment, relevant decisions, targeted unread messages, claims, and blockers.
- Branch, worktree, and pull-request policy is untouched. The communication root is outside worktrees and never committed.

## Acceptance

- Targeted working agents get exactly one marker; unrelated working agents get none.
- Offline, idle, suspended, and failed recipients get durable deferred delivery with no marker and no model call.
- Completing the final assignment goes offline, releases claims, records the report, and stops markers.
- A send that races an offline transition publishes no stale marker.
- Crashes, partial journals, duplicate requests, and interrupted acknowledgment recover without loss or duplicate logical records.
- Owner YAML initialization is non-destructive, ready requests ingest once, reused ids are flagged, and malformed YAML is rejected.
- Handoff publication is atomic and agrees with its structured state; workers cannot publish.
- No CACC path invokes a model or bypasses the branch/PR policy.

## Open questions

1. Should the CACC surface also be a subcommand of `junamis-orchestrator` for discoverability?
2. Which platforms are covered by CI for the SQLite path?
3. Should claims become enforced through the sandbox write layer in a later phase?
