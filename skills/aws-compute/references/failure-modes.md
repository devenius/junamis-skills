# Failure modes for AWS compute

| Symptom | Likely cause | Check | Safe fix |
|---|---|---|---|
| ALB target unhealthy | Wrong port/path, SG, app not ready | Health check config, security group, app logs | Fix the path/port/readiness; do not just raise the threshold |
| 502/503 from ALB | No healthy targets or app crash | Target health, task logs | Restore healthy targets before changing routing |
| Lambda timeout | Slow dependency, too little memory/CPU, VPC cold start | Duration metric, logs, dependency latency | Raise memory (also raises CPU), optimize, or move to long-running compute |
| Lambda throttling | Concurrency limit reached | `Throttles` metric, reserved concurrency | Reserve concurrency, request a quota increase, add a queue |
| ECS task keeps restarting | Bad image, missing secret, OOM | Stopped-task reason, exit code | Fix image/config; size memory correctly |
| `AccessDenied` in workload | Wrong role or policy | Which principal, which action | Correct the task/instance role; do not attach admin |
| Cannot reach dependency | Route/NAT/endpoint/SG/DNS | Route table, SG, endpoint, resolver | Add the narrowest path |
| ASG flapping | Bad metric, short cooldown | Scaling activity history | Better metric, longer cooldown, scale-in protection |
| Spot interruption | Capacity reclaim | Spot request status, capacity rebalancing | Diversify instance types, use capacity rebalancing |
| Cost spike | Idle capacity, NAT, cross-AZ, logs | Cost Explorer by service and tag | Trace the meter, right-size, clean up |

## Escalation

If the fix requires deleting state, replacing an instance store, or changing production capacity, stop and require explicit confirmation with a rollback plan. Report blocked work with the exact error, what was verified, and who can unblock it.
