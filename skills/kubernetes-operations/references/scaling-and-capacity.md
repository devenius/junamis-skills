# Scaling, quotas and cluster capacity

## When to load this reference

Load when HPA or VPA behavior is wrong, a pod cannot be scheduled, quota or LimitRange blocks a rollout, or the cluster needs a capacity and autoscaling decision. It covers workload scaling and scheduling; node-pool purchasing and cloud commitments belong to `cloud` and `devops-cost`.

## Scaling layers

| Layer | Controller | Scales | Signal |
|---|---|---|---|
| Pod count | HorizontalPodAutoscaler | `replicas` | CPU, memory or custom/external metrics |
| Pod size | VerticalPodAutoscaler | Requests and limits | Historical usage recommendations |
| Node count | Cluster autoscaler or node autoscaler | Nodes | Unschedulable pods and node utilization |
| Capacity reservation | Provider or platform | Node pools, quotas | Forecast and headroom, outside this skill |

A request that cannot be scheduled is not fixed by adding HPA replicas. Check the deepest layer that can satisfy the demand.

## Horizontal Pod Autoscaler

| Element | Meaning |
|---|---|
| `scaleTargetRef` | The workload the HPA controls |
| `minReplicas`, `maxReplicas` | Bounds; the HPA does not exceed them even under load |
| `metrics` | Resource, pod, object or external metric definitions |
| `target` | Utilization or average value the controller compares against |
| `behavior.scaleUp`, `behavior.scaleDown` | Policies, stabilization windows and selectors |
| `tolerance` | Variation ignored before scaling; cluster default is 0.1 (10%) |

Correctness rules:

- HPA CPU utilization is a percentage of the container's CPU **request**. A missing request makes utilization undefined.
- The metrics pipeline must be available. `metrics-server` provides resource metrics; custom metrics need an adapter and a working pipeline.
- The controller applies a tolerance before acting. Small changes do not scale, by design.
- A stabilization window smooths replica counts. Scale-down is usually more conservative than scale-up.
- Multiple metrics are evaluated and the highest desired replica count wins.
- HPA and manual `kubectl scale` or a GitOps controller can fight over `replicas`. Declare one owner.
- HPA cannot scale a workload whose pods cannot be scheduled. Node scale-up latency appears as Pending replicas.
- VPA and HPA on the same CPU or memory metric can conflict. Choose one primary mechanism per resource.

### Reading HPA state

| Condition | Meaning |
|---|---|
| `AbleToScale` | Controller can fetch scale and update the target |
| `ScalingActive` | Metrics are available and the target is valid |
| `ScalingLimited` | A bound (`minReplicas` or `maxReplicas`) prevents further change |
| Unknown metrics | Pipeline, adapter or target error; scaling is suspended |

Record current and desired replicas, the metric values and the condition reason. "HPA is not scaling" without these is not a diagnosis.

## Vertical Pod Autoscaler

- VPA observes usage and recommends or applies requests and limits.
- Update modes are version-dependent. `Off` only recommends; other modes may evict and recreate pods or, in newer versions, resize in place. Read the installed VPA documentation.
- A recommendation is not an applied change. Compare it with the workload's real peak and with node capacity.
- VPA can evict pods when applying new requests. Check the PDB and replica count.
- Do not run VPA and HPA on the same resource metric without a deliberate design.

## Scheduling and capacity

| Constraint | Evidence | Failure symptom |
|---|---|---|
| Requests | Pod spec, node allocatable, requested total | `FailedScheduling`: insufficient CPU or memory |
| Limits and QoS | Requests equal limits? | `BestEffort` pods evicted first under pressure |
| Quota | ResourceQuota status used and hard | Admission denial on create |
| LimitRange | Namespace defaults and maximums | Pod rejected or silently defaulted |
| Taints and tolerations | Node taints, pod tolerations | No nodes match |
| Affinity and anti-affinity | Required rules | No feasible node, or all replicas on one node |
| Topology spread | Skew and topology key | Uneven placement or unschedulable pods |
| PVC | Bound PVC, storage class, zone | `FailedScheduling` or `FailedMount` |
| Pod density | Max pods per node | Insufficient `pods` resource |
| Autoscaler | Node group limits, scale-up events | Pods Pending while capacity exists elsewhere |

"The cluster has CPU" means total capacity, not allocatable capacity in the right zone with the right taint and the right architecture. Check allocatable and schedulability.

## QoS and eviction

| QoS class | Condition | Eviction order |
|---|---|---|
| `Guaranteed` | Requests equal limits for CPU and memory on every container | Last |
| `Burstable` | At least one request or limit set, not Guaranteed | Middle |
| `BestEffort` | No requests or limits | First |

Node-pressure eviction considers usage above requests, priority and QoS. A BestEffort pod (no requests or limits) is the first candidate. A limit-only container normally has its request defaulted to the limit, so check the admitted pod spec and any LimitRange defaults; set requests explicitly rather than assuming none exist.

## Capacity planning method

1. Measure requested versus allocatable per node and per zone.
2. Measure actual usage versus requests for the workloads that matter.
3. Identify fragmentation: free capacity that no pending pod can use because of taints, affinity, architecture or volume zone.
4. Measure scale-up latency from Pending pod to Running for the node autoscaler.
5. Define headroom for failure of a zone or node and for surge during rollout.
6. Compare the cost of reserved capacity with the risk of Pending pods; cost decisions belong to `devops-cost` and `cloud`.

## Safety

- Scaling down can remove the capacity a rollout needs. Check the PDB and surge settings first.
- Draining a node is a disruptive operation. Confirm PDBs, local storage, DaemonSets and the maintenance window; the user runs it.
- Quota changes affect every workload in the namespace. Request them with an owner and a limit.
- Raising limits without measuring can move an OOM kill into node pressure and affect neighbours.
- Autoscaler changes can create cloud cost. State the expected range and get approval.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Horizontal Pod Autoscaling" — algorithm, tolerance, behavior and metrics. https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
- Kubernetes, "Resource metrics pipeline" — metrics-server and the resource metrics API. https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/
- Kubernetes, "Vertical Pod Autoscaling" — recommendations and update modes. https://kubernetes.io/docs/concepts/workloads/autoscaling/vertical-pod-autoscale/
- Kubernetes, "Node Autoscaling" — cluster autoscaling concepts. https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/
- Kubernetes, "Resource Quotas" — namespace limits and admission. https://kubernetes.io/docs/concepts/policy/resource-quotas/
- Kubernetes, "Limit Ranges" — defaults, minimums and maximums. https://kubernetes.io/docs/concepts/policy/limit-range/
- Kubernetes, "Pod Quality of Service Classes" — Guaranteed, Burstable and BestEffort. https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/
- Kubernetes, "Node-pressure Eviction" — eviction signals and ordering. https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/
