# Observability

Load when designing metrics, alarms, logs or an audit trail for OCI resources.

## Layers

| Layer | OCI service | What to capture |
|---|---|---|
| Metrics | Monitoring | CPU, memory where available, latency, errors, saturation, queue depth |
| Alarms | Monitoring | Threshold or anomaly on a metric stream, with severity and owner |
| Notifications | Notifications | Topic subscriptions for on-call and email |
| Service logs | Logging | VCN flow logs, Object Storage access logs, database logs, load-balancer logs |
| Audit | Audit | Every API call, including destructive and IAM actions |
| Custom logs | Logging agent | Application logs from instances |
| Dashboards | Console dashboards / APM | The operator's at-a-glance view |

## Alarm design

1. Start from the user-facing symptom (error rate, latency, availability).
2. Add saturation (CPU, connections, storage, quota headroom).
3. Add a leading indicator where one exists.
4. Set the threshold from a baseline, not a guess, and state the window.
5. Route to an owner with a runbook.
6. Review false positives after the first week.

```bash
oci monitoring metric list --namespace <ns> ...
oci monitoring alarm list --compartment-id <c>
oci monitoring alarm get --alarm-id <id>
```

Alarms query metric streams with MQL. Keep the MQL expression readable and version it with the alarm.

## Logging design

```bash
oci logging log-group list --compartment-id <c>
oci logging log list --compartment-id <c> --log-group-id <g>
```

- One log group per environment or security domain.
- Enable audit retention that matches your compliance window.
- Enable flow logs where network forensics matter; they can be large and billable.
- Do not log secrets or full personal data; redact at the source.

## Audit for destructive actions

```bash
oci audit event list --compartment-id <c> --start-time <iso> --end-time <iso>
```

Use audit to prove who deleted or changed what during termination verification and incident review.

## Minimum telemetry for a production OCI workload

- Availability and error-rate alarm.
- Saturation alarm (CPU, memory, connections, storage).
- Quota-headroom alarm.
- Backup-failure alarm.
- IAM-policy-change and delete-event review.
- Dashboard and on-call owner.
