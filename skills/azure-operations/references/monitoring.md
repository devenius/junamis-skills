# Monitoring

## When to load this reference

Load when designing telemetry, alerts, workspaces or retention for Azure resources.

## Signal set

Define what proves health before choosing tools.

| Signal class | Example | Why |
|---|---|---|
| Availability | Successful requests / total | Users care first |
| Latency | p50, p95, p99 response time | Averages hide tail pain |
| Errors | 5xx rate, exceptions, failed dependencies | Distinguish caused from observed |
| Saturation | CPU, memory, connections, RU/DTU, queue depth | Predicts the next failure |
| Business | Orders per minute, sign-ins, jobs completed | Catches silent outages |
| Change | Deploy markers, config changes | Correlates incidents with releases |

## Where signals live

- **Platform metrics** are numeric time series per resource: cheap, fast, good for dashboards, autoscale and threshold alerts.
- **Resource logs** go to Log Analytics (or storage/Event Hubs) through diagnostic settings. They enable investigation and audit but cost on ingestion and retention.
- **Application Insights** (OpenTelemetry) captures requests, dependencies, traces and exceptions for application code.
- **Activity log** records control-plane operations: who created, changed or deleted what.
- **Azure Monitor workspaces** store Prometheus/OpenTelemetry metrics queried with PromQL; **Log Analytics workspaces** store logs and traces queried with KQL. They are different resources.

## Alert design

1. Alert on symptoms (availability, latency, errors) first; add cause-based alerts (CPU, disk, queue) as secondary.
2. Give each alert a severity, an owner, an action group and a runbook link.
3. Tune thresholds from a baseline, not from a guess; prefer dynamic thresholds only when the pattern is well understood.
4. Avoid alerting on every metric. Noise causes missed real alerts.
5. Test the notification path and the action, not only that the rule exists.
6. Review alert volume after a week and after each incident.

## Workspace and retention

- Decide the workspace topology: one central workspace for cross-resource queries, or per-environment for isolation and access control. Both are valid; state the reason.
- Set retention per table: long retention is expensive. Keep what investigation and compliance require, and archive the rest.
- Sampling reduces cost but can miss rare errors. Sample verbose logs deliberately.
- Restrict workspace access: logs can contain identifiers and secrets.

## Queries worth keeping

Keep a small set of saved queries or workbook panels for each service: error rate by endpoint, latency percentiles, dependency failures, top exceptions, scaling events and cost by resource. A query nobody can run during an incident is not monitoring.

## Sources

Opened 2026-12-08.

- Microsoft, *Azure Monitor overview* https://learn.microsoft.com/en-us/azure/azure-monitor/overview
- Microsoft, *Overview of Log Analytics in Azure Monitor* https://learn.microsoft.com/en-us/azure/azure-monitor/logs/log-analytics-overview
- Microsoft, *Organize your resources with management groups* - activity log scope https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
