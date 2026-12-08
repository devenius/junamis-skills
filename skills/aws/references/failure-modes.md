# Failure modes for AWS work

## Account and region

- **Wrong account.** Resources in a non-production or unexpected account. Confirm account ID and role before any read; never infer from a name.
- **Wrong region.** Service exists in one region but not another. Check the region in the CLI profile and the resource ARN.
- **Zone assumption.** A design says multi-AZ but the service or tier is single-AZ or zonal. Verify per region and service.

## Identity and access

- **`AccessDenied`.** Read the error's principal and action, then check identity-based policy, resource policy, SCP, RCP, boundary and session policy in that order.
- **Eventually consistent IAM.** A new role or policy may not be visible immediately. Do not loop destructive retries; verify propagation.
- **Root or long-lived keys in use.** Treat as a finding; move to federation and roles.
- **Confused deputy.** Cross-account role trust is too broad; add `aws:SourceAccount`/`aws:SourceArn` conditions.

## Network

- **Security group vs NACL confusion.** Security groups are stateful and allow-only; NACLs are stateless and support deny. A blocked return path is often a NACL, not a security group.
- **Missing route or endpoint.** Traffic has no route, no NAT, or no interface endpoint. Check route tables on both ends.
- **Public exposure.** `0.0.0.0/0` on administrative ports, public buckets, public database endpoints.

## Quotas and cost

- **Quota exhaustion.** Deployment or scaling fails at a regional or account limit. Check usage and adjustable quotas; increases are not instant.
- **Cost surprise.** Egress, NAT gateways, cross-zone traffic, idle minimums or snapshots dominate the bill. Trace the driver; do not quote prices.

## Data and change safety

- **No backup before change.** Confirm a recent restore point and a tested restore path before touching stateful resources.
- **Irreversible change.** Some changes replace or delete data. Require explicit confirmation and a rollback plan.
- **Unverified claim.** Withdraw any statement that a query, plan or apply ran when no output was observed.

## Reporting blocked work

State: what was attempted, the exact error or missing access, what was verified, what remains unknown, and who can unblock it. Do not substitute a plausible number for a missing one.
