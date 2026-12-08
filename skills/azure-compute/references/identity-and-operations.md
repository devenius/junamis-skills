# Identity and operations

## When to load this reference

Load when you are designing workload identity, secret handling, deployment slots or revisions, rollback, or the on-call and cost model for a compute service.

## Managed identity on compute

- A **system-assigned** identity is created with the compute resource and deleted with it. Use it when exactly one resource needs the identity and its lifecycle matches.
- A **user-assigned** identity is a standalone resource that can be attached to several compute resources and survives their recreation. Microsoft recommends it for most services.
- Managed identity removes credential storage; it does not grant access. Add a role assignment on the target at the narrowest scope.
- Keep separate identities for separate workloads. Sharing one identity across apps collapses their blast radius.
- Prefer federated credentials over exported secrets for CI and external systems.

## Secrets

- Use Key Vault references or the platform's secret store rather than plain app settings.
- Rotate on a schedule and immediately on suspected exposure.
- Never print a connection string, token or key while diagnosing. Record names and versions only.
- Container images must not embed secrets; the registry and image layers are shared artifacts.

## Deployment and rollback

| Model | Mechanism | Rollback |
|---|---|---|
| App Service | Deployment slots and swap | Swap back to the previous slot, which still holds the old configuration |
| Container Apps | Revisions and traffic split | Route traffic to the previous revision; keep it provisioned |
| Functions | Deployment slots where the plan supports them | Swap back; note that some plans have no slots |
| AKS | Rolling update, Helm or GitOps | Roll back the release or revision; keep the previous manifest |
| VMs | Extension or image-based update | Redeploy the previous image; OS-level state complicates it |

Rules:

- A rollback that depends on a schema change is not a rollback. Make data changes backward compatible across the observation window.
- Observe the new revision or slot with the same metrics and traffic before promoting it.
- Record the deploy marker so logs and metrics can be read against the change.
- Slots and extra revisions cost money and consume quota; count them.

## Cost and on-call trade-offs

- Fixed plans bill while idle; consumption plans bill per use but can spike. Model both at expected and peak load.
- The cheapest list price is not the lowest total cost: add the on-call hours, patching, security maintenance and opportunity cost of a self-managed option.
- AKS has a control-plane cost and a node cost; the node count and VM size usually dominate.
- Reserved capacity and savings plans only help once a baseline is measured.
- Name the owner, the alert set, the runbook and the escalation path before going to production.

## Sources

Opened 2026-12-08.

- Microsoft, *Managed identities for Azure resources* https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview
- Microsoft, *Choose an Azure Compute Service* - DevOps, team skills and cost. https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree
- Microsoft, *Azure Functions Scale and Hosting* - slots and plan behaviour. https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale
- Microsoft, *Overview of Billing - Microsoft Cost Management* - budgets and cost analysis. https://learn.microsoft.com/en-us/azure/cost-management-billing/cost-management-billing-overview
