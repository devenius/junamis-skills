# Resilience failure modes and fault drills

## When to load this reference

Load when a dependency slowdown has become an outage, retries are amplifying load, a connection pool is exhausted, a breaker is flapping, or a deploy is dropping requests.

## Triage overview

| Pressure signal | First hypothesis | Do not do |
|---|---|---|
| All request threads blocked on one dependency | Missing or too-long timeout | Raise the pool or thread count first |
| Latency rises then memory rises | Unbounded queue in front of a saturated pool | Remove the queue limit to accept more work |
| Traffic doubles during a partial outage | Retries without a budget or jitter | Add more retries to "improve reliability" |
| Breaker opens and closes rapidly | Threshold too low or window too short | Disable the breaker entirely |
| Errors after deploy only | Readiness or drain race | Blame the dependency without checking shutdown |
| Duplicate charges after a timeout | Retry of a non-idempotent write | Retry again to see if it clears |

## Failure mode catalogue

### 1. Retry storm

**Symptom:** request volume and latency climb after a dependency begins failing; recovery does not happen even when the dependency returns.

**Cause:** retries are enabled by default or added by a wrapper, with no attempt cap, no jitter and no retry budget. Every caller retries at the same interval.

**Detection:** retry count separated from first-attempt count; attempt distribution; correlated spikes across clients; dependency 429/503 rate; queue depth.

**Containment:** reduce concurrency, disable retries for permanent errors, add full jitter, cap attempts and elapsed time, and add a retry budget. Shed load before adding more retries.

**Prevention:** classify operations and errors; retry only idempotent, transient failures; test the storm scenario with a dependency returning 503 for a sustained window.

### 2. Retry of a non-idempotent write

**Symptom:** duplicate records, double charges or repeated emails after a timeout.

**Cause:** a generic retry wrapper around a POST with no idempotency key; a timeout treated as a failure although the server committed.

**Detection:** compare side-effect records by business key; look for two writes within the retry window; check whether the request had a key.

**Containment:** stop automatic retries on that path, reconcile duplicates, and add an idempotency key or dedupe store at the server.

**Prevention:** classify every call as safe, idempotent or non-idempotent before adding retries. Reject a retry request that lacks a key.

### 3. Timeout inversion

**Symptom:** the caller has returned an error but the downstream continues working; load stays high after clients disconnect.

**Cause:** downstream timeout is longer than the upstream deadline, or the deadline is not propagated across an async boundary.

**Detection:** compare configured timeouts per hop; trace spans that outlive the parent; work continuing after cancellation.

**Containment:** shorten downstream timeouts, propagate the deadline and cancellation token, and stop work when the context is done.

**Prevention:** derive each hop from the user budget; test with a client that disconnects mid-request.

### 4. Breaker flapping

**Symptom:** breaker state oscillates; traffic alternates between full load and immediate rejection.

**Cause:** minimum volume too low, window too short, half-open probes too many, or the breaker scoped per endpoint while the dependency fails globally.

**Detection:** breaker state transitions per minute; error rate at transition; probe traffic.

**Containment:** widen the window, raise minimum volume, cap half-open probes, and scope state per dependency.

**Prevention:** test a dependency that fails intermittently around the threshold; confirm the breaker settles instead of oscillating.

### 5. Pool exhaustion

**Symptom:** requests wait for a connection until timeout; database CPU may be low.

**Cause:** leaked connections, long-held transactions, a pool larger than the database can serve, or an unbounded wait queue.

**Detection:** pool wait time, active versus idle connections, connection age, slow-query log, leak warnings.

**Containment:** bound the pool and queue, set a short acquisition timeout, find and fix leaked or long transactions.

**Prevention:** size the pool from the dependency's safe concurrency; monitor wait time rather than only query time; do not raise the pool to hide a leak.

### 6. Bulkhead starvation

**Symptom:** low-priority analytics or export traffic consumes all capacity and the checkout path times out.

**Cause:** one shared concurrency limit or pool for workloads with different criticality.

**Detection:** per-workload concurrency and latency; queue depth by class.

**Containment:** separate pools or limits by priority; reserve capacity for the critical path; reject low-priority work early.

**Prevention:** define priority classes and admission rules before saturation; test with a synthetic bulk export.

### 7. Shutdown race

**Symptom:** a rolling deploy produces 502s, dropped requests or half-finished jobs.

**Cause:** readiness stays green during drain, the process exits on `SIGTERM` before handlers finish, or the grace period is shorter than the longest request.

**Detection:** error spike correlated with deploy timestamps; requests terminating at the grace boundary; job redelivery at deploy.

**Containment:** pause the rollout, restore capacity, then fix readiness and drain order.

**Prevention:** fail readiness first, drain, close, exit; set grace above p99 plus overhead; test during a slow request and a forced kill.

### 8. Load shedding that bypasses safety

**Symptom:** under pressure, a degraded path skips authentication, authorization or audit.

**Cause:** a "fast path" added for availability without reviewing security controls.

**Detection:** compare authorization and audit coverage on the degraded path; review feature flags that alter the request pipeline.

**Containment:** disable the bypass immediately; shed the feature or return an error instead.

**Prevention:** treat authn, authz, encryption and audit as non-sheddable. Test the degraded path with an unauthorized request.

## Fault-injection drill matrix

| Drill | Inject | Pass condition | Evidence |
|---|---|---|---|
| Slow dependency | Latency above read timeout | Fast timeout, defined error, no leak | Timeout count, latency, pool state |
| Error storm | Sustained 503 | Bounded retries; breaker opens; recovery after restore | Retry count, breaker transitions, recovery time |
| Dependency down | Connection refused | Fast failure; unrelated paths healthy | Error rate per path, saturation |
| Slow body | Headers then stall | Read timeout fires; connection closes | Timeout, connection count |
| Ambiguous write | Drop response after commit | No duplicate; explicit unknown outcome | Idempotency record, side-effect count |
| Saturation | Concurrency to bulkhead limit | Bounded queue, fast rejection, stable memory | Queue depth, rejection count, memory |
| Deploy drain | `SIGTERM` mid-request | Readiness withdraws; request completes | Status codes, drain time |
| Forced kill | `SIGKILL` mid-request | No corrupted state; retry or idempotent recovery | Data check, redelivery |
| Retry budget | Dependency at 50% errors | Retries stay below budget; recovery not delayed | Retry ratio, total load |

Run in a disposable non-production environment.

## Recovery playbook

1. **Stop amplification.** Reduce concurrency, pause retries or disable the retry wrapper. Preserve the evidence.
2. **Shed non-critical load.** Protect the write path; reject analytics and bulk work first.
3. **Verify the dependency.** Distinguish a dependency outage from an application pool or timeout defect.
4. **Restore gradually.** Raise concurrency in steps and watch latency, pool wait and breaker state.
5. **Reconcile.** Check ambiguous writes and duplicates by business key before declaring recovery.
6. **Record.** Add the scenario to the drill set and adjust thresholds from measured recovery, not intuition.

## Sources

- Google SRE, *Handling Overload* (2016; checked 2026-12-07): https://sre.google/sre-book/handling-overload/
- Google SRE, *Addressing Cascading Failures* (2016; checked 2026-12-07): https://sre.google/sre-book/addressing-cascading-failures/
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* (checked 2026-12-07): https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
- AWS Builders' Library, *Making retries safe with idempotent APIs* (checked 2026-12-07): https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- Microsoft Azure Architecture Center, *Circuit Breaker pattern* (checked 2026-12-07): https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker
- Kubernetes documentation, *Pod Lifecycle* (checked 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
