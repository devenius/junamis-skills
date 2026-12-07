# Metrics, percentiles and error taxonomy

## When to load this reference

Load this when you are deciding what to measure, how to express latency and errors, or how to prove saturation. Use it with [analysis](analysis.md) when you already have numbers and need to explain them.

## 1. Four families of evidence

| Family | Examples | Question it answers | Common misuse |
|---|---|---|---|
| Throughput | Completed requests per second, iterations per second, bytes per second | How much work was actually done? | Counting attempted requests instead of successful completions |
| Latency | p50/p95/p99/p99.9, max, timeout count | What did callers experience? | Reporting only the mean, or percentiles without sample counts |
| Errors | Rate and classes of failed requests | What fraction failed, and how? | Treating all non-2xx as one undifferentiated number |
| Saturation | Queue depth, pool wait, CPU, memory, disk, network, GC, file descriptors | What ran out first? | Reporting utilization alone and calling it saturation |

Report all four. A latency number without throughput and errors cannot distinguish a fast system from a system that stopped accepting work.

## 2. Throughput: offered versus achieved

Keep the two rates separate:

- **Offered rate** is what the scenario scheduled or what the generator intended to send.
- **Achieved rate** is what completed, or what the target actually received, in the measurement window.

If achieved is below offered, find out why before interpreting latency: generator saturation, client-side backlog, connection limits, timeouts, retries or an open-model arrival queue. A "passing" p95 at an achieved rate far below the target is a failed test of the intended workload.

For closed-loop tools, distinguish iteration rate from request rate. One iteration may contain several requests, think time or a login flow. State which denominator the budget uses.

## 3. Percentiles

A p95 is the value at or below which about 95% of samples fall. It is not the latency of 95% of users unless the sample is representative and the tail is measured correctly.

| Statistic | What it shows | Reporting rule |
|---|---|---|
| p50 | Typical experience | Pair with a tail; the median can look healthy during partial failure |
| p95 | Common budget point | State sample count and whether errors are included |
| p99 | Tail used for user-facing SLOs | A p99 over 100 samples rests on roughly one sample; increase the sample or soften the claim |
| p99.9 | Extreme tail and stall detection | Needs a large sample; often better served by max plus a timeout count |
| Max | Worst observed | Highly sensitive to one outlier; report with time and cause |
| Timeout count | Requests that never completed in budget | Never drop them from the denominator |

Rules:

1. Report the number of samples, not only the percentage.
2. Do not average percentiles across steps, instances or runs. Aggregate raw samples or a histogram and recompute.
3. Name the measurement point before comparing client-side and server-side percentiles; network, TLS, queueing and retries sit between them.
4. If a tool reports a summary rather than a distribution, check whether it can be merged; many client-side summaries cannot.
5. State whether failed and timed-out requests are included. A latency percentile over only successful requests can hide the worst experience.
6. Keep the raw output; a dashboard screenshot is not reproducible.

## 4. Coordinated omission

A closed-loop generator often waits for a response before starting the next request. When the target stalls, the generator stops offering the planned load. The stall then appears as a small number of very slow requests instead of as the many requests that would have been sent and would have timed out.

```text
Intended schedule:  request every 100 ms
Observed:           server stalls for 2 s
Closed loop:        sends about 1 request during the stall, then resumes
Open loop:          keeps scheduling; those requests queue, time out or fail
```

The closed-loop percentile describes the requests that were sent, not the experience of users who would have arrived during the stall. Correct by using an arrival-rate executor, by recording intended start time and measuring from it, or by explicitly documenting the bias. Do not "fix" coordinated omission by dropping the slow samples.

## 5. Error taxonomy

Classify errors before counting them. The classes have different causes and different meanings for the budget.

| Class | Examples | Usual meaning | Action |
|---|---|---|---|
| DNS / connect | Name resolution failure, connection refused, no route | Target or network unavailable, or generator misconfigured | Check target, DNS and network first; do not call it application capacity |
| TLS | Handshake failure, certificate or protocol error | Trust, version or SNI mismatch | Fix configuration; exclude from latency comparison until resolved |
| Timeout | Connect, read or overall deadline exceeded | Queueing, saturation or an unbounded dependency | Count as failure; correlate with server queue and pool metrics |
| Throttling | 429, 503 with retry guidance, quota exceeded | Deliberate protection or exhausted quota | Record status, retry policy and whether retries were counted |
| Client error | 400, 401, 403, 404, 422 | Bad script, auth, data or an expected negative case | Separate script/auth/data bugs from intended negative tests |
| Server error | 500, 502, 503, 504 | Application or dependency failure | Count as failure; inspect traces and dependency health |
| Protocol / payload | Malformed response, wrong content type, truncated body | Proxy, serialization or assertion failure | Treat as failed; a 200 with the wrong body is not success |
| Assertion | Unexpected body, missing field, slow-but-200 | Semantic failure | Count separately from transport success |

Report the denominator and retry policy. A rising error rate near the knee is often the first saturation signal.

## 6. Saturation signals

Use the USE method per resource: for every resource, check utilization, saturation and errors.

| Resource | Utilization | Saturation | Errors |
|---|---|---|---|
| CPU | Busy time, per core and total | Run queue, scheduler delay, throttling | Steal time, failed scheduling |
| Memory | Used versus limit, available | Paging, swap, allocation stalls, OOM kills | Allocation failures, restarts |
| Disk / volume | Busy time, IOPS, throughput | Wait queue, latency, fsync stall | I/O errors, full volume |
| Network | Bytes or packets versus capacity | Drops, retransmits, backlog, accept queue | Interface and protocol errors |
| Connection pool | Checked-out versus max | Wait time, queue length, acquisition failures | Timeouts, refused connections |
| Thread / worker pool | Busy workers versus capacity | Pending work, queue depth, rejection | Rejections, abandoned work |
| Database | Connections, CPU, locks, IOPS | Lock waits, slow queries, replication lag | Deadlocks, replication errors |
| Queue / broker | Publish and consume rate, depth | Consumer lag, age of oldest message | Dead letters, publish failures |
| Runtime | Heap, GC cycles and pauses | Allocation rate, pause time, stop-the-world | Out-of-memory, GC overhead |
| Downstream | Per-dependency latency and rate | Its pool, quota or queue | Its error rate, circuit-breaker state |

The first resource whose saturation rises while throughput stops rising is the bottleneck candidate. Confirm with a second signal and with the time the knee occurred. Utilization near a limit is a warning; saturation and errors are stronger evidence.

## 7. Budget and pass/fail expressions

Turn the approved budget into an explicit expression, for example:

```text
PASS if achieved_rate >= <target rate>
     and error_rate <= <approved allowance>
     and p95 <= <approved threshold>
     and no stop condition fired
```

Record whether the threshold is inclusive, over which window and for which request classes. If the tool supports abort-on-threshold, state that the abort is a safety net, not the analysis. A threshold failure is a result, not a reason to hide the run.

## Sources

- Grafana k6, *Thresholds* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/thresholds/
- Grafana k6, *Open and closed models* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Brendan Gregg, *The USE Method* (last updated 2017-08-24): https://www.brendangregg.com/usemethod.html
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- OpenTelemetry, *HTTP semantic conventions* (referenced 2026-12-07): https://opentelemetry.io/docs/specs/semconv/http/
- Prometheus, *Histograms and summaries* (referenced 2026-12-07; quantile aggregation limits): https://prometheus.io/docs/practices/histograms/
