# Safety, approval and stop conditions

## When to load this reference

Load this before any run against a shared, staging or production-adjacent target, and whenever you need to define authorization, a kill switch, stop conditions or cleanup. It does not replace the target owner's change-control process.

## 1. Non-negotiable rules

- Name the exact target. Never infer production from a URL shape, and never load-test a host you do not own or have written permission to test.
- Default to read-only. No write, delete, payment, email or destructive path without explicit approval and a tested cleanup or rollback.
- Never use real payment cards, production personal data or live customer credentials. Use synthetic identities and approved test data.
- Define a kill switch and stop conditions before the first request, and make sure the person watching the run can use them.
- Stop on data corruption, user-visible production impact, a shared-environment incident or any signal outside the approved envelope. Report the stop; do not finish the benchmark.
- A load test is not an authorization to bypass rate limits, WAF, quotas, authentication or tenant isolation.

## 2. Approval record

Write this down and have the target owner confirm it. A chat message that says "go ahead" without scope is not enough for a shared or production-adjacent system.

| Field | Content |
|---|---|
| Decision | What the run will decide and who consumes the result |
| Target | Environment name, base URL or host, service and revision |
| Owner | Person accountable for the target and the person authorizing the run |
| Window | Start, end, time zone and blackout periods |
| Methods | Allowed HTTP methods, paths and auth scope |
| Maximum load | Peak rate or concurrency, ramp shape and duration cap |
| Data | Dataset, synthetic or masked status, write policy, cleanup |
| Blast radius | Shared dependencies, downstream quotas, other tenants, cost cap |
| Monitoring | Dashboards, alerts and the person watching during the run |
| Abort | Who may stop, how, and what "restored" means |
| Rollback | Action if writes, queues or scaling side effects occur |

If any field is unknown, the run is `blocked`, not "probably fine".

## 3. Target classification

| Target | Default permission | Conditions |
|---|---|---|
| Local or disposable container | Allowed within the project's rules | Still avoid real data and uncontrolled cost |
| Ephemeral preview environment | Read-only; writes only with owner approval | Confirm it is isolated from shared data and third parties |
| Dedicated performance environment | Approved scenario, including writes if isolated | Match production shape; own the cleanup |
| Shared staging | Read-only by default; low rate and off-peak | Notify other teams; expect noisy neighbors; stop on their impact |
| Production, read-only | Only with explicit written authorization | Use a scoped identity, bounded rate, monitoring and abort authority; reads can still cost money and hold locks |
| Production, write or payment path | Refuse by default | Requires explicit approval, synthetic data, idempotency, rollback and often a separate environment; never live cards |
| Third party or unowned endpoint | Refuse | Point to the vendor's sanctioned performance-test process, if any |

"Read-only" reduces risk; it does not remove it. Expensive queries, cache misses, autoscaling and log volume can still affect users.

## 4. Kill switch

Choose at least one mechanism that works independently of the test script, and test it before the measured run.

| Mechanism | Strength | Check before the run |
|---|---|---|
| Tool abort or stop command | Fast, local to the generator | Operator knows the command; a practice abort works |
| Rate limit or traffic policy at the entry point | Independent of the generator | Policy is correct and does not affect other traffic |
| Remove or block generator egress | Strong containment | Firewall or security-group change is approved |
| Feature flag or dependency disable | Useful for write paths | Flag is tested and does not corrupt data |
| Scale-down or drain of the target | Last resort | Owner approves; recovery path is known |

Record who holds the kill switch, how they are contacted, and the expected time to stop. A kill switch that has never been exercised is a plan, not a control.

## 5. Stop conditions

Define conditions as explicit comparisons, not adjectives. The values come from the budget, the owner and the environment's tolerance; do not invent them.

| Condition | Example form | Action |
|---|---|---|
| Error budget breach | Error rate above `<approved allowance>` for `<window>` | Stop the step and report |
| Latency breach | p95 above `<approved threshold>` while achieved rate is at target | Stop if continuing adds no information or risks users |
| Saturation | Queue or pool wait above `<approved limit>`, or sustained saturation | Stop before collapse |
| Downstream harm | Dependency error rate, lag or quota crosses `<limit>` | Stop and notify the dependency owner |
| Production impact | Any user-visible error, latency or support signal | Stop immediately; treat as an incident |
| Data damage | Duplicate writes, corruption, stuck queue or leaked test records | Stop, contain, invoke cleanup and report |
| Autoscaling thrash | Repeated scale-out/in or capacity exhaustion | Stop; the test is changing the environment |
| External event | Deploy, failover, backup or another team's incident | Pause or stop; record the event |
| Human instruction | Any authorized operator says stop | Stop without debate |

Put the stop conditions in the run plan and read them aloud before starting. During the run, one person owns the decision to stop.

## 6. Monitoring and communication

- Watch the target and its critical dependencies, not only the generator's summary.
- Keep a shared timeline: run start, each step, deploys, alerts, scale events and stop.
- Tell the on-call or environment owner that the run is happening and how to reach you.
- Do not rely on the load tool's dashboard as the only evidence; server-side metrics and traces must be live.
- If monitoring is missing, reduce the scope or postpone. Running blind on a shared system is not a valid experiment.

## 7. Cleanup and side effects

| Side effect | Check | Cleanup |
|---|---|---|
| Test records | Count, ownership tag, referential integrity | Delete by tag or restore the snapshot |
| Queues and topics | Depth, dead letters, consumer lag | Drain, purge test messages or restore |
| Caches | Warm or poisoned keys | Invalidate or restore the intended state |
| Autoscaling | Desired and actual capacity | Return to the approved baseline |
| Feature flags | Temporary toggles | Restore documented state |
| Credentials | Scoped tokens or sessions | Revoke and remove from the scenario file |
| Cost | Requests, egress, storage, third-party calls | Record and compare with the approved cap |
| Monitoring noise | Alerts triggered by the test | Annotate the window; do not silence real alerts |

Report anything left behind with an owner and a date. "The test environment will be rebuilt" is acceptable only if that is true and verified.

## 8. Refusal and escalation

Refuse, and offer a safe alternative, when asked to:

- load-test a production write or payment path without explicit approval and a rollback plan;
- use live cards, customer records or production credentials;
- point at a third party or an unowned endpoint;
- exceed an approved rate, duration or blast radius;
- continue after a stop condition or a shared-environment impact.

A safe alternative is an isolated environment with production-like shape, synthetic data, read-only traffic where possible, and a smaller approved run. If no safe target exists, the correct result is `blocked` with the missing approval or environment named.

## Sources

- Google SRE, *Site Reliability Engineering*, "Handling Overload" (referenced 2026-12-07): https://sre.google/sre-book/handling-overload/
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- Grafana k6, *Thresholds*, abort-on-failure (accessed 2026-12-07): https://grafana.com/docs/k6/latest/using-k6/thresholds/
- OWASP Cheat Sheet Series, *Logging* (referenced 2026-12-07; do not record secrets or personal data in test evidence): https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- OpenTelemetry, *HTTP semantic conventions* (referenced 2026-12-07; consistent request evidence): https://opentelemetry.io/docs/specs/semconv/http/
