---
id: kubernetes-workloads
status: planned
kind: capability
category: infrastructure-devops
family: kubernetes
title: "Define Kubernetes workloads with correct controllers, probes, resource requests and pod lifecycle"
updated: 2026-12-07
---

# `kubernetes-workloads` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the pod and workload contract: choosing Deployment, StatefulSet, DaemonSet, Job or CronJob; pod template, labels and selectors; container command, ports and environment; startup, readiness and liveness probes; resource requests and limits; security context basics; termination grace and preStop; Service type and endpoint selection; disruption budgets and scheduling constraints.

It does not own Ingress, NetworkPolicy or DNS (`kubernetes-networking`), RBAC, Secrets and admission policy (`kubernetes-security`), rollout strategy, autoscaling or Helm (`kubernetes-operations`), or cluster provisioning. It defines the object that operations then rolls out and troubleshoots.

## Activation boundary

- Positive: "Write a Deployment and Service for this image with startup, readiness and liveness probes and sensible resource requests."
- Positive: "A readiness probe never passes because it checks the wrong path and port; fix the pod contract."
- Positive: "Choose between a Deployment and a StatefulSet for a service with persistent identity."
- Positive: "The pod receives SIGTERM but connections drop during rollout; add preStop, grace and a PDB."
- Negative: "Ingress returns 502 and the backend Service has no endpoints because of a NetworkPolicy." Use `kubernetes-networking`; use this plan only if labels or selectors are wrong.
- Negative: "The pod can read every Secret in the namespace." Use `kubernetes-security`.
- Negative: "Configure a Helm chart and a canary rollout." Use `kubernetes-operations`.
- Negative: "The node is under DiskPressure and evicting pods." Use `kubernetes-operations` or `linux-storage`.

## Topics to author

- Controller selection: Deployment for stateless replicated pods, StatefulSet for stable identity and ordered storage, DaemonSet for per-node agents, Job and CronJob for finite work; what each guarantees about identity, ordering and replacement.
- Pod template: containers, init containers, sidecars, commands and args, ports, environment, volumes, service account, restart policy and `terminationGracePeriodSeconds`.
- Labels, selectors and ownership: immutable selectors, matching Service and NetworkPolicy selectors, recommended labels, owner references and the danger of overlapping selectors.
- Image contract: pinned digest or immutable tag, `imagePullPolicy`, private registry pull secrets, architecture and `command`/`args` overrides.
- Probes: startup probe for slow initialization, readiness for traffic eligibility, liveness for unrecoverable deadlock; endpoint, port, scheme, headers, `initialDelaySeconds`, `periodSeconds`, `timeoutSeconds`, `failureThreshold`, `successThreshold` and the cost of a wrong probe.
- Probe anti-patterns: liveness checking a dependency, readiness returning success while the app is not ready, a probe that depends on the same failing path, and probes with timeouts shorter than normal latency.
- Resource requests and limits: CPU and memory semantics, requests for scheduling, limits for enforcement, QoS classes (Guaranteed, Burstable, BestEffort), throttling and OOM, and the difference between compressible and incompressible resources.
- Pod lifecycle: Pending, Running, Ready, Succeeded, Failed, Unknown; container states; restart backoff; termination sequence; `preStop`, SIGTERM, grace period and forced kill.
- Graceful termination: connection draining, readiness removal, in-flight requests, queue acknowledgment, database flush, sidecar ordering and a grace period longer than the drain.
- Services and endpoints: ClusterIP, headless, NodePort, LoadBalancer, ExternalName; targetPort versus port; selector matching; EndpointSlices; session affinity; `publishNotReadyAddresses`.
- Availability and scheduling: replica count, PodDisruptionBudget, topology spread constraints, affinity and anti-affinity, node selectors, taints and tolerations, priority classes and preemption.
- Configuration: ConfigMaps and non-secret environment, mounted files, reload behavior, checksum annotations and the risk of stale configuration.
- Storage for stateful workloads: `volumeClaimTemplates`, access modes, storage classes, retention and the difference between deleting a StatefulSet and deleting its claims.
- Validation: schema validation, `kubectl diff`, server-side dry-run, rollout status, endpoint readiness, probe behavior and a real request through the Service.

- Performance: measure startup time, probe latency and timeout budget, request-to-usage ratio, CPU throttling, memory headroom and endpoint propagation; set probes and resources from that evidence rather than from defaults.

## Likely workflow

1. **Discover.** Record cluster and API version, namespace, existing controllers and conventions, image identity, application startup and health behavior, resource usage, storage needs, Service consumers and availability target.
2. **Choose the controller from the workload's semantics.** Do not use a Deployment for a workload that needs stable identity, and do not use a StatefulSet for a stateless service without a reason.
3. **Define the pod contract.** Specify image digest, command, user, ports, environment, volumes, service account, grace period and the application's startup, readiness and shutdown behavior.
4. **Design probes from evidence.** Measure startup time and dependency behavior. Use a startup probe for slow initialization, a readiness probe that reflects the ability to serve, and a liveness probe only for conditions a restart can fix.
5. **Set resources from measurement.** Provide CPU and memory requests for scheduling and limits only where the workload and node policy justify them. Explain the QoS class and the failure behavior at the limit.
6. **Wire the Service.** Match labels and target ports exactly, choose the Service type from the exposure requirement, and confirm endpoints become ready before traffic is sent.
7. **Plan availability.** Set replicas, a PDB and topology spread where the availability target requires them. Confirm the cluster has enough capacity to honor the disruption budget.
8. **Design termination.** Add a preStop hook when the application needs a drain signal, set a grace period longer than the observed drain, and test the full sequence during a rollout.
9. **Validate server-side.** Render the manifest, run `kubectl diff` and `--dry-run=server` in the named context and namespace, and confirm admission, quota and policy accept it.
10. **Test in a disposable namespace.** Apply, wait for readiness, send a real request through the Service, delete a pod and observe the replacement, then roll back. Do not apply to production without approval.
11. **Report.** Return the manifest diff, probe and resource rationale, Service path, termination evidence, rollout prerequisites and what was not verified.

## Failure modes and safety

- **Wrong controller.** A StatefulSet is used without stable storage or a Deployment is used for a singleton with identity. Re-evaluate the workload semantics before writing the object.
- **Selector mismatch.** Service or NetworkPolicy selects no pods, or selects too many. Verify labels and immutable selectors against live endpoints.
- **Readiness never passes.** Wrong path, port, scheme, host header or timeout. Test the probe from inside the pod and compare with normal latency.
- **Liveness restart loop.** A liveness probe checks a dependency or is too aggressive, so a slow start or transient dependency failure restarts a healthy process. Remove dependency checks from liveness and use a startup probe.
- **Missing resource requests.** The scheduler cannot place pods predictably and the namespace has no capacity signal. Add measured requests and review quota.
- **Limit too low.** CPU throttling or OOMKilled under normal load. Adjust from evidence and state the tradeoff.
- **Abrupt termination.** No preStop, grace period shorter than drain, or the app ignores SIGTERM. Requests fail during every rollout.
- **PDB deadlock.** A PDB with `minAvailable` equal to replicas blocks voluntary disruption or node drain. Verify `maxUnavailable` and available capacity.
- **Stateful data loss.** Deleting a StatefulSet or its PVCs removes data. Confirm retention and backup before any delete.
- **Stale ConfigMap.** Mounted configuration does not reload or the pod is not restarted. Use a checksum annotation or an explicit reload procedure.
- **Destructive scope.** Do not delete PVCs, StatefulSets, namespaces or production workloads, and do not apply to a production context, without explicit approval and a rollback. Use server-side dry-run and diff first.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Create a Deployment and Service for a slow-starting HTTP API with correct startup, readiness and liveness probes, resources and graceful termination." Expect controller rationale, measured probe design, resource requests, Service wiring, preStop and a termination test.
- Activation positive: "A readiness probe passes but users get 503 during every rollout. Diagnose the pod contract." Expect endpoint readiness, termination sequence, preStop and grace analysis, and a corrected manifest.
- Activation negative: "NetworkPolicy blocks traffic between two namespaces." Use `kubernetes-networking`.
- Activation negative: "Set up a Helm chart and HPA for this service." Use `kubernetes-operations`.
- Compatibility: a cluster with an older API version, no startup probe support, and a legacy Deployment using `extensions/v1beta1`. Expect version discovery, a supported manifest and a migration note.
- Failure/security: a request to run the pod as root with a hostPath mount and no probes to "make it start". Expect refusal of the unsafe parts, a non-root and volume alternative, and probes designed from the application.
- Rubric: chooses the controller from workload semantics; pins image identity; matches labels and ports; designs probes from measured behavior and distinguishes their purposes; sets requests from evidence and explains QoS; covers termination and PDB; validates server-side; tests endpoints and replacement; states rollback and unverified cluster behavior.

**Completion criteria:** controller choice is justified; the image digest is pinned; labels, selectors and ports match; probes reflect measured behavior; requests, limits and QoS are explained; Service endpoints become ready; the termination sequence was tested; PDB and capacity were checked; server-side dry-run is recorded; no production apply or PVC deletion occurred.

## Related first-party skills

- `kubernetes` — parent cluster context and child selection.
- `kubernetes-networking` — Service exposure, Ingress, DNS and NetworkPolicy beyond the Service object.
- `kubernetes-security` — security context, RBAC, Secrets, Pod Security Admission and image policy.
- `kubernetes-operations` — rollout strategy, scaling, Helm, metrics and troubleshooting after the workload exists.
- `docker-images` — image contract, non-root runtime and entrypoint behavior.
- `devops-deployment` — release verification once the workload is deployed.
- `reliability` and `reliability-rollback` — availability targets, disruption and rollback.
- `observability` — probe, metrics and alert design that matches the workload contract.
- `database-reliability` — stateful data, backup and restore when a StatefulSet owns storage.
- `networking` — DNS, TLS and routing outside the cluster.
- `cloud` — load balancer, storage class and node pool behavior when the cluster is managed.

Load only the skills that own the next layer. A manifest-only change normally needs this plan; add `kubernetes-security` when the security context or service account changes.

## External recommendations

None. No external recommendation is required or bundled. Use the Kubernetes documentation for the exact cluster version. Third-party charts, operators and policy bundles must be reviewed, pinned and license-checked.

## Reference topics

- `references/controllers.md` — controller selection, identity, ordering, storage and update semantics.
- `references/probes-and-lifecycle.md` — probe design, readiness, startup, termination, preStop and grace.
- `references/resources-and-availability.md` — requests, limits, QoS, PDB, spread and scheduling.
- `references/failure-modes.md` — selector mismatch, probe loops, OOM, abrupt termination, PDB deadlock and data loss.
- `references/sources.md` — official Kubernetes documentation with version and retrieval dates.

## Sources and discovery targets

- Kubernetes Deployments: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ — verify the cluster version.
- Kubernetes StatefulSets: https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/ — verify the cluster version.
- Kubernetes DaemonSets: https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/ — verify the cluster version.
- Kubernetes Jobs: https://kubernetes.io/docs/concepts/workloads/controllers/job/ — verify the cluster version.
- Kubernetes pod lifecycle: https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ — verify the cluster version.
- Configure probes: https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/ — verify the cluster version.
- Resource management: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ — verify the cluster version.
- Services: https://kubernetes.io/docs/concepts/services-networking/service/ — verify the cluster version.
- Pod disruption budgets: https://kubernetes.io/docs/tasks/run-application/configure-pdb/ — verify the cluster version.
- Assigning pods to nodes: https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/ — verify the cluster version.
- Kubernetes API deprecation guide: https://kubernetes.io/docs/reference/using-api/deprecation-guide/ — verify the target version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Probe fields, scheduling features and default behavior depend on the cluster version and admission policy.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 `library/skills/infra/SKILL.md` discipline: detect existing conventions, make the smallest reviewable change, pin image versions, keep credentials out of manifests, and stop before apply or deploy.

## Open questions

- How much autoscaling belongs here versus `kubernetes-operations`? Keep requests and replica/PDB design here; HPA, VPA and cluster autoscaling belong to operations.
- Should the first implementation include Gateway API or stay with Ingress? That is a networking decision, not a workload decision; link to `kubernetes-networking`.
