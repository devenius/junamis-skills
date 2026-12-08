# Sources

## When to load this reference

Load when you need the dated register behind a `cloud-reliability` statement, when deciding whether a claim is provider-specific, or when checking what must be re-verified before quoting a quota, zone count, RTO or default.

## Register

| Source | Date or edition | Used for | Boundary |
|---|---|---|---|
| AWS, *Reliability Pillar — Well-Architected Framework* | Living; accessed 2026-12-08 | Quotas, network topology, fault isolation, backup, testing, DR planning | Guidance, not a provider guarantee |
| AWS, *Disaster Recovery Options in the Cloud* | Living whitepaper; accessed 2026-12-08 | Backup and restore, pilot light, warm standby, active/active; control-plane caveat | AWS services and terminology |
| AWS, *AWS Backup* documentation | Living; accessed 2026-12-08 | Centralized backup, cross-Region and cross-account copies | Feature and plan availability varies |
| Microsoft, *What Are Azure Availability Zones?* | Updated 2026-12-08 | Zone-redundant versus zonal, zone mapping, region support | Zone support varies by service and tier |
| Microsoft, *What is Azure Backup?* | Updated 2026-09-16 | Vaults, policy, soft delete, immutability, redundancy | Azure workload support varies |
| Google Cloud, *Disaster recovery planning guide* | Living; accessed 2026-12-08 | Business impact analysis, RTO/RPO, cold/warm/hot, testing | Conceptual plus Google Cloud guidance |
| Google Cloud, *Backup and DR overview* | Living; accessed 2026-12-08 | Backup vaults, plans, rules, immutability, CMEK | Workload and location compatibility limits apply |
| Google Cloud, *Quotas overview* | Living; accessed 2026-12-08 | Allocation, rate and concurrent quotas; scope and location | Values differ by project and service |
| NIST, *SP 800-34 Rev. 1, Contingency Planning Guide* | 2010-11 | Contingency planning, business impact analysis | Federal guidance; adapt to commercial context |

## What this register does not cover

- Application SLOs and error budgets — see `reliability`.
- Deployment verification and release health — see `devops-deployment`.
- Provider pricing, commitments and rightsizing for cost — see `cloud-cost`.
- Kubernetes workload availability — see `kubernetes-workloads` and `kubernetes-operations`.
- Database engine internals and migration safety — see `database` and `database-migrations`.
- Cloud IAM, keys and network security — see `cloud-security`.

## Verification rules

1. A quota value, zone count, retention limit or supported-service list is a snapshot. Read it for the detected provider, region, service and plan before relying on it.
2. Do not transfer an RTO or RPO from a provider whitepaper; those are the customer's business decision.
3. A provider SLA is an external commitment, not your measured recovery capability.
4. A strategy name does not prove behavior: confirm what is pre-provisioned, what is replicated and what must be created.
5. Record the access date whenever a source is used in a report.

## Change signals to watch

- New availability-zone regions or services that add or drop zone support.
- Changes to backup immutability, cross-account copy or retention behavior.
- New quota types, scopes or default values.
- Changes to autoscaling behavior, warm pools or scale-in semantics.
- New DR services or failover mechanisms, including region-pair changes.
- Deprecations in backup or DR tooling that change the restore path.

When a change signal appears, re-read the provider page and update the skill rather than repeating an older claim.

## Sources

- AWS, *Reliability Pillar — Well-Architected Framework* — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html — accessed 2026-12-08.
- AWS, *Disaster Recovery Options in the Cloud* — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — accessed 2026-12-08.
- AWS, *AWS Backup* documentation — https://docs.aws.amazon.com/aws-backup/ — accessed 2026-12-08.
- Microsoft, *What Are Azure Availability Zones?*, updated 2026-12-08 — https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Microsoft, *What is Azure Backup?*, updated 2026-09-16 — https://learn.microsoft.com/en-us/azure/backup/backup-overview — accessed 2026-12-08.
- Google Cloud, *Disaster recovery planning guide* — https://cloud.google.com/architecture/dr-scenarios-planning-guide — accessed 2026-12-08.
- Google Cloud, *Backup and DR overview* — https://cloud.google.com/backup-disaster-recovery/docs/concepts/backup-dr — accessed 2026-12-08.
- Google Cloud, *Quotas overview* — https://cloud.google.com/docs/quotas/overview — accessed 2026-12-08.
- NIST, *SP 800-34 Rev. 1*, 2010-11 — https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final — accessed 2026-12-08.
