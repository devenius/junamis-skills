# Shutdown, deployment and rollback

## When to load this reference

Load when deploying or terminating BullMQ workers: drain design, signal handling, Kubernetes grace periods, rolling updates, schedule ownership, version compatibility or rollback. Load it before shortening a termination grace period.

## Shutdown sequence

```ts
let closing = false;

process.on('SIGTERM', async () => {
  if (closing) return;
  closing = true;
  readiness.set(false);
  await worker.close();
  await queueEvents.close();
  await queue.close();
  await connection.quit();
  process.exit(0);
});
```

1. Readiness false: stop routing new work or traffic.
2. Stop fetching: `worker.close()` begins shutdown.
3. Wait for active jobs: in the JS SDK, `close()` waits without a built-in timeout.
4. Close events, producers and Redis clients.
5. Exit, or force-exit after a documented deadline.

Installing a signal handler changes Node's default termination behavior. The handler must exit; a process that ignores `SIGTERM` is killed later and loses the graceful path.

## Platform deadlines

| Platform | Deadline | Requirement |
|---|---|---|
| Kubernetes | `terminationGracePeriodSeconds` | Greater than the drain budget; `preStop` if endpoint removal races the signal |
| systemd | `TimeoutStopSec` | Greater than the drain budget |
| ECS or Nomad | Task stop timeout | Greater than the drain budget |
| Bare process | Your forced-exit timer | Explicit and logged |
| Serverless | Function timeout | Jobs shorter than the platform limit |

If the longest job exceeds the deadline, either shorten the job or accept stalled recovery. Do not claim graceful shutdown for a job that cannot finish in time.

## Rolling deployment

| Step | Check |
|---|---|
| Build | Image digest and BullMQ version recorded |
| Compatibility | New worker accepts old and new payload versions |
| Schedule ownership | One creator; no per-replica scheduler creation |
| Canary | One new worker processes a sample without errors |
| Rollout | Old and new coexist; queue age stays bounded |
| Drain | Old replicas stop fetching before termination |
| Verification | Completion rate, failure rate and stalled events normal |
| Rollback | Previous image available and compatible with the current payloads |

Deploy producers and workers independently. If a payload change is required, deploy consumers first, then producers. Keep the old field readable until no old producer remains.

## Version upgrades

- Migrate v5 legacy repeatable jobs to Job Schedulers while still on v5; v6 errors on legacy metadata.
- Replace `debounce` with deduplication before v6.
- Confirm every producer and worker version; a mixed fleet during the migration window is the risky state.
- Check shutdown and telemetry changes in the target major; v6 makes `queue.resume()` asynchronous and changes flow ids.
- Run the upgrade in a disposable environment with the real Redis data shape.

## Schedules during deploy

Recurring jobs are the most common deploy duplication.

- Create schedulers in a migration or a leader-owned startup path.
- `upsertJobScheduler` with a stable id is idempotent; do not generate an id from the pod name.
- Audit with `getJobSchedulers()` after rollout.
- Removing a schedule is a data change; confirm the owner and the last intended run.

## Rollback

- Roll back the worker image, not the queue keys.
- A rollback must still read payloads written by the newer version.
- If the new version changed the schema or removed a field, a rollback may not be safe; state that before deploying.
- Do not delete jobs or schedules as part of a rollback unless the change itself created them.
- Record the artifact identity for both directions.

## Failure during deploy

| Symptom | Likely cause | Action |
|---|---|---|
| Jobs stall after rollout | Process killed before drain | Fix grace period and shutdown handler |
| Duplicate recurring runs | Scheduler created per replica | Remove duplicates, centralize creation |
| New worker rejects payloads | Producer deployed first | Roll back producer or deploy dual-read consumer |
| Queue age grows, workers idle | Wrong prefix or queue name | Check config and connection |
| Connection errors spike | Too many replicas or blocking clients | Reduce concurrency or connection count |
| Failed jobs spike | New code defect | Roll back the worker image; keep the failed evidence |

## Checklist

- [ ] Readiness flips before shutdown.
- [ ] `worker.close()` is awaited.
- [ ] Grace period exceeds the drain budget.
- [ ] Payload compatibility spans the rollout.
- [ ] Schedules are created once.
- [ ] Canary and rollback artifact exist.
- [ ] v5 data and APIs are migrated before v6.
- [ ] Shutdown and rollback were tested or marked unverified.

## Sources

- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
- BullMQ documentation, "Pausing queues" — https://docs.bullmq.io/guide/workers/pausing-queues — accessed 2026-12-08.
- BullMQ documentation, "Job Schedulers" — https://docs.bullmq.io/guide/job-schedulers/ — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
- Node.js documentation, "Process — Signal events" — https://nodejs.org/api/process.html#signal-events — accessed 2026-12-08.
- Kubernetes documentation, "Pod lifecycle — Pod termination" — https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/#pod-termination — accessed 2026-12-08.
