# Controllers

## When to load this reference

Load when you must choose or compare a Deployment, StatefulSet, DaemonSet, Job or CronJob, or when identity, ordering, storage, replacement and update semantics determine whether a workload is correct.

## Selection rule

Choose from the workload's semantics, not from familiarity:

| Need | Controller | Decisive question |
|---|---|---|
| Replaceable replicas serving traffic | Deployment | Can any replica serve any request, with no stable identity? |
| Stable name, ordinal and per-replica storage | StatefulSet | Does the application depend on who it is or which disk it owns? |
| One agent on every eligible node | DaemonSet | Must every node run this, including nodes added later? |
| Run to completion with retries | Job | Is success a finite count, not a long-running process? |
| Recurring finite work | CronJob | Does the work have a schedule and a history policy? |

Do not use a StatefulSet for a stateless service without a concrete identity or storage requirement. Do not use a Deployment for a singleton whose data or identity cannot be recreated.

## Comparison

| Property | Deployment | StatefulSet | DaemonSet | Job | CronJob |
|---|---|---|---|---|---|
| Pod identity | Random suffix; replaceable | Stable ordinal name and network identity | One per node, node-specific | Random; indexed mode gives an index | Creates Jobs; pod identity follows the Job |
| Ordering | None | `OrderedReady` by default; `Parallel` optional | None | Completions and parallelism | Schedule order; concurrency policy |
| Storage | Shared or ephemeral volumes | `volumeClaimTemplates` per ordinal | Node-local or host path, reviewed | Usually ephemeral or shared | Follows the Job |
| Update | RollingUpdate or Recreate; revision history | RollingUpdate with optional `partition` | RollingUpdate or OnDelete | Immutable template in practice; replace the Job | Replace the CronJob or suspend it |
| Scale | `replicas` | `replicas`; ordered scale down | Node eligibility, not replicas | `parallelism` and `completions` | Not scaled; concurrency policy |
| Failure unit | Pod replaced | Pod replaced with the same identity | Pod replaced on the node | Retries up to `backoffLimit` | Each Job independently |
| Typical use | HTTP API, worker pool | Database, queue, quorum service | Log, metric, storage, network agent | Migration, import, backup | Report, cleanup, sync |

## Deployment

- A Deployment owns ReplicaSets; each pod-template change creates a new ReplicaSet and a new revision.
- `.spec.selector` must match the pod template labels and should not overlap another controller. Overlap lets controllers adopt or fight over pods.
- `RollingUpdate` is the usual strategy. `maxSurge` and `maxUnavailable` control the trade-off between capacity and disruption; percentages have rounding behavior. Verify the defaults with `kubectl explain` and set them deliberately for the replica count.
- `progressDeadlineSeconds` reports a stalled rollout; it does not roll back automatically. `revisionHistoryLimit` controls how many old ReplicaSets remain for rollback.
- `minReadySeconds` keeps a new pod unavailable for a period after readiness, which helps catch flapping pods.
- A rollout can be paused to batch template changes. A paused rollout still holds the old and new ReplicaSets.
- Do not manage the ReplicaSet directly. Delete or edit the Deployment instead.

## StatefulSet

- Pods receive a stable ordinal and hostname. A headless Service is normally required for stable network identity; without it, peers cannot rely on DNS names.
- `podManagementPolicy` is `OrderedReady` by default, which starts and stops pods in order and waits for readiness. `Parallel` trades ordering for faster scale and recovery.
- `volumeClaimTemplates` creates one claim per ordinal. Scaling down does not delete claims by default; deleting claims or the namespace can destroy data.
- `updateStrategy.rollingUpdate.partition` stages an update: ordinals at or above the partition are updated, lower ordinals stay on the old template. Use it for controlled canaries, then lower the partition.
- Quorum services need the application's own readiness and membership logic. The controller guarantees identity and ordering, not consensus.
- Backups and restore are a data concern; coordinate with `database` and `database-migrations` before any deletion or storage change. `database-reliability` (planned) covers deeper engine reliability when available.

## DaemonSet

- The controller places one pod on each eligible node. Node selectors, affinity and taints determine eligibility; a node that becomes eligible later receives a pod.
- DaemonSet pods can tolerate certain node conditions by default so that agents keep running during pressure. Do not copy those tolerations into ordinary workloads.
- The update strategy is rolling by default and can be set to `OnDelete` for manual replacement. Verify the current fields and defaults with the cluster schema.
- Common uses are node-level logging, metrics, storage, networking and security agents. These often need host mounts or elevated permissions and must be reviewed with `kubernetes-security`.

## Job

- `completions` is the number of successful pods required; `parallelism` is how many run at once. A work-queue Job may leave completions unset and rely on the queue.
- `backoffLimit` bounds retries; `activeDeadlineSeconds` bounds total duration; `ttlSecondsAfterFinished` cleans up finished Jobs. Verify defaults with the cluster schema.
- `completionMode: Indexed` gives each pod a stable index, useful for static work assignment. `NonIndexed` is the default.
- `podFailurePolicy` can distinguish retriable from terminal failures when the cluster supports it. Confirm the served API and feature state.
- Jobs are at-least-once. Make side effects idempotent, or deduplicate by a key the application controls.
- A Job's pod template is effectively immutable after creation. Change the Job or create a new one; do not expect an in-place template update.

## CronJob

- `.spec.schedule` uses cron syntax. `.spec.timeZone` selects the interpretation zone; without it, the controller uses its local zone, which is easy to misread.
- `concurrencyPolicy` is `Allow` by default, with `Forbid` and `Replace` as alternatives. Choose from whether overlapping runs are safe.
- `startingDeadlineSeconds` bounds how late a missed run may start. A large or unset value changes catch-up behavior.
- `successfulJobsHistoryLimit` defaults to 3 and `failedJobsHistoryLimit` defaults to 1. Set them deliberately; zero means keep none.
- `suspend: true` stops future runs without deleting history. Missed runs during suspension count as missed.
- A CronJob creates Jobs; pod retries, deadlines and cleanup belong to the Job and its template.

## Review checklist

- [ ] Controller matches the workload's identity, ordering and completion semantics.
- [ ] Selector and pod-template labels match and do not overlap another controller.
- [ ] Image is pinned by digest or immutable tag, with architecture and pull policy stated.
- [ ] StatefulSet has a headless Service and an explicit claim-retention decision.
- [ ] Job or CronJob has retry, deadline, concurrency and history policy from the work's semantics.
- [ ] DaemonSet eligibility and elevated permissions are reviewed.
- [ ] Update strategy and rollback path are stated.
- [ ] Server-side dry run is recorded; no production apply occurred.

## Sources

Opened 2026-12-08. Verify fields, defaults and feature state against the installed API server.

- Kubernetes, *Deployments* — ReplicaSets, strategy, revision history and status. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- Kubernetes, *StatefulSets* — identity, headless Service, claims, pod management and partition. https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
- Kubernetes, *DaemonSets* — eligibility, scheduling and update strategy. https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
- Kubernetes, *Jobs* — completions, parallelism, backoff, deadlines and failure policy. https://kubernetes.io/docs/concepts/workloads/controllers/job/
- Kubernetes, *CronJobs* — schedule, concurrency, deadlines and history. https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
- Kubernetes, *ReplicaSet* — ownership by a Deployment. https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/
- Kubernetes, *Labels and Selectors* — matching and overlap risk. https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/
