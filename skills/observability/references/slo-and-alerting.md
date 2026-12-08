# Linking signals to SLOs and alerts

## When to load this reference

Load this when you need to connect telemetry to a user-facing target, decide whether an alert belongs on a page or a ticket, or explain why an existing alert is noisy. Detailed SLO authoring, error-budget policy and incident process belong to `observability-reliability` and `reliability`; this reference covers the linkage.

## 1. From signal to SLI

A service level indicator is a ratio of good events to valid events over a window. The signal must be able to produce both parts.

| Part | Question | Example form |
|---|---|---|
| Good event | What counts as served correctly? | Request completed with expected status and within the latency threshold |
| Valid event | What is legitimately in scope? | Requests to the journey, excluding health checks and synthetic probes |
| Window | Over what period? | Rolling window stated with the SLO |
| Source | Where is it measured? | The point closest to the user that the team controls |

Record the exact query, the denominator and the exclusions. An SLI that cannot be computed from an existing signal is a requirement for new telemetry, not a target that can be reported today.

### Measurement point

| Point | Sees | Misses | Use when |
|---|---|---|---|
| Client or RUM | Network, device, rendering, real users | Server internals, bots, non-instrumented clients | User experience is the contract |
| Edge or load balancer | Requests reaching the platform, status, latency | Application semantics, downstream work | Availability and edge latency |
| Service instrumented server | Handler status and duration, business outcomes | Network before the service, client rendering | Service-level correctness and latency |
| Dependency client | Downstream call result and time | Whether the caller used it correctly | Dependency-specific SLOs |
| Synthetic check | External path from a known location | Real-user distribution, rare paths | Early warning and journey smoke |

Do not mix points in one SLO. A server-side p99 and a client-side p99 measure different things.

## 2. Alert design

An alert exists to cause an action. Classify by action:

| Class | Meaning | Route | Requirement |
|---|---|---|---|
| Page | A human must act now; user impact is likely or occurring | On-call paging | Symptom, owner, runbook, tested route |
| Ticket | Work is needed but not immediately | Queue | Owner, due date, link to evidence |
| Dashboard or annotation | Context only; no action | No notification | Owner and review date |
| Auto-remediation trigger | A bounded, reversible action is safe | Automation | Guardrails, idempotency, audit trail |

If nobody would act, do not alert; use a dashboard panel instead. Page on user experience, and use cause signals for diagnosis: "checkout error rate is above the burn threshold" is actionable, while "CPU is high" may wake someone for a condition that harms nobody.

### Alert quality

| Property | Question | Failure symptom |
|---|---|---|
| Precision | Did every alert correspond to a significant event? | Frequent pages that resolve themselves |
| Recall | Did every significant event alert? | Incidents found by customers |
| Detection time | How long until notification? | Budget consumed before anyone knows |
| Reset time | How long does it keep firing after recovery? | Confusing duplicate pages and stale context |
| Actionability | Is there a known first step? | On-call improvises or ignores |
| Ownership | Who is responsible? | Alerts routed to a team that cannot fix them |

## 3. Burn-rate linkage

A burn rate expresses how fast the error budget is being consumed relative to the SLO. It is a way to alert on significant budget consumption rather than on a raw threshold.

Google SRE publishes starting parameters for a 99.9% SLO: page at a 14.4× burn rate over a 1-hour long window and 5-minute short window (about 2% of the 30-day budget), page at 6× over 6 hours and 30 minutes (about 5%), and ticket at 1× over 3 days and 6 hours (about 10%). These are starting points, not universal law; validate them against traffic, seasonality and on-call load.

| Budget consumed | Long window | Short window | Burn rate | Route |
|---|---|---|---|---|
| 2% | 1 hour | 5 minutes | 14.4 | Page |
| 5% | 6 hours | 30 minutes | 6 | Page |
| 10% | 3 days | 6 hours | 1 | Ticket |

Requirements for burn-rate alerting:

- The SLI ratio and error-budget window are defined and stable.
- The source can produce numerator and denominator at the required resolution.
- Low-traffic periods are handled deliberately; one failure can dominate a small denominator.
- Suppression prevents overlapping windows from firing the same incident repeatedly.
- The runbook explains what to check first and when to stop the burn.

If the source cannot support the short window, do not pretend it does. Use a longer window, a synthetic signal, or state that the alert is coarser than the recommendation.

## 4. Dashboards, alerts and runbooks

| Artifact | Primary purpose | Must include | Must not do |
|---|---|---|---|
| SLO dashboard | Show budget and burn over time | SLI definition, window, target, current burn, data source | Hide the denominator or mix measurement points |
| Service dashboard | Diagnose a live problem | Request rate, errors, latency, saturation, dependencies, deploy markers | Become a wall of unrelated panels |
| Alert rule | Trigger an action | Symptom, threshold, window, severity, owner, runbook link | Page on an unowned cause metric |
| Runbook | Give the first responder a path | Verify impact, likely causes, safe mitigations, escalation, rollback | Require knowledge that exists only in one person's head |
| Postmortem | Learn and close gaps | Timeline, evidence links, detection gap, actions with owners | Blame individuals or restate the outage without actions |

Link alert, dashboard and runbook, and name the exact panel and query in the runbook.

## 5. Ownership and review

Assign an owner to each SLO, alert rule, dashboard and runbook. Review on a stated cadence and after every incident.

| Review question | Action if the answer is no |
|---|---|
| Does this alert still correspond to user harm? | Demote, rewrite or delete it |
| Is the threshold still tied to the SLO? | Recalculate or remove the alert |
| Did the last page lead to a clear action? | Fix the runbook or the signal |
| Is the dashboard used in incidents? | Archive it or merge it into the service view |
| Is the data source still reliable? | Repair, replace or mark the SLO unmeasured |
| Is the cost justified by the decision? | Reduce retention, cardinality or sampling |

Record the review date and the decision. An alert with no owner is a future surprise.

## 6. Low-traffic and high-availability edge cases

- **Low traffic.** A small denominator makes one failure look like a large burn. Combine related services, add synthetic traffic, adjust the window or lower the target only with the product owner's agreement.
- **Extreme availability targets.** At very high targets, a total outage can exhaust the budget faster than the detection and notification path. Design redundancy and canarying so a full outage is unlikely, rather than relying on a page that arrives too late.
- **Batch and asynchronous work.** Define freshness, lag and completeness SLIs; request latency alone does not describe a queue consumer.
- **Multi-tenant services.** An aggregate SLO can hide one tenant's outage. Add a per-tenant view or a fairness signal where the contract requires it.

## 7. Linkage checklist

- [ ] Each critical journey has an SLI built from a named signal and denominator.
- [ ] The measurement point and exclusions are written down.
- [ ] Each page has a symptom, owner, runbook and tested route.
- [ ] Cause metrics are dashboards or diagnostic context, not unexplained pages.
- [ ] Burn-rate parameters match the traffic and the source resolution.
- [ ] Low-traffic behaviour is stated.
- [ ] Alert suppression and deduplication are defined.
- [ ] Dashboards and runbooks have owners and review dates.
- [ ] Unmeasured SLOs are marked `unmeasured`, not reported as passing.

## Sources

- Google SRE, *The Site Reliability Workbook*, "Alerting on SLOs" (accessed 2026-12-07; multiwindow, multi-burn-rate parameters): https://sre.google/workbook/alerting-on-slos/
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07): https://sre.google/workbook/implementing-slos/
- Google SRE, *Site Reliability Engineering*, "Monitoring Distributed Systems" (referenced 2026-12-07; symptom-based alerting): https://sre.google/sre-book/monitoring-distributed-systems/
- OpenTelemetry, *Metrics* (referenced 2026-12-07; metric and exemplar concepts): https://opentelemetry.io/docs/concepts/signals/metrics/
- Prometheus, *Alerting rules* (referenced 2026-12-07; rule and duration semantics): https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/
