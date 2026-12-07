# Resilience sources and version register

## When to load this reference

Load when a resilience claim depends on a client library, proxy, platform or protocol version; when you need the source behind timeout, retry, breaker or termination behavior; or when recording what was verified.

## Discovery commands

```bash
# Runtime and dependency versions
node -p "process.version" 2>/dev/null
rg -n '"undici"|"axios"|"node-fetch"|"pg"|"mysql2"|"ioredis"|"redis"|"@grpc' package.json pnpm-lock.yaml 2>/dev/null

# Timeout, retry, pool and shutdown configuration
rg -n "timeout|retry|maxRetries|backoff|circuit|breaker|bulkhead|concurren|pool|keepAlive|SIGTERM|shutdown|drain" src app config deploy 2>/dev/null

# Platform and proxy settings
rg -n "terminationGracePeriodSeconds|readinessProbe|livenessProbe|preStop|proxy_read_timeout|idle_timeout" . --glob '!node_modules' 2>/dev/null
```

Inspect the lock file and the platform manifest, not only application code. A default in a transitive client or an ingress annotation can override the value you set.

## Version register

| Component | Verify | Why it changes the advice |
|---|---|---|
| HTTP client | Version, default timeout, automatic retries, redirect behavior | Many clients default to no timeout or retry on their own |
| Database driver | Version, pool defaults, connection timeout, statement timeout | Queue and pool behavior differ by driver and engine |
| Cache client | Version, command timeout, reconnect behavior | A reconnect storm can look like an outage |
| gRPC stack | Version, deadline propagation, retry policy support | Deadlines and retry configuration are not uniform |
| Proxy or service mesh | Product and version, idle and upstream timeouts | Proxy timeouts can preempt application timeouts |
| Orchestrator | Version, probe semantics, grace period defaults | Termination and readiness behavior are platform-specific |
| Runtime | Event-loop or thread model, signal handling | Blocking code defeats async timeouts |

Record each version and the date inspected. Do not present a client default as a platform guarantee.

## Source register

| Source | Supports | Limit |
|---|---|---|
| Google SRE, *Handling Overload* | Load shedding, criticality and admission control | Principles, not client configuration |
| Google SRE, *Addressing Cascading Failures* | Cascading failure patterns and containment | Examples are Google-specific |
| AWS Builders' Library, *Timeouts, retries, and backoff with jitter* | Budgets, jitter and retry behavior | AWS-oriented; method generalizes |
| AWS Builders' Library, idempotent APIs | Retry safety and idempotency keys | AWS service examples |
| Envoy, *Circuit breaking* | Breaker and outlier-detection semantics | Envoy-specific configuration and defaults |
| Microsoft, *Circuit Breaker pattern* | State machine and failure handling | Illustrative thresholds are not universal |
| gRPC, *Deadlines* | Deadline propagation and cancellation | gRPC-specific; HTTP clients differ |
| IETF RFC 9110 | Idempotent method semantics | Protocol semantics, not implementation |
| IETF Idempotency-Key draft | HTTP key semantics for safe retries | Draft; not a standard |
| Kubernetes, *Pod Lifecycle* | Termination grace, signals and probes | Cluster configuration overrides defaults |
| OWASP, *Denial of Service* | Availability threats and defensive patterns | Does not replace capacity planning |

## Facts and their limits

- A timeout is not a retry policy. A timed-out call may have succeeded; retrying without idempotency duplicates the effect.
- An HTTP method being idempotent by contract does not make a specific implementation idempotent. Server code must honor it.
- A circuit breaker rejects calls; it does not repair the dependency. Recovery requires a half-open probe and a dependency that is actually healthy.
- A breaker scoped per endpoint can leave a shared dependency overloaded through other endpoints. Scope by dependency where possible.
- A connection pool limit is not a concurrency limit for the whole request. Async work can hold a connection while awaiting another dependency.
- Backoff without jitter synchronizes clients. Jitter without a cap produces very late work. Use both.
- A retry budget limits amplification but does not make a non-idempotent write safe.
- `terminationGracePeriodSeconds` is an upper bound, not a drain implementation. The process must still stop accepting and finish work.
- A readiness probe that only checks process liveness keeps traffic flowing to an instance that cannot serve.
- A load balancer's idle timeout can close a connection before the application's read timeout. Align them.
- The idempotency header is an Internet-Draft. Do not describe it as a ratified standard.

## Citation format

Use the page title, the version or publication date, the access date and the canonical URL:

```text
Source, "Page title" (version or date; checked YYYY-MM-DD): https://...
```

Mark drafts as drafts. Do not invent a default value or a version number. If the installed version is unknown, write `unverified` and name what is needed.

## What to record in the report

- Client libraries and versions inspected, with their timeout and retry defaults.
- The timeout budget arithmetic and each hop's allowance.
- Operation classification and the retry decision per call.
- Breaker and bulkhead scope, parameters and thresholds.
- Platform grace period and drain sequence, with the measured longest request.
- Fault drills run, environment, injected fault, observed result and date.
- Dependencies left unprotected and the accepted risk.
- Sources checked, with dates, and claims that remain unverified.

## Sources

- Google SRE, *Handling Overload* (2016; checked 2026-12-07): https://sre.google/sre-book/handling-overload/
- Google SRE, *Addressing Cascading Failures* (2016; checked 2026-12-07): https://sre.google/sre-book/addressing-cascading-failures/
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* (checked 2026-12-07): https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
- AWS Builders' Library, *Making retries safe with idempotent APIs* (checked 2026-12-07): https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- Envoy documentation, *Circuit breaking* (checked 2026-12-07): https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/circuit_breaking
- Microsoft Azure Architecture Center, *Circuit Breaker pattern* (checked 2026-12-07): https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker
- gRPC documentation, *Deadlines* (checked 2026-12-07): https://grpc.io/docs/guides/deadlines/
- IETF RFC 9110, *HTTP Semantics* (2022; checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9110.html
- IETF, *The Idempotency-Key HTTP Header Field* (Internet-Draft, checked 2026-12-07): https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
- Kubernetes documentation, *Pod Lifecycle* (checked 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- OWASP Cheat Sheet Series, *Denial of Service* (checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html
