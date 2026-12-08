# Cost and quotas

## Quotas

- Each AWS service has default quotas per account and region unless documented otherwise.
- Some are adjustable through Service Quotas; increases are reviewed and can take days. Design headroom and request early.
- The account's actual quota can be lower than the default for new or lightly used accounts.
- Check with `list-service-quotas` / `list-aws-default-service-quotas` or the Service Quotas console.
- Quotas are availability limits: a design that cannot scale past one is a capacity finding.

## Cost drivers to trace first

| Driver | Where it hides |
|---|---|
| Data egress / internet transfer | CloudFront, NAT, cross-region |
| NAT gateway | Private-subnet egress without endpoints |
| Cross-AZ transfer | Load balancers, replicas, chatty services |
| Idle or oversized compute | Underused instances/tasks |
| Storage growth | Snapshots, old object versions, logs |
| Provisioned capacity | DynamoDB, database IOPS |
| Unused commitments | Savings Plans/Reservations below coverage |

## Tooling

- **Cost Explorer**: analysis and forecasting by service, tag, account.
- **Cost allocation tags / cost categories**: map spend to teams and apps.
- **Budgets**: thresholds and alerts (and optional actions).
- **Cost Anomaly Detection**: automated anomaly alerts.
- **Cost Optimization Hub**: rightsizing and unused-resource recommendations.
- **Savings Plans / Reservations**: discount for commitment, after right-sizing.
- **CUR / data exports**: detailed billing data for your own warehouse.

## Method

1. Identify the meter and the resource that drives it.
2. Decide whether it is waste, growth or a design choice.
3. Fix waste first (idle, oversized, orphaned, over-retained).
4. Then design (endpoints instead of NAT, lifecycle, right region).
5. Commit only after right-sizing.

Do not quote prices. Use the console or the Price List API for current rates.
