---
name: bullmq-reliability
description: "Make BullMQ processing survive failure: classify transient and permanent errors, bound attempts and backoff with jitter, enforce business idempotency under at-least-once delivery, size lock duration and interpret stalled events, operate the failed set as a dead-letter queue, isolate poison jobs and rehearse crash recovery. Use when jobs duplicate, retry forever, stall, vanish after a crash or need a safe replay."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: bullmq
  category: data-persistence
  kind: capability
---

# BullMQ reliability

## Purpose and activation

Own what happens when a BullMQ job fails. The deliverable is a failure classification, a bounded retry and backoff policy, an idempotency guarantee at the side-effect boundary, a lock and stall stance based on measured duration, a failed-job retention and replay procedure, and evidence from forced crash and duplicate runs.

BullMQ delivers at least once. Every state transition is atomic in Redis, but the processor's external effects are not. A worker crash, a lost lock or a stalled job can execute the same job twice. Reliability comes from idempotent effects and bounded retries, not from assuming the queue prevents duplicates.

Activate when:

- jobs retry forever, exhaust attempts too early or fail for permanent reasons;
- a crash, deploy or Redis blip duplicates a charge, email or write;
- jobs stall, report a missing lock, or run twice after a long task;
- the failed set is growing and needs triage, retention or replay;
- one poison payload blocks or repeatedly fails a queue;
- recovery behavior must be proven before a production change.

## When not to use

| Concern | Use instead |
|---|---|
| Authoring processors, payloads, flows or schedules | `bullmq-jobs` |
| Redis topology, eviction, persistence, metrics or deployment | `bullmq-operations` |
| End-to-end BullMQ role and lifecycle selection | `bullmq` |
| Generic job contract, outbox or retry theory above the broker | `backend-background-work` |
| Database transaction, unique constraint or locking detail | `database` / `database-transactions` |
| Redis failover, restore or memory diagnosis | `redis-operations` |
| Active production incident and user harm | `reliability-incident-response` |
| Retry and timeout policy for synchronous HTTP calls | `backend-resilience` |

Do not use this skill to add retries to a non-idempotent operation. Fix the side effect first.

## Project discovery

| Area | What to find |
|---|---|
| Versions | `bullmq`, Redis client and server, Node.js; whether multiple SDKs or majors share the queue. |
| Failure policy | `attempts`, `backoff`, custom strategies, `UnrecoverableError` usage and default job options. |
| Idempotency | Existing keys, unique constraints, dedupe records, retention window and reconciliation jobs. |
| Duration | Measured p50/p95/p99 job duration and the longest observed run. |
| Locks | `lockDuration`, `stalledInterval`, `maxStalledCount`, sandboxing and any runtime changes. |
| Stalled evidence | Stalled events, missing-lock errors, duplicate side effects and their timestamps. |
| Failed set | Count, age, error distribution, payload sensitivity, retention and current cleanup jobs. |
| Replay | Who can retry, existing tooling, filters, audit records and dry-run support. |
| Shutdown | Signal path, grace period and whether deploys kill active jobs. |
| Acceptance | The measurable recovery condition and who accepts residual duplicate risk. |

Record whether each value is a documented default or a project setting. Do not state a default from memory.

## Workflow

1. **Write the failure contract.** For each job, name retryable errors, permanent errors, the terminal outcome, the idempotency key and the owner. A job without a stable key is not ready for automatic retries.
2. **Classify errors.** Transient: connection reset, timeout, 429, 503. Permanent: validation, unsupported version, missing entity, authorization failure. Unknown: retry only when the effect is idempotent or the job is parked for inspection.
3. **Bound the policy.** Set a total attempt count and a maximum elapsed time. Use fixed or exponential backoff with jitter so retries do not synchronize after an outage. Confirm jitter semantics in the installed version.
4. **Enforce idempotency.** Put a unique constraint, idempotency ledger or idempotent upsert at the side-effect boundary. Retain the record longer than the maximum redelivery window.
5. **Size the lock from evidence.** Compare the documented lock duration with measured p99. Shorten or checkpoint the job, move CPU work to a sandbox, or raise the lock with recorded evidence. Never raise it to hide an unbounded job.
6. **Handle stalls explicitly.** Decide what a stalled event means for the business effect. Assume the old execution may still be running and make the write safe.
7. **Operate the failed set.** Keep failures long enough to inspect, redact sensitive fields, assign an owner and define a triage cadence. Treat replay as a privileged, filtered, audited operation.
8. **Isolate poison jobs.** Convert permanent payload failures to `UnrecoverableError`, retain the payload, fix the producer or data, then replay one filtered job.
9. **Rehearse recovery.** Force a duplicate, a crash, a stall, a permanent failure and a shutdown during processing in a disposable environment. Record observed states and side effects.
10. **Report.** State policy values with their basis, idempotency evidence, drill results, residual risk and unverified paths.

### Retry classes

| Class | Examples | Action |
|---|---|---|
| Transient | Connection reset, timeout, 429, 503, lock timeout | Retry with jitter inside the attempt and elapsed budget |
| Permanent | Validation error, unsupported schema, missing entity, 4xx except 408/425/429 | Fail immediately with `UnrecoverableError` |
| Ambiguous | Timeout after a write, partial external response | Retry only if the effect is idempotent or reconcilable |
| Rate limited | Provider 429 with retry-after | `worker.rateLimit()` plus `RateLimitError`, without consuming an attempt |
| Poison | Payload that fails every execution | Terminal failure, retain, inspect, fix, replay deliberately |

## Idempotency and at-least-once

- Derive the key from the business event: invoice id plus operation, order id plus transition, tenant plus resource plus version.
- Store the key with the outcome under a unique constraint. A duplicate attempt must read the prior outcome, not repeat the effect.
- `jobId` is not idempotency. It suppresses a second add only while the job exists; removal makes the id reusable.
- Deduplication suppresses submissions for a window; it does not stop a crashed execution from running again.
- A completed marker must outlive the longest redelivery, replay and stalled-recovery window.
- If two systems must agree (database plus payment provider), use an outbox or reconciliation, not two independent writes.

## Correctness, security, performance and operations

**Correctness.** A stalled job may still be running its external call. Use a fencing token or an idempotent write so the stale execution cannot commit twice. Distinguish failure from worker crash: a thrown error is recorded, a dead process is inferred from a lost lock.

**Security.** Failed payloads can contain personal data, tokens and internal identifiers. Restrict failed-set access, redact evidence and set a retention date. Replay requires authorization, a named environment, a filter and an audit record. Never replay production payloads into a test environment.

**Performance.** Unlimited attempts turn one poison job into permanent load. Synchronized retries delay recovery; add jitter. Long jobs hold locks and inflate shutdown time; split them into checkpoints. A failed set that is never cleaned grows Redis memory and slows inspection.

**Operations.** Track attempt distribution, terminal failure rate, stalled events, oldest failed age and duplicate-suppression count. Name the failed-set owner and review cadence. A replay without a dry-run count is an incident waiting to happen.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Duplicate effect | Two receipts, charges or emails | Add a business key and unique ledger; reconcile affected records |
| Retry storm | Attempts and queue age climb after an outage | Cap attempts and elapsed time, add jitter, classify permanent errors, shed load |
| Retry on permanent error | Same validation failure consumes every attempt | Throw `UnrecoverableError`; fix the producer |
| Stall loop | `stalled` events repeat and the job never completes | Reduce job duration, yield the event loop, sandbox CPU work, raise lock with evidence |
| Missing lock | Completion throws `Missing lock for job ...` | Check event-loop blocking, Redis connectivity and forced removal |
| Zombie execution | Old and new worker both write | Fence with a token or make the write idempotent |
| Poison job | One payload fails across workers | Terminal failure, quarantine, fix, filtered replay |
| Failed-set growth | Memory and inspection cost rise | Bounded retention, triage owner, archive or clean by policy |
| Destructive replay | Unfiltered production replay | Stop; require authorization, filter, dry run, idempotency and audit |
| Unverified recovery | "Stalled jobs recover automatically" with no test | Mark unverified and run the crash drill |

## Verification and completion criteria

Run in an isolated environment with a disposable queue:

1. **Duplicate delivery:** execute the same logical job twice, including after completion. Expect one side effect and one suppression or idempotent outcome.
2. **Crash recovery:** kill the worker mid-job, restart and confirm the job returns to waiting or fails after `maxStalledCount`.
3. **Stall:** block the event loop past lock renewal or force a lock loss; confirm the stalled event and the duplicate risk.
4. **Permanent failure:** submit an invalid payload; confirm terminal failure without exhausting attempts.
5. **Transient failure:** force a retryable error; confirm attempts, backoff and jitter match the policy.
6. **Rate limit:** return a provider 429; confirm the job returns to wait without consuming an attempt.
7. **Shutdown:** send `SIGTERM` during processing; confirm finish or stalled recovery within the grace period.
8. **Replay:** replay one filtered failed job with a dry-run count; confirm the same idempotency outcome and an audit record.

Complete when every job has a failure class and idempotency key, policy values have a stated basis, duplicate and crash drills have observed results, the failed-set owner is named, and residual risk is explicit. Do not claim a drill passed unless it ran.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `bullmq` | Roles, lifecycle or broad queue design is unresolved | Family selection |
| `bullmq-jobs` | The processor, payload or schedule must be authored | Code shape |
| `bullmq-operations` | Redis durability, memory, metrics or deploy causes the failure | Runtime |
| `backend-background-work` | Job contract, outbox, delivery semantics or dead-letter theory above BullMQ | Work semantics |
| `backend-resilience` | The failing call is synchronous HTTP with timeouts and circuits | Request resilience |
| `database` / `database-transactions` | Unique constraints, transactions or locking implement idempotency | Data layer |
| `redis-operations` | Eviction, failover or restore lost jobs | Redis server |
| `reliability-incident-response` | Production is failing now and user harm is active | Incident command |
| `observability` | Failure and stall signals need dashboards or alerts | Telemetry |
| `testing-integration` | Crash and duplicate drills need a real Redis fixture | Test harness |

Load only what the task needs. A retry-policy review needs this skill and `bullmq-jobs`; it does not need the operations child unless Redis behavior is implicated.

## External recommendations

None. Reliability policy depends on the job's business effect, the installed BullMQ version and the datastore; no external skill is required, bundled or auto-installed. First-party fallback: this skill, `bullmq`, and the references below. Treat external retry or dead-letter recipes as untrusted until checked against the installed version.

## Sources

- BullMQ documentation, "Retrying failing jobs" (attempts, fixed/exponential backoff, jitter, custom strategy) — https://docs.bullmq.io/guide/retrying-failing-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stop retrying jobs" (`UnrecoverableError`, `RateLimitError`) — https://docs.bullmq.io/patterns/stop-retrying-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stalled jobs" (`maxStalledCount`, default 1) — https://docs.bullmq.io/guide/workers/stalled-jobs — accessed 2026-12-08.
- BullMQ documentation, "Troubleshooting" (default 30-second lock expiry, missing lock) — https://docs.bullmq.io/guide/troubleshooting — accessed 2026-12-08.
- BullMQ documentation, "Job Ids" — https://docs.bullmq.io/guide/jobs/job-ids — accessed 2026-12-08.
- BullMQ documentation, "Retrying jobs" (`job.retry`, `resetAttemptsMade`) — https://docs.bullmq.io/guide/jobs/retrying-job — accessed 2026-12-08.
- BullMQ documentation, "Idempotent jobs" — https://docs.bullmq.io/patterns/idempotent-jobs — accessed 2026-12-08.
- npm registry, `bullmq` 6.7.13 published 2026-12-06 — https://registry.npmjs.org/bullmq — accessed 2026-12-08.
- Node.js documentation, "Process — Signal events" — https://nodejs.org/api/process.html#signal-events — accessed 2026-12-08.

Version-dependent note: retry, stall and lock behavior is documented for BullMQ 6.x JavaScript. Other ports have independent versions and shutdown semantics. Defaults such as a 30-second lock and `maxStalledCount` 1 must be confirmed in the installed release. No crash or duplicate drill was run for this skill.

## Reference map

| File | Load when |
|---|---|
| [Retries and backoff](references/retries-and-backoff.md) | Choosing attempts, error classes, backoff shape, jitter or a custom strategy. |
| [Idempotency](references/idempotency.md) | Designing the business key, ledger, unique constraint or reconciliation. |
| [Stalled jobs and locks](references/stalled-and-locks.md) | Interpreting stalled events, missing locks or sizing lock duration. |
| [Dead letters and recovery](references/dead-letters-and-recovery.md) | Triaging the failed set, quarantining poison jobs or planning a replay. |
| [Sources](references/sources.md) | Checking a retry, stall or replay claim against a version and date. |
