# Stalled jobs and locks

## When to load this reference

Load when a job emits `stalled`, fails with a missing-lock error, runs twice after a long task, or a lock duration change is proposed. Load it when a worker is CPU-bound or when Redis connectivity is unstable.

## Mechanism

While a job is active, the worker holds a lock and periodically renews it. If renewal does not happen, another worker can recover the job:

1. The job is moved from active back to waiting, or
2. after `maxStalledCount`, it fails permanently with "job stalled more than allowable limit".

There is no persistent `stalled` state. `stalled` is an event. The documentation states a default `maxStalledCount` of 1, a default lock expiration of 30 seconds and a default stalled check interval of 30 seconds; confirm all three in the installed version and project settings.

## Causes

| Cause | Signal | Fix |
|---|---|---|
| Synchronous CPU work blocks the event loop | Stalled events cluster on one job type | Sandbox the processor, chunk work, reduce concurrency |
| Redis unreachable or slow | Missing lock, reconnect logs, latency alert | Fix connectivity, bound retries, check eviction and load |
| Job forcibly removed or queue obliterated | Missing lock on completion | Stop destructive operations on live queues |
| Shutdown kills the process | Job recovered after deploy | Drain workers; align grace period with duration |
| Lock shorter than real job time | Stall on the p99 job | Measure, shorten the job, or raise the lock with evidence |
| Event loop starved by another library | Stalls across unrelated jobs in the process | Isolate workloads into separate workers |

## Diagnosing

1. Record the job type, duration, attempts and whether the same job produced duplicate effects.
2. Check the installed lock, stalled interval and max stall values, including any runtime overrides.
3. Compare the documented lock duration with measured p99 and max duration.
4. Look for synchronous loops, large JSON parsing, crypto, image work or blocking native calls.
5. Check Redis latency, evictions, memory pressure and reconnect events.
6. Check whether a deploy, forced kill or job removal coincided with the stall.
7. Decide whether the old execution could still be running. If yes, treat the effect as concurrent.

## Sizing the lock

Use measured duration, not intuition:

- p99 duration well below the lock: keep the lock, watch for outliers.
- p99 near the lock: shorten or checkpoint the job, or raise the lock slightly above the observed max.
- Unbounded duration: split into steps, use a flow, or use a long-running worker that is not blocking the event loop.
- CPU-bound: move to a sandboxed processor so lock renewal is not starved.

Raising `lockDuration` increases the time before a crashed worker's job is recovered. That trades faster recovery for fewer false stalls. Record the trade-off and the evidence.

## Stalls and correctness

A stall does not mean the processor stopped. The old execution may still be in an HTTP call, a database write or a filesystem operation. Two executions can overlap.

- Make the write idempotent or fence it with a token.
- Do not assume the first execution was rolled back.
- If the external provider supports idempotency keys, pass one that is stable across attempts.
- For long external operations, record a checkpoint the next attempt can read.

## Sandboxing

A sandboxed processor runs outside the queue-bookkeeping event loop, so CPU work is less likely to block lock renewal. It is not a security boundary and it does not make an unbounded job safe.

- Each sandbox has memory and startup cost; keep concurrency sane.
- Sandbox logs and errors must still reach the worker's error handling.
- A crashed sandbox is a failed job, not a silently lost one.

## Verification drill

1. Add a job that blocks the event loop beyond the lock duration.
2. Observe the `stalled` event and the job's state transition.
3. Confirm whether it was retried and whether any duplicate side effect occurred.
4. Repeat with a sandboxed processor or chunked job and confirm the stall disappears.
5. Add a job longer than the deployment grace period, kill the process and confirm recovery.
6. Record the timings and the observed duplicate risk.

Do not claim stall handling works because the configuration looks correct. Run the drill in a disposable environment.

## Checklist

- [ ] Lock, stalled interval and max stall values are known, not assumed.
- [ ] p99 and max duration are measured.
- [ ] CPU-bound work is sandboxed or chunked.
- [ ] Duplicate execution is safe while a stall is investigated.
- [ ] Deploy grace period exceeds the intended drain time.
- [ ] Stalled events are collected and alerted.
- [ ] A forced-stall drill has recorded results.

## Sources

- BullMQ documentation, "Stalled jobs" — https://docs.bullmq.io/guide/workers/stalled-jobs — accessed 2026-12-08.
- BullMQ documentation, "Troubleshooting" (missing lock, lock expiry) — https://docs.bullmq.io/guide/troubleshooting — accessed 2026-12-08.
- BullMQ documentation, "Sandboxed processors" — https://docs.bullmq.io/guide/workers/sandboxed-processors — accessed 2026-12-08.
- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
