# Rollout strategies, status and rollback

## When to load this reference

Load when a rollout is stuck, a new rollout strategy is being chosen, or a revision must be rolled back and its data and configuration compatibility checked. It covers Deployments primarily; StatefulSet and DaemonSet ordering differs and must be read from the detected version.

## Strategy selection

| Strategy | Behaviour | Use when | Main risk |
|---|---|---|---|
| `RollingUpdate` (Deployment default) | Gradually replaces pods under `maxSurge` and `maxUnavailable` | Stateless service with readiness | Old and new versions coexist |
| `Recreate` | Stops old pods before starting new | Single writer, incompatible versions | Explicit downtime |
| Blue/green | Two full stacks, switch Service selector or route | Instant switch and easy revert | Double capacity and data compatibility |
| Canary | Small new population, compare metrics, then widen | Measurable traffic and reliable metrics | Needs per-population telemetry |
| Progressive delivery | External controller shifts traffic by policy | Mature platform with analysis | Extra component and failure mode |

Use the platform's existing mechanism. This reference supplies the safety model, not a new controller.

## Deployment fields

| Field | Meaning | Constraint |
|---|---|---|
| `replicas` | Desired pod count | HPA may own this field; do not fight it manually |
| `strategy.rollingUpdate.maxUnavailable` | Pods that may be unavailable | Default 25%; cannot be 0 if surge is 0 |
| `strategy.rollingUpdate.maxSurge` | Extra pods above desired | Default 25%; cannot be 0 if unavailable is 0 |
| `minReadySeconds` | Time a ready pod must stay ready to count as available | Must be less than `progressDeadlineSeconds` |
| `progressDeadlineSeconds` | Time before the rollout is reported as not progressing | Reporting only; it does not abort |
| `revisionHistoryLimit` | Old ReplicaSets retained | Default 10; too low removes rollback targets |
| `terminationGracePeriodSeconds` | Shutdown window | Must exceed preStop and drain time |

Percentages round in the controller's favour for availability. Verify the computed counts for small replica sets; a 25% surge on three replicas is not one pod in every rounding case.

## Reading rollout state

| Signal | Healthy | Stuck or unhealthy |
|---|---|---|
| Deployment `Progressing` condition | `True` with reason `NewReplicaSetAvailable` | `False` with `ProgressDeadlineExceeded` or another reason |
| Deployment `Available` condition | `True` | `False`, often with insufficient replicas |
| Updated replicas | Equals desired | Lower than desired |
| Available replicas | At least desired minus allowed unavailability | Lower than the strategy permits |
| ReplicaSet generations | New ReplicaSet scaling up, old scaling down | New ReplicaSet cannot create or become ready |
| Pod conditions | Ready true | Ready false, unschedulable or crash looping |
| Endpoints | New pods present and ready | Old pods only, or no ready addresses |

`kubectl rollout status` waits for the controller's view. It does not prove the Service routes to the new pods, the image digest is the intended one, or the application works. Always add an endpoint and request check.

## Rollout procedure

1. Record the current revision, pod template hash, image digest and replica counts.
2. Render the intended manifest and diff it against live state.
3. Confirm the new pods can be scheduled: requests, quota, affinity, taints and PDB.
4. Confirm the readiness probe reflects the real serving condition.
5. Apply with server-side dry run first, then let the user apply.
6. Watch updated and available replicas, pod events and endpoint readiness.
7. Measure a real request and the agreed SLI for the observation window.
8. Decide: continue, pause, roll back or roll forward. Record the evidence and the reason.

## Rollback

| Step | Check |
|---|---|
| 1 | Previous ReplicaSet or Helm revision exists and is retained |
| 2 | Its image digest is known and still pullable |
| 3 | The current schema can serve the old code, or a forward fix is required |
| 4 | Configuration, feature flags and Secrets are compatible |
| 5 | The rollback command and owner are recorded |
| 6 | Traffic and data are verified after the rollback, not only pod status |

`kubectl rollout undo` returns to the previous ReplicaSet by default; `--to-revision` selects a specific one. Helm uses `helm rollback <release> <revision>` and keeps release history subject to the history limit. A rollback is complete only when endpoints serve the old digest and the user path works.

Do not roll back across an incompatible migration. Expand/contract schema changes keep both versions runnable; a destructive migration does not.

## Canary and blue/green rules

- Define the population, the comparison baseline, the observation window and the stop threshold before starting.
- Compare the canary directly, not through aggregate metrics that include the stable population.
- Keep enough capacity for both populations.
- Make the switch reversible at the routing layer and record the exact selector, weight or header used.
- A canary that passes health checks but fails a critical journey is failed.
- Automate the stop only when the signal is trusted; otherwise require a named human decision within the window.

## Stateful and daemon workloads

- StatefulSet pods are ordered and have stable identity. A rolling update may wait for each pod; a stuck pod blocks the rest.
- Partitioned updates can stage a subset, but the partition semantics must be read from the detected version.
- DaemonSet rollouts are node-by-node and can lose a node's monitoring or networking agent mid-rollout.
- Persistent volume attachment and detach can dominate rollout time. Check volume events before blaming the image.
- A PDB does not make a StatefulSet quorum-safe. Quorum and data replication are application concerns.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Deployments" — strategy, maxSurge, maxUnavailable, progress deadline, revision history and undo. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- `kubectl rollout` reference — status, history and undo flags. https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/
- Kubernetes, "Pod Disruption Budgets" — voluntary disruption. https://kubernetes.io/docs/tasks/run-application/configure-pdb/
- Kubernetes, "StatefulSets" — ordered rollout and partition behavior. https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
- Helm, "helm rollback" — revision rollback. https://helm.sh/docs/helm/helm_rollback/
