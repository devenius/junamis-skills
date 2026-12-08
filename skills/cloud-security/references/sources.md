# Sources

## When to load this reference

Load when you need the dated source register behind a `cloud-security` statement, when deciding whether a claim is provider-specific or standard-derived, or when checking what must be re-verified before citing a default.

## Register

| Source | Date or edition | Used for | Boundary |
|---|---|---|---|
| AWS, *Security best practices in IAM* | Living; accessed 2026-12-08 | Federation, temporary credentials, least privilege, guardrails, Access Analyzer | AWS only; not a control catalogue for other providers |
| AWS, *Security Pillar — Well-Architected Framework* | Living; accessed 2026-12-08 | Identity, data protection, network, detection and response structure | Guidance, not a certification |
| AWS, *Organizing Your AWS Environment Using Multiple Accounts* | 2025-04-30 | Account as the isolation boundary | AWS Organizations model; other providers differ |
| AWS, *Rotate AWS KMS keys* | Living; accessed 2026-12-08 | Rotation types, rotation versus re-encryption, destruction risk | Key type and origin restrictions apply |
| AWS, *What is AWS PrivateLink?* | Living; accessed 2026-12-08 | Private service access without public exposure | AWS-specific endpoint model |
| AWS, *What Is AWS CloudTrail?* | Living; accessed 2026-12-08 | Audit sources, trails, retention, organization coverage | Event categories and pricing change |
| Microsoft, *Azure identity and access management design area* | Updated 2026-12-01 | Landing-zone identity and separation of duties | Azure landing-zone model |
| Microsoft, *What is Azure role-based access control (Azure RBAC)?* | Updated 2026-11-26 | Principal, role definition, scope, additive evaluation, deny assignments | Azure control plane and integrated data planes |
| Google Cloud, *IAM overview* | Living; accessed 2026-12-08 | Principals, roles, allow policy inheritance, deny and conditions | Google Cloud resource hierarchy |
| Google Cloud, *VPC Service Controls overview* | Living; accessed 2026-12-08 | Service perimeters and data-exfiltration control | Supported-service list changes |
| Google Cloud, *Key rotation* | Living; accessed 2026-12-08 | Symmetric and asymmetric rotation, re-encryption, destruction warning | Key type restrictions apply |
| NIST, *SP 800-207, Zero Trust Architecture* | 2020-08 | Per-request authorization instead of network-location trust | Conceptual architecture, not a product guide |
| CIS, *CIS Benchmarks list* | Living; AWS Foundations 7.1.0, Azure Foundations 7.0.0, Google Cloud Platform Foundation 5.0.1 listed at access on 2026-12-08 | Pointer to configuration benchmarks | Third-party; do not bundle content; confirm the current edition |

## What this register does not cover

- Application authentication and session design — see `authentication-*`.
- Credential storage, injection and rotation execution — see `security-secrets`.
- Provider pricing and commitments — see `cloud-cost`.
- Legal or certification conclusions — see `security-auditing` and counsel.
- Kubernetes authorization and admission — see `kubernetes-security`.

## Verification rules

1. A provider default (encryption, rotation period, log category, public-access block) must be read from the provider's current page for the detected service and region.
2. A quoted number (retention days, rotation period, zone count) is a snapshot, not a constant. Re-check before relying on it.
3. Policy language differs by provider and sometimes by service. Do not translate an AWS condition key or an Azure role name into another provider.
4. A benchmark edition is a pointer to a control set, not evidence that the control is implemented.
5. Record the access date whenever a source is used in a report.

## Change signals to watch

- New or renamed IAM features, deny mechanisms or condition keys.
- Changes to default encryption or key-rotation eligibility.
- New audit event categories, retention limits or organization-level log features.
- New private-access mechanisms and endpoint policy capabilities.
- New public-exposure surfaces in managed services (snapshots, shares, dashboards, AI or analytics endpoints).

When a change signal appears, re-read the provider page and update the skill rather than repeating an older claim.

## Sources

- AWS, *Security best practices in IAM* — https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, *Security Pillar — Well-Architected Framework* — https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/welcome.html — accessed 2026-12-08.
- AWS, *Organizing Your AWS Environment Using Multiple Accounts*, 2025-04-30 — https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html — accessed 2026-12-08.
- AWS, *Rotate AWS KMS keys* — https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html — accessed 2026-12-08.
- AWS, *What is AWS PrivateLink?* — https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html — accessed 2026-12-08.
- AWS, *What Is AWS CloudTrail?* — https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html — accessed 2026-12-08.
- Microsoft, *Azure identity and access management design area*, updated 2026-12-01 — https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/design-area/identity-access — accessed 2026-12-08.
- Microsoft, *What is Azure role-based access control (Azure RBAC)?*, updated 2026-11-26 — https://learn.microsoft.com/en-us/azure/role-based-access-control/overview — accessed 2026-12-08.
- Google Cloud, *IAM overview* — https://cloud.google.com/iam/docs/overview — accessed 2026-12-08.
- Google Cloud, *VPC Service Controls overview* — https://cloud.google.com/vpc-service-controls/docs/overview — accessed 2026-12-08.
- Google Cloud, *Key rotation* — https://cloud.google.com/kms/docs/key-rotation — accessed 2026-12-08.
- NIST, *SP 800-207, Zero Trust Architecture*, 2020-08 — https://csrc.nist.gov/pubs/sp/800/207/final — accessed 2026-12-08.
- CIS, *CIS Benchmarks list* — https://www.cisecurity.org/cis-benchmarks — accessed 2026-12-08.
