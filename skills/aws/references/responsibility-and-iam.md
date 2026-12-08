# Shared responsibility and IAM boundaries

## The split

AWS describes security and compliance as shared: it is responsible for "security of the cloud" (hardware, software, networking and facilities that run its services), and the customer is responsible for "security in the cloud". The customer's share is determined by the services chosen.

| Layer | IaaS (EC2) | PaaS (managed database or app platform) | SaaS |
|---|---|---|---|
| Facilities, hosts, core network | AWS | AWS | AWS |
| Hypervisor and platform runtime | AWS | AWS | AWS |
| Guest OS and patching | Customer | AWS (verify the boundary) | AWS |
| Application and configuration | Customer | Customer | Shared; configuration and access stay customer |
| Data classification, encryption choices, retention | Customer | Customer | Customer |
| Identities, accounts and access policy | Customer | Customer | Customer |
| Network exposure and app-level controls | Customer | Shared; customer configures service controls | AWS baseline; customer configures access |

AWS also distinguishes **inherited** controls (fully AWS), **shared** controls (AWS sets requirements, customer implements its own), and **customer-specific** controls. A managed database may patch the engine while leaving parameter groups, public access, encryption keys, backup retention and IAM to you.

## IAM boundaries to establish

- **Principal type**: human (federated), workload (role), or break-glass. Keep them separate.
- **Credential lifetime**: prefer temporary credentials from roles or federation; long-lived access keys are a finding to schedule for removal.
- **Policy layer**: identity-based policy, resource-based policy, permissions boundary, SCP, RCP, session policy. Know which layer grants or restricts.
- **Account boundary**: which account owns the resource, and whether access is cross-account.
- **Least privilege**: start from AWS managed policies only to explore, then narrow with customer managed policies generated from real activity.

## Guardrails

- SCPs limit the maximum permissions for principals in member accounts; they do not grant permissions. They do not apply to the management account.
- RCPs limit resource-based access across the organization.
- Permissions boundaries cap what an identity-based policy can grant, for delegated administration.
- IAM Access Analyzer finds public and cross-account access and can generate or validate policies.

## Evidence

Record the policy document, the principal it applies to, the resource, and the date checked. "The role can read it" is not evidence unless you name the role, the policy and the action.

## Sources

See `sources.md`.
