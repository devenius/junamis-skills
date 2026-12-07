# Resilience implementation guide

## When to load this reference

Load when you are deriving a timeout budget, choosing retry classification and backoff, sizing a circuit breaker or bulkhead, implementing a graceful drain, or deciding what to do after an ambiguous write.

## 1. Inventory the clients

```bash
# Dependencies and versions
cat package.json 2>/dev/null
rg -n '"pg"|"mysql2"|"redis"|"ioredis"|"undici"|"axios"|"node-fetch"|"@grpc|"kafkajs"' package.json pnpm-lock.yaml 2>/dev/null

# Likely outbound calls
rg -n "fetch\\(|axios|http\\.request|request\\(|createClient|new Pool|connect\\(" src app 2>/dev/null

# Current timeout and retry configuration
rg -n "timeout|retry|maxRetries|connectionTimeout|idleTimeout|pool|keepAlive" src app config 2>/dev/null
```

For each dependency record: client and version, purpose, current timeout (or `unset`), retries, pool size, queue limit, keepalive and owner. A default you did not read is not a configuration.

## 2. Build the timeout budget

Budget arithmetic, from the user's deadline backwards:

```text
user deadline                2000 ms
- edge/load-balancer overhead -100 ms
- application processing      -200 ms
- serialization/response      -100 ms
= downstream allowance        1600 ms
  - hop A (connect 100 + read 400)  500 ms
  - hop B (connect 100 + read 300)  400 ms
  - retry headroom (one retry A)    300 ms
  - reserve                          400 ms
```

Rules:

| Rule | Reason |
|---|---|
| Downstream timeout < remaining upstream budget | The caller must not give up before the callee stops |
| Connect timeout separate from read timeout | An unreachable host fails differently from a slow body |
| Total deadline propagated, not just per-hop | Independent hop timeouts can sum past the user deadline |
| Timeout above measured p99 | A timeout below normal latency manufactures errors |
| Reserve for retries and queueing | Otherwise the budget only works when nothing goes wrong |

If the dependency cannot meet the budget, reduce work, cache, move the call off the critical path or return a degraded response. Do not extend the user deadline silently.

## 3. Retry policy

| Operation | Safe to retry automatically? | Required condition |
|---|---|---|
| GET, HEAD, OPTIONS | Yes, bounded | Retry only transient errors and within the budget |
| PUT or DELETE (idempotent by contract) | Yes, bounded | Same target and body |
| POST with an idempotency key | Yes, bounded | Same key and payload; server dedupes |
| POST without a key | No | Return the ambiguous outcome or require a key |
| External payment, email, SMS | Only with provider idempotency | Confirm the provider supports and honors the key |
| Database transaction | Retry the whole transaction | The failed attempt must not have committed partial effects |

Backoff:

```text
base = 50-200 ms for interactive calls; longer for batch
delay = min(cap, base * 2^(attempt - 1))
full jitter:  sleep = random(0, delay)
equal jitter: sleep = delay/2 + random(0, delay/2)
```

Add a retry budget: retries may not exceed a stated percentage of total requests, for example 10%. Track retries separately from first attempts. A retry that is invisible in metrics becomes an unowned load source.

## 4. Circuit breaker

States and transitions:

| State | Behavior | Exit |
|---|---|---|
| Closed | Calls pass; failures counted in a rolling window | Open when threshold and minimum volume are met |
| Open | Calls rejected immediately or via fallback | After a cool-down, move to half-open |
| Half-open | A small number of probes allowed | Success closes; any probe failure reopens |

Configuration worksheet:

| Parameter | Meaning | Typical starting point |
|---|---|---|
| Failure-rate threshold | Proportion of failed calls that opens the breaker | 50% over a 30–60 s window |
| Minimum volume | Requests required before evaluation | At least 20 in the window |
| Open duration | Cool-down before probing | 10–30 s, longer for a slow dependency |
| Half-open probes | Calls allowed to test recovery | 1–3 concurrent or sequential |
| Counted failures | Timeouts, 5xx, connection errors | Exclude 4xx client errors and cancellations |

These are starting points, not universal values. Base them on the dependency's observed error rate and the user impact of rejection.

Scope the breaker per dependency. If two endpoints share a database, a per-endpoint breaker lets one trip while the other keeps overloading the shared dependency. Share state per connection target or logical dependency.

## 5. Bulkheads and admission

| Control | What it bounds | Rejection behavior |
|---|---|---|
| Max concurrent calls per dependency | In-flight work and memory | Wait up to a short timeout, then fail fast |
| Bounded queue per dependency | Waiting work | Reject when full; never grow without limit |
| Connection-pool size | Physical connections | Caller waits; cap the wait and expose saturation |
| Per-tenant concurrency | Noisy-neighbor impact | 429 for that tenant, not global failure |
| Global admission limit | Total load | 503 with `Retry-After`; shed low-priority classes first |

Sizing: start from the dependency's safe concurrency limit and the application's latency target. A bulkhead is not a performance optimization; it is a blast-radius limit. Verify with a saturation test that rejection is fast and memory stays bounded.

## 6. Graceful shutdown

Kubernetes-oriented sequence:

1. On `SIGTERM`, fail the readiness probe immediately so the Service stops sending new traffic.
2. Keep the process alive while the endpoint removal propagates. A pre-stop delay or a short `terminationGracePeriodSeconds` budget covers this.
3. Stop accepting new requests or claims; allow in-flight work to finish.
4. Close the server listener, then drain the connection pool and any in-flight jobs.
5. Flush logs and traces, then exit zero.
6. Platform grace must exceed the longest expected request plus propagation and shutdown overhead.

| Platform | Mechanism | Check |
|---|---|---|
| Kubernetes | `terminationGracePeriodSeconds`, readiness, pre-stop hook | Grace > longest request + endpoint propagation |
| systemd | `ExecStop`, `TimeoutStopSec`, `KillSignal` | Stop command drains; timeout matches the budget |
| Serverless / managed | Platform request timeout and freeze behavior | No background work after response; durable work in a queue |
| Container without orchestrator | `docker stop` timeout and signal | PID 1 handles the signal directly |

## 7. Ambiguous writes

A timeout or reset after the request was sent does not tell you whether the write happened.

Decision order:

1. **Is there an idempotency key?** Retry with the same key. The server must return the original result for a repeat.
2. **Can you query the outcome?** Look up the resource by a client-generated or natural key before retrying.
3. **Is the operation naturally idempotent?** A conditional update or put-if-absent can be retried.
4. **None of the above?** Do not retry. Return an explicit "outcome unknown" to the caller and record it for reconciliation.

Do not convert an ambiguous write into a success because a retry returned 200; the first attempt may have succeeded with different data. Reconcile by key.

## 8. Configuration anchors to inspect

| Setting | Where to look | Risk |
|---|---|---|
| HTTP client timeout | Client constructor, agent, per-request options | Zero or infinite default |
| Connection timeout | Pool or transport config | Long TCP wait consumes a slot |
| Keepalive and idle timeout | Client and load balancer | Mismatch closes reused connections mid-request |
| Retry count and backoff | Client library and wrapper | Hidden retries multiply attempts |
| Pool size and queue limit | Driver config | Unbounded queue and pool exhaustion |
| Readiness and grace period | Orchestrator manifest | Drops in-flight work on deploy |
| Load-balancer idle timeout | Platform config | 502/504 on long requests |

Record each value and its source. Do not change a default you have not read.

## Sources

- Google SRE, *Handling Overload* (2016; checked 2026-12-07): https://sre.google/sre-book/handling-overload/
- Google SRE, *Addressing Cascading Failures* (2016; checked 2026-12-07): https://sre.google/sre-book/addressing-cascading-failures/
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* (checked 2026-12-07): https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
- Envoy documentation, *Circuit breaking* (checked 2026-12-07): https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/circuit_breaking
- Microsoft Azure Architecture Center, *Circuit Breaker pattern* (checked 2026-12-07): https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker
- gRPC documentation, *Deadlines* (checked 2026-12-07): https://grpc.io/docs/guides/deadlines/
- Kubernetes documentation, *Pod Lifecycle* (checked 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
