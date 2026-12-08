# IAM and tenancy

## When to load this reference

Load when you are reviewing effective permissions, role trust, account or project isolation, cross-account access, break-glass design or an access-review cadence. Load without the main skill only when the question is purely about cloud authorization structure; application roles and token scopes belong to `authentication-authorization`.

## Read the model, not a policy document

Every provider evaluates more than the one policy you were shown. Establish the full set before concluding anything.

| Provider | Inputs to the effective decision | Common surprise |
|---|---|---|
| AWS | Identity policy, resource policy, Organizations SCP and RCP, permissions boundary, session policy, explicit deny | A boundary or SCP removes a permission the identity policy appears to grant |
| Azure | Role assignments at management group, subscription, resource group or resource; deny assignments; group transitivity; conditions | Effective permissions are additive, and a broader assignment can make a narrower one irrelevant |
| Google Cloud | Allow policy at resource and every ancestor, deny policies, Principal Access Boundary, IAM Conditions, basic roles | Inheritance from a folder or organization grant is invisible on the resource itself |

Rules that hold across providers:

- An explicit deny wins over any grant.
- Group or inherited membership can add permissions the direct assignment does not show.
- Wildcards expand silently when the provider adds new actions or resources.
- A trust policy or workload-identity federation rule is part of the boundary, not separate from it.

## Principal inventory

Record every principal class; omit one and the review is incomplete.

| Class | Examples | Default posture |
|---|---|---|
| Workforce user | Employee, contractor, support staff | Federated, MFA, time-bound elevation |
| Workforce group | Team or job-function group | Role assignment target; review membership |
| Workload identity | Role, service account, managed identity, pod identity | Short-lived, one per workload and environment |
| CI/CD identity | OIDC-federated pipeline role | Separate plan and apply scopes; no static keys |
| Service-linked role | Provider-created role for a managed service | Read its documented purpose; do not assume it is harmless |
| Third party | Vendor, partner, marketplace SaaS | Explicit external principal, condition, expiry, audit |
| Break-glass | Recovery administrator | Offline or strongly gated, alerted, time-boxed, reviewed |
| Root or global admin | Account owner | Recovery only; never routine |

## Least-privilege ladder in practice

1. **Start from the task.** Write the operation the principal performs, on which resource, under which conditions.
2. **Use provider evidence.** Last-accessed data, activity logs or policy generation narrow a first draft; they describe past use, not future need.
3. **Prefer a documented predefined role** when it matches the job, then check for extra permissions that matter.
4. **Move to a custom policy** with explicit actions, resource ARNs or identifiers, and conditions.
5. **Add a boundary or guardrail** when delegating policy creation, so a delegate cannot escalate beyond the intended maximum.
6. **Remove standing access** that activity and job function do not justify; keep an approved exception with an owner and expiry.

## Isolation patterns

| Pattern | Boundary | Use when | Cost |
|---|---|---|---|
| Account per workload and environment | Provider-native hard boundary | Production, regulated data, strong blast-radius control | More accounts, centralized identity and billing |
| Account per environment only | Environment boundary | Small estate with few workloads | Workloads inside an account still share fate |
| Shared account with prefixes and tags | Naming convention only | Prototypes, never production | Weak isolation; a single policy mistake spans workloads |
| Separate organization or tenant | Strongest administrative separation | Acquisitions, regulated subsidiaries, untrusted operators | Duplicate governance and identity plumbing |
| Shared services account | Central network, logging, keys | Hub-and-spoke estates | The hub becomes a high-value target and a shared failure domain |

Isolation is structural: separate credentials, keys, log destinations and quotas. Tags and resource names are labels, not controls.

## Trust policy checklist

For every role assumption, workload federation or resource share:

- Which exact principal or external identity may assume, and from which account, tenant or issuer?
- Which audience, subject, source-account, network or MFA condition restricts it?
- Is the external identity provider's claim mapping verified, or could a similarly named subject satisfy it?
- Is the resulting session duration and scope bounded?
- Is assumption logged, and does an alert fire on a new principal or a new source region?
- Is there an owner and a review date?

A wildcard principal with no condition is a public grant even when the permission set is small.

## Access review

A review that nobody signs is theatre. Make it produce decisions:

- Trigger reviews on joiner, mover and leaver events, and after any incident.
- Use unused-permission reports to propose removals, not just to observe.
- Check the leaver path end to end: identity provider disable, group membership, role assignment, keys, tokens and sessions.
- Review break-glass use and confirm the access was removed afterward.
- Record accepted exceptions with an owner, compensating control and expiry.

## Anti-patterns

- Reviewing one policy file and calling the principal least-privileged.
- Granting administrator to avoid writing a narrow policy.
- Sharing one workload identity across services "to simplify rotation".
- Leaving a cross-account trust open because the external account is "ours".
- Using a tag condition that the principal can edit.
- Treating a provider-managed policy as automatically minimal.

## Sources

- AWS, *Security best practices in IAM*, living — https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, *Organizing Your AWS Environment Using Multiple Accounts*, 2025-04-30 — https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html — accessed 2026-12-08.
- Microsoft, *What is Azure role-based access control (Azure RBAC)?*, updated 2026-11-26 — https://learn.microsoft.com/en-us/azure/role-based-access-control/overview — accessed 2026-12-08.
- Microsoft, *Azure identity and access management design area*, updated 2026-12-01 — https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/design-area/identity-access — accessed 2026-12-08.
- Google Cloud, *IAM overview*, living — https://cloud.google.com/iam/docs/overview — accessed 2026-12-08.
- NIST, *SP 800-207, Zero Trust Architecture*, 2020-08 — https://csrc.nist.gov/pubs/sp/800/207/final — accessed 2026-12-08.
