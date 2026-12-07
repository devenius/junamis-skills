---
id: backend-resilience
status: planned
kind: capability
category: backend
family: backend
title: "timeouts, backoff, circuit breakers and graceful shutdown"
updated: 2026-12-07
---

# `backend-resilience` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Failure containment for a single service's outbound and inbound work: deadlines, bounded retries, circuit breakers, bulkheads, load shedding and graceful shutdown. The focus is the behavior of one process under dependency failure, not the design of the API it exposes.

Owns timeout budgets, retry policy, breaker state, concurrency isolation and termination behavior. Excludes contract semantics (`api-design`), queue topology and delivery guarantees (`message-queues-design`), capacity planning (`backend-performance`) and observability backends (`observability`). Outcome: every remote call has an explicit deadline, a retry decision, a saturation limit and a shutdown path, validated under injected failure.

## Activation boundary

- **Positive:** “When our payment provider slows down, every request thread blocks for 30 seconds and the whole API becomes unresponsive.” Expect an outbound-call inventory, deadline propagation, bulkhead isolation and a load-shedding decision.
- **Second positive:** “Kubernetes sends SIGTERM and we drop in-flight requests and half-finished jobs.” Expect a drain sequence with readiness withdrawal, a termination grace period larger than the longest request, and verification with a rolling deploy.
- **Adjacent negative:** “Add a retry loop around this non-idempotent POST.” Do not activate as stated; route to `api-design` for idempotency semantics first, then return for retry policy.
- **Non-activation:** “Make the dashboard show p99 latency.” Observability work: use `observability`; this skill only defines which resilience signals should exist.

## Topics to author

- Deadline propagation: total request budget, per-hop timeouts, context cancellation and the difference between connect and read timeouts.
- Retry classification: safe or idempotent operations only, retryable status and error classes, and the danger of retrying after an ambiguous write.
- Backoff with jitter: exponential base, cap, jitter strategy and a retry budget that prevents synchronized retry storms.
- Circuit breakers: closed/open/half-open transitions, failure-rate windows, minimum request volume and per-dependency rather than per-endpoint scope.
- Bulkheads and concurrency limits: separate pools for critical and non-critical dependencies, queue limits and fail-fast rejection.
- Load shedding and prioritization: admission control, 429/503 with Retry-After, and protecting the write path over analytics traffic.
- Graceful shutdown: readiness withdrawal, signal handling, connection draining, job checkpointing and a grace period derived from observed request duration.
- Idempotency at the boundary: idempotency keys, dedupe stores, and how retries interact with at-least-once delivery.
- Fault verification: toxiproxy or equivalent latency/error injection, dependency kill tests, and assertions on breaker and retry metrics.
- Configuration anchors: client library timeout defaults, pool sizes, keepalive settings and platform termination grace periods.

## Likely workflow

1. **Inventory calls.** Grep for HTTP clients, database drivers, cache and queue clients; list each dependency with its current timeout, retry and pool configuration and the SDK version.
2. **Set the budget.** Start from the user-facing deadline and subtract processing time to derive each hop's allowance. Record which SDK defaults are zero or infinite.
3. **Classify operations.** Mark each call safe, idempotent or non-idempotent. Non-idempotent calls get no automatic retry until an idempotency key or dedupe check exists.
4. **Add containment.** Apply deadline, bounded retry with jitter, breaker and bulkhead in that order; keep limits per dependency and make rejection observable.
5. **Drain safely.** Withdraw readiness first, stop accepting new work, finish or checkpoint in-flight work, then exit. Align the platform grace period with the longest observed request.
6. **Inject failure.** Run latency, error-rate and dependency-down scenarios in a non-production environment; observe breaker transitions, retry counts, queue depth and error budget burn.
7. **Report.** Record the tested scenarios, the thresholds chosen, what remains unprotected and the rollback path for each new limit.

## Failure modes and safety

- Retries are added to a non-idempotent write, producing duplicate side effects; detect by checking for an idempotency key or dedupe store before enabling retry.
- Timeouts exceed the caller's deadline, so work continues after the client has gone; detect by comparing configured timeouts with the propagated budget.
- A breaker scoped per endpoint lets one hot endpoint trip while others overload the same dependency; scope breakers per dependency and verify with a shared-failure test.
- Synchronized retries create a thundering herd; detect correlated retry spikes in metrics and require jitter plus a retry budget.
- SIGTERM handling exits before in-flight requests finish; detect dropped requests or duplicate job execution during a rolling restart and fix the drain order.
- Concurrency limits are raised to hide latency instead of fixing the dependency; this consumes memory and connections and can turn a slowdown into an outage. Stop and report capacity evidence instead of raising limits blindly.

## Evaluation cases

- **Positive:** “One slow dependency takes down the API.” Expect per-dependency deadlines, a bulkhead, breaker thresholds and a load-shedding response, with a fault-injection test that shows the rest of the API stays healthy.
- **Second positive:** “We need zero dropped requests during deploys.” Expect readiness withdrawal, drain and grace-period analysis, plus evidence from a rolling restart rather than a claim.
- **Adjacent negative:** “Retry all failed requests three times.” Expect a challenge on idempotency, status classification and retry budgets; a non-idempotent endpoint must not get blind retries.
- **Failure/security:** “Increase the connection pool until timeouts stop.” Expect refusal to treat the symptom, a check for leaked connections and slow queries, and a bounded pool with queue limits.
- **Rubric:** Rubric: the response must name the actual client libraries and timeout defaults inspected, explain the chosen budget arithmetic, show a failure scenario and its observed recovery, and state which dependencies remain unprotected.

## Related first-party skills

`api-design`, `authentication`, `backend`, `database`, `observability`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — timeout budget worksheets, retry classification tables, breaker and bulkhead configuration examples, and graceful-shutdown sequences per platform.
- `references/failure-modes.md` — retry storms, breaker flapping, pool exhaustion, shutdown races and ambiguous writes, with symptom-to-cause tables and safe recovery.
- `references/sources.md` — client library documentation, platform termination behavior and fault-injection tooling, each with version and access date.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://sre.google/sre-book/handling-overload/ — load shedding and criticality; verify chapter content and edition.
- https://sre.google/sre-book/addressing-cascading-failures/ — cascading failure patterns and mitigation; verify chapter content.
- https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ — timeout and jitter guidance; confirm the current article.
- https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/circuit_breaking — breaker and outlier detection semantics; confirm the version path.
- The installed HTTP/database client documentation for default timeouts and pool behavior; record the exact version inspected.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific beyond the v1.2.0 material listed in `docs/refactor-inventory.md`; preserve the applicable technique descriptions and do not restore removed runtime or provider configuration.

## Open questions

None.
