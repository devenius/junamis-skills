# IAM least privilege

## Effective permission

A request is allowed only if it passes every applicable layer:

1. **SCP** (organization, principal-centric max) for member accounts.
2. **RCP** (organization, resource-centric max) where the resource is governed.
3. **Permissions boundary** (caps an identity).
4. **Identity-based policy** or **resource-based policy** (grants).
5. **Session policy** (narrows an assumed session).
6. No explicit **deny** anywhere.

Diagnose `AccessDenied` in that order, naming the principal and the exact action.

## Building a least-privilege policy

1. Start from the real activity: CloudTrail events or IAM Access Analyzer policy generation.
2. Grant the specific actions on the specific resource ARNs.
3. Add conditions: `aws:SourceAccount`, `aws:SourceArn`, `aws:PrincipalOrgID`, `aws:RequestedRegion`, MFA, TLS.
4. Validate with Access Analyzer policy checks.
5. Test in a non-production account.
6. Review last-accessed information and remove unused permissions.

AWS managed policies are a starting point only; they are broad by design because they serve all customers.

## Guardrails

- **SCPs** limit principals in member accounts; they grant nothing and do not apply to the management account.
- **RCPs** limit resource-based access across the organization.
- **Permissions boundaries** let you delegate role creation safely.
- **IAM Access Analyzer** finds public and cross-account access and unused access.

## Human vs workload identity

- Humans: federation (IAM Identity Center), temporary credentials, MFA, no root for daily work.
- Workloads: IAM roles (EC2 instance profile, ECS task role, Lambda execution role), no long-lived keys.
- Root: MFA, no access keys, break-glass only.

## Anti-patterns

- `"Action": "*", "Resource": "*"` to unblock a release.
- Trust policy `Principal: "*"` without conditions.
- Access keys in code, images, CI or user data.
- Sharing one role across unrelated workloads.
- Ignoring the boundary or SCP when a policy "looks correct".

## Evidence

Record the policy JSON, the principal, the resource, and the date checked. Name the role and action; "it can read the bucket" is not evidence.
