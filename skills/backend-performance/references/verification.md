# Verification and proof

## When to load this reference

Load this when you must prove a backend change helped, decide whether a difference is real, or set a regression gate.

## 1. The comparison contract

A valid before/after holds everything constant except the change:

| Held constant | Why |
|---|---|
| Commit | One tip plus a config toggle or flag; record both SHAs |
| Workload | Same model, mix, ramp, duration and stop condition |
| Data | Same schema, volume, distribution and cache state |
| Environment | Same replicas, limits, region and dependency versions |
| Instrumentation | Same metrics, sampling and aggregation |
| Run order | Interleave or randomise baseline and treatment to reduce drift |

Run the baseline and treatment close together. Thermal throttling, noisy neighbours, deploys and autoscaling drift make a morning baseline incomparable to an afternoon result.

## 2. Choosing the comparison design

| Design | Use when | Limitation |
|---|---|---|
| Paired runs (A/B/A/B) | One service, controllable environment | Still exposed to time-correlated drift |
| Alternating flag | Behaviour can be toggled per request or cohort | Flag checks add cost; ensure both paths are real |
| Canary | Production change with a bounded cohort | Mixed traffic, cache sharing and low sample size for rare paths |
| Shadow traffic | Want production-like input without user impact | Duplicated side effects must be suppressed |
| Before/after on one build | Only a configuration change is possible | Config drift and cache warmth can confound |

A canary is evidence only if the cohort is comparable and the window includes the tail. Low-traffic endpoints may not accumulate enough samples for p99 in a short canary; state that.

## 3. Noise and significance

- Report the distribution, not one number. For three or more runs, give the median and range or interquartile range; for many runs, a confidence interval.
- Treat a delta smaller than the observed run-to-run spread as `inconclusive`. Do not round it into a win.
- With `n` samples, the p99 is driven by roughly the slowest `n/100` requests. Under about 100 samples, call it the maximum.
- Watch for selection effects: excluding warm-up is legitimate; excluding timeouts, 5xx responses or the slowest tenant is not.
- If the change trades latency for errors, report both. A p99 that improves because requests fail early is not an improvement.
- Repeat a surprising result before acting on it. One run that contradicts the model is a reason to check the harness.

## 4. Regression thresholds

Set thresholds with the owner; do not invent a percentage and call it a standard.

A threshold has four parts:

1. **Metric** — the percentile, throughput or resource, with unit.
2. **Comparator** — the baseline value or the SLO, and the same workload.
3. **Allowed change** — the noise band plus a deliberate margin, justified by observed run-to-run spread.
4. **Action** — warn, block the merge, roll back, or require review.

Thresholds that are tighter than the measurement noise create flaky gates and teach the team to ignore them. Thresholds that never fail are documentation, not a gate.

## 5. Ramp and soak tests

- **Ramp:** step the arrival rate in stages, hold each long enough for pools and queues to settle, and record the rate where latency departs from linear and errors begin. That knee is the capacity evidence.
- **Soak:** hold a representative rate for hours. Watch memory, connection count, queue depth, file descriptors and cache size for monotonic growth. A leak that takes four hours to matter cannot be found in a ten-minute test.
- **Spike:** jump from idle to peak to test admission control and recovery. The question is whether the service sheds load and returns to baseline, not whether every request succeeds.
- **Failover:** remove a replica or dependency during load. Verify that pools reconnect, retries stay bounded and latency recovers within the stated window.

Record the exact stage plan and the abort condition before starting.

## 6. Evidence pack

Keep these together so a reviewer can reproduce the claim:

- the load command, tool version and config;
- the commit SHA for baseline and treatment, plus the flag or config diff;
- raw result files or a link to the run, including errors and timeouts;
- the profiler or trace artifact that names the bottleneck;
- the dashboard query or metric export used for saturation;
- the environment description: replicas, CPU/memory limits, region, data volume, cache state;
- the report with baseline, result, delta, spread, status and rollback.

Redact secrets and personal data before attaching profiles, traces or query samples.

## 7. Rollback criteria

Decide in advance what makes the change unsafe:

- p99 or error rate exceeds the target for a sustained window;
- a new constraint appears: database CPU, connection refusals, queue growth, memory climb;
- correctness tests fail or a data-integrity check changes;
- downstream owners report impact;
- the canary cohort diverges from the control beyond noise.

Rollback is not failure; an unmeasured change left in place is. Record the previous pool sizes, timeouts, flags and replica counts so rollback is a concrete action.

## 8. Reporting language

Use precise status words:

| Status | Meaning |
|---|---|
| `within` | Result meets the target under the stated workload |
| `over` | Result exceeds the target; the change did not meet the goal |
| `improved` | Result moved outside noise in the intended direction, target may still be unmet |
| `inconclusive` | Cannot separate the change from noise or environment drift |
| `unmeasured` | No valid measurement exists; state why |

Never promote `improved` to `within` without checking the target, and never report a number from a run you did not perform.

## Sources

- Google SRE, *The Site Reliability Workbook*, ch. 2 "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- Google SRE, *Site Reliability Engineering*, ch. 21 "Handling Overload" (accessed 2026-12-07): https://sre.google/sre-book/handling-overload/
- Grafana k6, *Open and closed models* (checked 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* (checked 2026-12-07): https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
