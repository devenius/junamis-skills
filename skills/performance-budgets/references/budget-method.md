# Budget method

Use this reference to create a budget set, compare a measurement against it, or review a budget change. The goal is a record that another engineer can test without asking the author what the number meant.

## 1. Budget record template

Create one row per metric and scope. Do not merge scopes to reduce the row count.

```markdown
# Performance budgets

- Owner: <name or role>
- Last reviewed: <YYYY-MM-DD>
- Next review: <YYYY-MM-DD or trigger>
- Measurement plan: <link or path>

| ID | Metric | Scope | Unit | Aggregation | Environment | Window | Method / tool | Budget | Warn at | Status | Rationale | Source |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | Initial JS (gzip) | `/checkout` | KB | entry chunks | production build | per commit | bundler stats + gzip | unset | unset | unmeasured | owner to set | — |
| B2 | API latency | `GET /api/items` | ms | p95 | production, EU | 7 days | APM histogram | unset | unset | unmeasured | owner to set | — |
| B3 | LCP | checkout page, mobile | s | p75 | field, 4G | 28 days | RUM | 2.5 | 2.0 | unmeasured | user-facing target | web.dev |
| B4 | Cost per order | checkout service | USD | mean | production | calendar month | billing export | unset | unset | unmeasured | owner to set | — |
```

Rules:

- `Budget` is the value the owner accepts. `Warn at` is an earlier threshold that creates a signal before a breach.
- `Status` is filled by a measurement run, not at definition time.
- `Rationale` says why the number exists: SLO, research, baseline plus headroom, contractual requirement.
- `Source` points to the decision or document, not to a vendor blog that happens to list a number.
- Store currency and date with every cost budget. Store compression with every bundle budget.
- Leave unknown values as `unset`. An empty field is honest; a guessed field is not.

## 2. Deriving budget values

Use the first method that fits, and record which one you used.

### From an existing SLO

If the SLO says "95% of requests complete in under 300 ms", the budget is p95 = 300 ms. Keep the SLO's window (for example 28 days) and measurement point. Do not convert an SLO into a weekly lab budget without saying that the scope changed.

### From user research or a product requirement

If product or design states "the checkout must be usable on a mid-range phone on 4G", translate that into a metric and a percentile. Record the research or decision, not an invented number. If the requirement is qualitative, propose two or three candidate thresholds and ask the owner to choose.

### From a baseline plus headroom

Use this only when no user-facing target exists. Measure the current baseline with the production build and state the spread. The owner then chooses headroom (for example "do not regress more than 10% from the current median"). The budget is the baseline plus that explicitly chosen allowance. Never choose the headroom yourself and present it as a requirement.

### From an industry or competitor baseline

Use a published, dated source and state its population, device class and measurement method. Industry percentiles are not a substitute for the project's users. Mark the budget as provisional until the owner approves it.

### Cost budgets

1. Pick the unit that the business uses: per request, per order, per tenant, per GB processed or per active user.
2. Export total cost and the usage counter for the same complete period.
3. Allocate shared cost by a documented rule (traffic share, CPU share, revenue share). State the rule and its limits.
4. Compute cost per unit for at least three periods to see variance.
5. Set the budget from a margin or product target, or from the current unit cost plus an explicit allowance.
6. Record currency, billing period, tax and credit treatment, and what is excluded (support, one-off migration, committed-use discount).

A cost budget expressed only as a monthly total hides growth. Pair it with a unit-cost budget whenever usage changes.

## 3. Comparison statuses

| Status | Meaning | Required evidence |
|---|---|---|
| `within` | Measured value meets the budget under the stated method | Value, run count or sample, environment, evidence path |
| `over` | Measured value exceeds the budget | Value, delta absolute and percent, evidence path |
| `unmeasured` | No valid measurement exists | Reason and who can unblock it |
| `inconclusive` | A measurement exists but cannot support a verdict | Why: noise, mixed environments, small sample, excluded failures |

Do not use `within` when the measurement is missing. Do not use `over` for a difference inside run-to-run noise; use `inconclusive` and report the spread.

Delta rules:

- Absolute delta: `measured − budget`, in the budget's unit.
- Percent delta: `(measured − budget) / budget × 100`, labelled with the sign.
- For "lower is better" metrics, a positive delta is over budget. For throughput, define the direction explicitly.
- For cost, show both the unit delta and the projected monthly impact at current volume. Label the projection as a projection.

## 4. Run count, median and noise

- Lab measurements: at least three runs. Report the median and the min–max range. For a change, run the baseline and the treatment in the same session.
- API samples: at least 20 sequential requests for a quick check, or the project's established sample size. Warm up first and include errors in the report.
- Field metrics: use the agreed window. Core Web Vitals are commonly evaluated at p75 over 28 days; a shorter window is allowed but must be labelled.
- Define a noise floor before comparing. If the observed delta is smaller than the baseline range, the result is inconclusive.
- Do not average percentiles. Aggregate raw observations or use a histogram; the mean of daily p95s is not a p95.

## 5. CI gate patterns

Start with a warning, observe false positives for a few weeks, then block. A gate that flakes gets disabled, which is worse than no gate.

### Bundle-size gate

1. Build the production artifact.
2. Read the bundler's stats or the emitted files.
3. Measure the initial route payload with the agreed compression (gzip or brotli).
4. Compare against the budget in a machine-readable file (JSON or YAML).
5. Fail with the metric, budget, measured value and the largest contributing chunks.

Keep the budget file in the repository so a change is reviewable. Do not hard-code the number in a script.

### Lighthouse CI gate

- Run against a stable, representative page with a fixed device and network profile.
- Use three runs and assert on the median to reduce variance.
- Assert on metrics (LCP, CLS, TBT) rather than only the performance score; scores change with Lighthouse versions.
- Pin the Lighthouse version so a tool upgrade does not silently move the gate.
- Keep field metrics out of the blocking gate; use them for monitoring and review.

### Latency gate

- Prefer a staging environment with production-like data and a read-only endpoint.
- Warm up, send a bounded number of requests, and assert on p95 plus error rate.
- Never point a CI latency gate at production without explicit authorization and a blast-radius plan.
- If the endpoint mutates data, use a disposable tenant or do not gate on it.

## 6. Report template

```markdown
# Performance budget review — <scope> — <YYYY-MM-DD>

- Budget source: <path and owner>
- Environment: <build, runtime, hardware, region, data, cache>
- Tool versions: <versions>
- Runs: <count or sample size>; window: <window>
- Raw evidence: <paths>

| ID | Metric | Budget | Measured | Delta | Status | Notes |
|---|---|---|---|---|---|---|
| B1 | Initial JS (gzip) | 170 KB | 184 KB | +14 KB (+8.2%) | over | Largest chunk: vendor |
| B2 | API p95 | 300 ms | 275 ms | −25 ms (−8.3%) | within | n=20, warm cache |
| B3 | LCP p75 | 2.5 s | — | — | unmeasured | RUM unavailable |

## Findings

- <finding with evidence and severity>

## Open questions

- <budget to set, owner, decision needed>
```

## 7. Budget change control

A budget change is a product decision, not a test result. When a budget must move:

1. Record the old value, the new value, the date and the owner.
2. State the reason: architecture change, traffic mix, device support, cost model, error in the original.
3. Keep the history in the file or the review record.
4. Re-baseline after the change and note that the old comparison is no longer valid.
5. Never change a budget in the same commit as the code that breaches it without an explicit approval trail.

## 8. Review checklist

- Every row has an owner and a source.
- Units, percentiles and windows are explicit.
- Field and lab metrics are not compared as if they were the same.
- Bundle sizes state compression and whether they are per route.
- Cost rows state currency, period and allocation rule.
- Every measured row has an evidence path and a run count.
- Every `within` verdict is supported by a real run under the stated method.
- Every `unmeasured` or `inconclusive` row names the blocker.
- Blocking gates are stable, version-pinned and owned.
