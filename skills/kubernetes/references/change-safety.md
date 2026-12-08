# Change safety

## When to load this reference

Load before any proposed apply, delete, rollout, Helm operation, scaling action or cluster-scoped change, and whenever context, namespace, ownership or rollback is uncertain. The user executes; this reference defines the evidence and the stop conditions.

## Safety ladder

Read-only work may proceed with normal authorization. Each later step needs explicit approval for the named context and namespace.

| Step | Action | What it proves | What it does not prove |
|---|---|---|---|
| 1 | `kubectl config current-context` and `kubectl config view --minify` | Which cluster, user and namespace are selected | That the cluster is reachable or the user is authorized |
| 2 | `kubectl version`, `kubectl api-resources` | Served versions and kinds | That a specific field is valid |
| 3 | `kubectl get`, `describe`, `get -o yaml`, events | Live spec, status, ownership and recent transitions | That the application serves traffic |
| 4 | Render the owning source (Helm template, Kustomize build) | The effective manifest that would be applied | That admission or quota will accept it |
| 5 | `kubectl diff -f <path>` | The server-side difference for the request | That the controller will converge or the app will work |
| 6 | `kubectl apply --dry-run=server -f <path>` | Schema, admission, quota and policy acceptance | Scheduling, image pull, probe success or traffic |
| 7 | Apply in a disposable namespace or cluster | Runtime behavior, readiness, endpoints and rollback | Production data, traffic or capacity |
| 8 | Production apply, rollout or delete | The real change | Executed only by the user or their approved automation |

Do not skip from step 3 to step 8 because the manifest "looks the same as staging".

## Context and namespace guardrails

- Name the cluster, environment, context and namespace in every plan and report.
- Prefer an explicit `--context` and `--namespace` on commands over whatever happens to be current.
- A context name is a label, not proof. Check the server URL or cluster identity in `kubectl config view --minify` without printing credentials.
- Cluster-scoped objects ignore `--namespace`. Identify them before applying: CRDs, ClusterRoles, ClusterRoleBindings, Namespaces, PersistentVolumes, StorageClasses, Nodes and admission configurations are common examples.
- A multi-document file can mix namespaced and cluster-scoped objects; validate each document.
- Require explicit confirmation when a command could delete data, remove a namespace, drain a node, change admission or RBAC, or target production.

## Apply ownership

| Owner | How to change | Do not |
|---|---|---|
| GitOps | Commit to the source, let reconciliation run, watch sync and health | `kubectl edit` or `apply` the live object and expect it to persist |
| Helm | Change values or chart, render, diff, then upgrade through the release owner | Patch live objects outside the release and expect rollback to include them |
| Kustomize | Change the overlay and render the effective output | Apply a hand-edited rendered file as the new source |
| Operator | Change the custom resource | Edit children the operator owns |
| Manual | Adopt into a source first, or follow a documented manual procedure with a rollback | Leave an undocumented live-only change |

Field managers and managed fields show who last wrote a field, but they do not by themselves prove ownership. A controller can own an object without a readable source in the current repository.

## Destructive-action gate

Before agreeing to a destructive action, require all of the following:

- [ ] The exact context and namespace are named and match the intended target.
- [ ] The exact objects are listed, including cluster-scoped objects.
- [ ] The data-loss and availability impact is stated, including PVCs, namespaces and finalizers.
- [ ] A backup, snapshot or restore path exists and has been tested where data is involved.
- [ ] The action is reversible, or the forward-fix path is stated.
- [ ] A named approver accepts the risk.
- [ ] The user, not the agent, runs the command.

If any item is missing, stop and report the gap. Urgency does not replace confirmation.

## Rollback and observation

- Record the current revision, image digest or release revision before the change.
- Define the observation window and the stop condition before the rollout starts.
- Confirm the previous artifact is still available and compatible with any schema or data change.
- For GitOps, know whether reverting the commit or suspending reconciliation is the correct rollback.
- For Helm, know the target revision and whether hooks or migrations run again on rollback.
- For StatefulSets and claims, know whether scaling down or deleting the object deletes data.
- After the change, verify conditions, endpoints, probe results, logs, metrics and a real request path. Do not rely on `kubectl rollout status` alone.

## Reporting an unverified change

State plainly:

- What was inspected and with which command.
- What was rendered or diffed, and the result.
- What was not run, and why.
- What remains unknown because of missing access, a missing environment or an unapproved action.
- Which command the user may run next, with its context and namespace.
- The rollback and the owner who accepts the residual risk.

Never describe a dry run as an apply, a rendered manifest as a deployed workload, or an unrun rollout as successful.

## Sources

Opened 2026-12-08.

- Kubernetes, *Declarative Management of Kubernetes Objects Using Configuration Files* — diff, apply and pruning. https://kubernetes.io/docs/tasks/manage-kubernetes-objects/declarative-config/
- Kubernetes, *Server-Side Apply* — field managers, ownership and conflicts. https://kubernetes.io/docs/reference/using-api/server-side-apply/
- Kubernetes, *kubectl Reference* — context, namespace, diff, apply and dry-run flags. https://kubernetes.io/docs/reference/kubectl/
- Kubernetes, *Object Management* — imperative, declarative and server-side approaches. https://kubernetes.io/docs/concepts/overview/working-with-objects/object-management/
- Kubernetes, *Namespaces* — namespaced versus cluster-scoped objects. https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/
- Kubernetes, *Safely Drain a Node* — voluntary disruption and PDB interaction. https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
- Argo CD, *Auto Sync* — sync, prune and self-healing behavior. https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/
- Flux, *Core Concepts* — reconciliation and drift reversion. https://fluxcd.io/flux/concepts/
