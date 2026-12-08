# Sources

## When to load this reference

Load when you need the dated register behind an Azure operations claim, or when a role, monitor or cost behaviour is in doubt.

## Source register

| Source | Use for | Version or date noted |
|---|---|---|
| [What is Azure role-based access control (Azure RBAC)?](https://learn.microsoft.com/en-us/azure/role-based-access-control/overview) | Assignment model, scopes, evaluation | Updated 2026-11-26; opened 2026-12-08 |
| [Azure Monitor overview](https://learn.microsoft.com/en-us/azure/azure-monitor/overview) | Signals, workspaces, alerts, autoscale | Updated 2026-10-09; opened 2026-12-08 |
| [Overview of Log Analytics in Azure Monitor](https://learn.microsoft.com/en-us/azure/azure-monitor/logs/log-analytics-overview) | KQL workspace and query scope | Updated 2026-07-20; opened 2026-12-08 |
| [Overview of Billing - Microsoft Cost Management](https://learn.microsoft.com/en-us/azure/cost-management-billing/cost-management-billing-overview) | Budgets, cost analysis, allocation | Updated 2026-05-14; opened 2026-12-08 |
| [What Are Azure Availability Zones?](https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview) | Zone types and mapping | Updated 2026-12-08 |
| [Organize your resources with management groups](https://learn.microsoft.com/en-us/azure/governance/management-groups/overview) | Inheritance and activity log | Opened 2026-12-08 |
| [Managed identities for Azure resources](https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview) | Identity types | Updated 2026-06-15; opened 2026-12-08 |
| [What is the Azure CLI?](https://learn.microsoft.com/en-us/cli/azure/what-is-azure-cli) | CLI version | Documented 2.94.1; opened 2026-12-08 |

## Version anchors

No single Azure operations version exists. Checked 2026-12-08: Azure CLI 2.94.1 is the documented current release. Roles, monitoring features and pricing change continuously; verify in the target tenant and subscription.

## Re-check rules

- Built-in role definitions change. Confirm with `az role definition show` rather than memory.
- Monitoring table schemas, workspace types and retention options change.
- Cost Management availability differs by billing agreement (for example, classic CSP and sponsorship subscriptions are not supported).
- Zone support is per service, SKU and region.
- Do not cite a page as reviewed unless it was opened and its date recorded.
