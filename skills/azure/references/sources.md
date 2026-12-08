# Sources

## When to load this reference

Load when you need the dated register behind an Azure claim, when a version-specific behaviour is in doubt, or when you must choose which primary page to re-open before advising.

## Source register

| Source | Use for | Version or date noted |
|---|---|---|
| [Azure documentation](https://learn.microsoft.com/en-us/azure/) | Entry point for service docs | Opened 2026-12-08 |
| [What is Azure Resource Manager?](https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/overview) | Scope levels, resource groups, control plane | Updated 2026-11-20; opened 2026-12-08 |
| [Management groups](https://learn.microsoft.com/en-us/azure/governance/management-groups/overview) | Hierarchy, inheritance, limits | Opened 2026-12-08 |
| [What is Microsoft Entra?](https://learn.microsoft.com/en-us/entra/fundamentals/whatis) | Identity family and tenant model | Opened 2026-12-08 |
| [Managed identities](https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview) | Identity types and federation | Updated 2026-06-15; opened 2026-12-08 |
| [Availability Zones overview](https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview) | Zone types and mapping | Updated 2026-12-08 |
| [Choose an Azure Compute Service](https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree) | Service comparison | Updated 2026-11-13; opened 2026-12-08 |
| [What is the Azure CLI?](https://learn.microsoft.com/en-us/cli/azure/what-is-azure-cli) | CLI version | Documented 2.94.1; opened 2026-12-08 |

## Version anchors

There is no single Azure version. Checked 2026-12-08: Azure CLI 2.94.1 is the documented current release. Service SKUs, regions and quotas change continuously and are not anchored here; read the service page and the subscription's own limits.

## Re-check rules

- CLI output can override documentation: when the subscription and the docs disagree, record both and prefer what `az` returned for that subscription.
- Region and zone support is per service and SKU. Re-check the service reliability guide.
- Preview features can change or be withdrawn. Mark them explicitly and do not present them as stable.
- Do not cite a page as reviewed unless it was opened and its version or retrieval date recorded.

## Reporting a source-backed claim

State the page, the version or retrieval date, and the subscription fact that confirms it. When the page and the subscription disagree, record the discrepancy rather than forcing the documentation onto the environment.
