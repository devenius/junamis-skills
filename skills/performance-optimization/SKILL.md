---
name: performance-optimization
description: "Make an evidence-driven performance change: locate the bottleneck, state a hypothesis, change one variable, benchmark before and after with the same method, and add a regression gate. Use when a cause is known or suspected and the task is to implement, compare or review an optimization, including algorithmic changes, caching, batching and constant-factor work."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: performance
  category: testing-quality
  kind: capability
---

# Performance optimization

## Purpose and activation

Outcome: a change that is justified by a measurement, verified by the same measurement, guarded by correctness tests, and protected by a regression gate or an explicit decision not to add one.

Activate for:

- "This endpoint is slow; here is the profile. Fix it and prove the fix."
- "Is this refactor actually faster, or just different?"
- "Should we cache this, batch it, or change the algorithm?"
- "Add a benchmark and a CI gate so this does not regress again."
- A review of a proposed optimization, cache or batching change.

Do not activate to find the cause from scratch (`performance-profiling`), to define a budget (`performance-budgets`), or to decide how much capacity is needed (`performance-capacity`).

## When not to use

- No bottleneck is located yet: use `performance-profiling` first; optimizing unmeasured code is guessing.
- The task is only to define, record or gate a threshold: use `performance-budgets`.
- The question is headroom, concurrency limits or scaling: use `performance-capacity`.
- The work is query plans, indexes or pooling: use `database-performance`.
- The work is browser rendering, bundle size or hydration: use `frontend-performance`.
- The system is failing now: stabilise and roll back first (`reliability`), then optimize.
- The request is "make it faster" with no metric, workload or acceptance criteria: stop and negotiate the metric first.

## Project discovery

Establish before changing code:

1. **Metric and budget.** The primary metric (p95/p99 latency, throughput at an error rate, CPU per request, allocations, bytes, cost per unit), its unit, the target and the time window.
2. **Baseline.** Commit, build mode, configuration, dataset, hardware, run count and spread. A baseline that cannot be reproduced cannot support a comparison.
3. **Workload.** Representative input sizes, data distribution, concurrency, cache state and tenant mix. Note the pathological cases: largest input, cold cache, first request.
4. **Where the time goes.** A profile, trace or timing breakdown that names the dominant stage before you choose a fix.
5. **Constraints.** Correctness invariants, API compatibility, memory ceiling, latency ceiling, security properties, rollout and rollback.
6. **Existing benchmarks.** Harness, version, how it is run, whether CI already gates it and how noisy it is.
7. **Acceptance.** The smallest effect that matters, the noise floor, and the evidence required to call the change a win.

Record the baseline before editing. If the user cannot supply a target, measure and report the baseline as a finding, not a pass.

## Workflow

1. **Pin the metric.** One primary metric, one unit, one percentile or aggregate. Add guardrail metrics (error rate, memory, p99, cost) that must not regress.
2. **Reproduce the baseline.** Use the production build and a production-like workload. Warm up, run at least three times (more for noisy systems), and record median plus spread. Keep the raw output.
3. **Localise.** Use a profiler or trace to attribute time, allocations or I/O to a stage, function or dependency. Stop when you can name the dominant cost and its share.
4. **Rank candidates.** For each: expected gain, confidence, effort, risk and blast radius. Prefer removing work over doing the same work faster, and algorithmic improvement over constant-factor tuning when the input can grow.
5. **State a hypothesis and a predicted effect.** "Replacing the per-item query with one batched query should remove N round trips and cut p95 by roughly the round-trip cost × N at this input size." If you cannot predict a direction, you are not ready to change code.
6. **Make the smallest change.** One variable at a time. Keep the control run. Do not mix a refactor with an optimization unless the refactor is required and separately justified.
7. **Guard correctness.** Run the functional suite, property tests and edge cases. An optimization that changes results is a bug, not a win.
8. **Re-measure with the identical method.** Same commit except the change, same data, environment, warmup and run count. Compare distributions, error rate and resource use, not one mean.
9. **Decide keep or revert.** Keep only if the effect exceeds the noise floor and guardrails hold. Otherwise revert and record what was learned. "No measurable change" is a valid result.
10. **Add a regression gate or explain why not.** Encode a threshold with margin over observed noise, run it on a stable environment, and make a failure actionable. A flaky gate will be disabled and protect nothing.
11. **Document.** Cause, change, before/after numbers, method, environment, sample size, remaining risk and rollback.

### Algorithmic versus constant-factor

- **Algorithmic:** changes the growth rate (for example a hash lookup instead of a nested scan, or one batch instead of N calls). Wins grow with input; verify at small and large sizes and watch memory.
- **Constant-factor:** removes overhead at the same complexity (allocation reuse, fewer copies, a faster serialization path, a tighter loop). Wins are bounded but often cheap and safe.
- **Amdahl's law:** if a fraction `p` of the time is improved by factor `s`, total speedup is `1 / ((1 - p) + p / s)`. Optimizing 10% of the time by 10x still caps the total at about 1.1x. Optimize the dominant share first.
- **Measure the right scale.** A constant-factor win may dominate at small inputs while an algorithmic win dominates at large ones. State the range you verified.

### Caching

- Cache only after the cost is measured and the result is expensive relative to the lookup.
- Define the key, invalidation, TTL, consistency requirement, memory bound and eviction.
- Measure hit rate on a real trace; a cache that misses is added latency and memory.
- Protect against stampede (single-flight, jittered TTL) and cold start.
- A stale cache is a correctness bug. If the data must be fresh, say so and do not cache it.

### Batching

- Batching trades per-item latency for throughput and lower per-item overhead. Name which one the user needs.
- Bound the batch by size and by time; an unbounded batch under low load adds unbounded delay.
- Keep partial-failure semantics explicit: retry the batch, the item, or neither.
- Measure the tail, not just the mean; batching commonly improves throughput while worsening p99.

## Correctness, security and operations

**Correctness**

- Assert on the result so the optimizer cannot delete the work (dead-code elimination, constant folding, unused-result elision).
- Compare like with like: same build mode, data, region, concurrency and commit.
- Report distributions and sample counts. A difference inside run-to-run noise is `inconclusive`.
- Check memory and resource use: a faster path that doubles memory may fail the real constraint.
- Run at the boundary inputs (empty, one item, maximum, malformed) as well as the average.

**Security**

- Never trade authorization, validation, rate limiting, TLS or password hashing cost for speed. A faster insecure path is a regression.
- Caches and benchmark artifacts can contain secrets or personal data; scope, redact and delete them.
- Do not use production traffic or credentials for a benchmark without explicit authorization.

**Operations**

- Define rollback and a monitoring window before deploying.
- Watch error rate, saturation and cost after the change, not only latency.
- Keep the benchmark reproducible: command, tool version, config, dataset and hardware in the record.
- A micro-benchmark win is not a product win until an end-to-end measurement shows it.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Optimizing unmeasured code | Effort spent, no effect on the metric | Return to a profile; rank by measured share |
| Benchmark harness artifact | Impossible speedup; work optimized away | Assert on results, use a benchmark framework, inspect generated code |
| Noisy environment | Results flip between runs | Pin CPU, close background work, increase runs, use medians and spread |
| Comparing different builds | "Before" was a debug build | Rebuild both in the same mode and re-run |
| Several changes at once | Cannot attribute the effect | Revert to one variable or use a controlled experiment |
| Mean-only reporting | Average improves, users still suffer | Add p95/p99, sample counts and the worst journey |
| Cache correctness bug | Stale or cross-tenant data | Invalidate by key and tenant, add a test, or remove the cache |
| Batch tail regression | Throughput up, p99 down | Bound batch time, re-measure the tail, choose based on the SLO |
| Flaky regression gate | CI red for unrelated noise, then disabled | Set a threshold above the noise floor, stabilise the runner, quarantine instead of deleting |
| Overfitting the benchmark | Win on one input, loss in production | Add representative and adversarial inputs; confirm end to end |
| Misleading micro-win | Faster function, unchanged request | Re-measure the whole path; report the micro result as partial |

Never report a change as faster without a before and after number from the same method. Report `inconclusive`, `no change` or `regressed` honestly.

## Verification and completion criteria

- The primary metric and guardrails, with targets, are written before the change.
- Baseline and result come from the same commit lineage, build, data, environment and run count.
- The raw benchmark output is kept and the summary reports median, spread and sample count.
- Correctness tests pass, including boundary inputs.
- Resource use and cost are checked against their constraints.
- The effect exceeds the noise floor, or the result is reported as inconclusive.
- A regression gate exists with a justified threshold, or the reason it was not added is recorded.
- The report names the cause, the change, the evidence and the remaining risk.

Complete when another engineer can reproduce both runs and reach the same keep-or-revert decision from the record.

## Related first-party skills

- `performance` — family entry when the metric or method is not yet chosen.
- `performance-profiling` — find the bottleneck before optimizing; use it first when the cause is unknown.
- `performance-budgets` — define the threshold and the gate this change must satisfy.
- `performance-capacity` — decide whether to optimize or add capacity for a sustained load problem.
- `testing-load` — end-to-end load evidence that the change matters under realistic traffic.
- `database-performance` / `frontend-performance` — when the bottleneck is queries, indexes, pools, rendering or bundles.
- `observability` — confirm the change in production with the same metric.
- `reliability` / `devops-deployment` — rollback, canary and deploy verification.
- `testing-unit` / `testing-property` — correctness coverage for the optimized path.

Load only what the task needs; relationships are advisory, not transitive.

## External recommendations

None. Use the installed benchmark framework and the project's own test suite. No external skill is required, and a tool default is not a substitute for a stated workload and threshold.

## Sources

- Google, *Web Vitals* (last updated 2024-10-31; checked 2026-12-08; LCP 2.5 s, INP 200 ms, CLS 0.1 at p75): https://web.dev/articles/vitals
- hyperfine, *command-line benchmarking tool* (README shows v2.0.0 in install examples; checked 2026-12-08; warmup, runs, statistical analysis and export): https://github.com/sharkdp/hyperfine
- pytest-benchmark documentation (v5.3.1, 2026-11-01; checked 2026-12-08; calibration, pedantic mode, comparison and JSON export): https://pytest-benchmark.readthedocs.io/
- Criterion.rs documentation (checked 2026-12-08; statistics-driven Rust micro-benchmarks and regression detection): https://bheisler.github.io/criterion.rs/book/
- Google Benchmark (checked 2026-12-08; C++ micro-benchmark support library): https://github.com/google/benchmark
- Node.js, *Command-line API* (`--cpu-prof`, `--heap-prof`, `--prof`; v26.14.0 docs; checked 2026-12-08): https://nodejs.org/api/cli.html
- Grafana k6, *Thresholds* (checked 2026-12-08; pass/fail criteria for load tests): https://grafana.com/docs/k6/latest/using-k6/thresholds/

Version-dependent note: benchmark-framework flags and defaults change between releases; the versions above were observed on 2026-12-08. Web performance thresholds evolve. No benchmark was executed for this skill.

## Reference map

| File | Load when |
|---|---|
| [Bottleneck method](references/bottleneck-method.md) | You need to localise a cost, rank candidates or decide what to optimize first. |
| [Optimization levers](references/optimization-levers.md) | You are choosing between algorithmic change, constant-factor work, caching, batching or concurrency. |
| [Benchmarking and gates](references/benchmarking-and-gates.md) | You are designing a benchmark, judging noise, comparing runs or adding a CI regression gate. |
| [Sources](references/sources.md) | You need the full source table, versions and verification dates. |
