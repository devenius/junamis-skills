# Failure modes for Google Cloud compute

## Fit failures

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Timeouts on first request after idle | Scale to zero, cold start | Min instances setting, image size, startup time | Set a minimum instance or accept/measure the latency. |
| OOMKilled or throttled | Limit too low or request too high | Pod resources, container memory, Cloud Run memory | Right-size from measured usage. |
| Batch job never completes | Job misused as a service, or retries loop | Job execution status, retry policy | Fix retry/idempotency; use a job, not a service. |
| Worker pool idle | Min instances zero or no autoscaling | Worker pool config | Set instances or external-metric autoscaling. |

## Scaling failures

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Scales out but latency worsens | Downstream saturated | DB connections, API quotas, connector throughput | Bound max instances; scale the dependency; add backoff. |
| Pods Pending | Insufficient CPU/memory, taint, affinity, quota | `kubectl describe pod`, node allocatable | Adjust requests, add nodes, or fix scheduling constraints. |
| Thrashing | Aggressive HPA or cold-start feedback | Autoscaling metrics and windows | Stabilize windows, set floors. |
| Surprise cost | Min instances, idle nodes, accelerators, egress | Billing by SKU | Right-size; remove idle floor; set max. |

## Network failures

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Cannot reach private DB | Missing connector/Direct VPC, route, firewall or DNS | Each hop in the path checklist | Add the narrowest missing piece. |
| Intermittent connection resets | Firewall or NAT port exhaustion | Rule logs, NAT metrics | Widen deliberately or add capacity. |
| Works from one place only | Source range or identity differs | Compare source IP and identity | Fix the rule per real source. |

## Identity failures

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Permission denied on a Google API | Wrong service account or role | Revision/pod identity; policy | Grant the narrow role to the right account. |
| Leaked key | Exported user-managed key | Key list and usage | Disable and rotate first, then switch to attached identity. |
| Anyone can impersonate a workload | `iam.serviceAccountUser` too broad | Project policy | Narrow the binding. |

## Availability failures

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| "HA" design fails in one zone | All VMs or nodes in one zone | Zone placement | Redesign regional or document the risk. |
| Upgrade causes outage | No PDB or surge capacity | PDB, maxSurge/maxUnavailable | Fix disruption budget and rollout settings. |
| Unproven restore | Backup never tested | Restore drill | Run it; fix RTO/RPO claims. |

## Reporting

Never claim a command, rollout or load test ran without its output. When blocked, state the project, region, runtime, missing access and remaining risk.
