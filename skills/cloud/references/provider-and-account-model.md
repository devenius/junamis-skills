# Provider and account model

The account hierarchy is the control plane for isolation, billing, quota and guardrails. Getting it wrong is more expensive to fix than any individual service choice.

## When to load this reference

Load when you must identify or design the account, subscription, project or organization boundary; compare provider structures; place a workload in a region or zone; or decide where a guardrail belongs.

## Hierarchy comparison

| Layer | AWS | Azure | Google Cloud |
|---|---|---|---|
| Top governance boundary | Organization with a management account and root | Microsoft Entra tenant with a root management group | Organization resource tied to a Workspace or Cloud Identity domain |
| Grouping | Organizational units (OUs), nested | Management groups, nested | Folders, nested |
| Workload container | Account | Subscription | Project |
| Resource grouping | Tags and resource-level boundaries | Resource group | Labels and service-level boundaries |
| Policy attachment | SCPs, RCPs, declarative policies on root, OU or account | Azure Policy and RBAC on management group, subscription or resource group | IAM allow/deny policies and organization policies on organization, folder or project |
| Inheritance | Down the OU tree | Down the management-group tree | Down the folder tree |

Key consequences:

- An AWS SCP limits maximum permissions for principals in member accounts but does not apply to the management account. Do not place workloads in the management account.
- All subscriptions under one Azure management group must trust the same Entra tenant. Moving a subscription can break a role assignment whose custom role is defined in the old branch.
- A Google Cloud project belongs to its parent, not to the employee who created it. Moving a project between folders changes inherited policy and principal sets.
- Billing consolidation does not imply isolation. A shared payer or billing account still needs cost allocation tags, labels or separate accounts.

## Account design checklist

| Question | Good default | Risk if skipped |
|---|---|---|
| What is the blast-radius unit? | One account, subscription or project per environment and workload family | A mistake in test can reach production or shared data |
| Where do shared services live? | A dedicated network, security, logging and identity account or project | Every workload team rebuilds or shares privileged access |
| Who can change guardrails? | A small platform or security group, delegated explicitly | Workload teams can disable their own controls |
| How is production separated? | Separate account or subscription, separate approval and separate quota | Production quota is consumed by test bursts |
| How is billing attributed? | Enforced tags or labels plus account boundaries | Shared cost has no owner and no actionable budget |
| How is break-glass reached? | Time-boxed, audited, separate from daily identity | Emergency access becomes permanent access |

## Region and zone model

| Concept | AWS | Azure | Google Cloud |
|---|---|---|---|
| Geographic unit | Region | Region | Region |
| Failure domain inside a region | Availability Zone, one or more discrete data centers | Availability zone, a logical grouping of one or more data centers | Zone |
| Zone identity | AZ names may map differently per account; confirm the mapping for the account | Logical zone numbers map to physical zones per subscription | Zone name includes its region; confirm availability for the project and region |
| Service scope | Zonal, regional or global; verify per service | Zonal, zone-redundant, regional or global; verify per service and tier | Zonal, regional or global; verify per service |
| Multi-region | Separate regions, explicit replication and routing | Multiple regions, explicit replication and routing | Separate regions, explicit replication and routing |

Rules:

- Availability-zone support depends on region, service and tier. Verify it; never assume three zones.
- A zone-redundant managed service may use a different number of zones than the region provides. Read the service reliability guide.
- A multi-zone design survives a zone failure, not a region failure. Multi-region adds data replication, traffic routing, consistency and cost decisions.
- Data residency, latency to users, service availability, quota and disaster-recovery distance all constrain region choice.

## Provider comparison for structure

| Dimension | What to compare | Why it matters |
|---|---|---|
| Governance depth | Number of hierarchy levels, policy inheritance, deny semantics | Determines how precisely a guardrail can target one workload |
| Delegated administration | Whether a member account can administer an org-level service | Avoids concentrating all power in the payer account |
| Identity integration | Workforce federation, workload identity, cross-account roles | Sets the credential lifetime and the audit trail |
| Network model | Account-scoped VPC versus shared VPC or VNet peering/hub | Drives CIDR planning and shared-service design |
| Quota model | Account, region, project or resource level | Determines where headroom must be requested |
| Support and compliance | Plan, region coverage, certifications, data-processing terms | Can eliminate a provider before any technical comparison |

## Discovery output

Record: provider, account or project IDs, organization path, payer or billing account, region and zone list, guardrail attachments, quota owner, network ownership, identity provider and the credential used for inspection. Mark anything read from a name or a colleague's statement as an assumption.

## Failure points

- A workload in the management account or root management group bypasses guardrails.
- Cross-account access is implemented with long-lived keys instead of a role or federation.
- A subscription or project is moved without checking inherited policy, role definitions and zone mapping.
- Quota is assumed to be global when it is regional, or vice versa.
- Region choice is made for latency only, ignoring residency, service availability and DR distance.

## Sources

- AWS, Organizations terminology and concepts: https://docs.aws.amazon.com/organizations/latest/userguide/orgs_getting-started_concepts.html — accessed 2026-12-08.
- AWS, Global infrastructure: https://docs.aws.amazon.com/whitepapers/latest/aws-overview/global-infrastructure.html — accessed 2026-12-08.
- Microsoft, Management groups overview: https://learn.microsoft.com/en-us/azure/governance/management-groups/overview — accessed 2026-12-08.
- Microsoft, Azure Availability Zones overview: https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Google Cloud, Resource hierarchy: https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.
