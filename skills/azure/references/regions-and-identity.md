# Regions and identity

## When to load this reference

Load when you must establish the subscription hierarchy, choose a region or zone, draw the Microsoft Entra boundary, or decide between managed-identity types.

## Hierarchy and inheritance

Azure has four management scope levels, in order: management groups, subscriptions, resource groups, resources. Settings applied higher up are inherited downward. A policy on a subscription reaches every resource group and resource in it; a policy on one resource group does not reach a sibling.

- All subscriptions in one management group must trust the same Microsoft Entra tenant.
- A management group tree supports up to six levels of depth below the root (not counting root or subscription).
- Each directory has a single root management group whose ID equals the tenant ID. Assignments there reach every resource in the directory, so they should be "must have" only.
- A resource group is a lifecycle container. Deleting it deletes its resources. Resources can sit in a different region than the group, but same-region placement is recommended to reduce failure coupling.

## Region and zone decisions

- Choose a region for data residency, latency to users, service availability and paired-region behaviour, not only for price.
- Availability zones are physically separate datacenter groups within a region. Most services offer zone-redundant or zonal resources.
- **Zone-redundant** means the service spreads and replicates across zones and manages failover. **Zonal** means you pick one zone and remain responsible for replication, routing and failover.
- Logical zone numbers are subscription-specific. Subscription A's zone 1 and subscription B's zone 1 may be different physical zones. Compare mappings (`az account list-locations`) before treating them as one failure domain.
- Not every region or SKU supports zones. Check the service's reliability guide.
- Zones protect against a single-zone outage, not a full-region outage. Combine with geo-replication, backup and a recovery objective.

## The Entra ID boundary

Microsoft Entra ID is the identity provider; an Azure subscription is a resource and billing boundary that trusts one tenant. Keep the layers distinct:

| Layer | Question | Where it is configured |
|---|---|---|
| Tenant | Who can authenticate to the directory? | Entra admin center |
| Subscription | Who can act on Azure resources? | Azure RBAC at subscription scope |
| Resource | Who can act on one resource or its data? | Azure RBAC at resource scope, plus data-plane roles |
| Workload | What credential does the app use? | Managed identity, service principal or federated credential |

- Azure RBAC is additive: effective permission is the union of assignments, minus deny assignments. A Reader at resource group next to a Contributor at subscription gives Contributor overall.
- Role assignment = principal + role definition + scope. Assign the narrowest role at the narrowest scope.
- Control-plane roles do not automatically grant data-plane access. Storage, SQL and cache have separate data roles and endpoints.

## Managed identity

- **System-assigned** is created with the resource, shares its lifecycle and cannot be shared. Good for a single resource.
- **User-assigned** is a standalone resource, can be attached to many resources and survives their recreation. Microsoft recommends it for most services.
- Managed identity removes credential handling, not authorization. You still create a role assignment for the target.
- Managed identity can also act as a federated identity credential on an Entra app, which is the recommended credential-free pattern; there is a limit of 20 such credentials per app.
- Prefer federation for CI systems and multi-cloud workloads; avoid exported client secrets.

## Sources

Opened 2026-12-08.

- Microsoft, *What is Azure Resource Manager?* https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/overview
- Microsoft, *Organize your resources with management groups* https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
- Microsoft, *What is Microsoft Entra?* https://learn.microsoft.com/en-us/entra/fundamentals/whatis
- Microsoft, *Managed identities for Azure resources* https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview
- Microsoft, *What Are Azure Availability Zones?* https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview
