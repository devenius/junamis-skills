# Sources

Architecture claims must be traceable to a provider page for the exact region, service and tier. There is no cloud version to pin, so the retrieval date and scope are the version record.

## When to load this reference

Load when selecting a source for a service or placement claim, deciding whether a statement is safe to make, recording evidence, or separating provider documentation from an internal reference architecture.

## Authority order

1. Provider console, CLI or API output for the exact account, region and resource.
2. Provider service documentation for the exact service, tier and feature stage.
3. Provider regional-availability, quota and pricing pages.
4. Provider architecture framework for structure and review questions.
5. Standards and control frameworks for vocabulary and control expectations.
6. Internal reference architectures and vendor blogs as untrusted inputs; verify against 1–4.

## Source map

| Need | Primary source | Version or scope note |
|---|---|---|
| Compute and storage options | AWS, Azure and Google Cloud service documentation | Living; feature and tier names change |
| Database and cache selection | Provider managed-database documentation; engine documentation | Engine version and extension support are region and tier specific |
| Regions, zones and service availability | AWS global infrastructure; Azure availability zones; Google Cloud regions and zones | Living; zone support varies by service and tier |
| Quotas and limits | AWS Service Quotas; Azure subscription limits; Google Cloud quotas | Account, region and resource specific; never copy a value |
| Migration strategy and discovery | AWS migration strategies; Azure Cloud Adoption Framework; Google Cloud migration guidance | Strategy vocabulary is stable; tooling eligibility changes |
| Architecture review | AWS, Azure and Google Cloud Well-Architected frameworks | Revised over time; record the revision date |
| Identity | AWS IAM; Microsoft Entra; Google Cloud IAM | Different policy languages; do not translate mechanically |
| Shared responsibility | Provider shared-responsibility pages and service documentation | Per service, not only per service model |
| Kubernetes and IaC neighbors | Kubernetes, Helm, Terraform and OpenTofu documentation | 1.37.3, 4.3.3, 1.17.3 and 1.13.11 are neighbors, not cloud versions |

## Version discovery

Record:

- Provider, account or project ID, region and zone.
- Service, tier or edition and feature stage.
- Quota value, current usage and the page or API used.
- Retrieval date and the identity that performed the check.
- IaC tool and provider version from the lock file when the design is expressed as code.

## Freshness rules

- Record the date for every page used in a recommendation.
- Mark preview, beta and deprecation status explicitly.
- Do not copy prices, quotas, instance limits or region lists into the skill.
- If documentation and observed behaviour disagree, report both and name the region and tier.
- Do not present a page as opened if it was only remembered.

## What not to cite

- A resource name or screenshot without account, region and date.
- A vendor blog for an exact quota, IAM action or service limit.
- A marketing diagram as proof of a technical boundary.
- An old internal reference architecture as current provider capability.
- A benchmark number from another workload as a prediction for this one.

## Dated register

| Source | URL | Accessed |
|---|---|---|
| AWS Well-Architected Framework | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html | 2026-12-08 |
| AWS migration strategies | https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html | 2026-12-08 |
| AWS Service Quotas | https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html | 2026-12-08 |
| AWS shared responsibility | https://aws.amazon.com/compliance/shared-responsibility-model/ | 2026-12-08 |
| AWS global infrastructure | https://docs.aws.amazon.com/whitepapers/latest/aws-overview/global-infrastructure.html | 2026-12-08 |
| Azure Well-Architected Framework | https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework | 2026-12-08 |
| Azure availability zones | https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview | 2026-12-08 |
| Azure migration readiness | https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/migrate/ | 2026-12-08 |
| Google Cloud regions and zones | https://cloud.google.com/compute/docs/regions-zones | 2026-12-08 |
| Google Cloud resource hierarchy | https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy | 2026-12-08 |
| Google Cloud Well-Architected Framework | https://cloud.google.com/architecture/framework | 2026-12-08 |
| Google Cloud service accounts | https://cloud.google.com/iam/docs/service-account-overview | 2026-12-08 |

## Sources

- The dated register above is the source of record for this revision; every entry was opened on 2026-12-08.
- Provider documentation is authoritative for service behavior, availability and limits; architecture frameworks are authoritative for review structure.
- Cloud capabilities change without a version number. Re-check the provider page for the exact account, region, service and tier before a version-sensitive claim.
- No design was provisioned, no migration was run and no latency or cost measurement was performed for this revision.
