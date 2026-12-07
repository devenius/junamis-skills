# Measurement method

Use this reference when you need to design a measurement, defend a result, or explain why two numbers disagree.

## 1. Write the plan before running anything

A measurement plan has seven fields. If a field is unknown, write `unknown` rather than filling it with a guess.

| Field | Question | Example form |
|---|---|---|
| Decision | What changes if the number is high or low? | Ship, optimize, add capacity, accept |
| Metric | Which single number leads? | p95 server response time |
| Scope | What exactly is included? | `GET /api/items`, production, EU |
| Method | How is it produced? | APM histogram, 7-day window, n=42k |
| Environment | Where and with what build? | Production build, 4 vCPU, same region |
| Comparison | What is the reference? | Budget 300 ms, baseline 340 ms |
| Done | What makes the result actionable? | Delta outside noise, owner accepts |

Record the commit SHA, tool version and configuration next to the result.

## 2. Latency, throughput and saturation are different questions

- **Latency** is the time to complete one unit of work at a stated load. Report percentiles, not just the mean.
- **Throughput** is completed work per unit time at a stated error rate. A throughput number without an error rate is incomplete.
- **Saturation** is how close a constrained resource is to its limit (CPU, memory, connections, IOPS, queue depth).

Little's Law gives a sanity check for a stable system: `concurrency = throughput × latency`. If a closed-loop test holds concurrency at 20 and observes 50 ms latency, expected throughput is about 400 operations per second. A large mismatch means the measurement or the load model is wrong.

## 3. Percentiles and sample size

- p50 is the typical request; p95 and p99 describe the tail users remember. Report the percentile you were asked about and at least one tail value.
- A percentile is only as good as its sample. With `n` samples, the p99 is driven by roughly the slowest `n/100` observations. Under about 100 samples the p99 is effectively the maximum; label it as such.
- Prefer raw observations or histograms over pre-aggregated averages. If only averages exist, say that tail analysis is impossible.
- Report the spread. For three runs, give the median and the min–max range; for many runs, give a confidence interval or the interquartile range.
- Do not subtract two noisy numbers and call the difference an improvement. Compare the distributions and state whether the change exceeds run-to-run variance.

## 4. Coordinated omission

A closed-loop generator sends the next request only after the previous response returns. When the server stalls, the generator also stalls, so the stall is recorded once instead of being counted for every request that would have arrived during it. Tail latency is then under-reported.

Use an open-loop or arrival-rate generator when the question is tail behaviour under load. If only a closed-loop tool is available, say so and treat the tail as a lower bound.

## 5. Environment parity checklist

| Dimension | Must match for a valid comparison |
|---|---|
| Build | Production mode, minified or compiled, same flags |
| Runtime | Same language/runtime version and JIT settings |
| Hardware | Comparable CPU class, core count, memory limit |
| Data | Same schema, row counts, index state and distribution |
| Cache | Same cold/warm state; state which one |
| Network | Same region, latency and bandwidth profile |
| Load | Same arrival pattern, concurrency and duration |
| Dependencies | Same versions and connection pool sizes |

A laptop against a production budget is not a comparison. A dev server against a production build is not a comparison. A single-region test against a global p75 is not a comparison.

## 6. Benchmark hygiene

- Warm up the runtime, JIT, caches and connection pools; discard warmup iterations from the reported sample.
- Keep the result observable so the optimizer cannot delete the work. Accumulate a checksum, print a value, or use a harness that consumes the output.
- Avoid timing a single iteration with a low-resolution clock. Measure a batch and divide, or use a monotonic high-resolution timer.
- Isolate the variable. If you must change several things, use a design that can attribute the effect (A/B, staged rollout, paired runs).
- Run the control and treatment close together on the same machine to reduce drift from thermal throttling, noisy neighbours or background jobs.
- Record failures and timeouts. Excluding failed requests from latency makes a broken system look fast.
- Check resource counters (CPU, memory, GC, disk, network) during the run. A latency win that saturates memory is not a win.

## 7. Stage breakdown

When total time is over target, split it before choosing an optimization:

1. **Client** — DNS, connection, TLS, request queueing, download, parse, render, script execution.
2. **Edge or proxy** — routing, auth, rate limiting, cache hit or miss.
3. **Application** — queue wait, handler time, serialization, dependency calls.
4. **Data layer** — query planning, execution, lock wait, network round trips, pool wait.
5. **Asynchronous work** — queue backlog, retries, batch windows, third-party callbacks.

A trace with spans is the fastest way to attribute time. Without tracing, use logs with request identifiers and monotonic timestamps; do not infer stage costs from unrelated dashboards.

## 8. Reporting template

```markdown
# Performance measurement — <scope> — <YYYY-MM-DD>

- Decision: <what this informs>
- Metric: <name, unit, percentile>
- Target: <value and source, or "unset — owner question">
- Baseline: <value, runs, spread, commit>
- Result: <value, runs, spread, commit>
- Delta: <absolute and percent; inside or outside noise>
- Environment: <build, runtime, hardware, region, data, cache, load>
- Method: <tool and version, command, window, sample size>
- Status: within | over | unmeasured | inconclusive
- Evidence: <path to raw output>
- Limitations: <what was not measured and why>
```

## 9. Deciding that a result is inconclusive

Mark a result `inconclusive` when any of these is true:

- the delta is smaller than the observed run-to-run spread;
- the baseline and result used different builds, data, regions or load models;
- failures or timeouts were excluded without accounting for them;
- the sample is too small to support the requested percentile;
- the environment changed during the run (deploy, autoscaling, cache warmup, noisy neighbour).

An honest `inconclusive` is more useful than a false `within`.
