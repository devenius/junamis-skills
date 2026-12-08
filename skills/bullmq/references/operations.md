# BullMQ operations essentials

## When to load this reference

Load when the queue is being deployed or operated: connection layout, Redis durability and eviction, key prefixing, metrics, shutdown and rolling deployment. Load it before changing a Redis policy or adding a second worker deployment.

## Connection layout

| Client | Blocking? | Reconnect stance |
|---|---|---|
| `Queue`, `FlowProducer` | No | Fail fast; a producer should return an error, not hang a request |
| `Worker` | Yes | Wait indefinitely and reconnect; a worker must survive a Redis blip |
| `QueueEvents` | Yes | Reconnect; do not treat the stream as a durable audit log |

- Every BullMQ class needs at least one Redis connection; blocking classes duplicate the client internally, so the client adapter must support `duplicate()`.
- For workers using ioredis, `maxRetriesPerRequest: null` is the documented requirement. A finite value can raise errors on blocking commands and break the worker.
- For producers, `enableOfflineQueue: false` makes `add` fail fast when Redis is down instead of holding the HTTP request. The documented limitation is that Redis must be reachable when the queue is constructed.
- Use TLS and authentication options from the detected client; do not paste credentials into code or logs.
- Size connections per process: each worker and event listener adds connections, and each sandboxed processor changes the process count.

## Redis durability and memory

| Setting | BullMQ requirement | Consequence |
|---|---|---|
| `maxmemory-policy` | `noeviction` | Any eviction policy can delete jobs or locks |
| Persistence | AOF preferred, RDB at minimum | A restart without persistence loses queued and active work |
| AOF `appendfsync` | `everysec` is the usual balance | Up to about one second of acknowledged writes can be lost |
| Replication | Recommended with tested failover | Asynchronous replication can lose recent writes on promotion |
| Memory headroom | Leave room for AOF/RDB fork and replication buffers | A full instance turns writes into errors |

BullMQ documentation states that it cannot work correctly if Redis evicts keys arbitrarily and recommends AOF. Persistence and eviction are Redis-server decisions; use `redis-operations` for the server drill and record the actual loss window.

## Key prefixing

- `prefix` namespaces all keys for a queue and must match across producers, workers, events and dashboards.
- On Redis Cluster, BullMQ operations span keys. Use a hash tag in the prefix or queue name, for example `{billing}` or `{myprefix}`, so the queue's keys share a slot.
- Give each queue a distinct prefix so queues distribute across slots and do not collide with another application on the same Redis.
- Changing a prefix does not migrate existing keys. It creates an empty queue and orphans the old one.
- Include the environment in the prefix when environments share a Redis instance; never let staging workers consume production jobs.

## Metrics and inspection

| Signal | Source | Why |
|---|---|---|
| Counts by state | `queue.getJobCounts(...)` | Waiting, active, delayed, failed and completed depth |
| Oldest waiting age | Job timestamps or a sampled job | Detects a stalled consumer faster than depth alone |
| Throughput and failures | Worker metrics or your own counters | Capacity and error trends |
| Stalled events | Worker/`QueueEvents` listener | Lock loss and event-loop blocking |
| Retry distribution | Attempt counts on failed jobs | Retry storm and poison-job detection |
| Worker liveness | Process and heartbeat metric | A connected but idle worker is not healthy |

Enable worker metrics with a bounded `maxDataPoints`; the JS SDK aggregates per-minute counters and `queue.exportPrometheusMetrics()` exposes queue counts. Confirm the method exists in the installed version. A queue dashboard is useful for inspection but is not an alerting system.

## Shutdown sequence

1. Stop accepting new work at the edge (readiness false, stop the consumer).
2. On `SIGTERM` or `SIGINT`, call `worker.close()` and await it.
3. In the JS SDK, `close()` waits for active jobs without a built-in timeout. The deployment's grace period is the real deadline.
4. Close `QueueEvents`, producers and Redis clients after the worker.
5. Exit only after close resolves, or after an explicit forced deadline.

If the process is killed first, the job becomes stalled and another worker can recover it. That is a safety net, not a shutdown plan. Align the termination grace period with the longest job you intend to finish; otherwise release the work and let recovery handle it.

## Deployment

- Deploy producers and workers independently; the queue is the interface.
- During a rolling deploy, old and new workers coexist. Keep the job payload compatible across both, or version the job name.
- Do not let two deployments own the same recurring schedule. Create schedulers once in a migration or leader-owned startup step.
- A v6 worker must not meet v5 legacy repeatable metadata; migrate first.
- Roll back by deploying the previous worker image, not by editing queue keys in Redis.
- Record the image digest, BullMQ version, Redis version and prefix with each deployment.

## Checklist

- [ ] Producers fail fast; workers wait and reconnect.
- [ ] Worker connections use the documented retry settings.
- [ ] `maxmemory-policy` is `noeviction` and persistence is verified.
- [ ] Every queue has an explicit, environment-scoped prefix.
- [ ] Cluster prefixes are hash-tagged.
- [ ] Counts, age, failures and stalled events are collected.
- [ ] Shutdown is awaited and the grace period is documented.
- [ ] Rolling deploy compatibility and scheduler ownership are defined.

## Sources

- BullMQ documentation, "Connections" — https://docs.bullmq.io/guide/connections — accessed 2026-12-08.
- BullMQ documentation, "Going to production" — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
- BullMQ documentation, "Redis Cluster" pattern — https://docs.bullmq.io/patterns/redis-cluster — accessed 2026-12-08.
- BullMQ documentation, "Metrics" and "Prometheus" — https://docs.bullmq.io/guide/metrics/ and https://docs.bullmq.io/guide/metrics/prometheus — accessed 2026-12-08.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-08.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-08.
