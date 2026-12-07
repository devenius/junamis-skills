---
name: performance
description: "Measure and improve system performance with evidence. Use when a task asks why something is slow, how to set or meet a latency, throughput, resource or cost target, or how to prove a performance change helped. Routes to budgets, profiling, optimization and capacity work."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: performance
  category: testing-quality
  kind: domain
---

# Performance

## Purpose and activation

Outcome: a decision about performance backed by a named metric, a repeatable measurement and a stated target. This family is the entry point when the request is broad ("the app is slow", "can this handle launch traffic?", "cut compute cost without hurting latency") or when the metric and method are not yet chosen.

Activate for:

- "Why is p95 latency 800 ms?" or "The checkout page feels slow."
- "Is this change faster?" after a refactor, dependency upgrade, query change or cache addition.
- "What should our budgets be?" or "Did we regress?"
- "How much load can one instance take?" or "What will this cost per order?"
- A performance section in a design review or an incident follow-up.

Do not activate for a pure correctness bug, a security review, or a capacity purchase with no measurement plan; use the adjacent discipline named below.

## When not to use

- The task is a correctness bug or a security review: use `software-engineering` or `security`.
- The work is only to define or measure an agreed threshold: use `performance-budgets`.
- The task is to find where CPU, memory or time goes inside one process: use `performance-profiling` (planned).
- The task is to implement and benchmark a specific fix: use `performance-optimization` (planned).
- The question is how much traffic, concurrency or headroom a system needs: use `performance-capacity` (planned).
- Users are currently failing: stabilise and roll back first; analyse performance afterwards.
- The task is browser-only bundle or rendering work: use `frontend-performance` (planned).
- The task is query plans or indexes: use `database-performance` (planned).
- The task is load-test design and execution: use `testing-load` (planned).
- The task is instrumentation design: use `observability` (planned).
- The request is to compare vendor list prices or negotiate a bill without usage data: that belongs to finance or procurement.

## Project discovery

Before measuring, establish:

1. **Question and decision.** What decision changes based on the result: ship, optimize, add capacity, or accept?
2. **Scope.** One user journey, endpoint, job, page, route, build artifact, tenant or service per measurement.
3. **Stack and versions.** Runtime, framework, database, build tool and browser. Read manifests and lockfiles rather than guessing.
4. **Existing targets.** SLOs, budgets, error budgets, product requirements and prior reviews. If none exist, say so; do not invent a target.
5. **Existing evidence.** RUM, APM, traces, logs, CI timings, cloud cost exports and prior benchmark files. Note the window, sample size, region and release.
6. **Environment.** Production build or dev server, hardware or instance class, CPU and memory limits, network profile, region, cache state, data volume and concurrency.
7. **Constraints.** Approval for production tests, PII in traces, data residency, change freeze, test cost and blast radius.
8. **Acceptance criteria.** The exact metric, percentile, direction, magnitude and conditions that make the task complete.
9. **Ownership.** Who owns the budget and who can approve a production test or a target change.

Record the baseline before changing code. If the user cannot provide a target or baseline, measure first and report a baseline as a finding, not as a pass.

## Workflow

1. **Frame the metric.** Choose one primary metric and its unit. Prefer user-facing latency (p50/p95/p99), throughput at a stated error rate, Web Vitals at p75, resource use (CPU, memory, bytes) or unit cost (currency per request, order or tenant). Name the start and end of the measurement.
2. **Set or locate the target.** Read the project's budget or SLO document. If it is missing, produce a draft with empty values and ask the owner. Never fill in a number the user did not approve.
3. **Build a representative baseline.** Use the production build, production-like data volume, the same region and comparable hardware. Warm up, run at least three times (more for noisy systems), and report median plus spread rather than one number.
4. **Localise before optimizing.** Break the total into stages: client and network, server, dependency, database, queue, third party. Use a trace or profiler to decide which child skill applies.
5. **Select the narrowest child.**
   - Define, record or gate a threshold: `performance-budgets`.
   - Find hot code, allocations, lock contention or I/O waits: `performance-profiling` (planned).
   - Have a located cause and an approved change: `performance-optimization` (planned).
   - Need headroom, concurrency limits, saturation or scaling: `performance-capacity` (planned).
6. **State a hypothesis and predicted effect.** "Removing this synchronous call should cut p95 by about X ms because it adds Y ms at the 95th percentile." If you cannot predict the direction, you are not ready to change code.
7. **Change one variable.** Keep a control run. Re-measure with the identical method and environment; compare distributions and error rates, not only means.
8. **Guard correctness and operations.** Run the functional tests, check error rate and resource use, and define rollback before any production change.
9. **Report evidence.** State metric, target, baseline, result, delta, method, environment, run count, date and status (`within`, `over`, `unmeasured`, `inconclusive`). A result without a method is not evidence.
10. **Close the loop.** Update a budget only by an explicit owner decision; record the new baseline and add a regression gate when the metric matters.

### Decision points

- **Field or lab?** Field data answers "are users affected"; lab data answers "can we reproduce and compare". Use both when the budget is user-facing.
- **Measure or optimize?** If the user asked only for a number, stop at a report. Optimization is a separate, approved change.
- **Single service or whole path?** Measure the whole user path first, then narrow. A fast service behind a slow dependency is still slow.
- **Fix or add capacity?** A code fix that lowers cost per request beats added capacity for a sustained load problem; capacity fits a proven saturation limit.

## Correctness, security, performance and operations

**Correctness**

- Benchmark the real code path and the production build. Disable debug instrumentation that changes timing, and account for caches, JIT warmup and connection pools.
- Compare like with like: the same commit except the intended change, same data, region and concurrency. Record the commit for both runs.
- Report distributions and confidence. A p95 from 20 samples is weak evidence; state the sample size and spread. Treat a difference smaller than run-to-run noise as inconclusive.
- Prevent the benchmark from being optimized away (dead-code elimination, unused results, constant folding). Assert on the result or use a harness designed for measurement.

**Security**

- Production load tests and profiling require explicit authorization, a bounded duration, a stop condition and an abort plan. Never point a load generator at a third party or an unowned endpoint.
- Traces, heap dumps and profiles can contain secrets, tokens and personal data. Collect the minimum, restrict access, and delete artifacts on a stated schedule.
- Do not expose profiling or metrics endpoints publicly, and do not paste raw customer data into a report. Aggregate and redact.
- Never weaken authorization, rate limits, input validation or TLS to gain speed. A faster insecure path is a regression.

**Performance**

- Prefer percentiles tied to a user journey over global averages. A mean hides the tail that users feel.
- Watch coordinated omission: a closed-loop generator that waits for each response under-reports tail latency. Use open-loop or arrival-rate tooling when the question is tail behaviour.
- Separate latency, throughput and saturation. Raising concurrency can lift throughput while wrecking latency.
- Treat cold start, cache miss, first request and the largest tenant as first-class cases, not outliers to exclude.
- A micro-benchmark win is not a product win until it appears in an end-to-end measurement.

**Operations**

- Define rollback and the monitoring window before deployment. Compare the same dashboard and budget before and after.
- Record cost and capacity impact. Saving 20 ms while doubling memory or spend may fail the real constraint.
- Keep the measurement reproducible: command, tool version, config, dataset and hardware belong in the report or a linked artifact.

## Failure modes and recovery

- **One run treated as truth.** Re-run at least three times, report the spread, and mark the result inconclusive if the delta is inside noise.
- **Dev build compared to a production budget.** Rebuild in production mode and repeat; discard the earlier comparison.
- **Laptop latency presented as user latency.** Name the measurement location and network; re-measure from a representative region or use field data.
- **Average-only reporting.** Add p95/p99 and the worst affected journey, and state how many samples are in the tail.
- **Optimizing before localising.** Stop, add a trace or profile, and return to step 4.
- **Several changes at once.** Revert to one variable, or use a controlled experiment that can attribute the effect.
- **Budget invented by the agent.** Remove it, label the field `unset`, ask the owner, and report the comparison as blocked rather than fabricating a pass.
- **Green benchmark, red users.** Check error rate, cache hit rate, payload size and the actual user path; a faster error is still an error.
- **Unsafe production test.** Abort, report the scope and duration, and require explicit approval before any retry.
- **Blocked or unverified work.** Say exactly what could not be measured and why, what evidence is missing, and what decision remains open. Never report a performance result you did not run.

## Verification and completion criteria

Verification is method-specific. Use the tool the project already has and record its version.

- Build the production artifact and record the command and output location.
- Run the chosen measurement at least three times, or use the project's established sample size, and keep the raw output.
- For a change, run the functional test suite and the same benchmark in the same environment; compare baseline and result.
- Confirm that error rate, resource use and cost did not regress beyond the stated constraint.
- Re-read the report: another engineer can reproduce the run from the recorded command, version, environment and data.

Complete when:

- one named metric has a target, or an explicit `unset` with an owner question;
- baseline and result use the same method and environment;
- the report states status, delta, run count, spread and evidence location;
- correctness tests pass and no security or operational constraint was violated;
- every unmeasured metric is listed as `unmeasured` with the reason.

Do not write "improved" without a before and after number, and do not claim a check passed unless it ran.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Family children — select by need, never load all:

- `performance-budgets` — define, measure and gate latency, Web Vitals, resource and cost thresholds. Use when the target or comparison is the task.
- `performance-profiling` (planned) — CPU, memory, allocation, lock and trace analysis. Use after localising to a process or stage.
- `performance-optimization` (planned) — evidence-driven change, benchmark design and regression gates. Use when the cause is known and a change is approved.
- `performance-capacity` (planned) — workload, concurrency, throughput and saturation. Use for headroom, scaling or limit questions.

Cross-domain, only when the task requires them: `frontend-performance` (planned) (browser rendering, bundles, images, hydration), `database-performance` (planned) (query plans, indexes, pooling), `testing-load` (planned) (load-test design and execution), `observability` (planned) (metrics, traces, logs and SLO instrumentation).

If a related skill is unavailable, use this skill's method and state the gap rather than inventing that skill's guidance.

## External recommendations

None. No external skill is required for baseline use; this method is provider- and framework-independent. If a project already relies on a verified framework-specific guidance set, treat it as conditional advice while this skill's measurement and safety rules remain authoritative.

## Sources

- Google, *Web Vitals* (last updated 2024-10-31; thresholds LCP 2.5 s, INP 200 ms, CLS 0.1 at p75): https://web.dev/articles/vitals
- Google, *Lighthouse overview* (checked 2026-12-07): https://developer.chrome.com/docs/lighthouse/overview
- Google SRE, *The Site Reliability Workbook*, ch. 2 "Implementing SLOs" (accessed 2026-12-07; latency SLOs, percentiles, error budgets): https://sre.google/workbook/implementing-slos/
- FinOps Foundation, *FinOps Framework* (2026 edition; checked 2026-12-07; budgeting and unit economics): https://www.finops.org/framework/
- Node.js, `perf_hooks` and CPU profile documentation (accessed 2026-12-07; version-dependent, check the project's runtime): https://nodejs.org/api/perf_hooks.html

Version-dependent note: thresholds, flags and APIs change. Verify the current official page before making a compliance claim.

## Reference map

- `references/measurement-method.md` — statistics, environment parity, percentile and coordinated-omission guidance, benchmark hygiene and a report template. Load when designing or reviewing a measurement.
- `references/routing.md` — selection matrix for the four children plus worked composition examples. Load when the request is broad or the user asks which skill to use.
