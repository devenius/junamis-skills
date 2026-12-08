# Failure modes for Google Cloud operations

## Access

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Effective access broader than intended | Inherited folder/org role, or basic role | Ancestor allow policies | Narrow at the highest safe level. |
| New grant not working | IAM eventual consistency, or deny policy | Re-read policy; check deny/boundary | Wait; do not widen access. |
| Impersonation possible | `serviceAccountUser`/`tokenCreator` too broad | Project policy | Narrow the binding. |
| Key in repo/CI | Exported user-managed key | Key list, secret scan | Disable and rotate first; move to attached identity. |

## Network exposure

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Port open to the internet | `0.0.0.0/0` firewall rule or external IP | Firewall list, instance external IPs | Narrow source; remove external IP; use IAP. |
| Needed path broken | Missing rule, route, DNS or PSC | Path checklist | Add the narrowest piece after confirming each hop. |
| Default network in production | `default` VPC with permissive rules | VPC inventory | Migrate to a purpose-built network. |

## Observability

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Outage with no alert | Missing symptom policy or channel | Alert list, channel test | Add policy, owner, channel; test it. |
| Alert fatigue | Cause-based or untuned alerts | Alert history | Remove or tune; alert on symptoms. |
| Log cost spike | Ingestion/retention from verbose logs | Sink and bucket metrics | Filter, exclude, set retention; keep audit. |
| Missing audit trail | Data Access logs off | Audit config | Enable the needed log types. |
| Nobody can read logs during an incident | IAM on log bucket | Bucket access | Grant a narrow incident role. |

## Cost

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Overspend despite a budget | Alerts-only budget | Budget config | Add automation or spend cap where supported. |
| Budget not covering a project | Scope excludes it | Budget scope | Include the project/folder or label. |
| Forecast misses | Lags and commitments | Reports vs forecast | Set amount below the real limit; review regularly. |
| Runaway resource | Idle GPU/VM or a loop | Top SKUs | Stop the resource; add guardrails. |

## Reliability

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| "HA" fails in a zone event | Single-zone placement | Zone distribution | Redesign regional/multi-region or document risk. |
| Restore too slow or fails | Untested backup, capacity, permissions | Restore drill | Fix and re-measure RTO. |
| Failover did not route traffic | Manual step or health-check misconfig | LB health, DNS TTL | Fix health checks; practice the runbook. |
| Rollback impossible | No previous revision or incompatible schema | Release history, schema | Keep N-1 and backward-compatible migrations. |

## Incident hygiene

- Do not make unverified changes under pressure; prefer reversible mitigation.
- Record timestamps, commands and results.
- Never claim a failover, restore or rollback succeeded without evidence.
- When blocked, state control, project, missing access and remaining risk.
