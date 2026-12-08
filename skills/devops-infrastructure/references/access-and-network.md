# Access and network

Infrastructure change fails safely only when the pipeline identity is narrow, the apply role is scoped to the target account, and network exposure is reviewed as a security property rather than a connectivity afterthought.

## When to load this reference

Load when reviewing pipeline OIDC or workload identity, plan-versus-apply roles, least-privilege policy, break-glass access, security groups, subnets, routes, private endpoints, public exposure or policy guardrails for an infrastructure change.

## Identity model

| Identity | Purpose | Default scope | Must not have |
|---|---|---|---|
| Plan role | Read configuration and current remote state; produce a plan or preview | Read-only on the target account and the state backend | Create, update, delete, IAM write, secret read beyond need |
| Apply role | Execute a reviewed plan in one environment | Write only the resource types and ARNs the stack manages | Cross-account or cross-environment write, `*` actions, policy attachment |
| Human operator | Review, approve, break-glass | Time-boxed, MFA, named session | Standing production admin, shared credentials |
| Break-glass | Emergency recovery | Narrow, alerted, time-boxed, reviewed after use | Routine use or an unmonitored permanent role |
| Workload identity | Runtime access by the deployed service | Its own resources and data | Infrastructure provisioning rights |

Separate plan and apply even when the same pipeline runs both. A plan role that can write can hide a destructive change behind a "review" step.

## OIDC and federation

Use short-lived credentials from a workload identity or OIDC federation instead of long-lived access keys in CI, variables, images or state.

Checklist:

- The identity provider trust is limited to the expected issuer.
- The audience is the intended service, not a wildcard.
- The subject is pinned to the repository, branch, tag, environment or workflow that may assume the role; a wildcard subject lets another branch or fork assume it.
- The role's session duration is bounded and appropriate for the job.
- The role can be assumed only from the intended account or tenant, with an external ID or equivalent condition where the provider supports it.
- The trust policy and permission policy are reviewed together; a narrow permission policy with a broad trust policy is still broad.
- Static keys are removed after federation works, and any exposed key is rotated.
- The provider's identity-federation documentation is checked for current claim names and matching rules; Azure, AWS and Google Cloud differ, and some subject/issuer/audience matching is case-sensitive.

AWS documents OIDC identity providers and temporary credentials; Microsoft documents workload identity federation for app registrations and managed identities; Google Cloud documents workload identity pools, attribute mappings and attribute conditions. Use the detected provider's model.

## Least privilege

| Question | Poor answer | Reviewable answer |
|---|---|---|
| Which actions? | `*` or a broad managed policy | Named actions required by the resources in the stack |
| Which resources? | `*` | Specific ARNs, prefixes or resource types, with a documented exception |
| Under what conditions? | None | Account, region, tag, VPC endpoint, MFA, source identity or time condition where supported |
| Who can escalate? | Apply role can attach policies | Permissions boundary or separate privileged role; no self-escalation |
| How is it verified? | "It worked" | Policy analysis, access logs, least-privilege tooling and a test plan |

Provider guidance to apply:

- Prefer temporary credentials and federation over long-lived keys.
- Start from a managed policy only as a starting point, then reduce to customer-managed or narrowly scoped policy.
- Use policy analysis and unused-access findings to remove permissions.
- Use permissions boundaries when delegating permission management.
- Review public and cross-account access explicitly.
- Require MFA for human access and protect root or super-admin credentials.

A plan role's read access is still sensitive: it can read state, resource attributes and possibly secrets. Scope state access separately from resource read access where the provider allows it.

## Network exposure

Review the effective network path, not only the resource block.

| Check | Finding | Default response |
|---|---|---|
| Ingress `0.0.0.0/0` or `::/0` on SSH, RDP, database or admin ports | Internet-reachable administration or data plane | Block; require a bastion, private endpoint, VPN or identity-aware proxy. |
| Ingress `0.0.0.0/0` on 443 to a public service | Intentional public entry point | Require a load balancer or CDN, TLS, WAF or equivalent, logging and an owner. |
| Database or cache in a public subnet with a public address | Direct internet path to data | Move private, use a private endpoint, and remove the public address. |
| Object bucket or blob public | Data disclosure | Block public access at account and resource level; review policy and ACLs. |
| Egress `0.0.0.0/0` from a private subnet | Unrestricted outbound path | Route through NAT or a firewall, restrict destinations, and log where required. |
| Route table sends private traffic to an internet gateway | Bypasses the intended private path | Correct the route; verify with a reachability review. |
| Security group allows a whole CIDR for one peer | Over-broad trust | Narrow to the peer's specific CIDR or security-group reference. |
| Network ACL allows all | Coarse control may be intentional | Confirm it is not the only control; security groups and host firewalls still apply. |
| Peering or transit connection to an unknown network | Expanded blast radius | Require an owner, route review and explicit approval. |
| IPv6 enabled without matching rules | Unreviewed exposure path | Review `::/0` and IPv6 ingress/egress alongside IPv4. |

Design intent:

- Allocate CIDRs centrally and document overlap with other networks, on-premises and partners.
- Separate public and private subnets; place data and management planes private.
- Prefer private endpoints for managed services over public service endpoints.
- Use security-group references or specific prefixes rather than broad CIDRs.
- Default toward deny, but verify the provider's actual defaults; do not assume every control is deny-by-default.
- Log flow or reachability evidence where the provider supports it, and name who reviews it.

## Policy guardrails

| Guardrail | Plan-time check | Enforcement point |
|---|---|---|
| Encryption at rest | Resource encryption property and key ownership | Policy-as-code, organization policy, provider default |
| Public access block | Bucket, database, load balancer and IP exposure | Account-level block plus resource policy |
| Deletion protection | Stateful resources and production data | Resource property, policy and approval |
| Backup and retention | Backup plan, snapshot retention, cross-region copy | Policy, backup service, review |
| Tagging and ownership | Required tags or labels and valid values | Policy-as-code and cost/allocation process |
| Quotas and limits | Requested capacity against quota | Provider quota, policy, approval |
| Required approvals | Environment, account and change class | Pipeline gate and CODEOWNERS-style review |
| Network baseline | Public admin ports, open egress, transit peers | Policy-as-code and security review |

Policy-as-code evaluates structured input such as a plan JSON; it does not prove the provider will accept the change. Cloud organization policies, service control policies and Azure Policy enforce at a different layer and may not see the plan. Name the layer and test the policy with a known-good and known-bad input.

## Secret and state boundary

- Do not put credentials in variables, module defaults, user data, tags or plan output.
- State, saved plans and provider logs can contain sensitive values. Restrict access and redact before sharing.
- If a secret is exposed, stop, rotate it, preserve non-secret evidence and record the incident. Do not print the value.
- Secret material and rotation design belong to `security-secrets`; this reference only checks that the infrastructure path does not leak it.

## Review output

Record:

- identity type, trust conditions, plan and apply role scope, and static-key status;
- network ranges and paths added, removed or widened, with the intended audience;
- public exposure findings and the control that justifies any intentional public entry point;
- policy checks run, their input, result and the layer that enforces them;
- every exception, its owner and expiry;
- what could not be verified without credentials or a provider query.

## Sources

- AWS, IAM security best practices: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, OIDC identity providers in IAM: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_create_oidc.html — accessed 2026-12-08.
- Microsoft, Workload Identity Federation: https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation — accessed 2026-12-08.
- Google Cloud, Workload Identity Federation: https://cloud.google.com/iam/docs/workload-identity-federation — accessed 2026-12-08.
- Open Policy Agent documentation: https://www.openpolicyagent.org/docs/ — accessed 2026-12-08.
- NIST, SP 800-218, SSDF Version 1.1: https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
