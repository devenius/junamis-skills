# Selection and composition

## When to load this reference

Load when the request spans more than one Kubernetes concern, when the correct child is not obvious, when several layers could own the change, or when you need to decide whether a cross-domain skill is warranted. Do not load all children "to be safe".

## Selection by evidence

Start from the observable failing layer and the artifact the user needs, not from the technology name.

| Evidence or deliverable | Owning skill | Why not the family |
|---|---|---|
| A manifest with a controller, pod template, probes, resources, PDB, scheduling or Service type | `kubernetes-workloads` | The artifact is the workload contract, not cluster selection. |
| Ingress or Gateway returns an error; DNS does not resolve; a NetworkPolicy blocks traffic; endpoints are empty because of routing | `kubernetes-networking` | The failing hop is traffic or policy enforcement. |
| A pod can read Secrets it should not; RBAC is broad; admission rejects a pod; the container runs privileged | `kubernetes-security` | The concern is identity, admission or hardening. |
| A rollout is stuck; HPA does not scale; Helm release state is wrong; capacity or metrics are the question | `kubernetes-operations` | The manifests exist and the task is release or runtime operation. |
| The cluster version, context, ownership, API deprecation or policy stack is unknown | `kubernetes` family | Discovery must precede selection. |
| A request crosses two or more of the above | Family for discovery and sequencing, then the owning children in order | One skill cannot own the whole change without duplicating another. |

### Ambiguous cases

- **Service has no endpoints.** Check labels and targetPort first; if they match, route to `kubernetes-networking` for EndpointSlice, DNS, CNI or policy.
- **Pods are Pending.** Check requests, quota and node capacity first (`kubernetes-workloads`); route to `kubernetes-operations` if the cluster has no capacity or autoscaler response is the issue.
- **Readiness fails.** The probe is a workload concern; the dependency it checks may belong to `observability` or another service team.
- **A NetworkPolicy exists but traffic flows.** The object is valid; enforcement belongs to `kubernetes-networking` and the CNI.
- **A manual edit disappears.** Ownership is a family concern; the fix belongs to the GitOps, Helm or operator layer.
- **A rollout was healthy but users see errors.** Use `kubernetes-operations` and `observability`; do not rewrite the manifest without evidence.

## Ownership layers

| Layer | Signs | Safe change | Risk if bypassed |
|---|---|---|---|
| GitOps controller (Argo CD, Flux) | Application or Kustomization CRs, reconciliation status, managed fields, drift reverts | Change the Git source and let reconciliation run; observe sync and health | Manual edits are reverted; pruning may delete objects. |
| Helm | Release Secret or ConfigMap, chart labels, `helm history`, rendered values | Change values or chart, render and diff, then let the release owner upgrade | Release state and live objects diverge; rollback may target the wrong revision. |
| Kustomize | `kustomization.yaml`, overlays, common labels and name prefixes | Change the overlay and render the effective output | The applied YAML differs from the source; patches are lost. |
| Operator | CRDs, custom resources, controller pods, finalizers | Change the custom resource and let the operator reconcile | Direct child edits are overwritten; deletion may block on finalizers. |
| Manual | No controller owner, ad hoc labels, `kubectl` managed fields | Adopt into a source first, then change declaratively | Undocumented drift and no rollback path. |

When two layers appear to own the same object, stop and resolve ownership before proposing a change. Applying through the wrong layer creates a fight that looks like a bug.

## Composition with other domains

| Need | Skill | Boundary |
|---|---|---|
| Image identity, entrypoint, non-root runtime | `docker`, `docker-images`, `docker-security` | Kubernetes consumes the image; it does not build or scan it here. |
| Cluster provisioning, node pools, load balancers, cloud identity | `cloud`, `terraform` | Workload operation starts after the cluster exists. |
| CI build, image promotion, release identity | `devops-ci-cd`, `devops-release` | The cluster receives an artifact; it does not own the pipeline. |
| Deploy verification and environment parity | `devops-deployment`, `devops-environments` | The family names the cluster and namespace; verification belongs there. |
| DNS, TLS and routing outside the cluster | `networking` (planned) | Fall back to this skill's method and record the gap. |
| Threat model, secret lifecycle, supply chain | `security`, `security-secrets`, `security-supply-chain` | The cluster enforces policy; it does not define the organization's threat model. |
| Metrics, logs, traces, SLOs | `observability`, `reliability` | The cluster exposes signals; alert design and SLOs belong there. |
| Node, cgroup, disk and packet diagnosis | `linux`, `linux-networking`, `linux-storage` | Host-level causes are outside the Kubernetes API. |

Do not load a cross-domain skill only because it is adjacent. Load it when the task needs its artifact or decision.

## Sequencing a cross-capability change

1. Establish cluster, API version, context and namespace.
2. Establish ownership for every object in scope.
3. Define the workload contract first: controller, image, pod template, probes, resources, Service selector and termination.
4. Add routing and policy only after the selector and ports are fixed.
5. Add identity and admission changes with `kubernetes-security`; do not bundle them into a workload diff without review.
6. Plan rollout and rollback with `kubernetes-operations`.
7. Validate each layer server-side; a successful workload dry run does not prove an Ingress or policy will be accepted.
8. Report the sequence and the boundary between layers.

## Anti-patterns

- Loading every child of the family for one manifest change.
- Treating a related skill as a transitive dependency.
- Letting the family re-teach probe, RBAC, Ingress or Helm mechanics.
- Selecting a child by keyword ("Service" therefore networking) instead of by the failing layer.
- Changing a live object because the owning source is inconvenient.
- Bundling security, routing and rollout changes into one unreviewable diff.

## Sources

Opened 2026-12-08.

- Kubernetes, *Kubernetes Components* — control plane, node components and add-ons. https://kubernetes.io/docs/concepts/overview/components/
- Kubernetes, *Controllers* — desired state, reconciliation and control loops. https://kubernetes.io/docs/concepts/architecture/controller/
- Kubernetes, *Owners and Dependents* — owner references and garbage collection. https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/
- Kubernetes, *Recommended Labels* — shared label vocabulary for tooling. https://kubernetes.io/docs/concepts/overview/working-with-objects/common-labels/
- Helm, *Docs Home* — chart and release model. https://helm.sh/docs/
- Argo CD, *Auto Sync* — desired versus live state and self-healing. https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/
- Flux, *Core Concepts* — sources, reconciliation and Kustomization. https://fluxcd.io/flux/concepts/
