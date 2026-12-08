# Budgets and forecast

A budget is a planning and notification instrument. A quota is a capacity limit. Neither is automatically a spending cap, and confusing the three produces guardrails that do not guard anything.

## When to load this reference

Load when designing or reviewing budgets, alerts, forecast thresholds, quotas, tag policies or anomaly detection; when a budget failed to stop spend; or when a commitment purchase, renewal or expiry needs a coverage and break-even review.

## Budget anatomy

| Field | Decision to make | Failure if vague |
|---|---|---|
| Scope | Billing account, subscription, project, folder, account, service, tag or label | Alert has no actionable owner |
| Period | Monthly, quarterly, annual or custom; aligned to the finance calendar | Partial periods compared as if complete |
| Amount basis | Historical run-rate, approved plan, forecast or fixed ceiling | Budget is arbitrary and ignored |
| Thresholds | Actual and forecast at chosen percentages or amounts | Alert arrives after the spend |
| Recipient | Team, budget owner, platform on-call, finance | Nobody responds |
| Owner | One named person or role accountable for the response | Escalation has no destination |
| Action | Notify, ticket, page, apply policy, stop resource, escalate | Alert is mistaken for enforcement |
| Review | Variance cadence, forecast refresh and exception approval | Budget goes stale after a step change |
| Cleanup | Expiry or teardown for preview, sandbox and temporary scopes | Orphaned budgets and environments accumulate |

Set the budget below the point of no return, not exactly at expected spend. Use forecast thresholds for fast-growing scopes and actual thresholds for steady ones. Do not alert only at 100%; by then the spend has happened.

## Forecast method

1. **Choose the window.** Use a complete period, or normalize a partial period by day and known events. A short atypical window is not steady state.
2. **Establish the run-rate.** Separate fixed baseline from variable usage. Include control planes, managed-service minimums, support, commitments and idle capacity.
3. **Add known events.** Launches, migrations, seasonal peaks, marketing campaigns, dual running, backfills and contract changes.
4. **Show sensitivity.** Give a low, expected and high case with the assumption behind each. Do not present one number as certain.
5. **Reconcile to the provider forecast.** Provider forecasts use their own history and may lag a known event. Explain a material difference rather than choosing the convenient one.
6. **Refresh on a cadence.** A forecast is evidence about a moment, not a guarantee.

```text
forecast = fixed baseline + variable run-rate x growth + known one-time events +/- adjustment
```

State the currency, period, scope and whether credits and commitments are included.

## Enforcement and guardrails

| Provider mechanism | Behavior to verify | Boundary |
|---|---|---|
| AWS Budgets | Tracks cost, usage, reservation utilization and coverage, and savings-plan utilization and coverage; supports actual and forecast notifications and configured actions | A budget by itself does not block spend; the action, scope and test determine enforcement |
| AWS Organizations SCP | Denies or constrains API actions across accounts | Preventive control, not a cost forecast; can block legitimate work |
| Azure budgets | Tracks actual or forecast cost at a scope and notifies; action groups can trigger workflows | Budget alerts do not stop resources or consumption; verify at the subscription or billing scope |
| Azure Policy | Denies or audits resource configuration, SKUs, regions or tags | Preventive control; does not cap the bill |
| Google Cloud alerts-only budget | Tracks actual or forecast spend and sends email or Pub/Sub notifications | Does not cap usage or spending |
| Google Cloud spend-cap budget | Caps supported services on a project, subject to eligibility | Not universal across services or scopes; verify eligibility |
| Google Cloud organization policy | Constrains resource configuration and locations | Preventive control; allowed resources can still be costly |
| Service quota | Caps a resource dimension or count in a region or project | Capacity control, not a budget; increasing it can increase spend |

Read the current provider documentation for the exact scope, latency, supported services and action behavior. Test any enforcing mechanism in a non-production scope and provide an exception path.

## Quota review

- Identify the quota name, service, region or project, current usage and limit.
- Classify it as adjustable or fixed, and record the request path and lead time.
- Check whether the quota blocks scaling, failover or a launch; a quota increase is a capacity action, not a cost approval.
- Check for per-project, per-region and per-account limits that interact. A limit in one dimension can hide headroom in another.
- Do not lower a quota as a cost control without the capacity owner's approval; it can block recovery during an incident.
- Record the review date; quotas and default values change.

## Commitments and coverage

| Instrument | Commitment shape | Scope to verify | Main risk |
|---|---|---|---|
| AWS Savings Plan | Spend per hour on eligible compute for a one- or three-year term | Instance family, region, Fargate, Lambda or SageMaker eligibility | Term outlives the workload or coverage exceeds stable usage |
| AWS Reserved Instance | Specific instance attributes or a regional scope | Family, size, OS, tenancy, region, term | Inflexible if the workload changes |
| Azure Reservation | Specific resource or scope for a one- or three-year term | Subscription, resource group, region, product | Exchange and cancellation rules; scope mismatch |
| Azure savings plan | Hourly spend commitment on eligible compute | Eligible services and scope | Utilization falls when usage changes |
| Google Cloud CUD | Resource-based or spend-based commitment for a one- or three-year term | Region, service, resource family or spend model | Coverage and credit application differ by model |

Evaluation gates:

1. **Stability.** Usage is stable across a full period and is not a temporary spike, migration or test.
2. **Waste first.** Idle and over-provisioned capacity are addressed before committing; do not lock in waste.
3. **Coverage and utilization.** Existing instruments are measured. Coverage is committed usage divided by eligible usage; utilization is used commitment divided by purchased commitment.
4. **Break-even.** Model the term, the unused-commitment cost and the forecast range. Include the possibility of shrinking or migrating.
5. **Exit.** Record exchange, cancellation, transfer and expiry rules and any fee.
6. **Owner.** The purchase is a commercial decision with a finance owner; engineering supplies the usage evidence.

Do not quote a discount rate, break-even month or saving percentage that was not computed from this account's contract and usage.

## Alert runbook

| Threshold | Recipient | Expected action | Escalation |
|---|---|---|---|
| 50% actual | Team budget owner | Confirm run-rate and known events | None |
| 80% forecast | Team and platform owner | Review drivers and optional reductions | Platform lead if unexplained |
| 100% actual | Budget owner and finance | Decide accept, reduce or re-baseline | Finance owner |
| Anomaly | Owning team and on-call | Identify meter, resource and change | Incident process if caused by failure |
| Quota near limit | Capacity owner | Request increase or reduce demand | Reliability owner if it threatens SLO |

Every row needs a named owner and a documented response. A notification that nobody owns is not a guardrail.

## Design checklist

- [ ] Scope matches an accountable owner and a real billing boundary.
- [ ] Period, currency, amount basis and treatment of credits are stated.
- [ ] Actual and forecast thresholds exist and are below the point of no return.
- [ ] Recipients and escalation are named and tested.
- [ ] Notification versus enforcement is verified, not assumed.
- [ ] Quotas are reviewed separately from budgets, with capacity owner approval.
- [ ] Tag or label activation is confirmed for any tag-scoped budget.
- [ ] Commitment coverage, utilization, break-even and exit are documented.
- [ ] A review cadence and re-baseline trigger exist.
- [ ] Any change is left to the billing or platform owner; nothing was changed here.

## Sources

Opened 2026-12-08.

- AWS, *Managing your costs with AWS Budgets*: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html
- AWS, *What are Savings Plans?*: https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html
- AWS, *What is Service Quotas?*: https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html
- Microsoft, *Tutorial: Create and manage budgets*: https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets
- Microsoft, *What are Azure Reservations?*: https://learn.microsoft.com/en-us/azure/cost-management-billing/reservations/save-compute-costs-reservations
- Microsoft, *Quotas overview*: https://learn.microsoft.com/en-us/azure/quotas/quotas-overview
- Google Cloud, *Budgets and budget alerts*: https://cloud.google.com/billing/docs/how-to/budgets
- Google Cloud, *Committed use discounts*: https://cloud.google.com/docs/cuds
- Google Cloud, *Cloud Quotas overview*: https://cloud.google.com/docs/quotas/overview
- FinOps Foundation, *FinOps Framework*: https://www.finops.org/framework/

Budget behavior, quota defaults and commitment terms change. Verify the current provider page for the account type, scope and region in use.
