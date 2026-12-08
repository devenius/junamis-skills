# Failure modes

## When to load this reference

Load when a Kubernetes workload is Pending, restarting, unready, throttled, OOMKilled, losing connections during a rollout, selecting the wrong pods or failing to run finite work. Use it to separate controller, probe, resource, Service and lifecycle causes before changing a manifest.

## Triage order

1. Read the pod conditions, container states and events.
2. Check the controller's status and the ReplicaSet or Job it owns.
3. Check probe configuration and the application's actual behavior.
4. Check requests, limits, quota and node capacity.
5. Check labels, selector, targetPort and endpoints.
6. Check termination and the rollout sequence.
7. Route traffic, DNS and NetworkPolicy to `kubernetes-networking`; identity and admission to `kubernetes-security`.

## Workload failure table

| Symptom | Evidence to read | Likely cause | Recovery |
|---|---|---|---|
| Pending | Events, `describe pod`, requests, quota | Unschedulable requests, taints, affinity, quota, no nodes | Adjust resources or placement; add capacity only with approval |
| ImagePullBackOff | Events, image reference, pull secret | Wrong image, tag, registry auth, architecture | Pin the correct digest, fix the pull secret reference, verify architecture |
| CrashLoopBackOff | Logs, exit code, command and args | Application error, bad entrypoint, missing config, failing liveness | Fix the root cause; do not delete the pod repeatedly |
| Readiness never true | Probe events, in-pod request, path and port | Wrong probe or app not initialized | Correct the probe from measured behavior |
| Liveness restart loop | Restart count, probe events, dependency health | Liveness checks a dependency or threshold too tight | Remove dependency checks, add a startup probe, relax from evidence |
| OOMKilled | `describe pod`, `lastState`, metrics, limits | Memory limit below real peak | Raise from measured peak or remove a policy-inappropriate limit |
| CPU throttling | Metrics, limits, latency | CPU limit too low for sustained load | Raise the limit or remove it with justification |
| No endpoints | Service selector, targetPort, EndpointSlices, readiness | Selector mismatch, wrong port, pods not Ready | Correct the workload or Service; route routing issues to networking |
| 503 or connection refused | Endpoints, Service port, container port, probe | Port mismatch, empty endpoints, app not listening | Align `port`, `targetPort` and `containerPort`; verify the app binds the expected interface |
| Connections drop on rollout | Termination events, `preStop`, grace, app logs | No drain, grace too short, SIGTERM ignored | Add drain and grace, handle SIGTERM, retest |
| PDB blocks drain | PDB status, replicas, spare capacity | `minAvailable` too high or no replacement capacity | Adjust the budget or capacity with approval |
| StatefulSet pod stuck | PVC status, node, volume attach, ordinal | Unbound claim, attach failure, previous pod not ready | Fix storage or ordering; do not force-delete without understanding identity |
| Data lost after delete | PVC retention, reclaim policy, backups | Claim or namespace deleted | Stop, restore, verify; require approval for further deletion |
| Job never completes | Job status, pod failures, backoff, deadline | Failing pods, retries exhausted, impossible completion count | Inspect logs and `podFailurePolicy`; fix the work or the Job definition |
| CronJob overlaps or skips | Job history, `concurrencyPolicy`, `startingDeadlineSeconds` | Overlap allowed or deadline too short | Choose `Forbid` or `Replace`; size the deadline to the run duration |
| Config change ignored | Mounted file timestamps, process behavior | Mount does not reload or pod not restarted | Checksum annotation or explicit reload/restart procedure |
| Wrong pods selected | Labels, selector, EndpointSlices | Overlapping or stale selectors | Fix labels and selectors at the owning source |

## Rollout-specific checks

- Compare desired, updated, ready and available replicas in the controller status.
- Read `progressDeadlineSeconds` and the conditions; a stalled rollout is reported, not automatically reversed.
- Check quota and node capacity for surge.
- Check readiness gates and PDB constraints.
- Check whether the old ReplicaSet is still serving and whether the Service selector includes both.
- Define the stop condition before retrying. Repeatedly deleting pods hides the cause.

## Termination-specific checks

- Did readiness remove the pod before SIGTERM?
- Did `preStop` run and how long did it take?
- Did the process handle SIGTERM, or wait for SIGKILL?
- Was the grace period longer than the observed drain?
- Did sidecars exit in the required order?
- Did the client retry against a remaining replica?

## Safety traps

- Deleting a pod to "reset" it loses evidence and may not fix a controller or config cause.
- Deleting a StatefulSet or PVC can destroy data; confirm retention and backup first.
- Scaling to zero or deleting a namespace is not a rollback strategy.
- Editing a live object owned by GitOps, Helm or an operator creates drift and may be reverted mid-incident.
- Raising RBAC or admission privileges to make a pod start is a security change, not a workload fix.

## Reporting

State the symptom, the evidence, the layer where diagnosis stopped, the recommended fix, what was not verified and the rollback. Never present an unrun test as passed.

## Sources

Opened 2026-12-08.

- Kubernetes, *Debug Pods* — Pending, waiting, CrashLoopBackOff and probe failures. https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
- Kubernetes, *Debug Services* — selector, port, endpoint and DNS checks. https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
- Kubernetes, *Debug a StatefulSet* — identity, storage and ordering. https://kubernetes.io/docs/tasks/debug/debug-application/debug-statefulset/
- Kubernetes, *Determine the Reason for Pod Failure* — exit codes and container state. https://kubernetes.io/docs/tasks/debug/debug-application/determine-reason-pod-failure/
- Kubernetes, *Pod Lifecycle* — states and restart behavior. https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Kubernetes, *Termination of Pods* — grace and signal sequence. https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/
- Kubernetes, *Resource Management for Pods and Containers* — throttling and OOM behavior. https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
- Kubernetes, *Specifying a Disruption Budget for your Application* — voluntary disruption only. https://kubernetes.io/docs/tasks/run-application/configure-pdb/
