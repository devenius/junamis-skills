# Observability

## Three signals

- **Metrics:** numbers over time (CPU, latency, errors, saturation).
- **Logs:** discrete events with context.
- **Traces:** a request across services (where instrumented).

Google Cloud provides Cloud Monitoring and Cloud Logging, plus Error Reporting and Trace integrations. OpenTelemetry is the portable path for custom signals.

## Alert design

1. **Symptom, not cause:** alert on user-visible error rate, latency or availability, not on CPU alone.
2. **Every alert has an owner and a runbook.**
3. **Every alert has a channel** (email, PagerDuty, Slack, webhook) that someone reads.
4. **Tune thresholds against history**, not guesswork.
5. **Use multiple windows** for burn-rate or to avoid flapping.
6. **Test the channel** by firing a test notification.

### Fabricated example (illustrative, not a real policy)

```yaml
# Illustrative only. Build the real policy in the console or via the API.
displayName: "Cloud Run 5xx rate"
conditions:
  - displayName: "5xx ratio > 5% for 10m"
    conditionThreshold:
      filter: 'resource.type="cloud_run_revision" metric.type="run.googleapis.com/request_count"'
      comparison: COMPARISON_GT
      thresholdValue: 0.05
      duration: 600s
```

Do not copy this into the API without checking the current metric names and schema.

## Uptime and synthetic checks

Uptime checks probe HTTP/HTTPS/TCP from outside. They prove reachability, not correctness. Pair them with an application-level health check and an alert.

## Logging and audit

- **Log buckets** store logs and have retention. Increase retention only with a cost plan.
- **Sinks** route logs to another project, BigQuery, Cloud Storage or Pub/Sub. A sink is both a data-handling and a cost decision.
- **Exclusions** drop noisy logs; be careful not to drop audit or error logs.
- **Cloud Audit Logs:** Admin Activity is on by default; Data Access is off by default for most services and high volume. Enable what you need.
- **Log-based metrics and alerts** turn a log pattern into a signal.
- **Access control:** IAM on log buckets controls who can read logs. Logs can contain sensitive data; restrict and redact.

## Metrics scope

A scoping project can view metrics from multiple projects and AWS accounts via a metrics scope. This changes visibility, not ownership or data location.

## Checklist

1. What is the SLO, and which metric proves it?
2. Which alerts exist, who receives them, and when were they last tested?
3. Where do logs go, how long are they retained, and who can read them?
4. Are audit logs enabled at the level required?
5. Is there a dashboard for the golden signals of each service?
6. Is the cost of telemetry itself budgeted?
