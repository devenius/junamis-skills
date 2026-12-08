# Observability on AWS

## Pillars

- **Metrics**: numeric time series. Many AWS services publish them automatically to CloudWatch; publish your own via OTLP or the API.
- **Logs**: structured events in CloudWatch Logs log groups/streams; query with Logs Insights.
- **Traces**: request paths across services; X-Ray or OpenTelemetry.
- **Alarms**: act on a metric threshold or anomaly; can trigger actions.
- **Dashboards**: one view across metrics and logs.
- **SLOs**: reliability targets with error budgets.

## What to alarm on

Alarm on user-visible symptoms and saturation, not only CPU:

- Error rate and 5xx proportion.
- Latency p95/p99 against the objective.
- Queue depth and age of oldest message.
- Throttles and concurrency pressure.
- Database connections, replica lag, storage headroom.
- NAT and endpoint errors.
- Backup and replication failures.
- Security signals: root login, GuardDuty findings, unusual API volume.

Use composite alarms to reduce noise, and burn-rate alarms for SLOs. Every alarm should have an owner, a runbook and a known action.

## Instrumentation by service

- **EC2**: CloudWatch agent for memory, disk, processes; basic host metrics are automatic.
- **ECS/EKS**: Container Insights.
- **Lambda**: Lambda Insights, structured logs, tracing.
- **Databases**: Database Insights, Performance Insights, enhanced monitoring.
- **Cross-account**: CloudWatch cross-account observability through Organizations.
- **Synthetic**: CloudWatch Synthetics canaries for endpoints.
- **Real users**: CloudWatch RUM.

## Logs hygiene

- Structured JSON, request id, principal, resource, outcome; never secrets or full payloads with PII.
- Set retention per log group; infinite retention is a cost and compliance problem.
- Use metric filters or Embedded Metric Format to turn logs into metrics.
- Centralize security logs to a protected account; protect with SCP/RCP and KMS.

## Audit

CloudTrail records management events (event history 90 days), trails into S3 (and optionally CloudWatch Logs/EventBridge), and Lake for long retention. Enable organization trails and data events where needed. Config records resource state over time.

## Anti-patterns

- Dashboards nobody reads; alarms nobody owns.
- Alerting on every metric, causing fatigue.
- No deploy markers, so a change is invisible on the graph.
- Logs with secrets or customer data.
