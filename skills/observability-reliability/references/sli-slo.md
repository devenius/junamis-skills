# SLIs and SLOs

## When to load this reference

Load this when you must define a service level indicator, choose a target, compute an error budget, or write the policy that governs what happens when the budget is spent. It complements the main workflow with worked arithmetic and review checklists.

## 1. Define the boundary first

Write one paragraph naming:

- the user journey or contract being protected;
- the entry point and the success condition;
- the services and dependencies on the critical path;
- what is explicitly out of scope.

One journey per SLO. A target that covers everything produces an alert nobody can action. Keep internal admin paths, batch backfills and debug endpoints out unless a user depends on them.

## 2. Build the ratio

An SLI is `good events / valid events` measured over a window. Each part must be testable.

| Part | Question | Example |
|---|---|---|
| Good event | What counts as served correctly? | `GET /checkout` returns 2xx/3xx within 400 ms |
| Valid event | What is legitimately in scope? | Requests to `/checkout`, excluding probes |
| Window | Over what period? | Rolling 28 days |
| Source | Where is it measured? | Edge access logs, not client samples |
| Aggregation | How is it combined? | Ratio per window, then burn rate |

Rules:

- Measure at the point closest to the user that the team controls. Server-side latency hides network and edge failure; client samples hide nothing but are biased and lossy.
- Exclude synthetic probes, health checks, load tests and bot traffic from the user SLI. Measure them separately.
- State the aggregation explicitly. A daily average hides a fifteen-minute outage; use per-window ratios and burn rate.
- If the data cannot be collected yet, the SLI is `unmeasured`, not zero and not 100%.

## 3. Choose the SLI type

| Type | Good event | Typical source | Trap |
|---|---|---|---|
| Availability | Request succeeds | Edge or service metrics/logs | A 200 error page counts as success |
| Latency | Request completes within a threshold | Histogram or access log | Averaging percentiles across services |
| Quality | Response is correct or complete | Application assertion or business event | No oracle for correctness |
| Freshness | Data is newer than a bound | Pipeline watermark or timestamp | Measuring job success instead of data age |
| Throughput | Work completes at the required rate | Queue or batch counters | Ignoring backlog age |
| Durability | Accepted data is still readable | Read-back or reconciliation | Backup job status mistaken for restore |

Availability and latency are the common pair. Add quality or freshness only when a technically successful response can still be wrong or stale. Do not add a second SLO to the same journey unless it drives a different decision.

## 4. Handle low traffic honestly

Low volume makes a count ratio volatile: one failed request out of ten is a 10% error rate.

| Option | Use when | Cost |
|---|---|---|
| Longer window | Traffic is steady but sparse | Slower detection |
| Time-based SLI | Batch or pipeline intervals are meaningful | Requires an interval oracle |
| Synthetic traffic | Real traffic is too thin to alert | Coverage is partial |
| Combine related journeys | Services share a failure domain | One service's total failure can hide |
| Lower the SLO | A single failure has low user impact | Product decision and expectation change |

Never pad the denominator with synthetic or internal traffic while claiming it is the user SLI.

## 5. Operationalise the owner-approved target

1. Confirm the owner-approved target and its user/business rationale. If none is approved, return to `reliability` for the decision; do not invent a number.
2. Express it over the project's window: 28 days is common for rolling targets; calendar months simplify reporting but reset abruptly.
3. Check the architecture can keep the promise. A 99.99% target on a single-instance database is not a target; it is an unowned aspiration.
4. Compute the error budget: `1 - SLO`.
5. Write the policy, owner and review date.

| SLO over 28 days | Budget | Full-outage equivalent |
|---|---|---|
| 99.0% | 1% | 6 h 43 m 12 s |
| 99.5% | 0.5% | 3 h 21 m 36 s |
| 99.9% | 0.1% | 40 m 19 s |
| 99.95% | 0.05% | 20 m 10 s |
| 99.99% | 0.01% | 4 m 2 s |

Partial failure consumes the budget proportionally: at a 99.9% target, a full outage for 4 minutes consumes about 10% of the 28-day budget, while a 1% error rate for the same 4 minutes consumes about 0.1%.

## 6. Worked example

A checkout journey handles 2,000,000 valid requests per day and targets 99.9% availability over 28 days.

- Valid events: `2,000,000 × 28 = 56,000,000`.
- Error budget: `0.001 × 56,000,000 = 56,000` failed requests.
- Full-outage equivalent: `0.001 × 28 × 24 × 60 = 40.32 minutes`.
- At 5% of requests failing, burn rate is `0.05 / 0.001 = 50`; the budget is exhausted in `28 days / 50 ≈ 13.4 hours`.
- The 1-hour, 2%-budget page threshold is `0.02 × 28 × 24 / 1 = 13.44×` burn rate, not 14.4×.

Record the source, query, window, exclusions and calculation date next to the target.

## 7. Error-budget policy

The policy is the decision rule, not a slogan. Keep it short enough to apply during a release review.

| Budget state | Default action | Who decides |
|---|---|---|
| More than 50% remaining | Normal release cadence | Service owner |
| 25–50% remaining | Review recent burn; slow risky changes | Service owner |
| 10–25% remaining | Reliability work takes priority; require approval for high-risk releases | Engineering manager |
| Exhausted | Freeze risky releases until the budget recovers or the target is renegotiated | Owner plus stakeholder |

Exceptions need a named approver, an expiry and a recorded risk. Raising the SLO target to avoid a freeze is not an exception; it is a target change and needs the same review.

## 8. Review checklist

- [ ] One journey, one SLI, one owner.
- [ ] Good and valid events are defined in query terms.
- [ ] Exclusions are explicit and do not flatter the ratio.
- [ ] The denominator is non-zero and the data is complete for the window.
- [ ] The target is derived from user tolerance, not copied.
- [ ] Budget arithmetic reproduces from the stated window.
- [ ] The policy names the action and the approver.
- [ ] The review date and last architecture change are recorded.
- [ ] Unmeasured data is labelled, not replaced with a guess.

## Sources

- Google SRE, *The Site Reliability Workbook* (2018), ch. 2 "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- Google SRE, *Site Reliability Engineering* (2016), ch. 4 "Service Level Objectives" (accessed 2026-12-07): https://sre.google/sre-book/service-level-objectives/
- Google SRE, *The Site Reliability Workbook* (2018), Appendix A "Example SLO Document" (accessed 2026-12-07): https://sre.google/workbook/slo-document/
- Google SRE, *The Site Reliability Workbook* (2018), Appendix B "Example Error Budget Policy" (accessed 2026-12-07): https://sre.google/workbook/error-budget-policy/
- Prometheus documentation, *Histograms and summaries* (checked 2026-12-07; behaviour depends on the installed version): https://prometheus.io/docs/practices/histograms/
