---
name: kubernetes-workloads
description: "Define Kubernetes workload objects with the right controller, pod template, labels and selectors, startup, readiness and liveness probes, measured requests and limits, QoS, disruption budget, scheduling, graceful termination and Service type. Use for Deployment, StatefulSet, DaemonSet, Job and CronJob design, probe failures, resource and availability review, and endpoint wiring. Discovery is read-only; the user applies and tests."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kubernetes
  category: infrastructure-devops
  kind: capability
---

# Kubernetes workloads

## Purpose and activation

Outcome: a workload object whose controller matches the workload's semantics, whose pod template and image identity are explicit, whose probes and resources come from measured application behavior, whose Service selects the intended pods, and whose termination and availability behavior have been designed and can be tested.

Activate for:

- "Write a Deployment and Service, or choose between a Deployment and a StatefulSet for a service with persistent identity."
- "A readiness probe never passes, or pods receive SIGTERM and connections drop during every rollout."
- "The pod is OOMKilled or CPU-throttled under normal load; review requests, limits and QoS."
- A Job, CronJob or Service with incorrect retry, completion, endpoint or exposure behavior.

## When not to use

- **The failing hop is Ingress, Gateway, DNS or NetworkPolicy.** Use `kubernetes-networking`. Use this skill only when the cause is a label, selector or targetPort in the workload or Service object.
- **The task is RBAC, Secrets, admission or pod hardening.** Use `kubernetes-security` for service accounts, token projection, Secret storage, Pod Security Standards, security context beyond the basics, seccomp and AppArmor.
- **The task is rollout strategy execution, autoscaling or release state.** Use `kubernetes-operations` for HPA/VPA, rollouts, Helm, capacity incidents and post-deploy troubleshooting. This skill defines the object those operations act on.
- **The task is the cluster or its nodes.** Use `kubernetes` for context and API discovery, `cloud` or `terraform` for provisioning, and `linux` for node-level pressure. Control-plane and node upgrades are out of scope.
- **The task is the image or application code.** Use `docker-images` for the container build, or the owning language or framework skill; this skill consumes an image identity and does not author the application.
- **The task is data backup, restore or schema change.** Use the ready `database` and `database-migrations` skills; `database-reliability` (planned) will cover deeper engine reliability when available. This skill defines storage claims and retention boundaries, not the data procedure.
- **You are asked to apply, delete PVCs or namespaces, drain nodes or change a production workload without approval.** Stop at a reviewed manifest and name the exact command the user may run.

## Project discovery

Read-only discovery comes first. Record what was inspected, what the user reported and what remains unknown.

| Area | What to establish |
|---|---|
| Cluster and API | API server minor, client version, served versions for `apps/v1`, `batch/v1`, `v1` and `policy/v1`, and any relevant feature gates. |
| Namespace and policy | Target namespace, ResourceQuota, LimitRange, Pod Security Admission labels and admission webhooks that will validate the pod. |
| Existing convention | Controller names, label scheme, recommended labels, image registry, Service naming and probe style already used in the namespace. |
| Workload semantics | Stateless request-serving, stable identity with storage, one pod per node, finite batch work, scheduled work or a singleton. |
| Image identity | Registry, repository, tag, digest, architecture, pull policy, pull secret and the command or args the image expects. |
| Application behavior | Startup time, readiness signal, dependency checks, shutdown sequence, in-flight request drain, queue acknowledgment and exit codes. |
| Traffic | Who calls the workload, from inside or outside the cluster, protocol, port, session affinity and expected request duration. |
| Resources | Measured CPU and memory demand at idle and peak, burst behavior, disk or ephemeral-storage needs and node capacity. |
| Storage | Whether state is required, access mode, StorageClass, size, retention and the consequence of deleting the claim. |
| Availability | Replica count, availability target, disruption tolerance, topology, node pools and maintenance or drain behavior. |
| Observability | Metrics, logs, events and probe endpoints that prove the workload is serving, not only running. |
| Acceptance | The request path, startup and rollout evidence, and the condition that closes the task. |

If the API server is unreachable, work from repository files and reported versions, and mark every runtime claim as inferred.

## Workflow

1. **Choose the controller from semantics, not habit.** Use Deployment for stateless replicated pods, StatefulSet for stable identity and per-pod storage, DaemonSet for per-node agents, Job for finite work and CronJob for scheduled work. Do not use a StatefulSet for a stateless service without a reason.
2. **Fix image identity.** Pin a digest or an immutable tag, record the architecture, choose `imagePullPolicy` deliberately and set `command` and `args` only when the image contract requires an override.
3. **Define labels and selectors once.** Use the project's label scheme, keep `spec.selector` immutable in practice, and make Service, PDB and policy selectors match exactly. Overlapping selectors let controllers fight over the same pods.
4. **Write the pod template.** Specify containers, init containers or sidecars, ports, environment from ConfigMaps, volumes, service account, restart policy, security context basics and `terminationGracePeriodSeconds`.
5. **Design probes from measured behavior.** Measure startup and normal latency. Use a startup probe for slow initialization, readiness for traffic eligibility and liveness only for a condition a restart can fix. Never put a dependency check in liveness.
6. **Set resources from evidence.** Provide CPU and memory requests for scheduling. Add limits only where the workload and namespace policy justify them, and explain the resulting QoS class and failure behavior at the limit.
7. **Wire the Service.** Match labels and target ports exactly, choose the type from the exposure requirement, and confirm endpoints become ready before traffic is sent. Route Ingress, Gateway, DNS and policy to `kubernetes-networking`.
8. **Plan availability and scheduling.** Set replicas, a PDB and topology spread or affinity where the target requires them. Confirm the cluster has enough capacity to honor the disruption budget.
9. **Design termination.** Add a `preStop` hook when the application needs a drain signal, set a grace period longer than the observed drain, and ensure the process handles SIGTERM. Account for sidecar ordering.
10. **Validate server-side.** Render the owning source, run `kubectl diff` and `kubectl apply --dry-run=server` in the named context and namespace, and confirm admission, quota and policy accept the object.
11. **Test in a disposable namespace.** With approval, the user applies the manifest, waits for readiness, sends a real request through the Service, deletes a pod, observes the replacement and rolls back. Never claim this test ran.
12. **Report.** Return the manifest diff, controller rationale, probe and resource evidence, Service path, termination evidence, rollout prerequisites and what was not verified.

### Controller selection

| Controller | Guarantees | Does not guarantee | Use when |
|---|---|---|---|
| Deployment | Declarative rollout through ReplicaSets; revision history and rollback; desired replica count. | Stable pod name or per-pod storage; ordered startup. | Stateless or mostly stateless replicated services. |
| StatefulSet | Stable ordinal identity, stable network identity through a headless Service, ordered or parallel management, per-pod `volumeClaimTemplates`. | That the application handles quorum or replication correctly. | Databases, queues, clustered services and workloads needing stable storage per replica. |
| DaemonSet | One pod on each eligible node, including nodes added later. | That the pod is healthy or that every node is eligible. | Node agents: logging, metrics, storage, network or security daemons. |
| Job | Runs pods to completion, tracks successes and failures, retries up to a limit. | Exactly-once side effects or idempotency. | Migrations, batch imports, one-off maintenance. |
| CronJob | Creates Jobs on a schedule with concurrency, deadline and history policy. | That a missed or overlapping run is harmless. | Recurring reports, cleanup, synchronization and scheduled maintenance. |
| ReplicaSet | Maintains a replica count. | Rollout history or safe updates by itself. | Normally managed by a Deployment; do not manage it directly. |

### Probe design

| Probe | Question it answers | On failure | Design rule |
|---|---|---|---|
| Startup | Has initialization finished? | The container is restarted after the configured failure threshold. | Use for slow starts; it suppresses liveness and readiness until it succeeds. |
| Readiness | Should this pod receive traffic now? | The pod is removed from Service endpoints; it is not restarted. | Reflect the ability to serve, including required dependencies, with a bounded timeout. |
| Liveness | Is the process deadlocked in a way a restart can fix? | The container is restarted. | Keep it shallow and local; never check a shared dependency. |

Probe fields such as `initialDelaySeconds`, `periodSeconds`, `timeoutSeconds`, `failureThreshold` and `successThreshold` have defaults; verify them with `kubectl explain` for the cluster and justify deviations from measured latency and startup time. Do not copy thresholds from an example.

### Resource and availability model

- Requests drive scheduling; the scheduler does not use limits. CPU limits throttle, while memory limits can kill the container.
- QoS is Guaranteed only when every container has equal positive CPU and memory requests and limits, BestEffort when none are set, and Burstable otherwise.
- A PDB limits voluntary disruption only; it does not cover node failure or every eviction cause, and an over-strict budget blocks drains.
- Topology spread or anti-affinity reduces correlated node or zone failure; state the topology key and the spare capacity.

### Service exposure

| Type | Use when | Watch out |
|---|---|---|
| `ClusterIP` | In-cluster clients need a stable virtual IP and DNS name. | The default type; selector and targetPort must match the pods. |
| Headless (`clusterIP: None`) | Clients need per-pod DNS, as with a StatefulSet. | No virtual IP or load balancing; clients handle discovery. |
| `NodePort` or `LoadBalancer` | External L4 access is required and the platform supports it. | Node ports are cluster-wide; load balancers expose infrastructure and cost. |
| `ExternalName` | The Service is only a DNS alias to an external name. | No proxying or endpoints; clients resolve the external name. |

## Correctness, security, performance and operations

**Correctness**

- A pod that is `Running` is not necessarily Ready. Read container readiness, pod conditions and Service endpoints separately.
- Labels and selectors are the contract between controller, Service, PDB and policy. Change them together and verify against live endpoints.
- StatefulSet identity, ordinal ordering and volume claims are part of the workload contract. Scaling down does not delete claims by default; deleting the StatefulSet and its claims is a data-loss decision.
- Jobs are at-least-once in practice. Make side effects idempotent or use a deduplication key; retries and overlapping CronJobs can repeat work.
- Configuration mounted from a ConfigMap does not necessarily reload in a running process. Use a checksum annotation or an explicit restart procedure, and state which one.
- A server-side dry run proves schema, admission and quota acceptance, not scheduling, image pull, probe success or traffic.

**Security**

- Keep credentials out of manifests, environment values, args and image layers. Reference an approved Secret or external secret mechanism with `kubernetes-security`.
- Prefer a numeric non-root user, a read-only root filesystem where the application allows it, and no hostPath or host namespace unless the workload is a reviewed node agent.
- Do not grant a service account broad permissions to make the pod start. Request the minimum identity and route the RBAC decision to `kubernetes-security`.
- Never print Secret values, tokens or full environment dumps while diagnosing. Record names and keys only.
- Verify that Pod Security Admission and other policy actually accept the pod in the target namespace; the manifest alone does not prove admission.

**Performance and capacity**

- Measure startup time, readiness latency, request latency and peak resource use. Probe timeouts must exceed normal latency but stay bounded.
- Requests that are far below usage cause node pressure and eviction; limits far above usage hide cost and scheduling headroom. State the ratio and its source.
- Account for image pull time, init containers, sidecars and volume attach when judging rollout speed.
- Confirm node capacity and quota can absorb surge, PDB constraints and the replacement of a failed pod. Do not quote benchmark numbers that were not measured.

**Operations**

- Name the namespace and environment in every claim. A disposable-namespace test is not a production guarantee.
- Keep the previous ReplicaSet or revision available until the new pods pass readiness and the observation window.
- Design termination before relying on rolling updates: readiness removal, `preStop`, SIGTERM handling and a grace period longer than the drain.
- Watch events, logs, metrics and endpoints together. Events explain scheduling and admission; logs explain the process; metrics explain saturation.
- Record the data-loss boundary before scaling down, deleting a StatefulSet or changing a claim.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong controller | A StatefulSet without stable storage, or a Deployment for a singleton with identity | Re-evaluate the workload semantics, migrate deliberately, and verify identity and storage before cutover |
| Selector mismatch | Service or PDB selects no pods, or selects too many | Compare labels with live pods and EndpointSlices; fix the selector at the owning source |
| Readiness never passes | Pods run but never enter endpoints; 503 from the Service | Test the probe from inside the pod, check path, port, scheme, host and timeout, then correct it |
| Liveness restart loop | A slow start or dependency blip restarts a healthy process | Remove dependency checks from liveness, add a startup probe, and relax thresholds from evidence |
| Missing requests | Pods stay Pending or the node is oversubscribed | Add measured requests, review quota and node capacity, and re-check scheduling |
| Limit too low | CPU throttling or OOMKilled under normal load | Raise the limit from measured peaks, or remove a limit the policy does not require, and state the trade-off |
| Abrupt termination | Connections drop during every rollout | Add `preStop`, increase the grace period beyond the drain, and ensure the process handles SIGTERM |
| PDB deadlock | Node drain or voluntary disruption blocks forever | Review `minAvailable` or `maxUnavailable`, replica count and spare capacity |
| Stateful data loss | Deleting a StatefulSet or PVC removes data | Stop, confirm retention and backup, and require explicit approval before any claim deletion |
| Stale ConfigMap | Mounted configuration changes but the process keeps old values | Add a checksum annotation or an explicit reload and restart procedure |
| Destructive scope | A namespace, PVC or production workload is proposed as a reset | Refuse without explicit approval, name the data-loss boundary and prefer an object-level fix |

When blocked, report the namespace, object, what could not be inspected, why, the risk that remains and which access or decision would unblock it. Never present an unrun apply, rollout or probe test as passed.

## Verification and completion criteria

Read-only or disposable checks, run only with permission and against a named context:

- `kubectl explain deployment.spec.template.spec.containers.livenessProbe` — the fields and defaults served by this cluster.
- `kubectl diff -f <path>` — the server-side difference before any apply.
- `kubectl apply --dry-run=server -f <path>` — schema, admission, quota and policy acceptance.
- `kubectl get pods -o wide`, `describe pod` and `get events` — scheduling, image pull, probe and termination evidence.
- `kubectl get endpointslices` — whether the Service selects the intended ready pods.
- `kubectl rollout status` — the controller's view of a rollout; it does not prove the application serves traffic.

Complete when:

1. The controller choice is justified by workload semantics.
2. Image identity is pinned and the command, ports and runtime user are explicit.
3. Labels, selectors and target ports match, and endpoints become ready.
4. Probes reflect measured startup, readiness and liveness behavior, with justified thresholds.
5. Requests, limits and QoS are explained from evidence.
6. The Service type matches the exposure requirement, with routing beyond it deferred to `kubernetes-networking`.
7. Termination, PDB, scheduling and capacity were reviewed and, where approved, tested.
8. Server-side dry run is recorded; no production apply or PVC deletion occurred.
9. Unverified runtime behavior, rollback and the accepting owner are stated.

## Related first-party skills

- `kubernetes` — parent cluster context, API discovery and child selection.
- `kubernetes-networking` — Service exposure beyond the object, Ingress or Gateway, DNS, EndpointSlices, CNI and NetworkPolicy.
- `kubernetes-security` — security context, RBAC, service accounts, Secrets, Pod Security Admission and image policy.
- `kubernetes-operations` — rollout strategy, rollback, HPA/VPA, quotas, Helm, metrics and troubleshooting after the object exists.
- `docker`, `docker-images` — image contract, entrypoint, non-root runtime and digest identity.
- `devops-deployment`, `devops-release` — release verification once the workload is deployed.
- `observability`, `reliability`, `reliability-rollback` — signals, availability targets, disruption and rollback.
- `database`, `database-migrations` — stateful data, backup and restore when a StatefulSet owns storage; `database-reliability` (planned) for deeper engine reliability.
- `cloud`, `terraform` — load balancer, storage class and node-pool behavior; `networking` (planned) — DNS or TLS outside the cluster.

Load only the skill that owns the next layer. A manifest-only change normally needs this skill; add `kubernetes-security` when the security context or service account changes.

## External recommendations

None. No third-party skill, manifest, chart, operator or policy bundle is recommended or bundled. Kubernetes documentation for the detected version is authoritative; this skill and its references are the first-party fallback. Any external artifact must be reviewed, pinned, license-checked and scanned before use.

## Sources

Opened 2026-12-08 unless stated otherwise. Page banners can change; re-check against the installed cluster and client.

- Kubernetes, *Deployments* — controller behavior, selector, rollout strategy, revision history and status. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- Kubernetes, *StatefulSets* — stable identity, headless Service, `volumeClaimTemplates`, pod management and partitioned updates. https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
- Kubernetes, *DaemonSets* — per-node pods, eligibility, scheduling and update strategy. https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
- Kubernetes, *Jobs* — completions, parallelism, backoff limit, deadlines, TTL cleanup and pod failure policy. https://kubernetes.io/docs/concepts/workloads/controllers/job/
- Kubernetes, *CronJobs* — schedule, concurrency policy, starting deadline, history limits and suspension. https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
- Kubernetes, *Liveness, Readiness, and Startup Probes* — probe types, mechanisms, fields and defaults. https://kubernetes.io/docs/concepts/workloads/pods/probes/
- Kubernetes, *Pod Lifecycle* — pod and container states, conditions, restart and termination. https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Kubernetes, *Termination of Pods* — grace period, `preStop`, SIGTERM and endpoint removal. https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/
- Kubernetes, *Resource Management for Pods and Containers* — requests, limits, CPU throttling and memory kill behavior. https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
- Kubernetes, *Pod Quality of Service Classes* — Guaranteed, Burstable and BestEffort criteria. https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/
- Kubernetes, *Specifying a Disruption Budget for your Application* — `minAvailable`, `maxUnavailable`, percentages and voluntary disruption. https://kubernetes.io/docs/tasks/run-application/configure-pdb/
- Kubernetes, *Service* — types, selectors, ports, headless Services and endpoints. https://kubernetes.io/docs/concepts/services-networking/service/
- Kubernetes, *Assigning Pods to Nodes* and *Pod Topology Spread Constraints* — affinity, anti-affinity, node selectors and spreading. https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/
- Reference anchors checked 2026-12-08 — Kubernetes 1.37.3, 1.36.7 and 1.35.11 with supported minors 1.37, 1.36 and 1.35. These are orientation only; probe fields, defaults and scheduling features depend on the installed version.

## Reference map

| File | Load when |
|---|---|
| [Controllers](references/controllers.md) | You must choose or compare Deployment, StatefulSet, DaemonSet, Job or CronJob and understand identity, ordering and storage. |
| [Probes and lifecycle](references/probes-and-lifecycle.md) | You are designing, debugging or reviewing startup, readiness, liveness, shutdown hooks, grace periods or termination ordering. |
| [Resources and availability](references/resources-and-availability.md) | You need requests, limits, QoS, PDB, spread, affinity, taints or capacity reasoning. |
| [Failure modes](references/failure-modes.md) | A workload is Pending, restarting, unready, throttled, OOMKilled, losing connections or selecting the wrong pods. |
| [Sources](references/sources.md) | You need the dated source register and the rule for re-checking version-specific fields and defaults. |
