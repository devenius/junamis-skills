# Backend measurement

## When to load this reference

Load this when you must design a backend load measurement, defend a before/after comparison, or explain why two latency numbers disagree.

## 1. Fix the workload before touching the service

A backend number is meaningless without the workload that produced it. Write these fields down; use `unknown` rather than a guess.

| Field | Question | Example form |
|---|---|---|
| Endpoint or journey | What exactly is exercised? | `POST /orders` plus payment call |
| Arrival model | Open (rate-driven) or closed (user-driven)? | 120 requests/s, open |
| Mix | Read/write and endpoint proportions | 70% read, 30% write |
| Data | Volume, distribution, tenant skew | 2M orders, 5% large tenants |
| Concurrency | Simultaneous in-flight work | Ramp 10 → 100 |
| Duration | Ramp, steady state, total | 2 min ramp, 15 min steady |
| Environment | Build, replicas, limits, region | 4 replicas, 2 vCPU each, same region |
| Stop condition | When to abort | p99 above target for 60 s or error rate above threshold |

Do not compare runs with different mixes, durations, data or replica counts and call the difference an improvement.

## 2. Open versus closed load models

- A **closed model** keeps a fixed number of virtual users; each waits for its response before sending again. It measures what one population of users experiences, but under-reports tail latency when the server stalls: arrivals that would have happened during the stall are never generated. This is coordinated omission.
- An **open model** generates requests at a target arrival rate regardless of responses. It exposes queueing and the true tail, and it is the right model for "what happens at 200 rps".
- A **ramp with stages** finds the knee: hold each rate long enough for queues and pools to reach steady state, then step up. Record the rate at which latency departs from the linear region and errors begin.
- A **soak** holds one rate for hours to expose leaks, connection churn, cache growth and queue drift. A short test cannot find them.
- If only a closed-loop tool is available, say so and treat the tail as a lower bound. Do not silently present it as an SLO result.

Little's Law is the sanity check: for a stable system, `in-flight ≈ throughput × latency`. A large mismatch means the load model, the measured latency or the completion accounting is wrong.

## 3. The backend metric set

Capture these together; one alone misleads.

| Signal | Why it matters | Typical source |
|---|---|---|
| Throughput (rps, jobs/s) | Work completed at a stated error rate | Load tool, server counter |
| Latency p50/p95/p99 | Typical and tail experience | Histogram, not mean |
| Error rate and status mix | A fast error is still an error | Load tool, access logs |
| In-flight requests | Queueing and concurrency pressure | Server or proxy metric |
| Saturation | How close a resource is to its limit | CPU, memory, IOPS, connections |
| Pool wait / checkout time | Hidden queue before the database or downstream | Driver or pool metrics |
| Queue depth and age | Backlog growth and time to drain | Broker, worker metrics |
| Downstream latency | Whether the service or its dependency is slow | Client spans, dependency metrics |
| GC pause and allocation rate | Runtime cost not visible in CPU averages | Runtime GC metrics |
| Thread or event-loop delay | Whether work waits for a runnable slot | Runtime metrics |

If a metric is unavailable, write `unmeasured` and the reason. Do not substitute a different metric without saying so.

## 4. Baseline and sample size

1. Warm up the runtime, JIT, caches and pools; exclude warm-up from the reported sample.
2. Run at least three times, or the project's established count, and keep raw output.
3. Report median and spread across runs; for a single run, report the histogram and sample size.
4. With `n` samples, p99 is driven by roughly the slowest `n/100` observations. Under about 100 samples, label p99 as effectively the maximum.
5. Include timed-out and failed requests in the error rate. Excluding them from latency makes a broken system look fast.
6. Check resource counters during the run, not only after it.

A delta smaller than the observed run-to-run spread is `inconclusive`, not an improvement.

## 5. Environment parity checklist

| Dimension | Must match for a valid comparison |
|---|---|
| Build | Production mode and flags, same commit plus the intended change |
| Runtime | Same version, worker count and GC/thread settings |
| Hardware | Comparable CPU class, cores, memory limit, disk class |
| Data | Same schema, row counts, index state and distribution |
| Cache | Same cold or warm state; state which one |
| Network | Same region and latency to dependencies |
| Load | Same model, mix, ramp and duration |
| Dependencies | Same versions, pool sizes, timeouts and replica counts |

A laptop run against a production budget is not a comparison. A dev server against a production build is not a comparison. A scaled-down environment is acceptable only with the correction factor and its error stated.

## 6. Report template

```markdown
# Backend performance — <endpoint or service> — <YYYY-MM-DD>

- Decision: <ship | change | add capacity | accept>
- Metric: <name, unit, percentile>
- Target: <value and owner, or "unset">
- Workload: <model, rate, mix, duration, data volume>
- Environment: <commit, build, replicas, limits, region, cache state>
- Baseline: <value, runs, spread>
- Result: <value, runs, spread>
- Delta: <absolute and percent; inside or outside noise>
- Saturation: <CPU, memory, pool wait, queue depth, downstream>
- Bottleneck evidence: <profile or trace path>
- Change and limits: <one change; caps, timeouts, flag>
- Status: within | over | unmeasured | inconclusive
- Rollback: <trigger and action>
- Limitations: <what was not measured and why>
```

## 7. Inconclusive results

Mark the result `inconclusive` when the delta is inside noise, the environments differ, failures were excluded, the sample cannot support the percentile, or the environment changed mid-run (deploy, autoscaling, cache warm-up, noisy neighbour). An honest `inconclusive` protects the team from a false regression gate.

## Sources

- Grafana k6, *Open and closed models* (checked 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Google SRE, *Site Reliability Engineering*, ch. 21 "Handling Overload" (accessed 2026-12-07): https://sre.google/sre-book/handling-overload/
- Brendan Gregg, *The USE Method* (checked 2026-12-07): https://www.brendangregg.com/usemethod.html
- Google SRE, *The Site Reliability Workbook*, ch. 2 "Implementing SLOs" (percentiles and error budgets; accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
