# Failure modes

## When to load this reference

Load when a compute resource is slow, not scaling, mis-networked, over-permissioned, failing a deployment, or unexpectedly expensive.

## Triage order

1. Confirm subscription, region, resource group and resource (`az account show`, `az resource list`).
2. Confirm the hosting model and plan/SKU actually deployed.
3. Confirm ingress, egress and DNS separately.
4. Confirm the identity and its role assignments.
5. Confirm quota and downstream capacity.
6. Then read the platform metrics and logs for the specific service.

## Common failures

| Failure | Symptom | First check | Recovery |
|---|---|---|---|
| Wrong model | Rebuilding a simple API on AKS, or a stateful worker on Functions | Constraints and team skills | Re-select and migrate with a cutover plan |
| Scale ceiling | Instances stop growing under load | Plan limit and subscription quota | Request increase; cap load; add headroom; revise design |
| Cold start | Slow first requests after idle | Minimum instances and plan | Raise minimum, use pre-warmed plan, trim startup |
| Scale-to-zero surprise | Background work stops or latency spikes when idle | Whether the scaler can reach zero | Set a minimum replica for latency-critical work |
| Ingress/egress mix-up | Service is public when it should be private, or outbound bypasses inspection | Ingress setting versus VNet integration | Configure each layer; verify DNS |
| Private endpoint without DNS | Connection still goes to the public endpoint | Private DNS zone link | Fix DNS resolution before declaring it private |
| Identity overreach | App has Owner or Contributor | Role assignments at scope | Replace with a data or resource-scoped role |
| Secret exposure | Credential in settings, image or logs | Where it was stored and who can read it | Rotate first; then move to managed identity or Key Vault |
| Slot swap break | Swap fails or the app breaks after swap | Warm-up, sticky settings, schema compatibility | Swap back; make the change backward compatible |
| Cost surprise | Idle instances or runaway scale | Autoscale max, plan count, egress | Right-size; cap; budget and alert |

## Reporting

State the subscription, region, resource, hosting model, what was inspected, what could not be, the risk that remains, and the decision that would unblock. Never present an unrun deployment, scale event or load test as passed.

## Sources

Opened 2026-12-08.

- Microsoft, *Choose an Azure Compute Service* https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree
- Microsoft, *Azure Functions Scale and Hosting* https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale
- Microsoft, *Azure Container Apps overview* https://learn.microsoft.com/en-us/azure/container-apps/overview
- Microsoft, *Managed identities for Azure resources* https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview
