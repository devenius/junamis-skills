# Failure modes

## When to load this reference

Load when Azure behaves unexpectedly at the subscription, region, inheritance, identity, quota or exposure layer, or when you must decide whether a problem is family-level or belongs to a child.

## Diagnostic order

1. Confirm tenant and subscription (`az account show`). Most "wrong resource" reports are a wrong active subscription.
2. Confirm region and zone mapping for the resource and its SKU.
3. Confirm inheritance: management group -> subscription -> resource group -> resource.
4. Confirm identity: which principal acted, with which role, at which scope.
5. Confirm quota and capacity in the target region.
6. Only then inspect the service-specific configuration with the owning child.

## Common failures

| Failure | Symptom | Cause to check first | Recovery |
|---|---|---|---|
| Wrong context | Resource in an unexpected subscription or tenant | Active `az` context, guest tenant | Stop; identify owner; plan a controlled move |
| Zone mismatch | Multi-zone design, but replicas land in one physical zone | Logical-to-physical mapping differs per subscription | Compare mappings; redesign placement; document |
| Inheritance surprise | Policy or role not effective, or unexpectedly effective | Deny assignment, policy exemption, higher-scope assignment | Walk the hierarchy; fix at the owning scope |
| Role without effect | Assigned role but access denied | Data-plane role missing; wrong scope; condition | Check data actions and scope; use `az role assignment list` |
| Identity leak | Secret in code, pipeline or image | Long-lived key or exported credential | Treat as disclosed; rotate first; move to managed identity or federation |
| Quota exhaustion | Create or scale fails | Subscription/region quota, SKU capacity | Check usage and adjustable limits; request increase; add headroom |
| Public exposure | Storage/database/admin endpoint reachable | Public network access, open NSG, missing private endpoint | Stop; narrow access; involve `security*` |
| Cost drift | Unexpected spend | Idle resources, egress, cross-zone replication, SKU | Attribute by tag and meter; route to `azure-operations`, `cloud-cost` |

## Reporting a blocked or unverified item

State the subscription, region, resource, what could not be inspected, why (access, quota, missing dependency), the risk that remains, and which decision or permission would unblock it. Never present an unrun `az` command as passed.

## Sources

Opened 2026-12-08.

- Microsoft, *What is Azure Resource Manager?* - 409 on concurrent writes. https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/overview
- Microsoft, *Organize your resources with management groups* - inheritance. https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
- Microsoft, *What Are Azure Availability Zones?* - zone mapping. https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview
- Microsoft, *What is Azure role-based access control (Azure RBAC)?* - evaluation logic. https://learn.microsoft.com/en-us/azure/role-based-access-control/overview
