---
name: performance-budgets
description: "Define, record, measure and gate performance budgets for latency, Web Vitals, resources and unit cost. Use when a project needs agreed thresholds, a repeatable baseline, or a within/over-budget verdict. Does not optimize code or authorize production load tests."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: performance
  category: testing-quality
  kind: capability
---

# Performance budgets

A budget is a number with a scope, a unit, a percentile, a method and an owner. Without all five it is an opinion.

## Purpose and activation

Activate when the task is to:

- turn "fast enough" into agreed thresholds for API latency, page experience, bundle or resource size, or cost per unit;
- measure an existing system against budgets and report within, over, unmeasured or inconclusive;
- add a CI or release gate for bundle size, Lighthouse metrics or latency;
- establish a baseline before an optimization or capacity change;
- review whether a change regressed a budget.

Outcome: a documented budget set and an evidence-backed comparison that another engineer can reproduce.

## When not to use

- The cause of a regression is unknown and you need a profiler: use `performance-profiling` (planned).
- The task is to implement the fix and prove it: use `performance-optimization` (planned).
- The question is concurrency, saturation or headroom: use `performance-capacity` (planned).
- The user wants a full load or stress test: use `testing-load` (planned).
- The task is browser rendering or bundle optimization only: use `frontend-performance` (planned).
- The task is query or index tuning only: use `database-performance` (planned).
- The request is an invoice dispute or price negotiation without usage data: that belongs to finance or procurement.
- No one can own the target: facilitate the decision, but do not invent a budget and call it approved.

## Project discovery

1. **Budget source.** Look for a performance budget or SLO file (commonly `docs/perf/budgets.md`), SLO docs, product acceptance criteria, CI config and prior performance reviews. Record the path and owner.
2. **User journeys and scopes.** Which pages, endpoints, jobs or tenants matter, and which are excluded.
3. **Metrics already collected.** RUM and Core Web Vitals, APM latency, logs, build stats, cloud cost exports, Lighthouse CI. Note window, sampling, region and release.
4. **Toolchain.** Build command, package manager, Lighthouse, Playwright, k6, artillery or wrk availability, browser version, runtime version and CI runner.
5. **Environment.** Production build, device and network profile, region, cache state, data volume and instance class.
6. **Cost model.** Currency, billing period, allocation unit (request, order, tenant, GB-month, vCPU-hour), fixed versus variable cost, credits and tax treatment, data freshness.
7. **Constraints.** Approval for production measurement, PII in RUM, data residency, change freeze and test infrastructure budget.
8. **Acceptance criteria.** Which metrics gate a merge or release, warning thresholds, allowed variance, and who can change a budget.

If budgets are absent, create the table with `unset` values and an empty rationale. Ask the owner. A measurement without an approved target is a baseline, not a pass.

## Workflow

1. **Inventory candidate metrics.** Start from user journeys and business units, not from available dashboards. Keep a small set, typically three to seven, covering loading, interactivity, server latency, resources and cost.
2. **Define each budget completely.** Record metric, scope, unit, percentile or aggregation, device/network/region, measurement window, method and tool, budget value, warning threshold, owner, rationale and source. Use the template in `references/budget-method.md`.
3. **Set values with the owner.** Derive from an existing SLO, user research, an industry or competitor baseline, or the current baseline plus explicit headroom. State which. Never present a guess as a requirement; if the owner is unavailable, leave `unset` and mark the comparison blocked.
4. **Measure the baseline.** Use a production build and production-like conditions. For lab metrics run at least three times and report median plus spread. For field metrics use the agreed window (Core Web Vitals commonly p75 over 28 days) and state the sample. For cost, export actual usage and billing for the same period.
5. **Compare.** For each budget, assign `within`, `over`, `unmeasured` or `inconclusive`. Give the measured value, delta in absolute and percent terms, and the evidence path. Do not round a fail into a pass or hide an unmeasured metric.
6. **Report.** Write `docs/reviews/perf-<YYYY-MM-DD>.md` unless the project has a convention. Include method, environment, tool versions, run count, raw output location, the results table and open questions.
7. **Gate where it pays.** Put deterministic, low-noise budgets in CI (bundle size, build time, Lighthouse assertions on a stable page) as warnings first, then as blocking checks after the baseline is stable. Keep flaky field metrics out of blocking gates; alert on them instead.
8. **Maintain.** Re-baseline only by an explicit owner decision, record why, and keep the old value in history. Review budgets when the product, traffic mix or architecture changes.

### Budget classes and minimum methods

| Class | Example metric | Minimum method |
|---|---|---|
| Latency | p95 server response for `GET /api/items` | Same region, warmup, at least 20 samples for a quick check (more for a p95 gate); report p50/p95/p99, sample size and errors |
| Web Vitals | LCP, INP and CLS at p75 | Field RUM over 28 days; lab Lighthouse or Playwright three or more runs on mobile and desktop; INP is field-only, use TBT as a lab proxy |
| Resource | Initial JS gzip or brotli, image bytes, peak memory, build time | Production build; measure entry chunks and per-route payload; record the tool and compression |
| Cost | Currency per 1,000 requests or per order | Actual billing and usage for a stated period; allocate shared cost by a documented rule; state currency and date |

### Decision points

- **Field or lab budget?** Field budgets reflect users and are slower and noisier; lab budgets are reproducible and better for pull-request gates. Use field for user-facing SLOs and lab for per-change regression.
- **Warn or block?** Block only metrics with low run-to-run variance and a stable environment. Start with warnings and a documented ramp.
- **One global budget or per route?** Per-route and per-journey budgets catch regressions that an aggregate hides; use aggregates only for reporting.
- **Absolute or relative?** Absolute values are clearer for users; relative deltas suit noisy CI. Do not mix them in one gate without saying so.

## Correctness, security, performance and operations

**Correctness**

- A budget needs a scope and a percentile. "API latency 200 ms" is underspecified; "p95 of `GET /api/items`, server-side, EU region, 28 days" is testable.
- Measure the production build and the real path. Dev servers, debug flags, source maps and unminified bundles produce meaningless budget results.
- Compare the same commit range, data set, cache state and concurrency. Record the commit for baseline and result.
- A p95 from a small sample is not a p95. State the sample size; use more data or a non-parametric caveat for tails.
- Keep units consistent (milliseconds versus seconds, KB versus KiB, gzip versus brotli). Convert explicitly and label the unit.

**Security**

- Field RUM must not collect PII, tokens or full URLs containing secrets. Redact query strings and respect consent.
- Production load or synthetic measurement needs explicit authorization, bounded duration, a stop condition and an abort plan; never target a third party.
- Cost exports and billing data can reveal customer or contract details. Restrict access and aggregate before sharing.
- Do not weaken authentication, TLS, rate limits or validation to meet a budget. Report the conflict instead.

**Performance**

- Core Web Vitals pass at p75, not the average. LCP 2.5 s, INP 200 ms and CLS 0.1 are the current stable thresholds; verify before claiming compliance.
- Lighthouse cannot measure INP in the lab. Use TBT as a proxy and field INP for the real budget.
- Bundle budgets should cover initial route payload, not the sum of every chunk. Lazy-loaded code has a different budget.
- Cost per request must include the dominant drivers (compute, egress, storage, managed service) and state what is excluded.
- A budget that is always met provides no signal; one that is always missed gets ignored. Calibrate with the owner.

**Operations**

- Put budget results where the team already looks: CI summary, pull-request comment, dashboard. Keep raw artifacts for the retention period.
- Define the action on breach: warn, block merge, open a ticket or trigger a review. An alert with no owner is noise.
- Re-baseline after intentional architecture or traffic changes with a dated note. Never silently move the target.
- Track the cost of measurement itself (CI minutes, browser runs, load generators) so the gate stays proportionate.

## Failure modes and recovery

- **Invented budget.** Remove it, mark `unset`, ask the owner, and report the comparison as blocked.
- **One run or one region.** Re-run and add the missing region or device; report spread and caveat.
- **Dev build against a production budget.** Rebuild in production mode and discard the earlier comparison.
- **Average reported as p75.** Recompute from raw data if available; otherwise mark `unmeasured` and say why.
- **INP claimed from Lighthouse.** Replace it with field INP and use TBT only as a labelled lab proxy.
- **Comparing gzip to brotli or KB to KiB.** Normalise and relabel; rerun if the raw output is insufficient.
- **Cost from list price.** Recalculate from actual billing and usage; list price is a forecast, not a measurement.
- **Budget moved to make the result pass.** Revert it, record the original, and require an explicit owner decision for any change.
- **Flaky blocking gate.** Demote to warning, widen the sample or move the metric to monitoring; do not delete the budget silently.
- **Blocked or unverified work.** State the missing budget, data, approval or environment, what was measured, and what remains unknown. Never claim a pass from an unrun check.

## Verification and completion criteria

Use project-native commands and record output paths:

- Build: the project's production build command; record artifact location and tool version.
- Bundle and resources: `du -b`, `gzip -c file | wc -c`, or the bundler's stats output; state compression and whether sizes are per route.
- Lab Web Vitals: `npx lighthouse <url> --output=json --output-path=<file>` (Chrome required) or the project's Lighthouse CI or Playwright setup; run three times.
- API latency: the project's existing client, k6, artillery, wrk or a read-only script; warm up, record sample size, p50/p95/p99 and errors.
- Cost: billing and usage export for the stated period; show the allocation rule and currency.

Complete when:

- every budget row has metric, scope, unit, percentile or window, method, value, owner and source;
- each measured row has a status, delta, evidence path, tool version and environment;
- unmeasured and inconclusive rows say why and who can unblock them;
- another engineer can reproduce the report;
- any CI gate was observed on a real run, or is labelled proposed and untested.

Never write "within budget" from a single run or from a build you did not measure.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `performance` — family entry point; use when the question is broad or the metric is not chosen yet.
- `performance-profiling` (planned) — use when a budget is over and the cause is unknown.
- `performance-optimization` (planned) — use to implement and verify a fix against the budget.
- `performance-capacity` (planned) — use when the budget is limited by concurrency, saturation or headroom.
- `testing-load` (planned) — use for load-test design and execution beyond a simple latency sample.
- `observability` (planned) — use to instrument field Web Vitals, latency and cost signals.
- `frontend-performance` (planned) — use for browser rendering, bundle and image specifics.
- `database-performance` (planned) — use for query plans, indexes and pooling when the budget is database-bound.

Load the family plus this skill for a full measurement program; load only this skill for a threshold or gate task. If a related skill is not yet available, say so and use the method here.

## External recommendations

None. The budget method is provider-independent. A framework-specific guidance set may be used conditionally when the project already relies on it, but it does not replace the owner-approved budget, the measurement method or the safety rules here.

## Sources

- Google, *Web Vitals* (last updated 2024-10-31; LCP 2.5 s, INP 200 ms, CLS 0.1 at p75): https://web.dev/articles/vitals
- Google, *Lighthouse overview* and *Lighthouse CI* (checked 2026-12-07): https://developer.chrome.com/docs/lighthouse/overview
- Google, `web-vitals` library for field measurement (accessed 2026-12-07): https://github.com/GoogleChrome/web-vitals
- Google SRE, *The Site Reliability Workbook*, ch. 2 "Implementing SLOs" (accessed 2026-12-07; latency percentiles, error budgets, windows): https://sre.google/workbook/implementing-slos/
- FinOps Foundation, *FinOps Framework* (2026 edition; checked 2026-12-07; budgeting, unit economics and allocation): https://www.finops.org/framework/
- MDN, *Performance API* (accessed 2026-12-07; Navigation Timing, PerformanceObserver; browser support is version-dependent): https://developer.mozilla.org/en-US/docs/Web/API/Performance_API

Version-dependent note: verify thresholds, Lighthouse flags and browser support against the official page at the time of the claim.

## Reference map

- `references/budget-method.md` — full budget record template, derivation rules, comparison table and CI gate patterns. Load when creating or reviewing a budget set.
- `references/metric-definitions.md` — exact definitions, units, percentiles and pitfalls for latency, Web Vitals, resource and cost metrics. Load when a metric is ambiguous or contested.
