# Sources

## When to load this reference

Load when you need the dated register behind a compute claim, or when a plan, limit or feature is in doubt.

## Source register

| Source | Use for | Version or date noted |
|---|---|---|
| [Choose an Azure Compute Service](https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree) | Model comparison, networking, scaling, ops, cost | Updated 2026-11-13; opened 2026-12-08 |
| [Azure Functions Scale and Hosting](https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale) | Hosting plans, limits, cold start, VNet | Updated 2026-11-17; opened 2026-12-08 |
| [Azure Container Apps overview](https://learn.microsoft.com/en-us/azure/container-apps/overview) | Serverless containers, KEDA, revisions | Updated 2026-07-07; opened 2026-12-08 |
| [Managed identities for Azure resources](https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview) | Identity types | Updated 2026-06-15; opened 2026-12-08 |
| [Availability Zones overview](https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview) | Zonal versus zone-redundant | Updated 2026-12-08 |
| [What is the Azure CLI?](https://learn.microsoft.com/en-us/cli/azure/what-is-azure-cli) | CLI version | Documented 2.94.1; opened 2026-12-08 |

## Version anchors

No single Azure compute version exists. Checked 2026-12-08: Azure CLI 2.94.1 is the documented current release. Plans, SKUs, quotas and feature availability change continuously; treat the numbers above as orientation and verify against the target subscription.

## Re-check rules

- Scale limits are per subscription and region and can be lower than the documented platform maximum. Check quota before designing to a number.
- Functions plan capabilities (networking, slots, timeout) differ by plan and can change. Read the current table.
- Container Apps and AKS features are often preview. Mark preview explicitly.
- Do not cite a page as reviewed unless it was opened and its date recorded.
