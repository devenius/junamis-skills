# Reporting load results and their limits

## When to load this reference

Load this when you are writing the result, reviewing someone else's load report, or deciding whether a result can support a launch, regression or capacity claim. The report is part of the experiment, not an afterthought.

## 1. Report the question first

Open with the decision and the pass/fail rule. A reader who does not know what the run was for cannot judge whether the numbers matter.

```text
Question:      Does revision <rev> hold <budget> at <workload>?
Decision:      Launch / scale / accept / investigate further
Pass rule:     <metric> <comparison> <threshold>, error rate <= <allowance>, no stop condition
Status:        pass | fail | inconclusive | invalid | blocked
```

Use the status vocabulary consistently:

| Status | Meaning |
|---|---|
| `pass` | The approved rule was met, the workload was achieved and the generator was valid |
| `fail` | The rule was not met under a valid run |
| `inconclusive` | The run completed but the evidence cannot separate the result from noise, environment or a missing baseline |
| `invalid` | The generator, script, data or environment invalidated the measurement |
| `blocked` | Authorization, target, budget, data or monitoring was unavailable |

"Do not fail the run because the answer is inconvenient" and "do not pass it because the average looks good" are the same rule: report what the method supports.

## 2. Method block

| Field | What to record |
|---|---|
| Target | Environment, base URL or host, service, revision and deploy timestamp |
| Approval | Owner, window, methods, maximum load and abort authority |
| Tool | Name, exact version, plugins or extensions, generator hosts |
| Scenario | File path, commit or hash, and the exact invocation |
| Workload | Mix, methods, payloads, read/write ratio, auth, think time and exclusions |
| Arrival model | Open or closed, rate or users, ramp, hold and warmup rule |
| Data | Snapshot or seed, size, distribution, reset and cleanup |
| Environment | Instance class, replicas, limits, network path, flags and differences from production |
| Observability | Dashboards, metrics, traces and logs used, with their time window |
| Timeline | Start, end, each step, external events and any stop |

Pin the tool and scenario. A version range or "latest" makes the run unreproducible.

## 3. Results block

Report offered and achieved load separately, then the distribution and errors.

| Metric | Value | Notes |
|---|---|---|
| Offered rate | `<target>` | What the scenario scheduled |
| Achieved rate | `<observed>` | Completed or received; explain any gap |
| Duration at steady state | `<duration>` | Exclude or label warmup |
| Total requests | `<count>` | The denominator for every percentage |
| p50 / p95 / p99 / p99.9 | `<values>` | Include units; state whether failures are included |
| Max | `<value>` and time | Explain outliers or mark unknown |
| Timeouts | `<count>` and class | Never omit |
| Error rate | `<percentage>` and count | Break down by class |
| Error breakdown | DNS, TLS, timeout, 4xx, 5xx, throttling, assertion | Use the taxonomy in [metrics](metrics.md) |
| Saturation | First limiting resource and supporting signals | Utilization, queue or wait, errors |
| Downstream | Dependency latency, errors, lag or quota | Only if measured |

Never report a percentile without the sample count and the number of samples in the tail. Never report an error rate without the denominator and retry policy. Never present a single average as the latency result.

## 4. Saturation and bottleneck statement

State the evidence, the time window and the alternative explanations.

```text
At <step or time>, throughput stopped rising at <value> while p95 rose from <a> to <b>.
The first saturating resource was <resource>: <utilization/saturation signal> rose at <time>,
before the latency knee. <Second signal> confirms it. <Alternative explanation> was checked
and is <supported / not supported / unresolved>.
```

If you cannot show that the signal rose before the knee, call it a correlation, not a cause. If two resources moved together, say so and propose the experiment that separates them.

## 5. Validity and limits

List what the run does not prove. This section prevents a local result from becoming an unsafe generalization.

- **Workload coverage.** Endpoints, tenants, payloads, locales or write paths not exercised.
- **Scale.** Dataset, replicas, instance class, network path and quotas that differ from production.
- **Generator.** Whether it had headroom, whether it was distributed, and whether TLS or connection reuse matches real clients.
- **Duration.** Whether the run was long enough to expose leaks, queue growth, cache refresh or diurnal effects.
- **Failure behaviour.** That the target meets a budget says nothing about failover, degradation, recovery or data integrity under failure.
- **Environment.** Shared tenancy, noisy neighbors, sandboxed dependencies and feature flags.
- **Measurement.** Client versus server vantage point, clock skew, retry accounting and excluded samples.

A report that claims "production-ready" from one load run has overreached. Say what would be needed to support that claim.

## 6. Confidence

Use plain language tied to evidence:

| Confidence | Conditions |
|---|---|
| High for this environment | Valid generator, adequate samples, stable steps, repeatable baseline, saturating resource identified |
| Moderate | Valid run but one confounder, limited sample or a single execution |
| Low | Short run, noisy environment, unclear generator headroom or a large environment difference |
| None | Invalid or blocked; report the reason, not a number as a conclusion |

Repeat the run when the decision is expensive, the system is noisy or the result is close to the threshold. Report the spread across repetitions; a single run inside the noise band is `inconclusive`.

## 7. Next experiment

Recommend the smallest experiment that resolves the open question:

- repeat the same run to establish variance;
- add a step or extend the hold to confirm a knee;
- isolate one resource by changing capacity or configuration;
- add a downstream or trace measurement;
- run the missing soak, spike or failover scenario;
- move to an environment with production-like data or replicas.

Do not recommend a code fix you did not test. "The pool is the leading hypothesis; increase pool capacity and repeat step N" is a valid next experiment. "Add an index and it will be faster" is a guess unless the evidence supports it.

## 8. Review checklist

- [ ] Decision, budget and status appear before the numbers.
- [ ] Revision, tool version, scenario and exact command are present.
- [ ] Offered and achieved rates are separate.
- [ ] Percentiles include sample counts and the failure policy.
- [ ] Errors are classified and include the denominator.
- [ ] Saturation evidence names the first resource and the timeline.
- [ ] Generator validity is stated, not assumed.
- [ ] Environment differences and limits are explicit.
- [ ] Warmup and exclusions are stated.
- [ ] Cleanup and side effects are reported.
- [ ] No unrun scenario, unverified bottleneck or invented number is presented as fact.

## Sources

- Grafana k6, *Thresholds* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/thresholds/
- Grafana k6, *Open and closed models* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- Brendan Gregg, *The USE Method* (last updated 2017-08-24): https://www.brendangregg.com/usemethod.html
- OpenTelemetry, *HTTP semantic conventions* (referenced 2026-12-07): https://opentelemetry.io/docs/specs/semconv/http/
