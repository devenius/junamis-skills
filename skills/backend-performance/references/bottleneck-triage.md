# Bottleneck triage

## When to load this reference

Load this when the symptom is known but the constraint is not: latency climbing without CPU saturation, throughput flat while errors rise, or a pool that times out under load.

## 1. Triage order

1. **Confirm the symptom is real and reproducible.** Same endpoint, workload and environment; field data may describe a different mix.
2. **Split time with a trace.** Attribute each request to handler, pool wait, dependency, serialization, queue wait and network. Do not profile application code until you know the time is there.
3. **Apply USE to each constrained resource.** For CPU, memory, disk, network, connections and worker slots: utilisation, saturation, errors.
4. **Form one mechanism-level hypothesis.** "Pool checkout wait grows because 4 replicas × 20 connections exceed the database's usable limit" is testable; "the ORM is slow" is not.
5. **Run one discriminating probe.** Change or isolate one variable and confirm the mechanism before implementing the fix.

## 2. Symptom to evidence

| Symptom | First evidence to collect | Likely class | Next probe |
|---|---|---|---|
| CPU high, p99 rises with load | CPU per replica, run queue, thread/event-loop delay, profile | CPU saturation or GC | CPU profile; separate GC from application CPU |
| CPU low, p99 climbs past a rate | In-flight requests, pool wait, queue depth, downstream latency | Queueing, pool or dependency | Little's Law check; dependency spans; pool metrics |
| Throughput plateaus, latency climbs | Arrival rate versus completion, queue depth | Saturation or admission limit | Ramp test; find the knee; check worker and pool caps |
| Errors spike at a threshold | Status mix, timeouts, resets, retry counts | Pool exhaustion or overload | Checkout wait, connection count, retry amplification |
| Latency spikes periodically | GC pauses, cron jobs, cache expiry, autoscaling | GC, background work, cache stampede | Correlate timeline; GC log; job schedule |
| Slow only after deploy | Version diff, warm-up, pool re-init | Cold start or configuration drift | Compare same commit; check limits and cache state |
| Slow for one tenant or key | Row counts, payload size, shard location, lock waits | Data skew, lock contention or hot partition | Per-tenant trace; lock and query metrics |
| Memory grows until restart | Heap profile, allocation rate, connection or cache growth | Leak, unbounded cache or queue | Heap snapshot; bound the structure and re-measure |
| Fast locally, slow in production | Build mode, network distance, TLS, proxy hops | Environment or network | Parity checklist; stage breakdown |

## 3. CPU versus wall-clock time

- **CPU time high, wall time similar** — the work is compute-bound: serialization, templating, compression, hashing, encryption or business logic. A CPU profile is appropriate.
- **Wall time high, CPU low** — the request waits: on a pool, a lock, a socket, a queue or a timer. A CPU profile will look empty; use traces, pool metrics and dependency latency.
- **Both high** — either the work is genuinely expensive or threads are contending. Check run-queue length, context switches and lock statistics before adding workers.
- **Event-loop or thread-pool delay high** — the runtime cannot schedule work. Find blocking calls, synchronous I/O and CPU-heavy callbacks before raising concurrency.

Amdahl's Law applies: speeding up a stage that is 20% of wall time caps the total gain at 20%. Fix the largest attributable segment first.

## 4. Pool and connection evidence

| Observation | Interpretation | Action |
|---|---|---|
| Checkout wait rises with load | Pool too small for the offered concurrency, or connections held too long | Measure hold time; shorten transactions; bound in-flight work |
| Active connections at maximum, wait near zero | Pool is saturated but serving | Size to downstream capacity; add replicas only if the database allows |
| Connections churn (open/close per request) | No reuse or aggressive idle timeout | Enable keep-alive; align client and server idle timeouts |
| Database refuses connections | Per-instance pool × replicas exceeds server limit | Reduce pool per replica; use a pooler; reserve admin connections |
| Checkout timeouts with low database CPU | Wait is in the pool or network, not the query | Inspect pool wait and connection establishment |

Do not raise the pool to remove a queue without checking the database's connection limit, memory per connection, and the number of replicas. The queue moves; it does not disappear.

## 5. Lock and transaction evidence

- Long-held transactions keep connections and row locks; they amplify pool wait and block writers.
- Symptoms: lock wait spikes, deadlocks under concurrent writes, throughput collapse on one row or table.
- Probes: transaction duration histogram, lock wait metrics, engine lock views, deadlock logs.
- Fix direction: shorten the transaction, move network calls outside it, choose a deliberate isolation level, retry serialization failures with jitter. Schema and isolation mechanics belong to the database skill.

## 6. Serialization and payload cost

- Large JSON responses cost CPU to serialize, memory to buffer and network to transfer. Check payload bytes and serialization share in the profile.
- Compression trades CPU for bytes; measure both directions and the client's capability.
- N+1 access patterns appear as many short dependency spans per request; batching or a join moves cost but may change semantics.
- Streaming reduces buffering but shifts backpressure to the consumer; a slow client can hold a worker or connection.

## 7. Downstream dependency evidence

- Compare the service's span duration with the client span for the dependency. If client time is much larger, suspect connection establishment, pool wait or retry.
- Check whether timeouts are shorter than the dependency's normal p99: that converts slow responses into errors and retries.
- A dependency at its own saturation limit will not improve when the caller adds concurrency. Bound the caller and protect the dependency.
- Retries multiply load exactly when the dependency is struggling. Require a retry budget and jitter before enabling them.

## 8. Confirmation checklist

Before implementing a fix, answer:

- Which resource is saturated, and what is the evidence path?
- Which requests are affected: all, one endpoint, one tenant, one shard?
- Does the symptom reproduce with a fixed workload and the same build?
- What does the profile or trace say the time is spent on?
- What is the predicted effect, and which metric would falsify it?
- What is the smallest reversible change that tests the hypothesis?
- Which new limit, timeout or alert does the change require?
- What is the rollback trigger?

If any answer is missing, the triage is incomplete.

## Sources

- Brendan Gregg, *The USE Method* (checked 2026-12-07): https://www.brendangregg.com/usemethod.html
- Brendan Gregg, *Flame Graphs* (checked 2026-12-07): https://www.brendangregg.com/flamegraphs.html
- Google SRE, *Site Reliability Engineering*, ch. 22 "Addressing Cascading Failures" (accessed 2026-12-07): https://sre.google/sre-book/addressing-cascading-failures/
- HikariCP, *About Pool Sizing* (checked 2026-12-07): https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing
- PostgreSQL 19, *Connections and Authentication* (version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/runtime-config-connection.html
