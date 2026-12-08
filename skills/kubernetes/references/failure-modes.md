# Failure modes

## When to load this reference

Load when a Kubernetes change or cluster symptom is ambiguous and you must separate context, ownership, API, admission, policy, workload and capacity causes before routing or recommending a fix.

## Diagnostic order

1. Which cluster, context and namespace is actually selected?
2. Which API version and kind does the cluster serve?
3. Who owns the live object, and will a change be reverted?
4. Is the object admitted, scheduled and reconciled?
5. Is the pod ready, and does the Service select it?
6. Is the traffic path or policy blocking the request?
7. Is capacity, quota or a disruption budget the constraint?

Stop at the first layer that fails. A manifest rewrite cannot fix a wrong context, and a probe change cannot fix a NetworkPolicy.

## Failure table

| Symptom | First check | Likely cause | Recovery | Owner |
|---|---|---|---|---|
| Apply succeeds, nothing changes | Context, namespace, owner references, events | Wrong cluster or namespace; GitOps reverted it; controller conflict | Reconcile the owning source; confirm the object identity | Family |
| `no matches for kind` | `kubectl api-resources`, deprecation guide | Removed or unserved API version; missing CRD | Convert to the served version or install the required controller | Family |
| `forbidden` or admission denied | `kubectl auth can-i`, webhook events, PSA labels | Missing RBAC, quota, policy or admission rejection | Fix the request or the policy through its owner; do not widen permissions blindly | Security |
| Object exists, no endpoints | Labels, selector, targetPort, EndpointSlices | Selector mismatch, wrong port, pods not Ready | Correct the workload or Service; route routing issues to networking | Workloads or networking |
| Pods Pending | Events, requests, quota, node capacity, affinity | Unschedulable requests, quota, taints or topology | Adjust resources or capacity; do not remove requests to force placement | Workloads or operations |
| CrashLoopBackOff | Logs, exit code, probe events, config | Application error, bad command, missing dependency, failing liveness | Fix the cause; remove dependency checks from liveness | Workloads |
| Readiness never passes | Probe path, port, scheme, timeout, in-pod test | Wrong probe or app not ready | Correct probe from measured behavior | Workloads |
| OOMKilled or throttled | `describe pod`, metrics, limits | Limit below real demand | Raise from measured peaks and explain QoS | Workloads |
| Connections drop on rollout | Termination sequence, `preStop`, grace, SIGTERM handling | No drain, grace too short, app ignores SIGTERM | Add drain and grace; test the sequence | Workloads |
| Drain or rollout blocks | PDB status, replica count, capacity | PDB too strict or no spare capacity | Adjust the budget or capacity with approval | Operations |
| Traffic blocked despite a NetworkPolicy | CNI enforcement, policy selectors, DNS | CNI does not enforce, selector mismatch, policy order | Verify enforcement; fix selectors or policy | Networking |
| Traffic reaches the wrong version | Service selector, Ingress backend, rollout state | Stale endpoints, canary routing, old ReplicaSet | Inspect endpoints and routing; roll back or complete promotion | Operations |
| Secret exposed | Git history, manifest, env dump, logs, RBAC | Secret committed or over-broad read | Revoke and rotate first; move to the approved mechanism; assess exposure | Security |
| Stateful data lost | PVC retention, deletion order, backup | Claim or namespace deleted; StatefulSet removed | Stop, restore from backup, verify; require approval before further deletion | Workloads or database |
| Helm release stuck | `helm status`, history, events, hooks | Failed hook, pending release, immutable field | Follow the release owner's recovery; do not delete the release blindly | Operations |
| GitOps shows OutOfSync or Degraded | Application or Kustomization status, diff | Drift, invalid manifest, dependency not ready | Fix the source, sync deliberately, inspect health | Operations |
| Node pressure or eviction | Node conditions, kubelet events, cgroup limits | Disk, memory, PID or image pressure | Relieve pressure and restore capacity; host-level work goes to Linux skills | Operations or Linux |

## Destructive-command traps

- `kubectl delete namespace <ns>` removes every namespaced object, including claims and data, and can hang on finalizers.
- `kubectl delete pvc` can delete the backing volume depending on reclaim policy.
- `kubectl delete statefulset` does not delete claims by default, but deleting the claims or namespace does.
- `kubectl drain` evicts pods and can block on a strict PDB; `--force` and `--ignore-daemonsets` widen the blast radius.
- `kubectl apply --prune` or a GitOps prune can delete objects that are no longer in the source but still needed.
- `kubectl edit` on a GitOps- or operator-managed object creates drift and may be reverted mid-incident.
- Changing admission, RBAC or cluster-scoped policy can lock the team out of the cluster.

For any of these, require explicit approval, a named target, a data-loss statement and a rollback or forward-fix path.

## Reporting a blocked investigation

Include:

- The exact cluster, context, namespace and object.
- The command that failed or the evidence that is missing.
- The layer where diagnosis stopped.
- The risk of proceeding without that evidence.
- The access, approval or decision that would unblock it.
- What was not verified and must not be reported as working.

Never convert an inference into a fact to make the report complete.

## Sources

Opened 2026-12-08.

- Kubernetes, *Troubleshooting Applications* — pod, Service and StatefulSet diagnosis. https://kubernetes.io/docs/tasks/debug/debug-application/
- Kubernetes, *Troubleshooting Clusters* — node, metrics and cluster-level diagnosis. https://kubernetes.io/docs/tasks/debug/debug-cluster/
- Kubernetes, *Debug Pods* — Pending, waiting, CrashLoopBackOff and probe failures. https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
- Kubernetes, *Debug Services* — selector, port, endpoint and DNS checks. https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
- Kubernetes, *Deprecated API Migration Guide* — removed APIs and replacements. https://kubernetes.io/docs/reference/using-api/deprecation-guide/
- Kubernetes, *Pod Security Standards* — admission profiles and restricted fields. https://kubernetes.io/docs/concepts/security/pod-security-standards/
- Kubernetes, *Safely Drain a Node* — eviction, PDB and force options. https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
- Kubernetes, *Use Cascading Deletion in a Cluster* — foreground, background and orphan propagation. https://kubernetes.io/docs/tasks/administer-cluster/use-cascading-deletion/
