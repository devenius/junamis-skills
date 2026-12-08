---
name: kubernetes
description: "Establish the Kubernetes cluster, API version, context, namespace, object ownership and policy stack before workload work, then route to workloads, networking, security or operations. Use for end-to-end review, cross-capability changes, API deprecation questions and child selection. Discovery is read-only; the user runs kubectl apply, delete, rollout, Helm, scaling and cluster changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kubernetes
  category: infrastructure-devops
  kind: framework
---

# Kubernetes

## Purpose and activation

Outcome: a named cluster whose API version, context, namespace, identity, object ownership, installed components and policy stack are recorded, with one owning capability selected from evidence rather than guesswork.

This family is the entry point when the request is broad, crosses capability boundaries, or depends on facts about the cluster that have not been established yet. It owns framework-level reasoning: desired-state reconciliation, namespace and cluster boundaries, the Service exposure model, the policy stack, packaging and GitOps ownership, API deprecation and change safety. It selects children; it does not re-teach their manifest or troubleshooting procedures.

Activate for:

- "Review our Kubernetes setup end to end before the next production release."
- "We are moving this service to Kubernetes and the workload, routing, identity and rollout model are all unclear."
- "A change touches a Deployment, a Service, a NetworkPolicy and an RBAC rule; decide what owns which part."
- "The manifests work on the old cluster but not on the new one" when the API version or installed components are suspect.
- "Which Kubernetes skill applies?" when the concern is not yet narrowed.
- A question about cluster context, namespace boundaries, controller ownership, Service exposure, policy enforcement or the packaging and GitOps tool.

## When not to use

- **The pod contract is the task.** Use `kubernetes-workloads` for controller choice, pod template, labels and selectors, probes, requests and limits, QoS, PDB, scheduling, termination and Service type.
- **The failing hop is traffic.** Use `kubernetes-networking` for Service routing, EndpointSlices, DNS, Ingress or Gateway API, TLS at the edge, CNI and NetworkPolicy enforcement.
- **The task is identity, secrets or admission.** Use `kubernetes-security` for RBAC, service accounts, token projection, Secrets, external secret stores, Pod Security Standards, admission policy and image trust.
- **The task is a rollout, scaling or release state.** Use `kubernetes-operations` for rollout and rollback, HPA/VPA, quotas, Helm or Kustomize release state, metrics, events and structured troubleshooting.
- **The task is provisioning or upgrading the cluster.** Use `cloud` for a managed control plane, node pools, load balancers and cloud identity, and `terraform` for infrastructure as code. Control-plane and node upgrades are cluster administration, not workload operation.
- **The task is the container image.** Use `docker-images`; this family consumes an image identity and does not build it.
- **The task is application code or configuration.** Use the owning language or framework skill.
- **The task is host-level diagnosis.** Use `linux` and its children for kernel, cgroup, disk and node networking beneath the kubelet.
- **You are asked to apply, delete, scale, drain, upgrade or change policy without approval.** Stop at a reviewed plan and name the exact command the user may run.

## Project discovery

Read-only discovery comes first. Record what was inspected, what the user reported and what remains unknown. Do not substitute the reference version anchors for the installed versions.

| Area | What to establish |
|---|---|
| Cluster identity | Provider or distribution, cluster name, environment, region or zone, and whether it is managed or self-managed. |
| API version | `kubectl version` client and server versions, the server's minor, and any skew between client, server and nodes. |
| Context and namespace | `kubectl config current-context`, the cluster and user it resolves to, the effective namespace and every namespace the change touches. |
| Identity and authorization | The authenticated user or service account, its groups, and whether it can read the target objects; never assume admin. |
| API surface | `kubectl api-resources`, `kubectl api-versions`, available CRDs and the served version of each object kind. |
| Admission and policy | Pod Security Admission labels, validating or mutating webhooks, policy engines, ResourceQuota and LimitRange. |
| Networking stack | CNI and whether it enforces NetworkPolicy, kube-proxy or eBPF datapath, CoreDNS, ingress controller or Gateway API implementation. |
| Storage | CSI driver, StorageClasses, default class, access modes, snapshot support and reclaim policy. |
| Packaging and GitOps | Raw YAML, Kustomize, Helm version, Argo CD or Flux, the owning repository and the reconciliation interval. |
| Object ownership | Whether each live object is managed by GitOps, Helm, Kustomize, an operator or manually; managed fields and owner references. |
| Workload inventory | Deployments, StatefulSets, DaemonSets, Jobs, CronJobs, Services, Ingress or Gateway, PDBs and their health. |
| Node-managed pods | Static pods and mirror pods, the kubelet manifest path and whether any workload deliberately bypasses the API server. |
| Observability | Metrics-server or another metrics source, logs, events, traces, dashboards and deploy markers. |
| Change context | Environment, freeze window, approver, rollback target, data-loss boundary and acceptance evidence. |

If the API server is unreachable, work from repository files and reported versions, and mark every live-state claim as inferred.

## Workflow

1. **Freeze cluster identity.** Record provider, cluster, environment, context, user, API server version, client version and namespace. Confirm the context resolves to the intended cluster before reading anything; a familiar context name is not proof.
2. **Establish the API surface.** List served resources and versions. Check that every kind and field in the proposed manifest is served by this cluster, including CRDs, ingress classes and autoscaling APIs. Use `kubectl explain` for the installed schema rather than the latest documentation.
3. **Read the live object.** Use `kubectl get`, `describe`, `get -o yaml`, events and controller status. Compare `metadata.generation` with `status.observedGeneration` and read conditions. Do not infer live state from a repository file.
4. **Establish ownership.** Identify the layer that will reconcile or revert the object: GitOps controller, Helm release, Kustomize overlay, operator or manual apply. A change to the wrong layer will be reverted or will fight the controller.
5. **Classify the concern.** Separate workload contract, traffic path, identity and policy, and release operation. Name the evidence for the classification, not only the symptom.
6. **Select one child.** Use the table below. Add a second only when new evidence crosses the boundary; never load all four for one narrow change.
7. **Define the change boundary.** Name the exact context, namespace, objects, packaging source and rendered output. State what is out of scope and what must not be deleted.
8. **Plan server-side validation.** Prefer a declarative change in the owning source, rendered and diffed before apply. `kubectl diff` and `--dry-run=server` exercise admission, quota, schema and policy; a client-only dry run does not.
9. **Plan the rollout and rollback.** State the strategy, observation window, stop condition, rollback revision and data-loss boundary. The child that owns the object supplies the mechanics.
10. **Hand off execution.** The user runs `kubectl apply` or `delete`, rollouts, Helm, scaling and any cluster change. Do not claim a command, rollout or probe test ran unless its output was observed.
11. **Verify by evidence.** Ask for rollout status, conditions, endpoints, probe results, logs, metrics and a real request through the Service. A `Running` pod is not proof of a working route.
12. **Report.** Return cluster and API version, context, namespace, object ownership, selected child, rendered diff or dry-run output, rollout and rollback plan, checks actually run, and remaining risk.

### Framework model

| Model | What the family establishes | Where the detail goes |
|---|---|---|
| Desired state | Objects declare intent; controllers reconcile actual to desired. Generation, observed generation, conditions and events show progress, not health by themselves. | Child procedure for the specific controller. |
| Controller ownership | A controller owns the pods it creates; deleting or editing a child directly is usually reverted. Owner references and labels prove the chain. | `kubernetes-workloads`, `kubernetes-operations`. |
| Service exposure | A Service gives a stable DNS name and, for most types, a virtual IP to a selected set of pods. Type, selector, ports and endpoints are the workload contract; L7 routing and policy are separate. | `kubernetes-workloads`, `kubernetes-networking`. |
| Policy stack | Pod Security Admission, RBAC, NetworkPolicy, ResourceQuota and admission webhooks apply independently. An object existing does not prove enforcement. | `kubernetes-security`, `kubernetes-networking`. |
| Packaging | Raw YAML, Kustomize overlays, Helm charts and GitOps controllers differ in rendered output, drift behavior, secrets and rollback. | `kubernetes-operations` for release mechanics; this family for ownership. |
| Cluster boundary | Namespaced objects versus cluster-scoped objects, default namespace, tenant quotas and cluster-wide policy are different blast radii. | `kubernetes-security` and cluster administration. |

### Choosing a child

| Child | Load when | Keep out when |
|---|---|---|
| `kubernetes-workloads` | Controller choice, pod template, labels and selectors, probes, requests and limits, QoS, PDB, scheduling, termination or Service type is the task. | The manifests exist and the failure is routing, identity, policy or a release operation. |
| `kubernetes-networking` | DNS, Service routing, EndpointSlices, Ingress or Gateway, TLS at the edge, CNI or NetworkPolicy enforcement is the task. | The only issue is a label, selector or targetPort in the workload object. |
| `kubernetes-security` | RBAC, service accounts, Secrets, admission, Pod Security Standards, security context, seccomp or AppArmor, image trust is the task. | The question is ordinary workload configuration or traffic flow. |
| `kubernetes-operations` | Rollout, rollback, HPA/VPA, capacity, quotas, Helm or Kustomize release state, metrics, events or post-deploy troubleshooting is the task. | The object contract has not been defined yet, or the cluster itself must be provisioned. |

If evidence spans two children, state the sequence and why. A workload contract normally precedes routing and policy review; a failed rollout normally needs operations plus observability, not a manifest rewrite.

## Correctness, security, performance and operations

**Correctness**

- API version, kind and field availability are properties of the target cluster. A manifest copied from current documentation may be invalid on an older minor or may silently change behavior.
- `kubectl apply` reports that the API accepted a change, not that the controller reconciled it or that the application works.
- Read `status.conditions`, `observedGeneration`, events and endpoints together. A Ready condition can be stale while a new generation is still rolling out.
- Selectors are immutable in several controllers and are matched by Services and policies. Overlapping selectors let controllers fight over the same pods.
- A server-side dry run proves admission, schema and quota acceptance for that request; it does not prove scheduling, image pull, probe success or runtime behavior.
- Record the exact object identity: group, version, kind, namespace and name. A same-named object in another namespace is a different object.

**Security**

- Discovery is read-only. Use a read-only identity where possible and do not widen permissions to "just check" a namespace.
- Never print Secret data, token values, kubeconfig credentials or full environment dumps. Record names, keys and metadata only.
- Context and namespace are security boundaries. A wrong context can apply a valid manifest to the wrong cluster; require explicit confirmation for every destructive or production-scoped action.
- Policy objects are not enforcement. Confirm the CNI enforces NetworkPolicy, the admission controller is active and the RBAC rule is bound, rather than assuming the YAML is effective.
- Do not install or execute third-party manifests, charts, operators or policies without review, pinning and license checks.

**Performance and capacity**

- Judge a change by API server and controller latency, scheduling delay, probe and endpoint propagation, image pull time, autoscaler reaction and node headroom, not only by how fast `apply` returns.
- A manifest can apply in milliseconds and still produce a slow or unstable rollout. Name the observation window.
- Do not quote performance, capacity or savings numbers that were not measured in this environment.

**Operations**

- Name the environment and cluster in every claim. A staging or disposable-namespace result is not a production guarantee.
- Establish the change window, approver, freeze state and rollback target before proposing production.
- GitOps and Helm own desired state. Manual edits to live objects create drift and are reverted; change the owning source instead.
- Keep the previous known-good revision and its data compatibility visible until the new revision passes its window.
- Record the deploy marker so logs, metrics and events can be read against the change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong context or namespace | A valid manifest lands in the wrong cluster or namespace | Stop, record the actual context and namespace, assess what changed, and require explicit confirmation before any cleanup |
| Controller ownership conflict | A manual edit disappears or keeps reappearing | Identify the GitOps, Helm, Kustomize or operator owner, change the source, and reconcile deliberately |
| Partial apply | A multi-document apply fails midway and leaves inconsistent objects | Inspect every object and event, use server-side dry run and ordering, and complete or roll back the set as a unit |
| Removed API version | Apply fails with no matching kind, or behavior changes after an upgrade | Read the deprecation guide for the target minor, convert the manifest, and validate against the served API |
| Policy false confidence | A NetworkPolicy or admission policy exists but traffic or pods are not restricted | Verify CNI enforcement, admission mode and bindings; treat the object alone as unproven |
| Probe confusion | Liveness restarts a slow app, readiness never passes, or the probe checks the wrong port | Hand to `kubernetes-workloads`; design probes from measured application behavior |
| Resource mismatch | Pods stay Pending, CPU is throttled or containers are OOMKilled | Review requests, limits, QoS, quota and node capacity with measured demand |
| Secret exposure | Credentials appear in Git, a manifest, an environment dump or logs | Treat as disclosed, revoke and rotate first, then move to the approved secret mechanism with `kubernetes-security` |
| Rollout deadlock | Surge, quota, PDB or a failing readiness gate blocks progress | Define the stop condition, inspect events and capacity, and roll back or adjust with `kubernetes-operations` |
| Destructive scope | A namespace, PVC, node drain or cluster-scoped object is proposed as a quick reset | Refuse without explicit approval, name the data-loss boundary and prefer object-level recovery |

When blocked, report the cluster, namespace, object, what could not be inspected, why, the risk that remains and which access or decision would unblock it. Never present an unrun command or rollout as passed.

## Verification and completion criteria

Read-only checks, run only with permission and always against a named context:

- `kubectl config current-context` and `kubectl config view --minify` — the cluster, user and namespace actually selected.
- `kubectl version` — client and server versions, and the skew between them.
- `kubectl api-resources` and `kubectl api-versions` — served kinds, groups and versions, including CRDs.
- `kubectl get`, `describe`, `get -o yaml` and `get events` — live spec, status, conditions, ownership and recent transitions.
- `kubectl diff -f <path>` — the server-side difference the change would make, before any apply.
- `kubectl apply --dry-run=server -f <path>` — schema, admission, quota and policy acceptance; not runtime success.

Complete when:

1. Cluster, environment, context, namespace, identity and API server version are recorded or explicitly unknown.
2. The served API versions for every proposed kind are confirmed against the cluster.
3. Object ownership and the packaging or GitOps layer are identified.
4. One child is selected with evidence, or the cross-child sequence is justified.
5. The change boundary, server-side validation, rollout, rollback and data-loss boundary are stated.
6. Checks actually run are distinguished from inferred or unverified claims.
7. The pending apply, delete, rollout, Helm, scaling or cluster change is named and left to the user.
8. Residual risk, cloud-layer gaps and the accepting owner are stated.

## Related first-party skills

- Children: `kubernetes-workloads`, `kubernetes-networking`, `kubernetes-security`, `kubernetes-operations` — select by the table above; do not load all four.
- `docker`, `docker-images`, `docker-security` — image identity, non-root runtime, entrypoint and provenance that Kubernetes consumes.
- `devops`, `devops-ci-cd`, `devops-deployment`, `devops-release`, `devops-environments` — delivery path, release identity, deploy verification and environment parity.
- `cloud` — managed control plane, node pools, load balancers, storage classes and cloud identity.
- `terraform` — cluster-adjacent infrastructure and node-pool definitions as code.
- `networking` (planned) — DNS, TLS, load balancing and routing outside the cluster.
- `linux`, `linux-networking`, `linux-storage`, `linux-system` — node, cgroup, disk and packet-level diagnosis beneath the kubelet.
- `security`, `security-secrets`, `security-supply-chain` — threat framing, credential lifecycle and image trust.
- `observability`, `reliability`, `reliability-incident-response`, `reliability-rollback` — signals, SLO impact, incident command and rollback.
- `git`, `github-actions` — reviewed manifests and automated validation in the delivery path.

Load only the skill that owns the next layer. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. No third-party skill, manifest, chart, operator, policy bundle or script is recommended or bundled. Kubernetes, CNI, ingress, packaging and GitOps documentation for the detected versions is authoritative; this skill and its references are the first-party fallback. Any external artifact must be reviewed, pinned, license-checked and scanned before use.

## Sources

Opened 2026-12-08 unless stated otherwise. Page banners can change; re-check against the installed cluster and client.

- Kubernetes, *Deployments* — declarative updates, ReplicaSets, rollout status and revision history. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- Kubernetes, *Pod Lifecycle* — pod and container states, conditions, restart behavior and termination. https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Kubernetes, *Objects In Kubernetes* — object model, names, labels, namespaces, ownership and finalizers. https://kubernetes.io/docs/concepts/overview/working-with-objects/
- Kubernetes, *Kubernetes Object Management* — imperative, declarative and server-side approaches. https://kubernetes.io/docs/concepts/overview/working-with-objects/object-management/
- Kubernetes, *Declarative Management of Kubernetes Objects Using Configuration Files* — `kubectl diff`, apply and pruning behavior. https://kubernetes.io/docs/tasks/manage-kubernetes-objects/declarative-config/
- Kubernetes, *Server-Side Apply* — field managers, ownership and conflicts. https://kubernetes.io/docs/reference/using-api/server-side-apply/
- Kubernetes, *Deprecated API Migration Guide* — removed versions per minor and replacement APIs. https://kubernetes.io/docs/reference/using-api/deprecation-guide/
- Kubernetes, *Kubernetes Deprecation Policy* — API stability tracks and removal windows. https://kubernetes.io/docs/reference/deprecation-policy/
- Kubernetes, *Version Skew Policy* — supported client, server and node skew. https://kubernetes.io/releases/version-skew-policy/
- Kubernetes, *Pod Security Standards* — privileged, baseline and restricted profiles. https://kubernetes.io/docs/concepts/security/pod-security-standards/
- Kubernetes, *Pod Security Admission* — enforce, audit and warn modes and namespace labels. https://kubernetes.io/docs/concepts/security/pod-security-admission/
- Kubernetes, *kubectl Reference* — context, namespace and discovery commands. https://kubernetes.io/docs/reference/kubectl/
- Helm, *Docs Home* — packaging model and versioned CLI behavior; banner showed 4.3.1. https://helm.sh/docs/
- Kustomize, *Introduction* — overlays, bases and rendered output. https://kubectl.docs.kubernetes.io/guides/introduction/kustomize/
- Argo CD, *Auto Sync* — desired versus live state, pruning and self-healing. https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/
- Flux, *Core Concepts* — GitOps, sources, reconciliation and Kustomization. https://fluxcd.io/flux/concepts/
- Reference anchors checked 2026-12-08 — Kubernetes 1.37.3, 1.36.7 and 1.35.11 with supported minors 1.37, 1.36 and 1.35, plus Helm 4.3.3. These are orientation only; discover the installed versions and served APIs.

## Reference map

| File | Load when |
|---|---|
| [Cluster discovery](references/cluster-discovery.md) | You need API version, context, namespace, identity, installed components or CRD discovery before judging a change. |
| [Selection and composition](references/selection-and-composition.md) | You must choose a child, identify the owning layer, or decide which cross-domain skills the task actually needs. |
| [Change safety](references/change-safety.md) | You are preparing a diff, server-side dry run, rollout, rollback or destructive-action confirmation. |
| [Failure modes](references/failure-modes.md) | The cluster behaves unexpectedly and you must separate context, ownership, API, policy, workload and capacity causes. |
| [Sources](references/sources.md) | You need the dated source register and the rule for re-checking a version-specific claim. |
