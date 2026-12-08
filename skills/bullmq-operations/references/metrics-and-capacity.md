# Metrics and capacity

## When to load this reference

Load when choosing BullMQ queue metrics, setting alert thresholds, investigating a backlog that dashboards call healthy, or sizing workers and Redis for a target job rate.

## Signals that matter

| Signal | Source | Question it answers |
|---|---|---|
| Waiting count | `getJobCounts('wait')` | Is work accumulating? |
| Oldest waiting age | Job timestamp or sampled job | Is the queue stale even if depth is low? |
| Active count | `getJobCounts('active')` | Are workers saturated or stuck? |
| Delayed count and overdue delayed | `getDelayedCount()` | Is promotion keeping up? |
| Failed count and age | Counts plus failed job timestamps | Is failure being triaged? |
| Completed rate | Worker metrics or own counters | What throughput is achieved? |
| Stalled events | Worker/QueueEvents listener | Is lock renewal failing? |
| Retry distribution | Attempt counts on failed jobs | Is a dependency flapping? |
| Worker liveness | Heartbeat or process metric | Is a connected worker actually fetching? |
| Redis health | `INFO` memory, CPU, latency, evictions | Is the datastore the bottleneck? |

Depth alone is ambiguous: a queue with one old job may be worse than a queue with a thousand fast jobs. Alert on age and failure rate first, then depth trend.

## BullMQ metrics

- Workers can store per-minute completed and failed counters with `metrics: { maxDataPoints }`; `queue.getMetrics('completed' | 'failed', start, end)` reads them.
- The same metrics setting must be used on all workers for consistent data.
- `queue.exportPrometheusMetrics()` exposes queue counts in the documented format; confirm the method and metric names in the installed version.
- A dashboard is not an alert. It is an investigation surface.
- Metrics stored in Redis consume memory; bound the data points.

## Alert design

| Alert | Condition | Why |
|---|---|---|
| Backlog age | Oldest waiting job exceeds the freshness SLO | Detects a stalled consumer before depth explodes |
| Terminal failures | Failed rate or failed age exceeds the triage SLA | Prevents a silent dead-letter pile |
| Stalled rate | Stalled events above baseline | Detects lock loss and CPU blocking |
| Worker absence | No completed jobs from a replica while queue is non-empty | Detects a connected but idle worker |
| Redis memory | Headroom below the fork/buffer budget | Prevents eviction or OOM |
| Evictions | Any increase for queue data | Immediate data-loss risk |
| Redis latency | p99 command latency above budget | Queue-wide slowdown |
| Persistence error | AOF/RDB status error | Durability is broken |
| Failover | Unexpected promotion | Review lost writes and client recovery |

Derive thresholds from the SLO and baseline, not from a blog. A threshold that fires on normal traffic trains operators to ignore it.

## Capacity model

```text
jobs_per_second = workers × concurrency ÷ mean_job_duration_seconds
```

Then apply the real caps:

- `limiter` or global concurrency;
- downstream connection pools and quotas;
- CPU or memory per job;
- Redis commands per job and p99 latency;
- network bytes for payloads and results.

| Input | Measurement |
|---|---|
| Job duration | Histogram from the processor, p50/p95/p99 |
| Job rate | Enqueue and completion counters |
| Payload size | Producer-side metric or sample |
| Redis ops per job | Client command counters or sampled trace |
| Redis headroom | `used_memory` versus `maxmemory`, plus COW |
| Worker headroom | CPU, event-loop lag, memory per active job |

A worker that is CPU-saturated cannot renew locks reliably. A Redis at high CPU adds latency to every state transition and lock renewal.

## Load testing

1. Use a disposable Redis and a production-like payload.
2. Drive the target job rate with a realistic duration distribution, not a fixed sleep.
3. Measure completion rate, p99 latency, oldest age, Redis CPU and memory.
4. Increase workers until the bottleneck moves, then record where it moved.
5. Include a failure run: pause Redis, add a slow dependency, or force retries.
6. Record the maximum sustainable rate and the headroom at the target.

Do not present a benchmark number from another project as this queue's capacity.

## Anti-patterns

- Alerting on pod CPU while the queue age grows.
- Counting completed jobs without distinguishing retries from originals.
- Using a single queue for interactive and bulk work with no priority or separation.
- Raising concurrency to fix Redis latency.
- Keeping every completed job forever to "be safe".
- Assuming metrics survive a Redis flush; they are stored there too.

## Checklist

- [ ] Counts by state, oldest age, failure age and stalled rate are collected.
- [ ] Each page has an owner, a symptom and a runbook.
- [ ] Redis memory, evictions, latency and persistence are monitored.
- [ ] Capacity is derived from measured duration and rate.
- [ ] Load testing included a failure run.
- [ ] Retries are distinguishable from originals in dashboards.
- [ ] Metric retention and memory cost are bounded.

## Sources

- BullMQ documentation, "Metrics" — https://docs.bullmq.io/guide/metrics/ — accessed 2026-12-08.
- BullMQ documentation, "Prometheus" — https://docs.bullmq.io/guide/metrics/prometheus — accessed 2026-12-08.
- BullMQ documentation, "Getters" (`getJobCounts`, `getDelayedCount`) — https://docs.bullmq.io/guide/jobs/getters — accessed 2026-12-08.
- Redis documentation, "INFO" — https://redis.io/docs/latest/commands/info/ — accessed 2026-12-08.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-08.
