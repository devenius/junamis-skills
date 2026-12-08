# Runbooks and synthetic checks

## When to load this reference

Load this when an alert needs a responder procedure, when a critical journey has too little real traffic to alert on, or when you are building the dashboard and capacity signals used during an incident. The SLO and burn-rate logic is covered in [alerting-and-budgets.md](alerting-and-budgets.md).

## 1. Runbook contract

A runbook is the shortest path from a page to a safe decision. It is owned by the responding team, linked from the alert and reviewed on a schedule.

| Section | Must contain | Test |
|---|---|---|
| Trigger | Exact alert name, SLO and severity | Responder can match the page to the runbook |
| Impact | Who is affected, which journey, what "bad" looks like | One sentence, no jargon |
| Verify | Queries or checks that confirm the symptom | Copy-paste runnable with current access |
| Diagnose | Ordered checks from edge to dependency | Each step names the signal and the expected value |
| Mitigate | Ordered, reversible actions with approval requirements | First action is safe and does not require a database write |
| Escalate | Next team, threshold and contact route | Reachable during the on-call window |
| Recover | How to prove the user symptom cleared | User-facing check, not only an internal metric |
| Clean up | Temporary capacity, flags, silences and follow-ups | Every temporary change has a reversal and expiry |

Do not paste credentials, customer records or internal tokens into a runbook. Link to the secret store or dashboard instead.

### Minimal runbook skeleton

```markdown
# Checkout availability burn

Owner: Payments on-call · SLO: 99.9% / 28 days · Severity: page

## Verify
- Dashboard: Checkout / impact
- Query: `slo:checkout_error_ratio:rate5m` > 13.44 × 0.001

## Diagnose (in order)
1. Confirm edge 5xx rate and affected regions.
2. Check payment-provider status and latency.
3. Check checkout pod saturation and database pool wait.
4. Check the most recent deploy, flag change and migration.

## Mitigate (stop at the first action that restores the journey)
1. Disable `checkout_v2` flag. Reversible; no approval beyond on-call.
2. Shift traffic to the previous region. Requires incident lead.
3. Roll back the release through reliability-rollback. Requires named version.

## Escalate
Payments secondary → Platform on-call → Engineering manager at 30 minutes unresolved.

## Recover
Run the synthetic checkout probe from two regions and confirm success in the user dashboard.
```

## 2. Keep the link alive

- Store the runbook URL in the alert annotation, not only in the dashboard.
- Test the link with an on-call account. A link that only an administrator can open fails during an incident.
- Record the last exercise date. A runbook that has never been followed is a hypothesis.
- Update the runbook after every incident that used it; add the step that was missing.

## 3. Synthetic checks

Synthetic monitoring generates controlled traffic against a known journey. Use it when real traffic is too low, too seasonal or too important to leave unprobed.

| Check type | Proves | Does not prove |
|---|---|---|
| HTTP probe | DNS, TLS, routing, status and body assertion | Client rendering, authentication flow |
| API script | Multi-step contract and auth | Browser JavaScript, layout or hydration |
| Browser check | Full user journey and client errors | Every device, locale or network |
| Heartbeat | A job or agent is alive | The job produced correct output |
| Data freshness | Pipeline produced recent data | Data is correct or complete |

Configuration decisions:

- **Locations:** at least two, ideally in the regions users occupy. One location failing may be that location; all locations failing is a service symptom.
- **Frequency and timeout:** match the journey's risk and the SLO window. A one-minute probe costs more than a five-minute probe and detects faster.
- **Assertions:** check status, a stable content marker and a maximum duration. A 200 with an error page is not a pass.
- **Authentication:** use a dedicated test account with least privilege and a rotation plan.
- **Data:** use a test tenant or read-only fixture. Never assert on production customer data.
- **Alerting:** page after consecutive failures from multiple locations, not on a single transient error. Send one-location failures to a ticket.

## 4. Keep synthetic out of the user SLI

Tag probe traffic at the source and exclude it from user-facing ratios. OpenTelemetry semantic conventions define `user_agent.synthetic.type` with values such as `test` and `bot` (development status); providers also expose their own labels.

- Exclude synthetic requests from the availability and latency SLI.
- Alert on synthetic failure separately, with its own runbook.
- Report synthetic uptime next to user SLI, never instead of it.
- If synthetic traffic is the only signal, say so and size the target accordingly.

## 5. Incident telemetry

A responder needs five things on one screen, in this order:

1. **Impact:** the user-facing SLI, affected regions and error budget burn.
2. **Change:** deploys, flags, config, migrations and dependency releases on the same time axis.
3. **Dependencies:** latency, error rate, saturation and queue depth per dependency.
4. **Saturation:** CPU, memory, connections, pool wait, disk and quota for the serving path.
5. **Recent alerts:** what fired, when, and what was silenced.

Practical rules:

- Annotate deploys and incidents automatically. A timeline assembled by memory invents causes.
- Synchronise clocks and show the timezone. Cross-region traces with skewed clocks mislead.
- Keep retention long enough for the slowest postmortem, and state the retention on the dashboard.
- Restrict access to aggregates. Incident dashboards should not expose personal data or tenant identifiers.
- Separate "browse" dashboards from "respond" dashboards. The incident view is not an analytics playground.

## 6. Capacity signals

Use RED for request paths and USE for resources.

| Method | Signal | What it answers |
|---|---|---|
| RED | Rate, errors, duration | Is the service healthy for users? |
| USE | Utilization, saturation, errors | Which resource runs out first? |
| Queue | Depth, age, drain rate, consumer lag | Is work accumulating faster than it completes? |
| Pool | Active, idle, wait time, timeouts | Is the bottleneck the dependency or the pool? |
| Headroom | Peak usage versus limit | How much failure or growth can be absorbed? |

A capacity alert is justified when the signal predicts user harm. "CPU is 80%" is not a target; "pool wait is above 200 ms and checkout p99 is rising" is.

For each limit, record:

- the resource and hard limit;
- current peak and the percentile used;
- the first user symptom when it saturates;
- the headroom needed to absorb one zone or one dependency loss;
- growth rate and the date the limit is expected to be reached;
- the load test or production observation that validates the number.

Do not claim headroom from a test run on a laptop, a quiet period or a different instance class.

## 7. Review checklist

- [ ] Every page has a runbook link that resolves for on-call.
- [ ] The runbook has verify, diagnose, mitigate, escalate and recover sections.
- [ ] First mitigation is reversible and names its approval.
- [ ] The runbook was exercised or marked `not exercised`.
- [ ] Synthetic checks assert content and latency, not only status.
- [ ] Probe traffic is tagged and excluded from the user SLI.
- [ ] Multi-location failure is distinguished from one-location noise.
- [ ] Incident dashboard shows impact, change, dependencies, saturation and alerts.
- [ ] Capacity thresholds name the symptom, headroom and measurement date.
- [ ] Temporary changes have an owner, reversal and expiry.

## Sources

- Google SRE, *The Site Reliability Workbook* (2018), ch. 4 "Monitoring" (accessed 2026-12-07): https://sre.google/workbook/monitoring/
- Google SRE, *Site Reliability Engineering* (2016), ch. 6 "Monitoring Distributed Systems" (accessed 2026-12-07): https://sre.google/sre-book/monitoring-distributed-systems/
- Google SRE, *The Site Reliability Workbook* (2018), ch. 5 "Alerting on SLOs" — low-traffic synthetic traffic (accessed 2026-12-07): https://sre.google/workbook/alerting-on-slos/
- Brendan Gregg, *The USE Method* (checked 2026-12-07): https://www.brendangregg.com/usemethod.html
- Grafana Labs, *The RED method* (checked 2026-12-07; a method description, not a product requirement): https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/
- Google Cloud documentation, *Uptime checks* (checked 2026-12-07; configuration depends on the provider): https://cloud.google.com/monitoring/uptime-checks
- OpenTelemetry semantic conventions, *User agent* — `user_agent.synthetic.type` (development; accessed 2026-12-07): https://opentelemetry.io/docs/specs/semconv/registry/attributes/user-agent/
