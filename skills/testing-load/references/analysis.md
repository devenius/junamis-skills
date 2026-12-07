# Analysis, bottleneck location and generator validity

## When to load this reference

Load this after a run when you must decide whether the result is valid, where the bottleneck is, or whether two runs are comparable. It assumes [workload](workload.md) and [metrics](metrics.md) are already defined.

## 1. Validate before interpreting

Run this checklist before quoting any number.

| Check | Evidence to collect | If it fails |
|---|---|---|
| Decision and budget present | Written pass/fail expression | Report `blocked`; do not invent a target |
| Achieved rate matches offered | Generator summary, target ingress, scenario log | Investigate generator, connection limits and timeouts |
| Generator not saturated | CPU, memory, network, scheduling lag on every generator host | Distribute, reduce TLS/connection cost, or mark invalid |
| Script healthy | Smoke assertions, auth, status and payload checks | Fix the script and discard the measured run |
| Errors classified | Counts by class, not one aggregate | Separate script/data bugs from target failures |
| Sample adequate | Request count, samples above the threshold, run duration | Soften the claim or extend the run |
| Target state known | Revision, replicas, instance class, flags, data snapshot | Re-run or bound the conclusion |
| Environment quiet | Deploys, backups, batch jobs, other tenants | Exclude the run or state the confounder |

A run that fails this checklist is a diagnostic, not a pass or a regression.

## 2. Stepped experiments

Use steps with one changing variable and a held steady state.

1. Fix the mix, data, revision and environment.
2. Pick enough levels to see the curve, not so many that the run is unsafe.
3. Hold each level long enough for pools, queues, caches and autoscaling to settle.
4. Record transition times and external events.
5. Capture throughput, percentiles, errors and saturation per level.
6. Find the first level where throughput growth flattens, latency rises faster than load, or errors begin.
7. Correlate that level with resource and dependency evidence.
8. Stop at the pre-agreed limit; push to destruction only on an isolated target when breakpoint is the question.

| Pattern | What it suggests | What to check next |
|---|---|---|
| Throughput flat, latency flat, errors flat | Target may still have headroom, or the generator is capped | Generator resources, achieved versus offered rate |
| Throughput flat, latency rising, queues growing | A resource is saturating | USE checklist on the first rising queue or utilization |
| Throughput falling, errors rising | Overload, retries or collapse | Admission control, retry storms, dependency health |
| Latency step change at one level | Pool, cache, lock or GC threshold crossed | Pool wait, cache hit rate, GC pauses, lock contention |
| Periodic latency spikes | GC, scheduled job, cache refresh or noisy neighbor | Time-align with runtime and platform events |
| Errors only on one endpoint or tenant | Data skew, hot key, quota or code path | Per-endpoint, per-tenant and per-shard breakdown |

## 3. USE drill-down

For each resource on the path, ask utilization, saturation and errors. The first resource with non-zero saturation and a matching time window is the leading candidate.

| Layer | Utilization | Saturation | Errors |
|---|---|---|---|
| Load generator | CPU, network egress, TLS handshakes | Scheduling lag, unsent requests | Connection failures, local timeouts |
| Entry / proxy | Connections, requests, bandwidth | Accept queue, upstream queue | 5xx, resets, TLS errors |
| Application CPU | Busy cores, throttling | Run queue, scheduler delay | Crashes, restarts |
| Application memory | Heap versus limit | GC pause, paging, allocation stall | OOM kills |
| Worker pool | Busy workers | Pending tasks, queue age | Rejections |
| Connection pool | Checked-out connections | Wait time, waiters | Acquisition timeouts |
| Database | CPU, IOPS, connections | Lock waits, slow queries, replication lag | Deadlocks, failovers |
| Cache | Hit rate, memory | Evictions, hot key | Timeouts, connection errors |
| Broker / queue | Publish and consume rate | Consumer lag, oldest message age | Dead letters |
| Third party | Quota, rate | Throttling, retry backlog | 429/5xx, circuit open |

Utilization is not saturation. A CPU at its limit with no run queue may be efficient; a moderate average with short 100% bursts can still queue. Check the interval and the tail, not only the average.

## 4. Correlate with server evidence

Use at least two independent signals before naming a bottleneck.

- **Time alignment.** Put the load steps, latency knee, error onset and resource change on one timeline. A resource that rises after the knee is a consequence, not the cause.
- **Per-instance breakdown.** An aggregate can hide one bad replica, shard or zone. Compare instances and find the outlier.
- **Traces.** Follow the slowest requests through the path; compare span duration with the client-observed latency. A gap points to network, queueing or an uninstrumented hop.
- **Logs and events.** Look for restarts, GC, pool exhaustion, lock timeouts, throttling, deploys and configuration changes at the knee.
- **Dependencies.** Check whether the target is waiting on a database, cache, broker or third party. A healthy target with a failing dependency is still a failed user path.
- **Queueing arithmetic.** If concurrency, throughput and latency are known, check Little's law. A mismatch suggests hidden queueing, retries or a wrong denominator.

Write the hypothesis as a falsifiable sentence: "At step N, throughput stopped rising because the database pool reached its limit; pool wait rose before the latency knee, and more pool capacity should move the knee." Then test the smallest change that distinguishes it from alternatives.

## 5. Generator validity

A generator that saturates measures itself. Check every generator host, not only the machine running the CLI.

| Risk | Symptom | Mitigation |
|---|---|---|
| CPU saturation | Generator CPU at its limit; achieved rate below target | Add generators, reduce scripting overhead, avoid expensive per-request work |
| Network saturation | Egress near link capacity; rising send time | Distribute, compress where realistic, use a closer network path |
| TLS handshake cost | High connect/handshake time, CPU per new connection | Reuse connections as real clients do; separate handshake from steady state |
| Connection limits | Local ephemeral port or file-descriptor exhaustion | Raise limits deliberately, reuse pools, distribute |
| DNS overhead | Repeated resolution, resolver timeouts | Cache appropriately and record the behavior |

Record generator resource use in the report. If you cannot show that the generator had headroom, label the result `generator-limited`.

## 6. Environment and confounders

Separate these before attributing a change to the application:

- revision, configuration, feature flag or dependency version;
- dataset size, distribution, hot keys or cache state;
- different instance class, replica count, autoscaling policy or network path;
- a concurrent deploy, migration, backup, batch job or another load test;
- downstream sandbox behavior, quota or rate limiting;
- retained state or warmup differences from the previous run.

If a confounder cannot be removed, state its expected direction and limit the conclusion. "This run cannot separate the index change from the smaller dataset" is a valid finding.

## 7. Comparing runs

A comparison is valid only when the method is the same and the intended variable is isolated.

| Same | May differ | Record |
|---|---|---|
| Scenario, mix, arrival model, think time, assertions | Application revision or one configuration change | Commit and config diff |
| Target class, replicas, network path | Dataset version | Snapshot ID or seed |
| Tool and version | Time of day and external load | Start/end, concurrent events |

Re-run the baseline if the environment changed. Do not compare a new run with an old dashboard whose query, window or revision is unknown. If the difference is within run-to-run spread, report `inconclusive`.

## Sources

- Brendan Gregg, *The USE Method* (last updated 2017-08-24): https://www.brendangregg.com/usemethod.html
- Grafana k6, *Open and closed models* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Grafana k6, *Thresholds* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/thresholds/
- Google SRE, *Site Reliability Engineering*, "Handling Overload" (referenced 2026-12-07): https://sre.google/sre-book/handling-overload/
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- OpenTelemetry, *Traces* (referenced 2026-12-07; request-path correlation): https://opentelemetry.io/docs/concepts/signals/traces/
