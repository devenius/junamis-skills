# Blast radius and abort

## Why this file exists

Fault injection acts on real systems. The difference between a chaos experiment and an outage is the boundary around it, the stop conditions, and who can stop it. Design those before choosing a tool.

## Scoping the blast radius

Limit as many dimensions as the question allows:

| Dimension | Example limit | Mechanism |
|---|---|---|
| Environment | Dev or staging first | Separate account/cluster |
| Target | One deployment, one cell, one instance | Label or tag selector |
| Traffic | 1–5% of requests | Traffic split, canary |
| Tenant | One test tenant | Tenant routing |
| Zone | One of three zones | Topology selector |
| Duration | 10 minutes | Experiment timeout and schedule |
| Time | Business hours, no release window | Calendar and change freeze |
| Data | Read-only or isolated dataset | Permissions and fixtures |
| Concurrency | One experiment at a time | Lock or reservation |

Rules:

- Verify the selector matches exactly the intended set before injecting. Print or list the targets and check them.
- Use a dedicated account or cluster for early experiments.
- Do not stack experiments on the same target; residual state distorts the next result.
- Prefer reversible faults. If the fault cannot be removed deterministically, treat the experiment as a production change with a rollback.

## Production approval

Production experiments need, in writing:

- the owner who accepts the risk and the reason non-production cannot answer the question,
- the exact blast radius and duration,
- a control group,
- abort conditions and a kill switch that has been tested,
- on-call and dependent-team notification,
- a change record and, where required, a maintenance window,
- a rollback or fault-removal plan.

If any of these is missing, run in non-production or do not run.

## Abort conditions

Two kinds, both required:

**Automatic** — enforced by the tool or a watcher, tied to real signals:

- user error ratio above a threshold for a sustained window,
- p99 latency above a threshold,
- saturation above a threshold,
- queue depth above a threshold,
- SLO burn above a threshold,
- loss of observability (if you cannot see, stop).

Thresholds must be set from the baseline, not invented during the experiment. A stop condition should be stricter than the customer-impact threshold, not equal to it.

**Manual** — one named commander can stop for any reason. No committee, no second approval. The commander's judgement includes "this feels wrong".

## Kill switch

- It must work when the primary path is degraded: separate credentials, separate network path, a documented command.
- Test it before the experiment, not during.
- Know the difference between stopping new faults and removing existing ones. Stop usually removes the injected fault; verify.
- Keep a manual fallback if the tool's API is the thing that is failing.

## Monitoring the experiment

Assign roles:

- **Commander** decides to continue or stop.
- **Operator** runs the injection and removal.
- **Observer** watches steady state and abort thresholds, independent of the operator.
- **Scribe** records timestamps and events.

One person may hold several roles in a small team, but the observer must not be the person rooting for the experiment to succeed.

## If it goes wrong

1. Stop the experiment and remove the fault.
2. If user impact continues, declare an incident and hand over to `reliability-incident-response`.
3. Stabilise before investigating; do not debug mid-experiment.
4. Preserve evidence: timelines, metrics, logs, the experiment manifest.
5. Record that the experiment invalidated the hypothesis and treat the result as a finding, not a failure.
6. Do not rerun until the cause is understood and the abort conditions are improved.

## Blast-radius review checklist

- What is the worst realistic outcome of this fault, and can the boundary contain it?
- What shared fate exists between the target and the rest of the system (same database, identity, network, control plane)?
- Does the target hold data that writes could corrupt?
- Who is on call, and do they know?
- What happens if the experiment tool loses connectivity mid-run?
- Can the environment absorb the recovery load?
- Is the kill switch tested and reachable?
