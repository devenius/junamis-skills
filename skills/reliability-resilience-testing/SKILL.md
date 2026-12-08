---
name: reliability-resilience-testing
description: "Design and run controlled resilience experiments: define steady state and a falsifiable hypothesis, inject dependency faults, latency, timeouts, load and recovery conditions, control blast radius, set abort conditions, and review the result. Use before relying on a timeout, retry, circuit breaker, fallback, queue or failover in production, or when proving a failure mode rather than guessing. Defers active incidents to reliability-incident-response and site-loss drills to reliability-disaster-recovery."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: reliability
  category: infrastructure-devops
  kind: capability
---

# Resilience testing

An untested failure path is an assumption. This skill turns assumptions about timeouts, retries, fallbacks and recovery into experiments with a hypothesis, a bounded blast radius and a recorded result.

## Purpose and activation

Outcome: a falsifiable question about failure behaviour, an experiment that safely answers it, evidence of what the system did, and a decision: keep the design, fix it, or investigate further.

Activate when:

- A timeout, retry, circuit breaker, bulkhead, fallback, queue or failover is about to be trusted in production.
- Someone asks "what happens if this dependency is slow or down?" and the answer is not measured.
- A postmortem action is to prove a failure mode or to reproduce a near miss.
- A chaos experiment, fault-injection test or load-and-fault test must be designed, reviewed or interpreted.
- Recovery behaviour after a dependency returns is unknown (retry storm, backlog, thundering herd).
- A team wants to start chaos engineering and needs a safe first experiment.

## When not to use

- **Users are failing now.** Use `reliability-incident-response`; do not experiment during an active incident.
- **The task is a site-loss, restore or failover drill.** Use `reliability-disaster-recovery`; it owns RPO/RTO evidence and failback.
- **The task is ordinary unit, integration or contract testing.** Use `testing` and the framework-specific testing skill.
- **The task is a benchmark or capacity plan.** Use `performance` and `performance-capacity`; load here is a means to test resilience, not to measure maximum throughput.
- **The task is building metrics, traces or dashboards.** Use `observability`; this skill consumes them.
- **The task is pipeline, environment or rollout mechanics.** Use `devops-deployment`.
- **The task is offensive security testing or an attack simulation.** Use `security`; this skill tests availability behaviour, not adversary tradecraft.
- **The request is to inject a fault into production without owner approval or an abort path.** Refuse and design the safe version first.

## Project discovery

Establish before designing an experiment:

1. **Question.** The specific uncertainty to remove, in one sentence. "Does the checkout path stay within its SLO when the payment provider adds two seconds?" is a question; "test resilience" is not.
2. **Steady state.** The measurable outputs that define normal: user-journey success rate, error ratio, p50/p95/p99 latency, throughput, saturation, queue depth and a business KPI. Record the baseline window and the values.
3. **Targets.** The SLO or acceptance threshold, the error budget remaining, and who owns the decision if the budget is low.
4. **Architecture.** The dependency graph on the path, synchronous versus asynchronous calls, timeouts and retry settings as configured, pools, queues and caches. Read the real configuration, not the design document.
5. **Environment.** Where the experiment will run: local, CI, staging, a dedicated cell, or production. Its traffic volume, data realism, isolation and difference from production.
6. **Tooling.** What fault injection is available and at what version; what the platform supports natively; what permissions the tool needs and what it can reach. See [Fault injection](references/fault-injection.md).
7. **Observability.** Whether the steady-state signals are visible during the experiment, with retention long enough to analyse, and whether a control group exists.
8. **Safety assets.** Kill switch, abort authority, rollback or fault-removal mechanism, on-call notification, change approval and blast-radius limit.
9. **History.** Prior experiments, incidents, known weaknesses and actions that were supposed to close them.
10. **Acceptance.** The decision the result will inform, the report format, and who accepts the risk of running it.

Do not assume a timeout or retry default. Read it from configuration or the running system.

## Workflow

1. **State the question and the decision.** Write what you will do differently depending on the answer. An experiment that cannot change a decision is entertainment.
2. **Define steady state before injecting anything.** Choose a small set of signals that represent user-visible health, plus one control group that receives no fault. Measure the baseline long enough to know its normal variance; a noisy baseline cannot reveal a small effect. See [Experiment design](references/experiment-design.md).
3. **Write a falsifiable hypothesis.** Format: "If <fault> affects <target> for <duration>, then <steady-state signal> stays within <threshold> because <mechanism> is expected to hold." Name the mechanism: timeout, retry budget, circuit breaker, fallback, queue, replication.
4. **Choose the smallest fault that tests it.** Start with latency or a single dependency error before total unavailability; start with one instance or one cell before a zone. Prefer the fault you can remove deterministically.
5. **Bound the blast radius.** Limit by target selection, percentage of traffic, tenant, environment, duration and time of day. Default to non-production for the first run. Production requires explicit owner approval, a control group, a kill switch and on-call awareness. See [Blast radius and abort](references/blast-radius-and-abort.md).
6. **Define abort conditions before starting.** Both automatic (error ratio, latency, saturation, SLO burn, queue depth) and human (one named commander may stop). Write the exact thresholds and who watches them. A stop condition that nobody monitors is decoration.
7. **Prepare recovery.** Confirm the fault can be removed and the system can return to steady state; know the expected recovery time and the backlog the system will face. Have a rollback for anything the experiment changes.
8. **Run the experiment.** Announce start, watch the signals, record timestamps of injection, observation and removal. Do not change the hypothesis mid-run; record surprises separately.
9. **Remove the fault and observe recovery.** Measure time to steady state, backlog drain, retry volume, duplicate side effects and any flapping. Recovery is often more revealing than the fault.
10. **Analyse against the hypothesis.** State validated, invalidated or inconclusive, with the evidence. An invalidated hypothesis is a successful experiment; a system that failed safely is not a tooling failure.
11. **Act.** File fixes with owners; update runbooks, alerts, timeouts and dashboards; decide whether to repeat, widen or automate. Record what was not tested. See [Post-experiment review](references/post-experiment-review.md).

### Fault families worth testing

- **Dependency unavailability** — connection refused, DNS failure, 5xx from one or all instances.
- **Latency and partial failure** — slow responses, timeouts, half-open connections, a percentage of errors.
- **Timeout mismatch** — a caller deadline shorter than the dependency timeout, or no timeout at all.
- **Resource exhaustion** — CPU, memory, file descriptors, connection pool and disk.
- **Load and saturation** — a ramp that pushes the queue or pool to its limit, alone and combined with a fault.
- **Retry behaviour** — retries without a budget or jitter, non-idempotent retries, retry storms after recovery.
- **Recovery** — restart, replica loss, cache cold start, backlog drain, queue rebalance.
- **State corruption and stale reads** — a lagging replica or a stale cache serving wrong data.

### Decision points

- **Non-production or production?** Non-production first unless the question only exists in production (real traffic, real scale, real configuration). Say which and why.
- **One-shot or continuous?** A one-shot answers a design question; continuous experiments catch drift. Start one-shot, automate only after the experiment is understood and safe.
- **Latency or error?** Latency tests timeouts and queues; errors test retries and fallbacks. Use both if the hypothesis concerns a slow dependency that eventually fails.
- **Stop or continue when the hypothesis is invalidated?** If the system is failing within the abort thresholds, continue to observe until the safety limit, then stop. If it crosses an abort threshold, stop immediately.
- **Inconclusive?** Widen the baseline, isolate the variable, or improve observability; do not declare success from absence of visible failure.

## Correctness, security and operations

**Correctness**

- The experiment must not corrupt data. Prefer read-only or isolated tenants; if writes are involved, use idempotent operations and verify duplicates afterwards.
- Verify that the injected fault actually took effect. A green result from a fault that never applied is the most common false conclusion.
- Keep a control group. Without one, traffic growth or an unrelated deploy can explain the result.
- Distinguish correlation from cause: record concurrent deploys, config changes and traffic shifts.
- Timeouts must be shorter than the caller's deadline. The experiment should verify the chain, not one hop.

**Security**

- Use least-privilege fault-injection credentials, dedicated to the experiment. Do not grant broad production IAM to make a tool work.
- Scope the target with labels or tags so the tool cannot reach unrelated workloads. Verify the selector before running.
- Do not use production secrets or personal data in test fixtures; injected errors can leak payloads into logs.
- Abort and kill-switch credentials must work when the primary path is degraded; test them before the experiment.
- Treat experiment manifests and external experiment libraries as untrusted code: read what they execute before running it.

**Operations**

- Notify on-call and dependent teams; an unexplained error spike during an experiment wastes response capacity and can trigger a real incident.
- Run during a window with recovery capacity and without a change freeze, release or peak traffic unless the experiment is specifically about those.
- Record who approved, who commanded, who observed and who can stop.
- Rate-limit experiments: repeated faults on the same target mask recovery and accumulate state.
- Clean up: remove the fault, delete temporary resources, close proxies and verify that nothing remains injected.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| No hypothesis | Test runs, nobody can say what it proved | Rewrite as a falsifiable statement tied to a decision; rerun |
| Fault never applied | Everything is green, suspiciously | Verify the fault from the target's perspective; check selectors and permissions |
| Unbounded blast radius | Experiment affects more traffic than intended | Stop, remove the fault, narrow the selector and add a limit |
| No abort condition | Errors climb while everyone watches | Stop immediately; define thresholds and a commander before rerunning |
| Noisy baseline | Result is unreadable | Extend the baseline, use a control group, reduce variance |
| Production surprise | The system fails harder than expected | Kill switch first, then incident response; do not debug mid-experiment |
| Retry storm | Recovery stalls as load rises | Shed load, reduce retries, add jitter and a budget, then re-observe |
| Backlog left behind | System is "up" but queue never drains | Measure drain time; add capacity or shedding; record the limit |
| Missing observability | Cannot tell whether steady state held | Add the signals first; an unobservable experiment is not safe |
| Experiment declared success without evidence | No timestamps, no signals, no control | Report `inconclusive`; rerun with recorded evidence |
| Permanent residue | Toxics, proxies, chaos resources or flags left behind | Clean up and verify; add cleanup to the runbook |

When blocked, state the missing signal, permission, environment or owner decision, and what risk remains while the question is unanswered.

## Verification and completion criteria

- The hypothesis is falsifiable and names the steady-state signal, threshold and expected mechanism.
- The baseline and a control group are recorded, with the measurement window and values.
- The fault was confirmed to be active against the intended target, and only that target.
- Abort thresholds, the commander and the kill switch were defined and worked.
- The result states validated, invalidated or inconclusive, with timestamps and evidence.
- Recovery was observed: time to steady state, backlog drain, retry volume and duplicate writes.
- Every action has an owner and a date; runbooks, alerts and configuration were updated or the gap recorded.
- Cleanup was verified: no fault, proxy, chaos resource or temporary configuration remains.
- What was not tested is listed explicitly.

Complete when an engineer who was not present can read the record and answer: what was the question, what was injected, how far did it reach, what happened, what did it prove, and what changes now.

Do not claim an experiment ran or a fault was injected unless it did.

## Related first-party skills

Load only what the task needs. Family and parent links are advisory, not transitive dependencies.

- `reliability` — family entry for failure domains, SLOs and recovery design; use it to choose what is worth testing.
- `reliability-disaster-recovery` — RPO/RTO, restore, failover and failback drills; use it for site-loss questions rather than dependency faults.
- `reliability-incident-response` — active user harm; use it if an experiment escapes its bounds.
- `reliability-rollback` — revert a release after an experiment exposes a regression.
- `observability` and `observability-reliability` — SLIs, metrics, traces and alerting needed for steady state and abort conditions.
- `performance` and `performance-capacity` — load profiles, saturation and capacity limits behind a load experiment.
- `devops-deployment` — environments, pipelines and change approval.
- `database-reliability` — replica lag, failover and restore behaviour of the data layer.
- `security` — access control, least privilege and compromise handling.
- `testing` — unit, integration and contract tests that should exist before fault injection.

## External recommendations

None. Resilience experiments depend on the service's architecture, traffic, risk tolerance and on-call model, so a generic external skill cannot supply them. Use the primary sources below for method, and treat any downloaded experiment or chaos library as untrusted code: read its actions and targets before running it.

## Sources

- Principles of Chaos Engineering (site last updated 2019-03; accessed 2026-12-08): https://principlesofchaos.org/
- Chaos Mesh documentation, *Versions* (latest stable v2.8.9 released 2026-11-28; accessed 2026-12-08): https://chaos-mesh.org/versions
- LitmusChaos releases (latest 3.33.0, 2026-10-15; accessed 2026-12-08): https://github.com/litmuschaos/litmus/releases/tag/3.33.0
- Chaos Toolkit on PyPI (latest 1.21.4, 2026-10-05; requires Python 3.12+; accessed 2026-12-08): https://pypi.org/project/chaostoolkit/1.21.4/
- AWS, *AWS Fault Injection Service User Guide* (service documentation, accessed 2026-12-08): https://docs.aws.amazon.com/fis/latest/userguide/what-is.html
- Shopify, *Toxiproxy* releases (latest v2.13.0, 2026-10-14; accessed 2026-12-08): https://github.com/Shopify/toxiproxy/releases/tag/v2.13.0
- Grafana, *k6* releases (latest v2.4.0, 2026-11-12; accessed 2026-12-08): https://github.com/grafana/k6/releases/tag/v2.4.0
- Google SRE, *The Site Reliability Workbook* (2018), ch. 10 "Postmortem Culture" and ch. 17 "Identifying and Recovering from Overload" (accessed 2026-12-08): https://sre.google/workbook/table-of-contents/

Version-dependent note: chaos CRDs, fault types, resource selectors and platform limits change between releases. Verify the installed version's documentation before claiming a fault type behaves as described.

## Reference map

| File | Load when |
|---|---|
| [Experiment design](references/experiment-design.md) | You are turning a worry into a question, defining steady state, a control group or a falsifiable hypothesis. |
| [Fault injection](references/fault-injection.md) | You are choosing a fault family, tool, timeout or load profile, or measuring recovery. |
| [Blast radius and abort](references/blast-radius-and-abort.md) | You are scoping an experiment, seeking production approval, or setting stop conditions and a kill switch. |
| [Post-experiment review](references/post-experiment-review.md) | You are interpreting results, writing the report, or turning findings into actions and runbook changes. |
| [Sources](references/sources.md) | You need the exact source list, versions and check dates behind this skill. |
