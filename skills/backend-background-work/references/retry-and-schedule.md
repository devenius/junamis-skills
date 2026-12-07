# Retry policy, leases and scheduling

## When to load this reference

Load when you are choosing attempt limits, backoff and jitter, sizing a lease or heartbeat, defining a cron or interval schedule, picking an overlap rule, or implementing cooperative cancellation and worker shutdown.

## Classify before retrying

Retry only when a later attempt can plausibly succeed. Classification belongs in the job code, not only in the broker.

| Observed failure | Class | Retry? | Notes |
|---|---|---|---|
| Connection reset, DNS failure, TCP timeout | Transient | Yes | Bound by elapsed budget; add jitter |
| HTTP 408, 425, 429 | Transient | Yes | Honor `Retry-After` when present; 429 may need a longer delay |
| HTTP 500, 502, 503, 504 | Usually transient | Yes, bounded | A 500 can hide a permanent bug; classify after the attempt cap |
| Authentication or authorization failure | Permanent | No | Retrying worsens lockouts and latency; alert the owner |
| HTTP 400, 404, 409, 422 | Permanent for this payload | No | A 409 may be success-equivalent for an idempotent create; decide explicitly |
| Schema or deserialization failure | Permanent | No | Move to dead letter; fix producer or version |
| Database deadlock or lock timeout | Transient | Yes | Retry the transaction, not a partially applied write |
| Ambiguous write (timeout after sending) | Conditional | Only if idempotent | Use a key or query the outcome first |
| Out of memory or process killed | Infrastructure | Re-deliver | The job is safe only if its effects are idempotent |
| Unknown exception | Unknown | Park | Do not burn the whole attempt budget automatically |

## Attempt and elapsed budgets

Two independent limits prevent a poison job from living forever:

- **Attempt limit** counts executions. Typical small jobs use 3–5 attempts; choose from the cost of a duplicate and the chance of recovery, not from a default.
- **Elapsed budget** bounds wall-clock time from first enqueue. It is the real safety net when attempts are long or the queue is stalled.
- **Per-attempt timeout** must be shorter than the lease and shorter than the remaining elapsed budget.
- **Maximum age** decides whether a job is still useful. A receipt for a cancelled order should expire rather than retry tomorrow.

Worksheet:

| Input | Example | Rule |
|---|---|---|
| Expected duration p50 / p99 | 2 s / 20 s | Measure; do not guess |
| Per-attempt timeout | 60 s | Greater than p99, below the caller or lease limit |
| Attempt limit | 4 | Covers plausible transient recovery |
| Base backoff | 5 s | Long enough for a dependency to recover |
| Backoff cap | 10 min | Prevents unbounded sleep for interactive freshness |
| Elapsed budget | 1 h | Derived from business freshness requirement |
| Lease | 90 s | Per-attempt timeout plus heartbeat margin |
| Heartbeat | 30 s | At most one third of the lease |

Illustrative values only; replace them with measured durations and a stated requirement.

## Backoff with jitter

Exponential backoff alone synchronizes retries after a shared outage. Add jitter:

```text
delay = min(cap, base * 2^(attempt - 1))
full jitter:    sleep = random(0, delay)
equal jitter:   sleep = delay/2 + random(0, delay/2)
decorrelated:   sleep = random(base, previous_sleep * 3)
```

- **Full jitter** spreads load best; use it when many jobs retry the same dependency.
- **Equal jitter** keeps a predictable minimum delay; use it when early retries matter.
- Persist `available_at` rather than sleeping inside a worker.
- Cap the delay and the total elapsed time. A cap without jitter still produces spikes; jitter without a cap produces very late work.

## Leases, visibility and heartbeats

A lease is a claim with an expiry. Visibility timeout in a broker is the same idea under another name.

| Design | Behavior | Main risk |
|---|---|---|
| No lease, acknowledge after work | Broker redelivers only on connection loss | A hung worker blocks the partition |
| Fixed visibility timeout | Job returns to the queue after expiry | Duplicate execution if work exceeds the timeout |
| Lease plus heartbeat | Worker extends the claim while alive | Heartbeat failure can still cause duplicates |
| Lease plus fencing token | Every write checks the current claim token | Requires the datastore to enforce the token |

Sizing rules:

1. Measure p99 duration per job type, not across all jobs.
2. Set the initial lease above p99 and the per-attempt timeout.
3. Heartbeat at no more than one third of the lease so two misses still leave margin.
4. Stop heartbeating before acknowledging; heartbeat after completion can resurrect a finished job.
5. On lease loss, stop side effects if possible. If not, rely on the idempotency key and fencing.
6. Short leases detect stalls quickly but increase duplicate risk. Prefer a longer lease plus heartbeat over an aggressive expiry.

For a database queue, claim with a single statement that selects eligible rows and updates state, for example a `FOR UPDATE SKIP LOCKED` subquery. Confirm the exact syntax and isolation behavior for the installed database version. Do not read-then-update in two statements; two workers will claim the same row.

## Scheduling semantics

| Choice | Define explicitly |
|---|---|
| Cron expression | Which fields, which library, and whether seconds are supported |
| Time zone | UTC or an IANA zone; never the host's local zone implicitly |
| DST transition | Skip, repeat, or shift the run; test both directions |
| Interval | Fixed delay from completion or fixed rate from start; they diverge under load |
| Missed runs | Catch up all, catch up one, or skip; cap the catch-up |
| Delayed job | Delay from enqueue or absolute time; behavior after downtime |
| Single-run guarantee | Advisory lock, leader election or a unique schedule row |

A 5-minute job taking 7 minutes overlaps unless you choose otherwise.

## Overlap policy

| Policy | Implement as | Choose when |
|---|---|---|
| Skip | Atomic "running" flag with expiry; exit if held | A missed run is acceptable and the next run covers the period |
| Queue one | Enqueue the next run only after the current finishes | Every period matters and backlog is bounded |
| Replace | Cancel the previous run, then start | Only current state matters and partial effects are safe |
| Parallel by key | Shard on tenant or entity; lock per key | Runs are independent and downstream limits allow it |

Whichever policy you choose, make the job idempotent for its period. Two runs processing the same invoice must not double-count even if the lock fails.

Single-run lock rules:

- Use an advisory lock or a row with an expiry, not an in-memory boolean. In-memory flags fail across replicas.
- Release the lock in a `finally` path, and let it expire if the process dies.
- Record the lock owner and acquisition time for diagnosis.

## Cancellation and shutdown

Cancellation is cooperative unless the runtime can kill the work safely. Design both a token and a hard deadline.

Shutdown sequence for a worker:

1. Stop readiness so the orchestrator stops routing new work. For a queue worker, stop claiming new jobs first.
2. Receive `SIGTERM` (or the platform equivalent) and begin a grace timer shorter than the platform's termination grace period.
3. Signal the in-flight job's cancellation token. Check it between units of work, before external calls and before committing.
4. Finish the current unit if it is safe and quick; otherwise release the lease so the job is redelivered.
5. Flush logs and traces, close connections, then exit zero.
6. On forced kill, rely on lease expiry and idempotent writes; verify that path rather than assuming it.

Rules:

- A cancelled job must not write after cancellation unless the write is the idempotent completion of an already-started effect.
- The grace period must exceed the longest job you intend to finish, not the average. Long jobs should checkpoint or be split.
- Test shutdown during the slowest phase, not only while idle.

## Sources

- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* (checked 2026-12-07): https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
- AWS Builders' Library, *Making retries safe with idempotent APIs* (checked 2026-12-07): https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- PostgreSQL documentation, *SELECT — The Locking Clause* (checked 2026-12-07): https://www.postgresql.org/docs/current/sql-select.html
- Amazon SQS, *Visibility timeout* (checked 2026-12-07): https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html
- Kubernetes documentation, *Pod Lifecycle — Container termination* (checked 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- systemd documentation, *systemd.timer* (checked 2026-12-07; confirm the installed systemd version): https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html
