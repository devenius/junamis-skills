# Failure modes

Cost incidents are usually attribution, deletion, traffic-path or commitment failures. The cheapest immediate action can be the most expensive long-term decision.

## When to load this reference

Load when a cost anomaly, proposed deletion, reliability tradeoff, commitment decision, budget failure or reporting discrepancy needs triage, or when defining what the owner must verify before a reduction.

## Triage table

| Symptom | Likely cause | First action | Do not |
|---|---|---|---|
| Bill up sharply | Traffic growth, runaway autoscaler, egress path, retention change, price or discount change | Compare usage and price views; identify account, service and resource | Delete resources before the driver is known |
| Bill down unexpectedly | Discount, credit, data lag, traffic loss or a broken workload | Confirm the service is still serving users and the data is complete | Call it a saving |
| Proposed saving not visible | One-time cost, egress shift, shared allocation, observation window too short | Reconcile the meter and the period; check for offsetting cost | Report the saving as realized |
| "Idle" resource has no owner | Orphaned or shared dependency | Find usage, attachments, backups and dependents | Delete it |
| Commitment looks attractive | Short-term spike treated as steady state | Check term, break-even, growth and exit | Buy before waste and rightsizing are addressed |
| Budget threshold crossed with no action | Alert has no owner, wrong recipient or no enforcement | Fix routing and define the action; verify whether the limit is a notification | Assume the budget stopped spend |
| Large untagged share | Missing or inactive tags, shared account | Improve attribution and state confidence | Fabricate per-service savings |
| Cost moved without usage change | Price, credit, amortization or currency | Check the price sheet and billing adjustments | Propose an engineering fix |
| Egress higher after a change | Cross-zone, NAT, CDN fill, private endpoint or region path | Model the full traffic path and compare | Optimize compute only |
| Observability bill dominates | High cardinality, debug logs, long retention | Identify the signal and retention requirement | Delete all logs or traces |

## Playbooks

### Reliability tradeoff

- Name the control being removed: redundancy, backup, retention, audit, encryption, observability or failover headroom.
- State the SLO, RPO/RTO, compliance and incident-evidence requirement it protects.
- If the cheaper design violates the floor, reject it and record the rejected saving and its residual cost.
- Offer a compliant alternative: tiering, sampling with preserved signals, a cheaper equivalent control, or accepting the spend with a decision record.
- Do not let a budget target override a security or reliability requirement without the accountable owner's explicit decision.

### Dangerous deletion

- Require an owner, a dependency map, last-use evidence and a restore test.
- Check whether the resource is the only copy of data, a backup target, a replication source or a shared dependency.
- Check retention, legal hold, audit and cross-account use.
- Prefer stop, detach or archive before delete when the state is uncertain.
- Require explicit approval for production, data-bearing or shared deletion, and preserve a recovery path.

### Egress surprise

- Map source, destination, zone, region and network path.
- Include internet egress, cross-zone, cross-region, NAT processing, load balancer, private endpoint and CDN cache fill.
- Compare the new path with the old over the same traffic volume.
- Check whether the change moved traffic rather than reducing it.
- Revert if the new path is worse or breaks residency, latency or availability.

### Commitment trap

- Confirm usage is stable across a full period and not a temporary spike.
- Model break-even over the term, including unused commitment and the forecast range.
- Check whether the workload is about to migrate, shrink or change architecture.
- Check coverage and expiry of existing commitments to avoid overlap.
- Treat the purchase as a commercial decision with a finance owner; the engineering review supplies the usage evidence.

### Reporting error

- Reconcile the cost tool to the invoice or export.
- Check period completeness, currency, amortization, credits, discounts and tax.
- Verify the denominator and numerator cover the same scope.
- Separate one-time and run-rate cost.
- Label estimates and forecasts; do not present them as final.
- Re-state the baseline when the scope or pricing basis changes.

### Budget or guardrail failure

- Confirm whether the control was a notification, a policy or an enforced cap.
- Check the scope, threshold, recipient, delay and evaluation cadence.
- Test the action in a non-production scope where possible.
- Add an owner, an escalation path and a hard stop only if the risk justifies the operational cost.
- Do not tighten a quota during an incident without understanding the capacity effect.

## Evidence checklist

- Period, currency, pricing basis and data status.
- Baseline total, top drivers and unit metric.
- Attribution coverage and the untagged or shared bucket.
- The exact resource, owner and dependency for any deletion.
- The full traffic path for any network change.
- The reliability, security and retention floor and whether it is affected.
- Expected delta range, one-time cost and assumptions.
- Reversibility, observation window and stop condition.
- What was measured versus modeled.
- What remains unverified and who must decide.

## Sources

- AWS, Cost Optimization Pillar: https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/ — accessed 2026-12-08.
- AWS, Understanding data transfer charges: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html — accessed 2026-12-08.
- AWS, Savings Plans: https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html — accessed 2026-12-08.
- Microsoft, Create and manage budgets: https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets — accessed 2026-12-08.
- Google Cloud, Budgets and budget alerts: https://cloud.google.com/billing/docs/how-to/budgets — accessed 2026-12-08.
- FinOps Foundation, FinOps Framework: https://www.finops.org/framework/ — accessed 2026-12-08.
