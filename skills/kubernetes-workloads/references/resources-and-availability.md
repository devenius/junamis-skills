# Resources and availability

## When to load this reference

Load when setting or reviewing CPU and memory requests and limits, explaining QoS, choosing a PodDisruptionBudget, placing replicas with topology spread, affinity or taints, or judging whether the cluster can honor an availability target.

## Requests and limits

| Field | Who uses it | Effect |
|---|---|---|
| `requests.cpu` | Scheduler and quota | Reserves CPU for placement; the pod is scheduled only if the node has it. |
| `requests.memory` | Scheduler and quota | Reserves memory for placement. |
| `limits.cpu` | Kubelet and runtime | Enforced by throttling; CPU is compressible. |
| `limits.memory` | Kubelet and runtime | Enforced by killing the container when it exceeds the limit; memory is incompressible. |
| Ephemeral storage | Scheduler and kubelet | Requests affect placement; limits can evict the pod when exceeded. |
| Extended resources | Scheduler | GPU, devices or custom resources; requests and limits usually equal. |

A request is a scheduling promise, not a cap. A limit is an enforcement boundary, not a reservation. Setting requests far below real usage hides pressure; setting limits far above real usage hides cost and headroom.

## QoS classes

| Class | Criteria | Eviction behavior under node pressure |
|---|---|---|
| Guaranteed | Every container has positive CPU and memory requests and limits, and each limit equals its request. | Last to be evicted among the three classes. |
| Burstable | Not Guaranteed, and at least one container has a CPU or memory request or limit. | Between BestEffort and Guaranteed; pods exceeding requests are candidates. |
| BestEffort | No container has a CPU or memory request or limit. | First to be evicted under resource pressure. |

QoS is computed at pod creation. Changing resources later does not retroactively change the class of an existing pod until it is recreated. Pod-level resources, where supported, change the exact criteria; verify the cluster schema.

## Sizing from evidence

1. Measure idle and peak usage over a representative window, including startup, batch spikes and traffic peaks.
2. Set memory requests at or above the observed steady-state working set, with headroom for the runtime and caches.
3. Set CPU requests from sustained usage, not from a single burst. CPU is compressible, so a low limit throttles rather than kills.
4. Decide whether a CPU limit is appropriate. A limit protects the node and siblings but can add latency; removing it is a policy decision, not a default.
5. Set memory limits above the observed peak if a limit is required, and explain what happens at the boundary.
6. Re-check namespace quota, LimitRange defaults and node allocatable capacity.
7. Record the measurement source and the date; do not present an estimate as a measurement.

Never invent a request, limit, percentage or headroom figure. If there is no measurement, say so and propose how to collect it.

## PodDisruptionBudget

| Setting | Meaning | Use |
|---|---|---|
| `minAvailable` | Minimum pods that must remain available during voluntary disruption | Availability-first services; can block drains if too high. |
| `maxUnavailable` | Maximum pods that may be unavailable during voluntary disruption | Throughput-first services; scales with replica count. |
| `unhealthyPodEvictionPolicy` | Whether unhealthy pods may be evicted despite the budget, where supported | Prevents unhealthy pods from blocking drains forever. |
| Selector | Which pods the budget covers | Must match the workload's pods exactly. |

A PDB limits voluntary disruptions such as eviction during a drain. It does not prevent node failure, kernel panic, OOM kill, or every cause of unavailability. A PDB with `minAvailable` equal to replicas, or `maxUnavailable: 0`, can block a drain indefinitely unless there is spare capacity or an unhealthy-pod policy.

Check the budget against real capacity:

- Can the cluster start a replacement pod while one is disrupted?
- Does quota allow the surge?
- Are replicas spread so one node loss does not remove the budget?
- Does the drain have somewhere to move the evicted pod?

## Scheduling and spreading

| Mechanism | Use | Risk |
|---|---|---|
| `nodeSelector` | Simple placement on labeled nodes | Too narrow; pods Pending when labels change. |
| Node affinity | Expressive required or preferred placement | Required rules can make the workload unschedulable. |
| Pod affinity and anti-affinity | Co-locate or separate pods | Anti-affinity at scale is expensive and can deadlock scheduling. |
| Topology spread constraints | Even distribution across zones or nodes | Wrong topology key or `whenUnsatisfiable` can block or unbalance. |
| Taints and tolerations | Reserve nodes for specific workloads | A missing toleration leaves pods Pending; an extra toleration defeats isolation. |
| Priority and preemption | Protect critical workloads | Preemption can evict lower-priority pods unexpectedly. |

Prefer topology spread over strict anti-affinity for zone and node balance unless the workload has a hard separation requirement. State the topology key and the failure domain it represents.

## Availability review

- [ ] Replica count matches the availability target and the failure domain to survive.
- [ ] Requests are measured and fit node allocatable capacity with surge.
- [ ] QoS class is intentional and explained.
- [ ] Memory limit and OOM behavior are understood.
- [ ] PDB covers the right pods and cannot deadlock a drain.
- [ ] Replicas spread across nodes or zones as required.
- [ ] Quota and LimitRange accept the pods.
- [ ] Cluster autoscaling, if present, can react before the budget is exhausted.
- [ ] A single-node or single-zone loss was reasoned through, not assumed away.

## Capacity arithmetic

Use the cluster's reported allocatable capacity and the measured pod demand. Do not quote a fixed node size, pod density or headroom percentage.

For a rolling update, check that the node or autoscaler can host the surge implied by the strategy plus the replacement of a disrupted pod. For a drain, check that the remaining nodes can host every evicted pod subject to the PDB. If those checks were not run, mark them unverified.

## Sources

Opened 2026-12-08. Verify resource fields, QoS rules and PDB behavior against the installed API server.

- Kubernetes, *Resource Management for Pods and Containers* — requests, limits and enforcement. https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
- Kubernetes, *Pod Quality of Service Classes* — Guaranteed, Burstable and BestEffort criteria. https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/
- Kubernetes, *Specifying a Disruption Budget for your Application* — `minAvailable`, `maxUnavailable` and examples. https://kubernetes.io/docs/tasks/run-application/configure-pdb/
- Kubernetes, *Assigning Pods to Nodes* — node selectors, affinity and anti-affinity. https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/
- Kubernetes, *Pod Topology Spread Constraints* — topology keys and unsatisfiable policy. https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/
- Kubernetes, *Taints and Tolerations* — reservation and scheduling. https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
- Kubernetes, *Resource Quotas* and *Limit Ranges* — namespace limits and defaults. https://kubernetes.io/docs/concepts/policy/resource-quotas/
- Kubernetes, *Node-pressure Eviction* — eviction order and QoS interaction. https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/
