# Resilience and incident response

## Failure domains

| Domain | Protects against | Does not protect against |
|---|---|---|
| Process/container | Crash of one task | Host or AZ |
| Instance | Host failure | AZ |
| Availability Zone (Multi-AZ) | One AZ or data-center failure | Region |
| Region (multi-region) | Region failure | Data corruption propagated to all copies |
| Account | Policy or blast-radius mistake | Region-wide event unless separate region |

Know whether each resource is zonal, regional or global. Multi-AZ is not multi-region.

## Design for failure

- Replicate across AZs and use the service's supported multi-AZ option.
- Avoid single instances, single NAT gateways and single AZ load balancers for production.
- Design idempotency and retries with backoff and jitter.
- Bulkheads, timeouts and circuit breakers to isolate dependencies.
- Graceful degradation over total failure where the business allows.
- Define RTO (time to recover) and RPO (data loss tolerated); verify with a real restore/failover, not a claim.
- Backups: test restore, keep copies in another account/region, protect with vault lock where required.

## Change safety

1. Name the change, the exact resources and the environment.
2. State the rollback target and whether the change is reversible (some are not).
3. State the data-loss boundary.
4. Set the observation window and stop condition.
5. Have the approver and the change window.
6. Verify after the change; roll back if the stop condition is hit.

## Incident path

1. **Declare** and assign the incident owner.
2. **Stabilize**: stop the bleeding (roll back, shift traffic, scale) before root cause.
3. **Communicate** status to stakeholders.
4. **Diagnose** with metrics, logs, traces, events and recent changes.
5. **Recover** and verify with the same evidence that defined the failure.
6. **Learn**: blameless review, action items with owners.

## Rollback

- Prefer reversible deploys (previous task definition, previous image digest, previous stack).
- For data changes, know that rollback may not restore data; take a snapshot first.
- Verify the rollback actually restored the old behavior; do not assume.

Report blocked recovery with the exact error and who can unblock it.
