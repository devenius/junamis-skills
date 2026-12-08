# Failure modes: operations

## When to load this reference

Load when a Spring Boot operational symptom needs a cause, a detection method and a safe recovery.

| Failure | Detection | Recovery |
|---|---|---|
| Actuator exposed publicly | `/actuator/env`, `/heapdump` or `/shutdown` reachable from an untrusted network | Bind the management port internally, authorize the chain, rotate anything leaked, then re-test from outside |
| Liveness restart loop | Pods restart while a dependency is down | Remove external dependencies from liveness; keep them in readiness at most |
| Readiness too early | Traffic arrives before the context can serve; 503 at startup | Gate readiness on actual serve-ability; use a startup probe for slow init |
| Readiness too broad | One optional dependency stops all traffic | Include only required dependencies; degrade optional ones |
| Metric cardinality explosion | Registry series count grows with requests; backend rejects or bills spike | Remove the high-cardinality tag, normalize paths, move detail to traces |
| Broken trace propagation | Child span starts a new trace across async or messaging | Propagate context explicitly; assert the shared trace id |
| Silent config default | A missing secret falls back to a default; app runs degraded or insecure | Remove the default, require and validate the key, fail fast |
| Unvalidated properties | A typo binds to null and fails far from startup | `@Validated` plus constraints on `@ConfigurationProperties` |
| Immediate shutdown | In-flight requests 5xx on deploy | `server.shutdown=graceful`, bounded phase timeout, readiness flip before termination |
| Container OOM kill | Exit code 137, no heap dump | `-XX:MaxRAMPercentage`, headroom, check the cgroup limit |
| Probe timeout too long | Platform kills the pod before the probe answers | Short timeout, fast indicator, no blocking remote call in the check |
| Unstructured logs | Cannot correlate a request with its trace | MDC trace id, structured format, per-package levels |
| Sampling everything | Storage and cost grow with traffic | Fractional sampling; tail sampling in the collector |
| Unverified deploy claim | "It worked" without a probe or scrape | Mark `blocked`, name the missing platform evidence |

## Reporting blocked work

When the platform, cluster or metrics backend is unavailable, mark the task `blocked`, name what is missing, and do not report a probe, scrape or zero-5xx deploy as observed.
