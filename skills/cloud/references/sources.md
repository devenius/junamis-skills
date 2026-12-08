# Sources

Cloud documentation is versionless or continuously changing. Verify the provider, region, service and tier at the moment of use; a remembered default is not a source.

## When to load this reference

Load when choosing an authoritative source for a cloud claim, recording what was opened, separating provider documentation from project convention, or deciding whether a version-sensitive statement is safe to make.

## Authority order

1. The provider console, CLI or API output for the exact account, region and resource in scope.
2. The provider's service documentation for the exact service and tier.
3. The provider's quota, pricing and regional-availability pages.
4. The provider's architecture framework and shared-responsibility documentation for concepts and review structure.
5. A standard or control framework (NIST, CIS, FinOps) for vocabulary and control expectations.
6. A vendor blog or community answer only as an untrusted lead; verify against 1–4.

Project convention wins for naming, tagging and account layout. It does not override provider security behavior, quota limits or legal residency requirements.

## Source map

| Need | Primary source | Version note |
|---|---|---|
| Regions, zones and failure domains | AWS global infrastructure; Azure availability zones; Google Cloud regions and zones | Living pages; zone support varies by region, service and tier |
| Account and organization model | AWS Organizations; Azure management groups; Google Cloud resource hierarchy | Living pages; feature names and limits change |
| Shared responsibility | AWS shared responsibility; Azure shared responsibility; Google Cloud architecture framework | Per-service boundary; a model diagram is not service-specific evidence |
| Quotas | AWS Service Quotas; Azure subscription limits; Google Cloud quotas | Values are account, region and service specific; never copy a number |
| Architecture review | AWS Well-Architected; Azure Well-Architected; Google Cloud Well-Architected | Frameworks are revised; record the revision date shown |
| Migration | AWS migration strategies; Azure Cloud Adoption Framework migration; Google Cloud migration guidance | Strategy vocabulary is stable; tooling and eligibility change |
| Billing and cost | Provider billing and cost-management documentation | Pricing changes; route analysis to `cloud-cost` |
| Identity | AWS IAM; Microsoft Entra; Google Cloud IAM | Policy languages and federation rules differ; do not translate mechanically |
| Kubernetes and IaC neighbors | Kubernetes, Helm, Terraform and OpenTofu documentation | Anchors 1.37.3, 4.3.3, 1.17.3 and 1.13.11 are neighbors, not cloud versions |

## Version discovery

There is no meaningful global cloud version. Record instead:

- Provider and account, subscription or project ID.
- Region and zone list actually available to the service.
- Service name, tier or edition, and whether the feature is preview, beta or generally available.
- Quota values and current usage from the provider's own page.
- The date and the identity used to inspect.
- For anything expressed as code, the IaC tool and provider version from the lock file.

## Freshness rules

- Record the retrieval date for every source used in a recommendation.
- Mark preview, beta, experimental and deprecation behavior explicitly.
- Do not copy quota numbers, prices, instance limits or region lists into a skill; they change and are account-specific.
- When provider documentation and observed behavior disagree, report both, name the region and tier, and do not silently pick one.
- Do not present a page as opened if it was only remembered.

## What not to cite

- A resource name as proof of an account, region or environment.
- A colleague's statement or an old architecture diagram as current configuration.
- A third-party blog for an exact quota, default or IAM action.
- A screenshot without account, region and date context.
- A provider marketing page for a technical limit that the service documentation states differently.

## Dated register

| Source | URL | Accessed |
|---|---|---|
| AWS global infrastructure | https://docs.aws.amazon.com/whitepapers/latest/aws-overview/global-infrastructure.html | 2026-12-08 |
| AWS shared responsibility | https://aws.amazon.com/compliance/shared-responsibility-model/ | 2026-12-08 |
| AWS Organizations concepts | https://docs.aws.amazon.com/organizations/latest/userguide/orgs_getting-started_concepts.html | 2026-12-08 |
| AWS Service Quotas | https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html | 2026-12-08 |
| AWS Well-Architected Framework | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html | 2026-12-08 |
| Azure shared responsibility | https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility | 2026-12-08 |
| Azure availability zones | https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview | 2026-12-08 |
| Azure management groups | https://learn.microsoft.com/en-us/azure/governance/management-groups/overview | 2026-12-08 |
| Azure Well-Architected Framework | https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework | 2026-12-08 |
| Google Cloud regions and zones | https://cloud.google.com/compute/docs/regions-zones | 2026-12-08 |
| Google Cloud resource hierarchy | https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy | 2026-12-08 |
| Google Cloud Well-Architected Framework | https://cloud.google.com/architecture/framework | 2026-12-08 |

## Sources

- The dated register above is the source of record for this revision; every entry was opened on 2026-12-08.
- Provider documentation is authoritative for defaults, quotas and service behavior; architecture frameworks are authoritative for review structure, not for limits.
- Cloud behavior changes without a version number. Re-check the provider page for the exact account, region, service and tier before a version-sensitive claim.
- No cloud query, plan, apply or migration was executed for this revision.
