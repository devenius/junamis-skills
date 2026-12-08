# Connections and topology

## When to load this reference

Load when choosing a Redis deployment for BullMQ, sizing connections, debugging a worker that hangs or reconnects, or planning failover. Load it before sharing one Redis instance between queues, cache and sessions.

## Connection roles

| Role | Blocking commands | Desired failure stance |
|---|---|---|
| `Queue` producer | No | Fail fast; return an error to the caller |
| `FlowProducer` | No | Fail fast |
| `Worker` | Yes; duplicates the client | Wait, reconnect, survive a blip |
| `QueueEvents` | Yes | Reconnect; do not treat the stream as a durable audit log |
| Dashboard or admin tool | Sometimes | Separate credential and network path |

Every class consumes at least one connection. Worker and events need a client that supports `duplicate()`. Each sandboxed processor changes the process and connection count.

## Producer settings

- With ioredis, `enableOfflineQueue: false` makes `add` throw while disconnected instead of holding the HTTP request until Redis returns.
- The documented limitation is that Redis must be reachable when the queue is instantiated, so construct producers during startup and handle construction failure.
- Use a short connect and command timeout appropriate to the request path.
- Do not create a new `Queue` per request; share the producer module.

## Worker settings

- With ioredis, `maxRetriesPerRequest: null` is required. A finite retry limit can raise errors on blocking commands and break the worker.
- The default reconnect strategy in internally created ioredis clients is documented as exponential between about 1 and 20 seconds. Confirm the adapter's behavior if you supply your own client.
- Log `error` events. A worker that silently reconnects forever can look alive while processing nothing.
- Bound concurrency so a reconnect storm does not multiply connections per process.

## Topology matrix

| Topology | Use when | Failure behavior | BullMQ note |
|---|---|---|---|
| Standalone | Development, loss-tolerant work | Restart is an outage | Enable persistence for anything that matters |
| Primary + replicas | Read scaling or manual failover | Manual promotion; async loss | Replicas do not make writes durable |
| Sentinel | HA without sharding | Quorum detects, majority elects | Client must discover the master by name |
| Cluster | Dataset or throughput beyond one node | Slot-based, async replication | Hash-tag the prefix or queue name |
| Managed service | Provider operates HA and backups | Provider-specific | Verify supported commands and failover behavior |

Sentinel needs at least three independent Sentinels on separate failure domains. Quorum detects failure; a majority authorizes failover. Cluster has 16,384 slots, and multi-key operations must share a slot.

## BullMQ on Cluster

BullMQ operations span several keys. Use a hash tag so the queue's keys share a slot:

```ts
const queue = new Queue('billing', { prefix: '{billing}', connection });
```

- Different queues should use different hash tags so they distribute across slots.
- A single very hot queue remains on one slot; sharding does not make one queue scale horizontally without splitting the queue itself.
- Verify `CROSSSLOT` errors do not appear under load.
- Managed Cluster services may restrict hash tags, scripts or `CONFIG`; check the provider.

## Failover

Redis replication is asynchronous. A promotion can lose writes acknowledged by the old primary. `WAIT` and `WAITAOF` narrow the window but do not create consensus.

- State the loss window for the queue in seconds or jobs.
- Test promotion under load and record lost jobs and client reconnect time.
- Keep workers idempotent; a failover can replay or lose work.
- Alert on failover events and review each one.

## Connection sizing

Estimate per process:

```text
connections ≈ 1 normal + 1 blocking per worker
            + sandbox count if each opens its own client
            + event listeners
            + producers
```

Then multiply by replicas and leave headroom below Redis `maxclients`. A connection pool shared across a worker and a request path is a defect waiting for a deploy.

## Checklist

- [ ] Producers fail fast and are constructed once.
- [ ] Workers use blocking-safe retry settings.
- [ ] QueueEvents has its own lifecycle.
- [ ] Topology matches the availability requirement.
- [ ] Cluster prefixes are hash-tagged.
- [ ] Failover loss window is stated and tested.
- [ ] Connection count is estimated against `maxclients`.
- [ ] Error and reconnect events are logged.

## Sources

- BullMQ documentation, "Connections" — https://docs.bullmq.io/guide/connections — accessed 2026-12-08.
- BullMQ documentation, "Going to production" — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- BullMQ documentation, "Redis Cluster" pattern — https://docs.bullmq.io/patterns/redis-cluster — accessed 2026-12-08.
- BullMQ documentation, "Failing fast when Redis is down" — https://docs.bullmq.io/patterns/failing-fast-when-redis-is-down — accessed 2026-12-08.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-08.
- Redis documentation, "High availability with Redis Sentinel" — https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ — accessed 2026-12-08.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-08.
