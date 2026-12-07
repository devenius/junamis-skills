# Routing within the performance family

Use this reference when a request is broad, when the metric is unclear, or when a task has moved from measurement into diagnosis, change or capacity.

## 1. Selection matrix

| Signal in the request | Load | Expected output |
|---|---|---|
| "Set a budget", "did we regress", "is 2.5 s good" | `performance-budgets` | Budget record, measured comparison, warn/block decision |
| "Where is the time going", "CPU is at 100%", "memory grows" | `performance-profiling` | Profile or trace with a named hotspot and evidence |
| "Make it faster", "reduce cost", fix already located | `performance-optimization` | Small change, predicted effect, before/after benchmark |
| "How many users can it take", "when does it saturate", "add replicas" | `performance-capacity` | Load model, saturation point, headroom and scaling recommendation |
| "The API is slow" with no metric or scope | `performance` (this skill) | Framed metric, baseline, stage breakdown, child chosen |
| "The page is slow" with rendering or bundle focus | `frontend-performance` plus this family | Client-side diagnosis tied to a user-facing metric |
| "This query is slow" with database focus | `database-performance` plus this family | Query plan, index or pooling change measured end to end |
| "Run a load test" | `testing-load` plus `performance-capacity` | Test design, execution, percentile and saturation report |
| "Add metrics and traces" | `observability` | Instrumentation, SLO signals, dashboards and alerts |

A request may need two skills in sequence. Do not load the whole family to satisfy one narrow question.

## 2. Composition examples

### Example A — API p95 regression after a release

1. Frame: p95 of `GET /api/items`, server-side, production region, 7-day window, target 300 ms.
2. Baseline: compare the last release and the current release with the same APM query and traffic mix.
3. Localise: a trace shows the handler waiting on a database call. The database span is most of the delta.
4. Route: `performance-profiling` to confirm the wait is query execution, then `database-performance` for the plan. If the cause is query volume rather than plan shape, `performance-optimization` owns the batching change.
5. Verify: same APM query after the change; report p95, error rate and database CPU. Do not call it fixed from a local benchmark.

### Example B — Checkout page feels slow on mobile

1. Frame: LCP and INP at p75 for the checkout journey on mobile; current field and lab values.
2. Baseline: field data over 28 days, plus three lab runs on a defined device and network profile.
3. Localise: LCP is delayed by a hero image and a render-blocking script; INP is not lab-measurable, so use TBT as a proxy and inspect long tasks.
4. Route: `performance-budgets` to set the page budget, `frontend-performance` for image, bundle and hydration work, `performance-profiling` if a long task needs attribution.
5. Verify: field p75 after the release window and lab LCP/CLS/TBT on the same profile. Report both; lab alone does not prove user improvement.

### Example C — Launch capacity for a new endpoint

1. Frame: sustained requests per second at p95 under 300 ms and error rate under 0.5%, with a defined payload mix.
2. Baseline: single-instance throughput at increasing concurrency until latency or errors cross the limit.
3. Localise: CPU saturation versus connection-pool or downstream limit.
4. Route: `performance-capacity` for the load model and headroom, `testing-load` for execution if a full test is needed, `observability` for production signals.
5. Verify: repeat on the target instance class, state the safety margin, and record the cost per 1,000 requests.

### Example D — Compute cost is up 30% with flat traffic

1. Frame: cost per 1,000 requests for the service, current month versus the same month last year, same currency and allocation rule.
2. Baseline: billing export plus usage counters. Separate price changes, traffic mix, retries and idle capacity.
3. Localise: if CPU per request rose, profile; if requests per user rose, fix the client or caching; if instances are idle, capacity.
4. Route: `performance-budgets` for the unit-cost budget, then the skill that matches the cause.
5. Verify: cost per unit on a complete billing period after the change; do not extrapolate from a partial day.

## 3. Handoff contract

When handing to a child or adjacent skill, pass:

- the decision and the primary metric with its unit and percentile;
- the target and its source, or `unset` and the owner question;
- the baseline value, run count, environment and evidence path;
- the stage breakdown already established and what remains unknown;
- the constraints: production approval, data sensitivity, change freeze, rollback.

Do not re-derive the metric in the child. Do not let the child change the target to fit the result.

## 4. Anti-patterns

- **Loading all four children** because the word "performance" appeared. Pick the one that matches the decision.
- **Optimizing during a measurement task.** The user asked for a number; deliver the number and propose the change separately.
- **Choosing a tool before a metric.** Tool-first work produces dashboards that answer no question.
- **Using a micro-benchmark to close an end-to-end finding.** Confirm at the level where the budget applies.
- **Treating a family relationship as a dependency.** Related skills are advisory; the task decides what is needed.
- **Skipping the budget because it is inconvenient.** Record the gap and ask the owner; do not invent a threshold.
