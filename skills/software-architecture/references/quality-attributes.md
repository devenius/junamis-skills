# Quality attributes and fitness functions

## When to load this reference

Load when goals are vague ("fast", "highly available", "secure"), when drivers must be ranked, or when the architecture needs checks that reveal drift. Also load before an architecture review or a scaling decision that lacks a measurable baseline.

## 1. Turn adjectives into scenarios

A useful quality attribute scenario has six parts:

| Part | Question |
|---|---|
| Source | Who or what causes the stimulus: a user, a scheduled job, another service, an attacker, a region failure. |
| Stimulus | The event or condition: a request burst, a malformed payload, a node loss, a schema change. |
| Artifact | The part of the system affected: checkout API, search index, primary database. |
| Environment | The state during the stimulus: normal load, peak, degraded dependency, deployment in progress. |
| Response | The observable behavior required: request succeeds, queue drains, failover completes. |
| Measure | The numeric bound: p95 latency, error rate, recovery time, data loss window, cost per transaction. |

Example shape, not a project claim: "During a 3x peak (environment), checkout requests (artifact) from mobile clients (source) complete with p95 under 400 ms and error rate under 0.5% (response and measure)."

If a target has no number and no observation method, it is a preference. Keep it, but do not use it to justify an expensive structure.

## 2. Rank and expose conflict

- Choose the three to five attributes that genuinely drive this decision. More than that usually means the problem is not framed.
- State the tradeoff explicitly: consistency versus availability, latency versus cost, isolation versus operational simplicity, time to market versus extensibility.
- Name who owns the tradeoff when attributes conflict. An architecture skill cannot decide that a business accepts more downtime.
- Distinguish **must**, **should** and **nice to have**. A design that satisfies ten nice-to-haves but misses one must is worse.

Common conflicts:

| Conflict | Resolution direction |
|---|---|
| Strong consistency versus independent availability | Keep the invariant inside one boundary, or define the user-visible behavior during divergence. |
| Low latency versus independent deployment | Count network hops and fan-out; consider coarser services or caching. |
| Fault isolation versus operational cost | Isolate only the failure domains that have a credible blast radius and an owner. |
| Elastic scale versus cost predictability | Use measured utilization and a budget; cap autoscaling and state the cost ceiling. |
| Security versus delivery speed | Treat required controls as constraints, not negotiable features; defer only with named risk acceptance. |

## 3. Capacity model inputs

Do not accept a traffic number without its source. Collect:

- current requests per second and peak-to-average ratio, measured;
- payload sizes and fan-out per request;
- active users, concurrency and session duration;
- data volume, growth rate, retention and read/write ratio;
- batch and backfill windows that share the same resources;
- dependency quotas and connection limits;
- cost per request, per GB stored and per egress GB.

Use ranges and label projections. A capacity model that shows the bottleneck is more useful than a precise forecast with no basis.

## 4. Fitness functions

A fitness function is an executable or reviewable check that tells you whether an architectural property still holds. Define it with the decision, not after drift appears.

| Property | Example check | Failure signal |
|---|---|---|
| Module boundaries | Dependency rule test or import lint forbids a cross-module reference. | Build fails on a new edge. |
| Interface compatibility | Consumer-driven contract test against the published schema. | Provider change breaks a consumer. |
| Latency budget | Load test asserts p95 for the top scenarios. | Budget exceeded at the target load. |
| Availability | Synthetic probe and error-budget burn alert. | SLO burn rate above threshold. |
| Data ownership | One writer per store; access review or policy check. | A second service writes the same data set. |
| Security boundary | Authorization test at the resource-owning service. | A bypass path succeeds. |
| Evolvability | Time to deploy one module independently, measured. | A "small" change requires a coordinated release. |
| Cost | Unit cost per transaction or per tenant, tracked monthly. | Cost grows faster than usage. |

Prefer checks that fail automatically. A review checklist is a fallback when automation would cost more than the risk it covers.

## 5. Review technique (ATAM-lite)

Use a structured discussion when the decision is expensive or stakeholders disagree:

1. Present the business drivers and the proposed architecture.
2. Walk the ranked quality attribute scenarios.
3. For each, identify **sensitivity points** (one component strongly affects the response) and **tradeoff points** (one choice affects several attributes in opposite directions).
4. List risks, non-risks and assumptions.
5. Record the risk themes and the owner of each follow-up.
6. Revisit only when a driver, constraint or measured result changes.

This is a discussion aid, not a certification. Do not claim a formal assessment was performed unless it was.

## 6. Verification and reporting

Report for each driver:

- the scenario and measure;
- the evidence available now (measurement, prototype, load test, production data);
- the evidence still missing and how to obtain it;
- the fitness function that will detect drift;
- the review trigger: date, load threshold, cost threshold, failed check, version end-of-life, incident or organizational change.

Never present a target as a measurement. Never report a load test, restore or failover as passed unless it was run against the relevant environment and the result is recorded.

## Sources

- Bass, Clements and Kazman, *Software Architecture in Practice*, 4th ed., 2021, quality attribute scenarios and tactics.
- Kazman, Klein and Clements, *ATAM: Method for Architecture Evaluation*, Software Engineering Institute, 2000.
- Ford et al., *Software Architecture: The Hard Parts*, 2021, tradeoff and sensitivity analysis.
- Google SRE Book and Workbook, SLO and error-budget practice, accessed 2026-12-07.
- Nygard, *Release It!*, 2nd ed., 2018, for failure and stability patterns.
