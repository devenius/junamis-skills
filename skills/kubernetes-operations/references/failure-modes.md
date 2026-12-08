# Kubernetes operations failure modes

## When to load this reference

Load when a pod or rollout is failing and the cause is not yet classified: Pending, ImagePull, CrashLoop, OOMKilled, Evicted, quota rejection, probe restart, stuck termination, Helm timeout or HPA misbehavior.

## Recovery principles

1. Preserve evidence before deleting, restarting or rolling back.
2. Fix the cause and let the controller progress where possible.
3. Prefer revision rollback over namespace or PVC cleanup.
4. Change one thing at a time and re-measure the real user path.
5. Never claim a rollout healthy from controller status alone.

## Pod failure table

| State or reason | Signature | Confirm with | Recovery |
|---|---|---|---|
| `Pending` | No node assigned | Events: `FailedScheduling`, quota, taints, PVC, affinity | Fix the specific constraint; do not delete the pod repeatedly |
| `ImagePullBackOff` / `ErrImagePull` | Image cannot be pulled | Image name, digest, registry auth, pull secret, network | Correct the reference or credential; verify the registry path |
| `CrashLoopBackOff` | Container starts and exits | Current and previous logs, exit code, command and args | Fix the cause; the backoff is a symptom |
| `OOMKilled` | Exit code 137, reason OOMKilled | Container memory usage versus limit, node pressure | Fix leak or raise limit with capacity reasoning |
| `Evicted` | Pod evicted from a node | Node pressure type, QoS, usage above requests | Relieve node pressure; set requests; do not only reschedule |
| `CreateContainerConfigError` | Config cannot be built | Missing or invalid ConfigMap/Secret key | Create or fix the referenced object |
| `CreateContainerError` | Runtime cannot create the container | Events, runtime logs, image entrypoint | Fix the image or runtime constraint |
| `RunContainerError` | Container start failed | Events and runtime logs | Fix command, permissions or runtime policy |
| `Completed` | Job or init container finished | Expected completion for a Job; unexpected for a service | Check the controller and restart policy |
| Probe restart | Restarts with no crash logs | Liveness events, startup time, dependency latency | Fix probe design with `kubernetes-workloads` |
| Stuck `Terminating` | Deletion timestamp persists | Finalizers, preStop, volume detach, node health | Resolve the blocking finalizer or volume; preserve evidence |
| `FailedMount` | Volume cannot attach or mount | Volume events, CSI driver, zone, secret/config reference | Fix storage or reference; check node and zone |
| `FailedScheduling` | Scheduler cannot place the pod | Requests, quota, taints, affinity, topology, pod density | Change the constraint or add capacity; do not remove all constraints |

Exit codes worth distinguishing: 137 usually means SIGKILL, often OOM; 143 usually means SIGTERM; 1 is a generic application failure. Confirm with the reason and logs rather than the code alone.

## Rollout failure table

| Failure | Evidence | Recovery |
|---|---|---|
| New ReplicaSet cannot create pods | ReplicaSet events, quota, admission | Fix the blocking admission or quota |
| New pods never ready | Pod conditions, probe events, logs | Fix readiness or the dependency; do not force readiness |
| Progress deadline exceeded | Deployment condition | Identify the stalled resource; roll back or fix forward |
| Old pods not terminating | Grace period, preStop, finalizers | Fix shutdown; check PDB and drain behavior |
| Rollout reports success but traffic fails | Endpoints, Service selector, digest | Treat as failed; verify revision identity and routing |
| Rollback incompatible with data | Schema error after rollback | Stop; choose a forward fix or a compatible migration |
| PDB blocks drain or rollout | Eviction denial events | Wait, add capacity, or approve a temporary PDB change with risk stated |

## Helm failure table

| Failure | Evidence | Recovery |
|---|---|---|
| Timeout | `helm status`, pending resources, hooks | Inspect the resource that did not become ready; retry or roll back |
| Hook job failed | Hook pod logs, Job status | Fix the hook or its RBAC; hooks need explicit cleanup |
| CRD mismatch | CRD version versus chart expectation | Apply the documented CRD upgrade path deliberately |
| Release pending | History and storage record | Determine whether the operation is still running before retry |
| Values not applied | `helm get values` | Correct file order or flags |
| Drift | Diff shows manual edits | Reconcile; avoid `--force` as a first response |
| History pruned | Rollback target absent | Use the digest and rendered manifest; restore from source control |

## HPA and capacity failure table

| Failure | Evidence | Recovery |
|---|---|---|
| HPA cannot fetch metrics | `ScalingActive` false, unknown metrics | Fix metrics-server or the adapter; check the API |
| HPA at maximum | `ScalingLimited` true | Raise the bound only with capacity and cost approval |
| HPA flaps | Replica history, metric variance | Stabilization window, tolerance, stable requests |
| Pods scale but stay Pending | Scheduler events, node autoscaler | Fix capacity, quota, taints or topology; measure scale-up latency |
| VPA evicts pods | VPA events, PDB | Choose update mode deliberately; check availability |
| Quota blocks scale-up | ResourceQuota status | Request a quota change with owner approval |
| Node pressure | Node conditions and eviction events | Relieve pressure; set requests; review QoS |

## Diagnostic order

```text
1. Context, namespace, workload, revision
2. Controller conditions and observed generation
3. Events, sorted by time
4. Current and previous logs, exit code
5. Scheduling, quota, PVC and mount state
6. Readiness and EndpointSlices
7. Node conditions and pressure
8. Dependency: DNS, policy, database, external API
```

Do not restart a failing pod before capturing logs and events. Do not delete a namespace, PVC or release record to reset state.

## Reporting a failure

State the workload, namespace, revision and digest; the classified cause with evidence; the least destructive action; the rollback; and what could not be observed. Never present an unrun rollout, probe, dry run or benchmark as passed.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Troubleshooting Applications" — pod, service and stateful diagnosis. https://kubernetes.io/docs/tasks/debug/debug-application/
- Kubernetes, "Debug Running Pods" — logs, exec and ephemeral containers. https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
- Kubernetes, "Deployments" — rollout conditions and revision history. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- Kubernetes, "Node-pressure Eviction" — signals and ordering. https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/
- Kubernetes, "Horizontal Pod Autoscaling" — conditions and behavior. https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
- Helm, "helm upgrade" — failure behavior and wait strategies. https://helm.sh/docs/helm/helm_upgrade/
