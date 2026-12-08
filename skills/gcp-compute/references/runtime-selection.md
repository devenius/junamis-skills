# Runtime selection

Choose by workload contract, not by familiarity. Answer the five questions first.

## Five questions

1. **Request model:** does it serve requests, run to completion, pull from a queue, or run always-on?
2. **State:** stateless, needs a local disk, or a singleton?
3. **Scaling shape:** steady, spiky, bursty, or one instance?
4. **Latency:** is a cold start acceptable? What is the p99 target?
5. **Operational budget:** who patches, upgrades and carries the pager?

## Decision table

| Contract | First choice | Strong alternative | Why not the other |
|---|---|---|---|
| Stateless HTTP API, bursty | Cloud Run service | GKE Autopilot | Cloud Run removes cluster operations; GKE wins only if you need Kubernetes APIs or a mesh. |
| Batch or migration | Cloud Run job | Compute Engine + MIG | Jobs give managed execution and parallelism; a VM only if you need a custom kernel or huge local disk. |
| Queue consumer, no HTTP | Cloud Run worker pool | GKE Deployment | Worker pools are simpler; GKE if you need Kubernetes-native consumers or DaemonSets. |
| Kubernetes ecosystem | GKE Autopilot | GKE Standard | Autopilot manages nodes; Standard only for node-level control. |
| Custom OS, GPU topology, lift-and-shift | Compute Engine | GKE (for containers) | VMs give full control; you take patching and capacity. |
| Small event glue | Cloud Run functions | Cloud Run service | Functions are convenient for events; a service is better once you need concurrency or frameworks. |

## Anti-patterns

- Putting a long-running batch job in an HTTP service.
- Running a stateful singleton in an autoscaled service.
- Choosing GKE "for portability" when the team has no Kubernetes operator.
- Choosing a VM to avoid learning the managed service, then rebuilding the managed service by hand.
- Choosing scale-to-zero for a latency-critical API and then fighting cold starts.

## Migration between runtimes

When moving a workload:

1. Write the contract and the target runtime's limits.
2. Identify the state that must move to an external store (Cloud Run has a disposable file system).
3. Map identity: the new runtime's service account and its roles.
4. Map network: the new path to the VPC and database.
5. Run both and compare latency, error rate and cost over a window.
6. Cut over with a rollback target.

## Cost and operational trade-offs

Name the drivers, not prices:

- **Fixed floor:** minimum instances, GKE cluster management, idle VMs.
- **Variable:** requests, CPU and memory per instance, node hours, accelerators.
- **Hidden:** egress, cross-zone traffic, load balancer, logging volume, idle node headroom.
- **Operational:** patching, upgrades, on-call, and the expertise to run each option.

Confirm current pricing on the compute, Cloud Run and GKE pricing pages.
