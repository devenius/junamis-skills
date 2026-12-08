# Service selection

## When to load this reference

Load when the request is broad, when several Azure or cross-domain skills could own it, or when you must decide whether a concern is family-level at all. Do not load every child "to be safe".

## Start from the artifact and the failing layer

Selection follows the deliverable or the observable failure, not the service name.

| Evidence or deliverable | Owning skill | Why not the family |
|---|---|---|
| A hosting decision: VM, App Service, Container Apps, AKS, Functions | `azure-compute` | The artifact is a runtime and scaling contract. |
| A storage, database, cache or data-access identity decision | `azure-data` | The artifact is a data durability, consistency or recovery contract. |
| An RBAC, monitoring, cost, zone or incident task | `azure-operations` | The artifact is access, telemetry, spend or recovery. |
| Provider-neutral architecture, security, reliability or cost method | `cloud-*` | The question does not depend on Azure specifics. |
| A cluster or workload object | `kubernetes*` | AKS is the host; the cluster contract is elsewhere. |
| A Bicep/Terraform change, state or plan | `terraform*`, `devops-infrastructure` | The artifact is infrastructure as code. |
| Unknown subscription, tenant, region or service inventory | `azure` family | Discovery must precede selection. |

## Ambiguities and how to resolve them

- **"Should we use App Service or Container Apps?"** Compute. The data and operations layers are unaffected by the choice.
- **"Our app is slow and the database is slow."** Start in `azure-data` for the database, but check `azure-operations` for metrics and `azure-compute` for the app tier. Sequence: measure, then one owner.
- **"We need private networking."** `azure-operations` owns the network and private-endpoint posture; `azure-data` owns the storage/database side of it; `networking` owns DNS and TLS outside Azure.
- **"Our costs doubled."** `azure-operations` or `cloud-cost` for the driver; `azure-compute` or `azure-data` if the cause is a SKU or scaling choice.
- **"We are migrating to Azure."** Family first for scope and hierarchy, then the children in the order compute, data, operations.

## Children at a glance

| Child | Owns | Does not own |
|---|---|---|
| `azure-compute` | Hosting-model choice, scaling, app networking, managed identity on compute, cost/ops trade-offs | Database engine choice, RBAC design, monitoring pipeline |
| `azure-data` | Storage and database selection, redundancy, encryption, backup, consistency, data-plane identity | Application hosting, subscription governance, cost budgets |
| `azure-operations` | RBAC and managed identity, Monitor and Log Analytics, cost controls, zones, incident and rollback | Choosing the service, schema design, application code |

## Anti-patterns

- Loading all three children for one narrow change.
- Treating `related` as a transitive dependency.
- Choosing a service by keyword instead of by the requirement it satisfies.
- Letting the family re-teach compute, data or operations mechanics.
- Starting a design before the subscription, region and identity boundary are known.

## Sources

Opened 2026-12-08.

- Microsoft, *Choose an Azure Compute Service* - hosting models and services. https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree
- Microsoft, *What is Azure Resource Manager?* - scope levels. https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/overview
- Microsoft, *Organize your resources with management groups* - inheritance. https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
