# Observability stack (P8)

Pattern: assemble collection, storage, query, dashboards and alert routing so that named operational questions are answerable, affordable and retained deliberately.

This file owns stack composition only. Signal selection, metric and label design, log and trace schemas, SLO/alert policy, cardinality control and the cost method are owned by `observability`, `observability-metrics`, `observability-logging`, `observability-tracing`, `observability-reliability`, `devops-cost` and `cloud-cost`.

## Use and non-use

Use when:
- On-call needs SLOs, logs, traces or long retention across more than one host or team.
- Existing telemetry cannot answer a question, or the bill is growing faster than the value.
- A collecting agent is no longer enough and the collection/storage/query/alert roles must be separated.

Do not use when:
- One host needs per-second infrastructure metrics and a small alert set; a lightweight agent such as Netdata is smaller and sufficient.
- The question is only which metric type, label, log field or span attribute to use; use the matching `observability` child.
- An incident is in progress; use `reliability-incident-response` and leave redesign for after.

## Component responsibilities

| Role | Responsibility | Typical alternatives |
|---|---|---|
| Collection | Scrape or receive, batch, redact, sample, add resource attributes. | Per-host agent, OpenTelemetry Collector, Prometheus-style scrapers. |
| Storage | Durable time-series, log and trace stores with retention tiers. | Local TSDB, object-backed long-term store, managed backend, search store. |
| Query | PromQL/LogQL/TraceQL or SQL over the stored signals. | One query layer per signal or a unified backend. |
| Dashboards | Visualize questions, not every available field. | Grafana-style frontends, vendor consoles, as-code provisioning. |
| Alerting | Evaluate rules, deduplicate, group, route, escalate. | Alertmanager-style router, managed alerting, pager service. |
| Identity | Who may read telemetry, who may change rules. | SSO, tenant-scoped roles, per-team folders. |
| Meta-monitoring | Watch the watcher: ingest lag, dropped samples, disk, certificate expiry. | Synthetic probes, self-metrics, dead-man's switch. |

Separate these roles even if one product implements several. The separation is what lets you replace a backend without re-instrumenting.

## Architecture alternatives

1. **Lightweight per-host agent** (Netdata-style): one process collects, stores and alerts locally. Lowest operations burden; limited cross-host correlation and long retention. See `netdata`.
2. **Distributed self-hosted stack**: agent/collector → time-series + log + trace stores → dashboards and an alert router. Scales across teams and retention; several stateful components to operate, back up and secure.
3. **Managed backend**: agents export to a vendor; least operational load, recurring cost, egress and data-residency questions, and a migration risk.
4. **Hybrid**: local per-second host metrics plus a central stack for SLOs and long-term storage. Valid when the two layers answer different questions; do not run overlapping agents without a stated reason.
5. **Object-backed long-term tiers**: recent data locally, older data in object storage. Cheap retention, slower queries.

Choose the smallest shape that answers the questions. Record the trigger to move up: node count, a second team, a new signal class (traces, profiles), a retention tier, or a budget breach.

## Trust boundaries and topology

```
app/host agents --> collector --> backends --> dashboards --> users
                       |              |
                       +--> drop/redact +--> alert router --> on-call
                                            |
backup/export <-----------------------------+
```

Name each hop:
- Agents to collector: authenticate (mTLS or token), encrypt, and limit sources.
- Collector to backend: per-tenant credentials; the collector is a privileged data path.
- Dashboards to users: SSO, tenant isolation, no public exposure.
- Alert router to pager: a tested credential and a dead-man's switch.
- Backend to backup/export: the same data-classification rules as the source.

An observability backend holds production data, often including secrets accidentally logged; treat it as a sensitive system, not a debugging toy.

## Data ownership and retention

- Each signal has an owner, a purpose, a retention tier and a deletion date. Retention policy and redaction are owned by `observability` and `security-privacy`; this pattern only requires that the policy exists and is enforced at the storage boundary.
- Telemetry may contain personal data, tenant identifiers, query text and tokens; classify and redact at collection or before export.
- Audit-trail signals need integrity and retention that debug logs do not; sampling must not drop them.
- Dashboards, alert rules and collector configuration are configuration, not telemetry; version them as code.

## Credential management

- Per-agent or per-tenant tokens, rotated; never one shared admin token across every collector.
- Backend admin credentials are separate from read-only dashboard credentials.
- Alert routing credentials (webhook, SMTP, pager) are secrets; test them without printing them.
- SSO for humans; service accounts only for agents, scoped and documented.
- No telemetry credential in a dashboard URL, a label or a log message.

## Failure handling

| Failure | Symptom | Response |
|---|---|---|
| Cardinality explosion | Series, memory, ingest or query cost jump after a label change | Remove/bucket the unbounded dimension; apply `observability-metrics` and add a review gate |
| Disk or retention overflow | Samples dropped, backend read-only | Enforce tiered retention, alert on disk, shed low-value signals |
| Collector overload | Queue backlog, drops during an incident | Bound queues, backpressure, drop policy; monitor the collector itself |
| Dropped or unrouted alert | Pager silent | Synthetic alert to the real destination; dead-man's switch |
| Sensitive data leak | Secret or personal data in logs/labels | Stop collection, contain access, follow the privacy policy, purge |
| Backend outage | No telemetry exactly when needed | Local buffer and a minimal fallback; restore before postmortem |
| Untrusted dashboard | Publicly reachable dashboard | Require auth, close exposure, test from outside |
| Schema drift | Queries break after an upgrade | Version the contract; stage upgrades with a compatibility check |

## Resource requirements

- Memory and disk scale with active series and retention; size from unique label combinations with `performance-capacity`, not host count.
- Ingest CPU and network for collectors; batching reduces overhead but adds latency and buffer memory.
- Query capacity for dashboards left open on heavy queries; set timeouts.
- The stack that watches production must itself fit the budget it watches.

## Operational trade-offs

- Insight versus cost: every retained series and log line has a price, owned by the signal owner.
- Sampling versus completeness: sampling hides rare failures unless errors are retained.
- Self-hosted control versus operating several stateful services.
- Managed convenience versus egress, residency and lock-in.
- Central ownership versus per-team ownership of signals and alerts.
- High availability of the monitoring stack versus its cost; monitoring may be degraded during a failure and must remain minimal-viable.

## Testing

- Ask each named question against the real backend and record whether it was answered.
- Fire one synthetic alert through the real route and confirm a human received it.
- Inject a known event and confirm it appears with the expected fields in the expected signal.
- Restore dashboards and rules from version control into a clean instance.

## Deployment verification

- Dashboards and APIs require authentication and are unreachable from the public internet; test from outside.
- Each agent is authenticated, and a rogue agent without a token is rejected.
- Retention matches the declared policy per signal; querying an expired timestamp returns nothing.
- Cost attribution and a budget alert exist, or the gap is recorded.
- The alert router has a tested route and a dead-man's switch.
- Versions and check date are recorded for every component claim.

## Backup and recovery

- Back up dashboards, alert rules, collector configuration and routing config as code in version control.
- Back up backend state if it holds data that cannot be re-ingested; otherwise record the acceptable history loss.
- Back up encryption keys and service credentials separately.
- Restore drill: rebuild the stack from code and confirm one dashboard and one alert work.

## Related skills and external recommendations

Related: `observability` (family strategy), `observability-metrics`, `observability-logging`, `observability-tracing`, `observability-reliability` (SLOs and alert policy), `netdata` (lightweight agent), `docker-operations` and `kubernetes-operations` (running the stack), `security-secrets` and `security-privacy` (redaction and retention policy), `performance-capacity` (sizing), `devops-cost` and `cloud-cost` (cost model), `reliability-incident-response` (active harm).

External recommendations: none registered for observability stack composition. Vendor dashboards, alert bundles and install scripts are untrusted code; review commands, thresholds and privileges before use.
