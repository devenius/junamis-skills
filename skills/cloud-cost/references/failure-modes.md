# Failure modes

Provider cost failures usually look like a number that moved for the wrong reason: an alert that did not enforce, a quota that blocked scaling, a lifecycle rule that raised the bill, or a commitment that outlived its workload.

## When to load this reference

Load when a cost anomaly, forecast miss, budget failure, quota block, egress surprise, storage-tier surprise or commitment problem needs triage, or when defining what must be verified before recommending a provider cost change.

## Triage table

| Symptom | Likely cause | First action | Do not |
|---|---|---|---|
| Bill up sharply | Traffic growth, runaway autoscaling, egress path, storage growth, new region, price or contract change | Compare meter quantity and unit rate for the top movers | Delete resources before the driver is known |
| Bill down unexpectedly | Credit, discount, data lag, expired commitment, broken workload or missing export rows | Confirm the workload still serves users and the export is complete | Call it a saving |
| Budget crossed, spend continued | Budget was alerts-only, action not configured, wrong scope or wrong recipient | Verify enforcement behavior and scope; fix the action or add a preventive policy | Assume the budget stopped spend |
| Quota reached during scaling | Capacity limit, not a cost limit | Identify the quota, current usage and request path; involve the capacity owner | Raise or lower it as a cost decision |
| Cost rose after tiering | Transition requests, minimum duration, retrieval or small-object overhead | Recompute with transition and retrieval cost; sample access pattern | Tier more data to compensate |
| Cost rose after CDN or network change | Origin fetch, cross-zone routing, NAT processing, endpoint hours | Model the full path and compare over the same volume | Optimize compute only |
| Commitment underutilized | Usage shrank, moved region or changed family | Measure coverage and utilization; model exchange or expiry options | Buy more to "use it up" |
| Forecast missed | Known launch omitted, short window, seasonality or price change | Re-baseline with events and show a range | Present the old forecast as accurate |
| Tag-scoped budget empty | Tag not activated for cost allocation | Verify activation and coverage; use hierarchy as fallback | Assume the tag is billed because it exists |
| Cost differs between tools | Blended versus unblended, amortized versus actual, currency, tax or credits | Normalize basis, period and currency; reconcile to invoice | Pick the lower number |
| Invoice line unexplained | Marketplace, support, tax, refund or private pricing | Identify the line and its owner | Allocate it arbitrarily to a service |

## Playbooks

### Budget did not enforce

- Confirm the budget scope and whether the threshold was actual or forecast.
- Confirm whether an action was configured, what it does, and whether it was tested.
- Check that the recipient exists and that the notification path works.
- Verify whether the provider's budget can enforce at all at that scope; many notify only.
- If a hard stop is required, propose a preventive policy or quota with an exception path and test it outside production.
- Record the residual risk while the guardrail is being fixed.

### Cost anomaly

- Identify the billing scope, period and generation time first.
- Rank meters by absolute delta, then split quantity and rate.
- Join the top meter to resources, accounts, projects and recent changes.
- Check for a deployment, autoscaling event, retention change, network path change, data migration or commitment purchase.
- Check for a price, credit or contract change before proposing engineering work.
- Confirm whether the anomaly is still active; a one-day spike has a different response from a sustained step.
- Report the driver, confidence and the evidence still missing.

### Quota blocked delivery

- Identify the exact quota, service, region or project and the current usage.
- Determine whether the limit is adjustable, the request path and the lead time.
- Check whether the demand is legitimate or caused by a leak, retry storm or misconfiguration.
- Escalate to the capacity or reliability owner; a quota increase is not a cost approval.
- Do not lower a quota to control cost without confirming failover and recovery headroom.

### Lifecycle surprise

- Compare the old and new class or tier for storage rate, retrieval, request and minimum duration.
- Check whether the rule applied to existing objects and when billing changed.
- Check object size distribution; many small objects can make transition and request cost dominate.
- Check versioning, noncurrent versions, delete markers and incomplete multipart uploads.
- Revert the rule if retrieval or transition cost exceeds the storage saving.
- Confirm retention and restore evidence before any expiration.

### Commitment problem

- Measure current coverage and utilization before any new purchase.
- Check whether the workload is shrinking, migrating, changing family or moving region.
- Model the remaining term, unused commitment and exit rules.
- Check whether a smaller or differently scoped instrument fits better.
- Treat exchange, cancellation and renewal as commercial actions with a finance owner.
- Do not present an estimated discount as realized until the bill reflects it.

### Evidence is unavailable

- State which export, role, contract term or billing scope is missing.
- Report what can be concluded from the available view and label it as partial.
- Do not fabricate a price, meter, quota or attribution.
- Name the access or owner decision that would unblock the analysis.

## Prevention rules

- Reconcile the cost tool to the invoice every period; do not wait for an incident.
- Alert on forecast as well as actual, and route to a named owner.
- Activate cost-allocation tags before relying on tag-scoped budgets.
- Review quotas separately from budgets and before capacity changes.
- Test lifecycle rules on a sample or non-production bucket first.
- Review commitment coverage and expiry on a calendar, not only at renewal.
- Keep a change log of price, contract, retention and network-path changes next to the cost record.
- Re-baseline budgets after a known step change so alerts stay credible.

## Sources

Opened 2026-12-08.

- AWS, *Managing your costs with AWS Budgets*: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html
- AWS, *Understanding data transfer charges*: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html
- AWS, *Managing the lifecycle of objects*: https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html
- AWS, *What are Savings Plans?*: https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html
- Microsoft, *Tutorial: Create and manage budgets*: https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets
- Google Cloud, *Budgets and budget alerts*: https://cloud.google.com/billing/docs/how-to/budgets
- Google Cloud, *Network pricing*: https://cloud.google.com/vpc/network-pricing
- FinOps Foundation, *FinOps Framework*: https://www.finops.org/framework/

Behavior and rates change by provider, scope and date. These pages were opened for this revision; no query, change or savings calculation was executed.
