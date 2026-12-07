# Pooling and limits

## When to load this reference

Load this before changing a connection pool, in-flight cap, queue bound or timeout. Unbounded concurrency converts a slow dependency into an outage.

## 1. Size against the downstream, not the traffic

The useful question is not "how many connections can the service open?" but "how much concurrent work can the dependency serve without collapsing?"

For a database, the hard ceiling is the server's usable connection count:

```
usable ≈ max_connections − superuser_reserved − admin/monitoring − other clients
per_replica_pool ≤ floor(usable / replicas)
```

If a transaction pooler sits in front, size the application pool to the pooler and the pooler to the database; both layers need a bound. PostgreSQL's `max_connections` and each connection's memory cost are engine facts — read the installed version's documentation rather than assuming a default.

HikariCP's widely cited heuristic is `connections = ((core_count × 2) + effective_spindle_count)`, with SSDs usually making the spindle term 1. Treat it as a starting hypothesis for an OLTP workload, not a universal rule: verify with pool wait, database CPU and latency under load.

## 2. What each pool costs

| Resource | Failure when oversubscribed | Evidence |
|---|---|---|
| Database connections | Server refuses or thrashes; memory per backend grows | Connection count, refusal errors, DB CPU and memory |
| HTTP client sockets | Ephemeral port exhaustion, TLS handshakes, queueing | Socket states, connect time, pool wait |
| Redis connections | Server connection limit, memory, head-of-line blocking | Client count, latency, timeout rate |
| Worker threads | Context switching, memory, GC pressure | Run queue, event-loop delay, context switches |
| Queue slots | Unbounded memory, stale work, long drain times | Depth, age, enqueue/dequeue rate |

Connection establishment is expensive: TCP, TLS and authentication happen on the request path unless the pool reuses sockets. A per-request client is a latency and port-exhaustion bug, not a tuning choice.

## 3. Pool sizing procedure

1. Measure the downstream's stable capacity: at what concurrency does its own p99 or error rate depart from the linear region?
2. Divide that capacity across replicas, leaving headroom for failover and rolling deploys.
3. Set a maximum pool size and a checkout timeout shorter than the caller's deadline.
4. Set idle and maximum lifetime below the infrastructure's idle-close and failover timeouts so stale connections are recycled.
5. Instrument active, idle, waiting and checkout-time metrics.
6. Re-measure under the target workload; if wait is still high, shorten hold time before growing the pool.

A checkout timeout turns an unbounded wait into a fast, observable failure. Pair it with a bounded retry or a clear error; otherwise the caller retries and amplifies load.

## 4. Transaction versus session pooling

| Mode | Reuses a server connection | Compatible with | Caveat |
|---|---|---|---|
| Session | For the client's whole session | Session state, prepared statements, advisory locks, temp tables | Pool efficiency is low for many short clients |
| Transaction | For one transaction | Most stateless request workloads | Session-scoped state can leak or break |
| Statement | For one statement | Simple autocommit reads | Multi-statement transactions are not colocated |

Before choosing, list session-scoped features in use: prepared statements, `SET`, temporary tables, advisory locks, `LISTEN`, cursors. A transaction pooler changes their semantics; test the real paths rather than assuming compatibility.

## 5. Bound concurrency explicitly

| Control | Bounds | Rejection behaviour |
|---|---|---|
| In-flight request cap | Total concurrent handlers | Queue briefly, then reject with 429/503 and `Retry-After` |
| Bulkhead per dependency | Concurrency to one downstream | Fail fast for that dependency; keep other paths alive |
| Semaphore queue | Waiting work | Bounded queue length plus a wait timeout |
| Worker pool | CPU or blocking work | Queue with age limit; shed oldest or reject |
| Queue max length | Memory and backlog | Reject producers or apply backpressure upstream |
| Per-tenant quota | Noisy-neighbour impact | 429 for that tenant, not global collapse |

The queue is the dangerous part. An unbounded queue hides saturation, increases latency without bound and delays failure until memory runs out. Bound the queue, bound the wait, and decide what happens on rejection before the incident.

## 6. Timeout and retry budgets

Set deadlines top-down and propagate them:

```
client deadline > gateway timeout > service handler deadline
                > dependency timeout + retry allowance
```

- A downstream timeout longer than the caller's deadline wastes work that will be discarded.
- Retries belong inside the remaining budget, not on top of it.
- Retry only idempotent operations or operations protected by an idempotency key; use exponential backoff with jitter and a retry budget (for example a cap on retries as a share of total requests).
- A circuit breaker stops calls to a failing dependency for a cool-down period; it complements, not replaces, a timeout.
- On overload, shed low-priority or expensive work first. Google SRE's client-side throttling and criticality ideas are the reference model.

## 7. Load shedding and graceful degradation

| Situation | Prefer | Avoid |
|---|---|---|
| Queue full | Reject new work quickly with 429/503 | Accept and time out later |
| Dependency failing | Circuit open, cached or degraded response | Unlimited retries |
| CPU saturated | Shed expensive endpoints, reduce batch size | Raise concurrency |
| Memory pressure | Bound caches and queues, reject large payloads | Grow heap without bound |
| Shutdown | Stop accepting, drain to deadline, then exit | Kill in-flight requests silently |

Every shed path needs a metric and a user-visible contract. A silent drop is a correctness bug.

## 8. Before/after checklist

- [ ] Downstream connection limit and current usage recorded.
- [ ] Pool size × replicas within the usable limit, with failover headroom.
- [ ] Checkout, idle and lifetime timeouts set and shorter than caller deadlines.
- [ ] In-flight cap, queue bound and rejection response defined.
- [ ] Bulkhead or quota for the expensive dependency.
- [ ] Pool wait, queue depth, rejection rate and saturation exported.
- [ ] Retry policy idempotent-safe, jittered and budgeted.
- [ ] Load test repeats the same workload, and the next bottleneck is checked.
- [ ] Rollback values recorded.

## Sources

- HikariCP, *About Pool Sizing* (checked 2026-12-07): https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing
- PostgreSQL 19, *Connections and Authentication* (version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/runtime-config-connection.html
- PgBouncer, *Configuration* (pool modes and limits; checked 2026-12-07): https://www.pgbouncer.org/config.html
- Google SRE, *Site Reliability Engineering*, ch. 21 "Handling Overload" (accessed 2026-12-07): https://sre.google/sre-book/handling-overload/
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* (checked 2026-12-07): https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
- Microsoft Azure Architecture Center, *Circuit Breaker pattern* (checked 2026-12-07): https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker
