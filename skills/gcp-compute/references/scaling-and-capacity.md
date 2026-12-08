# Scaling and capacity

## Set four numbers per workload

1. **Floor:** minimum instances or nodes. Zero saves money but adds cold start; above zero is a fixed cost.
2. **Ceiling:** maximum instances or nodes. Protects the budget and downstream dependencies.
3. **Target:** concurrency (Cloud Run) or CPU/memory utilization (GKE HPA) that drives scale-out.
4. **Headroom:** spare capacity for surge and rolling upgrades.

## Cloud Run

- Request-based billing charges per request plus instance time; instance-based billing charges the full instance lifetime. Choose deliberately.
- Concurrency: higher concurrency lowers cost per request but multiplies load on a shared connection pool. If each request holds a database connection, concurrency × instances must stay below the database limit.
- Max instances bound the blast radius on downstream systems. Set them.
- CPU allocation outside requests matters for background work; check whether the service needs "CPU always allocated".

## GKE

- Autopilot bills for pod requests; Standard bills for nodes regardless of pod requests. Right-size requests either way.
- Requests and limits drive scheduling and QoS. Over-request wastes money; under-limit causes eviction and OOMKills.
- Node auto-provisioning or autoscaling adds nodes, but pods can still stay Pending on quota, affinity or taint.
- Cluster scale-to-zero is a newer option; verify it exists for your version before relying on it.
- PodDisruptionBudgets and surge settings determine whether an upgrade drains safely.

## Compute Engine

- Regional managed instance groups spread across zones; zonal groups do not.
- Autoscaling signals: CPU, load balancing, custom metrics. Cool-down and stabilization windows matter.
- Reservations and committed use discounts change the cost model but not the capacity design.

## Dependency limits

The runtime's maximum is not the system's maximum. Check, in order:

1. Database connections and IOPS.
2. Downstream API quotas.
3. VPC connector or Direct VPC throughput.
4. Load balancer limits.
5. Project and region quotas for CPUs, IPs, disks or GPUs.

## Load test

- Test with production-like data and a realistic read/write mix.
- Record p50/p95/p99 latency, error rate, throughput and cost over the window.
- Increase load until the first dependency saturates; that is the real ceiling.
- Do not quote an unmeasured throughput or savings number.
