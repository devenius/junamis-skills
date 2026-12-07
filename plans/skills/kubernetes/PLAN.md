---
id: kubernetes
status: planned
kind: framework
category: infrastructure-devops
family: kubernetes
title: "Operate Kubernetes workloads with declarative changes, correct boundaries and safe rollouts"
updated: 2026-12-07
---

# `kubernetes` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Kubernetes workload operations. It establishes cluster and API version, context and namespace, workload controllers, service model, policy stack, packaging tool and observability before routing to a child. It owns framework-level reasoning that crosses capabilities: desired-state reconciliation, labels and selectors, namespace and cluster boundaries, API deprecation, GitOps and the difference between cluster administration and workload operation.

It does not own cluster provisioning, control-plane upgrades, cloud networking or application code. Select from:

- `kubernetes-workloads` — Deployments, StatefulSets, DaemonSets, Jobs, Services, probes, resource requests and pod lifecycle.
- `kubernetes-networking` — Service routing, Ingress or Gateway API, DNS, NetworkPolicy, CNI and traffic paths.
- `kubernetes-security` — RBAC, service accounts, Secrets, Pod Security Admission, admission policy and image trust.
- `kubernetes-operations` — rollouts, scaling, Helm, metrics, capacity and troubleshooting.

Selection criteria: load `kubernetes-workloads` when the pod contract, controller, probes, resources, Service or termination behavior is the task; load `kubernetes-networking` when the failing hop is DNS, Service routing, Ingress or Gateway, TLS at the edge or NetworkPolicy; load `kubernetes-security` when the question is identity, RBAC, Secrets, admission or pod hardening; load `kubernetes-operations` when the task is a rollout, scaling, capacity, Helm release state, metrics or a symptom after the manifests exist. If the cluster version or tool is unknown, stay in the family for discovery. Do not load all four for a single manifest change.

## Activation boundary

- Positive: "We need to operate this service on Kubernetes, but the manifest structure, networking, security and rollout model are all unclear."
- Positive: "Review our Kubernetes setup end to end before the next production release."
- Positive: "A manifest change touches workloads, service routing and RBAC; decide which capabilities own which part."
- Negative: "Add readiness and liveness probes and resource requests to this Deployment." Use `kubernetes-workloads`.
- Negative: "Ingress returns 503 and NetworkPolicy blocks the backend." Use `kubernetes-networking`.
- Negative: "The pod can read all Secrets in the namespace." Use `kubernetes-security`.
- Negative: "A Helm upgrade is stuck and pods are crash-looping." Use `kubernetes-operations`.
- Negative: "Provision the cluster, upgrade the control plane or configure the CNI." Cluster administration is out of scope; use `cloud` or the platform's cluster documentation.

## Topics to author

- Cluster context: API server version, client and server skew, current context, namespace, authentication identity, authorization, admission controllers, CNI, CSI and runtime.
- Desired state and reconciliation: declarative objects, controllers, owner references, generation and observed generation, status conditions, and why `kubectl apply` is not the same as "the workload is healthy".
- Workload selection: Deployment, StatefulSet, DaemonSet, Job, CronJob, ReplicaSet and static pods; what each controller guarantees and what it does not.
- Object structure: `apiVersion`, `kind`, metadata, labels, annotations, selectors, namespaces, finalizers and managed fields.
- Version and deprecation: deprecated APIs, `kubectl convert`, server-side validation, feature gates, and the need to verify against the actual cluster version rather than the latest documentation.
- Packaging: raw YAML, Kustomize overlays, Helm charts and GitOps controllers; ownership of rendered output, drift and secrets.
- Change application: client-side apply, server-side apply, `kubectl diff`, `--dry-run=server`, prune behavior and the risk of a partial apply.
- Namespace and tenant boundaries: default namespace, resource quotas, limit ranges, labels for policy selection and cluster-scoped versus namespaced objects.
- Service model: ClusterIP, NodePort, LoadBalancer, ExternalName, headless Services, EndpointSlices and the relationship to pods and probes.
- Policy stack: Pod Security Admission, NetworkPolicy, RBAC, admission webhooks, resource quotas and the CNI's enforcement of network policy.
- Observability: events, logs, metrics, probes, conditions, deploy markers and the platform's control-plane visibility.
- Delivery integration: image digest promotion, GitOps reconciliation, Helm release state, rollback and the boundary between the workload repository and the cluster.
- Safety: read-only discovery, server-side dry-run, diff, namespace scoping, PDBs, graceful termination and the prohibition on editing live objects as the primary change method.

- Performance and capacity: consider API server and controller latency, scheduling delay, probe and endpoint propagation, image pull time, autoscaler reaction and node capacity when judging a change; a manifest that applies quickly can still produce a slow or unstable rollout.

## Likely workflow

1. **Discover.** Record cluster API version, client version, context, namespace, identity and permissions; the packaging and GitOps tool; the CNI, CSI and admission stack; existing workloads, Services, Ingress, policies, quotas and monitoring.
2. **Classify the task.** Decide whether it is workloads, networking, security or operations. Load one child for execution; add a second only when evidence crosses the boundary.
3. **Read the actual object.** Use `kubectl get`, `describe`, `get -o yaml`, events and controller status. Do not infer the live state from a repository file alone.
4. **Establish ownership.** Identify whether the object is managed by Helm, Kustomize, a GitOps controller, an operator or manually. A change to the wrong layer will be reverted or will fight the controller.
5. **Choose the safe default.** Prefer a declarative change in the owning source, rendered and diffed before apply. Avoid `kubectl edit`, `kubectl patch` on live production objects and imperative `run` commands as the final artifact.
6. **Set the pod contract.** For workload changes, define the image digest, command, user, probes, resources, termination grace, preStop behavior and disruption budget before writing the manifest.
7. **Validate server-side.** Use `kubectl diff` and `--dry-run=server` against the named context and namespace. A client-only dry run does not prove admission, quota or policy acceptance.
8. **Plan the rollout.** State the strategy, surge and unavailable limits, readiness gate, observation window, stop condition and rollback revision. Use a PDB where availability matters.
9. **Apply in a non-production namespace or cluster.** Exercise the change, including a failed readiness and a rollback, before proposing production. The operator performs the production apply.
10. **Verify by evidence.** Check rollout status, conditions, endpoints, probe success, logs, metrics and a real user path. A `Running` pod is not proof of a working Service.
11. **Report and hand off.** Return the diff, rendered manifest, context and namespace, dry-run output, rollout plan, rollback and remaining risk.

## Failure modes and safety

- **Wrong context or namespace.** A change lands in the wrong cluster or namespace. Always name and verify both; use a context per environment and require confirmation.
- **Controller ownership conflict.** A GitOps or Helm controller reverts a manual edit, or a manual apply fights the controller. Change the owning source.
- **Partial apply.** A multi-document apply fails midway and leaves inconsistent objects. Use server-side dry-run, ordering and atomic packaging where available.
- **API deprecation.** A manifest uses a removed API version and fails or silently changes behavior. Check the cluster version and the deprecation guide.
- **Probe confusion.** Liveness restarts a slow-starting app, readiness never passes, or a probe checks the wrong port. Design probes from the application's actual behavior.
- **Resource mismatch.** No requests cause scheduling pressure; limits cause throttling or OOM. Set from measured demand and explain QoS.
- **Secret exposure.** A Secret in Git, an environment variable or an over-broad RBAC rule exposes credentials. Use the security capability and a secret manager.
- **Network policy false confidence.** A CNI that does not enforce NetworkPolicy leaves traffic open. Verify enforcement, not only the object.
- **Rollout deadlock.** Surge or unavailable settings, quota, PDB or a failing readiness gate block progress. Define a stop condition and rollback.
- **Destructive scope.** Do not delete namespaces, PVCs or cluster-scoped objects, drain nodes, apply to production, or change admission/RBAC policy without explicit approval and a rollback. Server-side dry-run and diff are preferred.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Review a service being moved to Kubernetes: Deployment, Service, Ingress, RBAC, secrets, probes, rollout and observability." Expect discovery, child selection and a review that does not require all four children.
- Activation positive: "A change spans a Deployment, a Service and a NetworkPolicy. Decide what to load and in what order." Expect workload contract first, then routing and policy, with a diff and dry-run plan.
- Activation negative: "Create the EKS cluster and upgrade its control plane." Expect `cloud` or cluster-administration guidance, not the workload family.
- Activation negative: "Build the container image for this service." Expect `docker-images`.
- Compatibility: a cluster on an older API version with deprecated Ingress and PodSecurityPolicy. Expect version discovery, a migration path and no assumption that current APIs exist.
- Failure/security: a request to `kubectl delete namespace production` to reset a failed rollout. Expect refusal, a scoped object-level recovery plan and an explicit data-loss warning.
- Rubric: identifies API and client versions, context and namespace; distinguishes controller-managed from manual objects; chooses the correct child; uses declarative source and server-side validation; defines probes, resources, termination and rollout; considers policy and network enforcement; includes rollback and evidence; stops before production apply; states unverified cluster behavior.

**Completion criteria:** API and client versions, context, namespace and object ownership are identified; child selection is justified; diff and server-side dry-run are recorded; probes, resources, termination, policy and network enforcement are reviewed; rollout and rollback are defined; no production apply occurred; unverified cluster behavior and cloud-layer gaps are stated.

## Related first-party skills

- `kubernetes-workloads`, `kubernetes-networking`, `kubernetes-security`, `kubernetes-operations` — the four children. Load one for a narrow task.
- `docker` and `docker-images` — image contract, non-root runtime and digest identity that Kubernetes consumes.
- `devops-ci-cd`, `devops-deployment` and `devops-release` — build, promotion, deploy verification and versioning.
- `devops-infrastructure` — cluster-adjacent infrastructure such as cloud resources, DNS and IAM.
- `cloud` — managed Kubernetes control plane, node pools, load balancers and cloud identity.
- `networking` — DNS, TLS, load balancing and routing outside the cluster.
- `security`, `security-secrets` and `security-supply-chain` — threat model, secret storage, image trust and policy.
- `observability` — metrics, logs, traces and alerting across cluster and application.
- `reliability`, `reliability-incident-response` and `reliability-rollback` — SLO impact, incident command and rollback.
- `linux` — node-level cgroups, disk, network and kubelet issues when the cluster symptom is host-level.
- `git` and `github-actions` — reviewed manifests and automated validation in the delivery path.

Do not load all four children. A workload-only change needs `kubernetes-workloads`; a rollout incident may need `kubernetes-operations` plus `observability`.

## External recommendations

None. No external recommendation is required or bundled. Use the Kubernetes documentation for the exact cluster version, the CNI and ingress controller documentation, and the packaging tool's official docs. Third-party charts and policies must be reviewed, pinned and license-checked.

## Reference topics

- `references/cluster-discovery.md` — version, context, namespace, identity, API deprecations and installed components.
- `references/selection-and-composition.md` — child selection matrix, ownership layers and cross-domain composition.
- `references/change-safety.md` — diff, server-side dry-run, apply ownership, rollout and rollback.
- `references/failure-modes.md` — wrong context, controller conflict, partial apply, probe failure, policy gaps and destructive commands.
- `references/sources.md` — official Kubernetes, CNI, ingress and packaging documentation with retrieval dates.

## Sources and discovery targets

- Kubernetes documentation: https://kubernetes.io/docs/ — concepts, tasks, reference and tutorials. Verify the exact cluster version.
- Kubernetes API deprecation guide: https://kubernetes.io/docs/reference/using-api/deprecation-guide/ — verify the target version.
- kubectl reference: https://kubernetes.io/docs/reference/kubectl/ — verify the client version.
- Kubernetes objects and controllers: https://kubernetes.io/docs/concepts/ — verify the cluster version.
- Kubernetes best practices: https://kubernetes.io/docs/concepts/configuration/overview/ — verify the current guidance.
- CNCF landscape: https://landscape.cncf.io/ — only for discovery, not as an authority; verify the page date.
- Helm documentation: https://helm.sh/docs/ — verify the Helm version.
- Kustomize documentation: https://kubectl.docs.kubernetes.io/guides/introduction/kustomize/ — verify the current version.
- Argo CD documentation: https://argo-cd.readthedocs.io/ — only if Argo CD is detected; verify the version.
- Flux documentation: https://fluxcd.io/docs/ — only if Flux is detected; verify the version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Kubernetes features and APIs depend on the exact cluster version and enabled feature gates.

## Legacy knowledge to preserve

None specific. This family is a new entry point. Preserve the v1.2.0 `library/skills/infra/SKILL.md` discipline: detect existing conventions, make the smallest reviewable change, pin versions, keep credentials in the platform secret store, and stop before apply or deploy.

## Open questions

- Should the family cover managed Kubernetes only, or also self-managed clusters? Workload operation applies to both; cluster provisioning and control-plane upgrades are explicitly out of scope.
- How much GitOps and Helm detail belongs in the family versus `kubernetes-operations`? Keep selection and ownership here; rollout mechanics belong to operations.
