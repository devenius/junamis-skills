# Background work failure modes and drills

## When to load this reference

Load when a job duplicates, stalls, overlaps, disappears on deploy, blocks a partition or needs dead-letter triage and replay. Use it to move from a symptom to a likely cause, a safe containment step and a verification drill.

## Symptom-to-cause triage

| Symptom | Likely cause | Detect | Safe recovery |
|---|---|---|---|
| Duplicate receipt, charge or email | Random dedupe key, missing unique constraint, completed record deleted too early | Duplicate-suppression count is zero while redeliveries occur; search side effects by business ID | Add a business-derived key and unique ledger; reconcile affected records before replaying anything |
| Same job runs concurrently | Lease expired while the original still ran; no fencing; clock skew | Two execution IDs for one job overlap in traces | Stop the stale worker, fence writes, extend lease with heartbeat, verify no double commit |
| Retry storm after an outage | No attempt or elapsed cap, no jitter, permanent errors retried | Attempt counts and queue age climb together; downstream 429/503 spike | Cap attempts and elapsed time, add jitter, classify permanent errors, shed or pause intake |
| One payload blocks the partition | Poison message retried forever or dead-letter disabled | Same job ID at top of queue; consumer lag flat | Cap attempts, move to dead letter with full context, fix producer, replay one filtered item |
| Work lost on deploy | In-memory queue, early acknowledgement, no drain | Enqueued minus completed steps down after a rollout | Drain workers, acknowledge after commit, move to durable storage, add an outbox |
| Work lost on crash | Enqueue after commit swallowed, no outbox | Business rows exist with no corresponding job | Backfill from business records; add transactional handoff |
| Jobs never start | Scheduler not deployed, time zone wrong, lock stuck, queue permissions | Schedule shows no claims; oldest job age grows | Check scheduler identity, lock expiry, queue auth and clock |
| Schedule runs twice | Multiple replicas fire cron; DST fall-back repeats | Two runs with the same period key | Add a cross-instance lock and a period idempotency key; test DST |
| Job always expires | Lease shorter than real duration; no heartbeat | Lease-expired count high; attempt count high, success low | Measure p99, extend lease, add heartbeat, split long work |
| Replay causes new damage | No filter, no dry run, no idempotency, wrong environment | Replay audit missing; side-effect spike after operator action | Stop replay, identify affected keys, reconcile, require authorization and a bounded filter |

## Duplicate effects

Duplicates are normal under at-least-once delivery. The defect is an effect that cannot tolerate a repeat.

Checklist:

- [ ] The key derives from the business event and is stored under a unique constraint.
- [ ] The dedupe record is written in the same transaction as the effect, or the effect itself is idempotent.
- [ ] The retention window exceeds the maximum redelivery, replay and reconciliation window.
- [ ] Concurrent duplicates collide and read the existing outcome rather than both proceeding.
- [ ] The side effect is reconcilable: payments, emails and webhooks have an external ID you can query.
- [ ] A duplicate-suppression metric exists, and a forced duplicate test has passed.

Do not "fix" duplicates by disabling retries. That trades visible duplication for silent loss.

## Retry storms and poison messages

A retry storm is a load problem with a queue-shaped symptom.

Containment order:

1. Pause intake or reduce concurrency for the affected job type.
2. Classify the dominant error; stop retrying permanent classes immediately.
3. Cap attempts and elapsed time; add full jitter to remaining retries.
4. Isolate the poison payload into a dead letter with payload, attempts, last error and trace ID.
5. Confirm downstream recovery before resuming normal concurrency.
6. Fix the producer or schema, then replay a filtered sample.

A poison message that is retried forever consumes a worker slot and can starve healthy work. The attempt cap is a safety control, not an optimization.

## Zombie execution

A zombie is an execution whose lease expired while it still runs. The queue now believes the job is available, so a second worker may start.

Mitigations, strongest first:

1. **Fencing token.** The datastore rejects writes from a stale claim token.
2. **Idempotent write.** A unique key or conditional update makes the second write a no-op.
3. **Lease heartbeat.** Reduces, but does not eliminate, expiry during a pause.
4. **Cooperative stop on lease loss.** The worker checks before each side effect.

Detection: group traces by job ID and look for overlapping spans or two different worker identities writing the same aggregate. A clock skew between workers makes lease comparison unreliable; use the datastore's clock for lease decisions where possible.

## Shutdown and deploy loss

Verification drill:

1. Start a job with a known slow phase.
2. Send `SIGTERM` to the worker during that phase.
3. Observe readiness withdrawal and that no new jobs are claimed.
4. Confirm the in-flight job either completes and acknowledges, or releases its lease and is redelivered.
5. Confirm the redelivery produces no duplicate effect.
6. Repeat with a forced kill (`SIGKILL`) and confirm lease expiry handles it.

Failure signatures:

| Signature | Meaning |
|---|---|
| Job acknowledged before side effect commit | Crash loses the effect; move acknowledgement later |
| Worker exits immediately on signal | No drain; increase grace and handle the signal |
| Duplicate after graceful shutdown | Lease released after side effect but before acknowledgement; make the effect idempotent |
| Job stuck after forced kill | Lease too long or no reaper; shorten lease or add stalled detection |

## Dead-letter triage and replay

A dead letter is evidence, not a trash can. Capture payload, job type and version, attempt history, last error class, trace ID, first and last attempt time, and the environment.

Triage order:

1. Group by job type and error class; one bug often explains many messages.
2. Decide per group: fix producer, fix consumer, discard as obsolete, or replay as-is.
3. For a fix, deploy it and replay a small filtered sample first.
4. For obsolete work, record why it is safe to discard and who approved it.
5. For a permanent data problem, repair the data before replay.

Replay gate:

- [ ] Explicit authorization from the owning team.
- [ ] Named environment and a filter by job type, time range and key prefix.
- [ ] Dry-run count that matches the expected selection.
- [ ] Idempotency guarantee: the same dedupe key and effect record as the original.
- [ ] Bounded rate so replay does not become a load event.
- [ ] Audit record of who replayed what, when and with which result.
- [ ] Rollback or stop switch if the sample shows unexpected effects.

Never replay production payloads into a test environment, and never replay "all" dead letters without a filter and a count.

## Drill matrix

| Drill | Inject | Pass condition |
|---|---|---|
| Duplicate delivery | Same job twice, before and after completion | One effect, one suppression record |
| Lease expiry | Pause a worker past lease | No double commit, or fenced rejection |
| Permanent failure | Invalid payload or 422 | Terminal failure without exhausting attempts |
| Deploy drain | `SIGTERM` mid-job | No loss; no undocumented duplicate |
| Forced kill | `SIGKILL` mid-job | Redelivery after expiry; effect not doubled |
| Schedule overlap | Slow run meets next trigger | Documented policy holds |
| Poison isolation | Exhaust attempts on one job | Job leaves active path, remains inspectable |
| Replay | One filtered dead letter, dry run first | Same idempotent outcome and audit entry |
| Clock/DST | Run across a DST transition | Schedule follows the stated policy |

Record the environment, versions, command, observed result and residual risk. A drill that was not run is `unverified`.

## Sources

- Amazon SQS, *Visibility timeout* (checked 2026-12-07): https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html
- RabbitMQ, *Reliability guide* (checked 2026-12-07; verify the installed major): https://www.rabbitmq.com/docs/reliability
- PostgreSQL documentation, *SELECT — The Locking Clause* (checked 2026-12-07): https://www.postgresql.org/docs/current/sql-select.html
- Google SRE, *Site Reliability Engineering*, "Handling Overload" (2016; checked 2026-12-07): https://sre.google/sre-book/handling-overload/
- AWS Builders' Library, *Making retries safe with idempotent APIs* (checked 2026-12-07): https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- OpenTelemetry, *Semantic conventions for messaging* (checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/messaging/
