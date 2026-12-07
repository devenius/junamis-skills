# Observability failure modes and recovery

## When to load this reference

Load this when telemetry is missing, misleading, overloaded, unowned or unsafe, or when an incident review asks why detection or diagnosis failed. It assumes the strategy and signal choices exist; see [strategy-and-signals](strategy-and-signals.md).

## 1. Diagnostic sequence

Work from the question outward, not from the tool inward.

1. **State the question.** "Can we tell that checkout is failing?", "Which dependency is slow?", "Who changed this role?"
2. **Name the expected signal.** Which metric, trace, log, event or profile should answer it, and at what freshness?
3. **Check collection.** Is the signal emitted, scraped or received? Is the source healthy? Is the field present?
4. **Check processing.** Was it filtered, sampled, redacted, renamed or dropped by a collector or pipeline?
5. **Check storage and query.** Is it within retention? Is the query correct? Is the index or label set what you think?
6. **Check access and correlation.** Can the responder read it? Do the identifiers join across signals?
7. **Check the answer.** Does the signal actually distinguish success from failure, or is it a proxy that can be green while users fail?
8. **Record the gap.** Missing evidence is a finding with an owner, not a reason to guess.

## 2. Failure catalogue

| Failure | Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|---|
| Unactionable telemetry | Many panels, no decision | Signals added without a question | Map to questions and owners; delete the rest | Require a question and owner at intake |
| Cardinality explosion | Series or bill jumps after a change | Unbounded label, raw URL, user or error text | Remove the label, aggregate or move detail to logs | Schema review and label allowlist |
| Alert fatigue | Frequent pages, no clear action, ignored alerts | Cause-based pages, bad thresholds, no owner | Keep symptom pages with runbooks; demote or delete the rest | Alert review after incidents and quiet periods |
| Missing correlation | Cannot join request across logs, metrics, traces | No propagation, inconsistent service names, local IDs | Define the contract and propagate identifiers | Test one known request end to end |
| Sampling blind spot | Errors or rare paths absent from traces | Uniform low-rate head sampling | Tail-sample errors and latency, or retain a full-fidelity path | Record sampling policy and blind spots |
| Pipeline overload | Drops, lag or collector restarts during incidents | Unbounded queue, insufficient capacity, retry storm | Bound queues, shed low-value signals, scale the collector | Load-test and monitor the pipeline itself |
| Sensitive data leak | Secrets or personal data in telemetry | Logging whole objects, headers or payloads | Stop collection, contain access, invoke security policy, purge | Redaction at source and schema review |
| Cost shock | Bill grows faster than traffic or value | Retention, cardinality, duplicate collection | Attribute cost, cut volume and retention, remove duplicates | Budget, usage review and gates |
| Unowned dashboards | Nobody knows whether a panel is current | No owner or review date | Assign or archive | Ownership field and quarterly review |
| Schema or version drift | Queries or alerts break after upgrade | Renamed field, changed unit or semantic convention | Version the contract, fix queries, stage upgrades | Compatibility test in the pipeline |
| Telemetry outage | No data during the incident | Backend, collector, credential or network failure | Use local buffer and fallback; restore and report the gap | Redundancy, buffering, auth-expiry monitoring |
| Misleading green | SLO is healthy while users fail | Wrong denominator, excluded errors, stale data, wrong measurement point | Rebuild the SLI from user-facing evidence | Review the SLI and its exclusions |
| Double counting | Error or request rate is inflated | Retries, duplicate collection, multiple agents | Deduplicate at the source or in the query | Define attempt versus completion semantics |
| Clock skew | Cross-service timeline does not make sense | Unsynchronised hosts | Synchronise clocks; use trace timestamps carefully | Time-sync monitoring and NTP policy |

## 3. Anti-patterns

- **Collect everything.** Storage is not understanding. A smaller set tied to questions is more reliable during an incident.
- **Dashboard-driven operations.** A dashboard is a view, not a detection strategy. If nobody looks at it, it cannot alert.
- **Alert on every cause metric.** Cause alerts multiply noise and rarely map to a user action.
- **One shared SLO for unrelated journeys.** It hides the failure of a critical path behind healthy traffic elsewhere.
- **Metric labels for identity.** User, request and tenant identifiers belong in logs or traces with access control, not in series names.
- **Sampling as a silent default.** If the policy is not recorded, a missing trace looks like a missing request.
- **Telemetry in the request path without a bound.** An exporter that blocks or retries forever turns an observability outage into an application outage.
- **"We have traces, so we are observable."** Coverage, propagation, sampling and correlation determine whether traces answer the question.
- **Keeping data forever "just in case".** Retention without a policy is a cost and privacy liability.
- **Buying a tool to fix an ownership problem.** A new backend does not assign owners or delete unused dashboards.

## 4. Incident evidence checklist

After an incident, check whether the telemetry supported the response. This is a learning input, not a blame exercise.

| Question | Evidence |
|---|---|
| When did users first experience harm? | User-facing SLI, synthetic check, support signal |
| When did we detect it? | Alert timestamp, acknowledgement, first human observation |
| What did the first responder see? | Dashboard, trace, log, runbook step |
| Could we identify the failing component? | Trace path, dependency metrics, deploy marker |
| Could we tell who was affected? | Tenant, region, release or cohort breakdown |
| What was missing or misleading? | Gap, wrong denominator, stale data, unowned signal |
| Did an alert fire late, early or not at all? | Alert history and threshold |
| Did the pipeline lose data? | Collector or backend drop metrics |
| Was sensitive data exposed in the investigation? | Access log, redaction gap |
| Which action prevents a repeat? | Owner and date |

## 5. Recovery priorities

1. **Protect users and data.** Stop collection or restrict access if telemetry is leaking sensitive data. Do not wait for a root cause.
2. **Restore the minimum evidence path.** A working error rate, latency and dependency signal is more valuable than a complete but broken pipeline.
3. **Contain cost and cardinality.** Remove the offending label or event before it propagates to every service.
4. **Fix the question, not only the tool.** If the signal answered the wrong question, adding another panel will not help.
5. **Record the gap and the owner.** An unowned follow-up will recur.
6. **Re-test with a drill.** Send a known request or failure and confirm that the signal, alert and runbook work.

## 6. Reporting an observability gap

State it as a finding with impact and a decision:

```text
Question we could not answer:
Signal expected but missing or misleading:
Evidence checked (collection, processing, storage, access, query):
Impact on detection or diagnosis:
Temporary workaround:
Owner and date for the fix:
What remains unverified:
```

Do not claim observability is complete because a tool is installed, a dashboard exists or a trace was seen once. Claim only what was exercised.

## Sources

- OpenTelemetry, *Signals* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/signals/
- OpenTelemetry, *Sampling* (accessed 2026-12-07; blind spots and tail sampling): https://opentelemetry.io/docs/concepts/sampling/
- Google SRE, *The Site Reliability Workbook*, "Alerting on SLOs" (accessed 2026-12-07; precision, recall and detection): https://sre.google/workbook/alerting-on-slos/
- Google SRE, *Site Reliability Engineering*, "Monitoring Distributed Systems" (referenced 2026-12-07; symptom-based monitoring): https://sre.google/sre-book/monitoring-distributed-systems/
- Prometheus, *Metric and label naming* (accessed 2026-12-07; cardinality): https://prometheus.io/docs/practices/naming/
- OWASP Cheat Sheet Series, *Logging* (referenced 2026-12-07; sensitive data): https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
