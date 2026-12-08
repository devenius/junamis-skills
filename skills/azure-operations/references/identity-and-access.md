# Identity and access

## When to load this reference

Load when reviewing or designing Azure RBAC, managed identity, privileged access or data-plane permissions.

## Role assignment anatomy

A role assignment is a tuple: **principal** + **role definition** + **scope**.

- **Principal:** user, group, service principal or managed identity. Prefer groups so membership changes without touching assignments.
- **Role definition:** a set of `Actions`, `NotActions`, `DataActions` and `NotDataActions`. Built-in roles first; a custom role needs a documented gap.
- **Scope:** management group, subscription, resource group or resource. Inheritance flows downward.

Effective permission = union of applicable assignments, minus deny assignments. Conditions can narrow an assignment further.

## Common built-in roles and their intent

| Role | Grants | Caution |
|---|---|---|
| Owner | Full control including access management | Broadest; reserve for break-glass and a small admin group |
| Contributor | Manage resources, not access | Can still delete or reconfigure production |
| Reader | View resources | Does not grant data-plane reads |
| User Access Administrator | Manage role assignments | Privilege-escalation path; treat as sensitive |
| Service-specific data roles (for example storage blob data reader) | Data-plane access | Needed separately from the control-plane role |

Verify the exact role definition with `az role definition show` before asserting what it grants.

## Managed identity

| Type | Lifecycle | Sharing | Use |
|---|---|---|---|
| System-assigned | Tied to one resource; deleted with it | Cannot be shared | Single resource whose lifecycle matches the identity |
| User-assigned | Standalone; persists | Attach to many resources | Most workloads; Microsoft recommends it |

- Creating the identity grants nothing. Add a role assignment on the target.
- Keep one identity per workload to limit blast radius.
- Federated identity credentials let an Entra app trust a managed identity or an external issuer without a secret; there is a documented limit (20 per app for managed identity federation).
- Prefer federation for CI/CD over exported client secrets.

## Privileged access review

1. List assignments at each scope, including inherited.
2. Identify Owner, User Access Administrator, Contributor at subscription or management-group scope, and all guests.
3. Confirm each privileged principal is still needed and still employed or valid.
4. Prefer just-in-time, time-bound elevation where the tenant supports it.
5. Confirm break-glass accounts are separate, monitored and not used for routine work.
6. Remove or downgrade; audit the change in the activity log.

## Data-plane caution

Storage, SQL, Cosmos DB, Key Vault and Redis have data-plane authorization that is separate from resource management. A principal with Reader on a storage account may still read blobs if given a blob data role, and a Contributor may not be able to read data at all. Check both planes.

## Sources

Opened 2026-12-08.

- Microsoft, *What is Azure role-based access control (Azure RBAC)?* https://learn.microsoft.com/en-us/azure/role-based-access-control/overview
- Microsoft, *Managed identities for Azure resources* https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview
- Microsoft, *Organize your resources with management groups* https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
- Microsoft, *What is Microsoft Entra?* https://learn.microsoft.com/en-us/entra/fundamentals/whatis
