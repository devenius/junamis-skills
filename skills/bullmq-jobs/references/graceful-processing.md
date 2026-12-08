# Graceful processing and shutdown

## When to load this reference

Load when wiring a worker into an HTTP service, deployment or container: signal handling, readiness, `worker.close()`, pause, drain, deploy compatibility and forced termination. Load it before changing a termination grace period.

## What graceful means

A graceful shutdown stops fetching new jobs, lets active processors finish within a deadline, and closes connections in order. It reduces stalled jobs; it does not make shutdown transactional. If the deadline passes, the process is killed and the job is recovered by the stalled mechanism.

## Sequence

```ts
let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  readiness.set(false);
  await worker.close();
  await queueEvents.close();
  await queue.close();
  await connection.quit();
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
```

1. Mark the process not ready so no new traffic or work is routed to it.
2. Call `worker.close()` and await it.
3. Close `QueueEvents`, producers and the Redis client.
4. Exit after close resolves, or after a separate forced deadline.

Node documents `SIGTERM` and `SIGINT` as signal events; installing a listener changes the default termination behavior, so the handler must eventually exit. Do not leave the process alive with a closed worker and an open server.

## Timeout reality

In the JavaScript SDK, `worker.close()` waits for active jobs and has no built-in timeout. The container or orchestrator grace period is the real deadline. Other SDKs differ: some accept a timeout, some cancel active job contexts, some return immediately. Read the installed port's shutdown section.

| Platform concern | Action |
|---|---|
| Kubernetes | Set `terminationGracePeriodSeconds` above the longest job you intend to finish; use a `preStop` delay if endpoint removal races the signal |
| systemd | Set `TimeoutStopSec` above the drain budget |
| Bare process | Install signal handlers and a forced-exit timer |
| Serverless | The platform timeout is the deadline; keep jobs shorter than it |

Do not set a grace period shorter than the p99 job duration and then call the shutdown graceful. Either shorten the job or accept stalled recovery.

## Pause versus close

| Operation | Effect | Use |
|---|---|---|
| `queue.pause()` | No worker picks up new jobs; active jobs continue | Maintenance or backpressure without terminating workers |
| `worker.pause()` | This worker stops fetching; active jobs continue by default | Local quiesce |
| `worker.close()` | Stops the worker, waits for active jobs, closes connections | Deploy or process exit |
| Forced kill | Process dies; lock expires | Last resort |

Pausing is not a substitute for shutdown. A paused worker still holds connections and process resources.

## Deploy compatibility

During a rolling deploy, old and new workers consume the same queue.

- Keep job names stable or run both handlers during the transition.
- Add payload fields optionally; never change the meaning of an existing field in place.
- Deploy consumers that accept both schema versions before producers emit the new one.
- Do not deploy a v6 worker while v5 legacy repeatable metadata still exists.
- Keep old workers alive until the new version is healthy and the queue age is stable.

## Shutdown test

Run with a disposable queue and a job that sleeps longer than a typical request:

1. Start the worker and enqueue one job.
2. Send `SIGTERM` while it is active.
3. Observe: no new job fetched, active job completed, process exited before the deadline.
4. Repeat with a job longer than the deadline and confirm the job is recovered as stalled.
5. Confirm the producer returns a clear error during shutdown rather than hanging.

Record the observed timings and the exact signal sent. A clean log line is not evidence that the job finished.

## Checklist

- [ ] Readiness turns false before the worker closes.
- [ ] `worker.close()` is awaited.
- [ ] Connection close order is defined.
- [ ] A forced-exit deadline exists and is longer than the drain budget.
- [ ] The platform grace period matches the job duration budget.
- [ ] Shutdown was tested with an active job and with a too-long job.
- [ ] Old and new workers are compatible during rollout.

## Sources

- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
- BullMQ documentation, "Pausing queues" — https://docs.bullmq.io/guide/workers/pausing-queues — accessed 2026-12-08.
- BullMQ documentation, "Going to production" — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- Node.js documentation, "Process — Signal events" — https://nodejs.org/api/process.html#signal-events — accessed 2026-12-08.
- Kubernetes documentation, "Pod lifecycle — Pod termination" — https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/#pod-termination — accessed 2026-12-08.
