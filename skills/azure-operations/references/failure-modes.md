# Failure modes

## When to load this reference

Load when access, alerting, cost, quota, zone resilience or recovery fails in an Azure estate.

## Triage order

1. Confirm subscription and scope (`az account show`).
2. Confirm the effective role assignment, including inherited and deny assignments.
3. Confirm the signal: is the metric or log actually collected, and does it answer the question?
4. Confirm cost and quota separately.
5. Confirm zone and region support for the service.
6. Confirm the rollback mechanism and the data-loss boundary.
7. Then read service logs and activity log for the specific change.

## Common failures

| Failure | Symptom | First check | Recovery |
|---|---|---|---|
| Excess privilege | Owner/Contributor where narrow role suffices | Effective assignments and their scope | Downgrade; prefer groups and JIT; audit |
| Orphaned access | Ex-employee or unused principal still has access | Access review | Remove; rotate associated secrets |
| Data-plane denial | Contributor but cannot read data | Data-plane role and endpoint | Add the specific data role at the target |
| Alert silence | Incident with no alert | Diagnostic settings, alert rule, action group | Fix the pipeline; test the notification |
| Alert noise | Many alerts, real one missed | Thresholds and severity | Alert on symptoms; tune from baseline |
| Budget blind spot | Budget doesn't cover the spend | Budget scope and tags | Re-scope; add tag-based views |
| Quota block | Deploy or scale fails despite budget | Subscription/region quota | Request increase; add headroom |
| Zone illusion | Multi-zone claimed but resource is zonal | Service/SKU/region support and mapping | Redesign or document the single-zone risk |
| Rollback failure | Revert breaks or loses data | Mechanism and schema compatibility | Rehearse; make migrations backward compatible |
| Recovery unproven | "Restored" without evidence | Restore logs and validation | Withdraw the claim; test restore |

## Reporting

State subscription, scope, resource, what was inspected, what could not be, remaining risk and the access or decision that would unblock. Never present an unrun role change, alert test or rollback as passed.

## Sources

Opened 2026-12-08.

- Microsoft, *What is Azure role-based access control (Azure RBAC)?* https://learn.microsoft.com/en-us/azure/role-based-access-control/overview
- Microsoft, *Azure Monitor overview* https://learn.microsoft.com/en-us/azure/azure-monitor/overview
- Microsoft, *Overview of Billing - Microsoft Cost Management* https://learn.microsoft.com/en-us/azure/cost-management-billing/cost-management-billing-overview
- Microsoft, *What Are Azure Availability Zones?* https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview
