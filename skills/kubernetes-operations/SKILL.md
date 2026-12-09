---
name: kubernetes-operations
description: "Diagnose and plan the Kubernetes operating loop after manifests exist: rollout status and rollback, revisions and image digests, HPA/VPA and node autoscaling, quotas and scheduling capacity, Helm and Kustomize release state, metrics, events, logs and ordered troubleshooting. Use when a rollout is stuck, a pod is Pending or OOMKilled, Helm times out, or a revision is not actually serving. Read-only diagnosis; the user runs kubectl, Helm and scaling actions."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kubernetes
  category: infrastructure-devops
  kind: capability
---

# Kubernetes operations

## Purpose and activation

Operate the cluster after manifests exist: establish what revision is running, why it is not progressing, whether scaling can help, and what evidence proves the release is healthy. The deliverable is a named cluster, namespace, packaging owner and revision; a classified failure with conditions, events, logs and metrics; a least-destructive recovery or rollout plan; a validated diff and rollback; and an explicit statement of what was not observed.

Activate this skill when:

- A Deployment, StatefulSet or DaemonSet rollout is stuck, progressing too slowly, or reported complete while traffic fails.
- A rollback must be planned and its data compatibility checked.
- The HPA scales on CPU but latency rises, or a VPA recommendation and pod limits disagree.
- A pod is Pending, OOMKilled, Evicted or stuck terminating, and the cause spans scheduling, quota, policy or node pressure.
- A Helm upgrade times out, a release diverges from live state, or a Kustomize overlay must be diffed and pruned safely.
- A canary or blue/green rollout needs a success condition, observation window and stop rule.

## When not to use

- **The probe, resource request or pod template should be designed.** Use `kubernetes-workloads`.
- **An Ingress returns 503 or DNS fails.** Use `kubernetes-networking`.
- **RBAC, admission or a Secret is the cause.** Use `kubernetes-security`.
- **The task is to provision nodes, upgrade the control plane or change a node pool.** Use `cloud` or `devops-infrastructure` with the cluster administrator.
- **The container image itself is wrong or its entrypoint is broken.** Use `docker-images`.
- **The release is being versioned, changelogged or approved.** Use `devops-release` and `devops-deployment`.
- **An incident is active and users are failing.** Use `reliability-incident-response`; this skill supplies diagnosis and a rollback plan.
- **A destructive cleanup such as deleting a namespace or PVC is requested to "reset" a release.** Refuse and propose revision-level recovery instead.

## Project discovery

Record evidence before recommending a mutation. Do not assume a packaging tool, autoscaler or metrics stack.

| Area | Collect |
|---|---|
| Cluster | Context, server and client version, distribution, node count and zones, control-plane constraints. |
| Namespace | Target namespace, workload owner, environment and confirmation that it is the intended one. |
| Packaging | Helm chart and version, values files, release name and namespace; or Kustomize overlay, patches and GitOps owner. |
| Revision | Current ReplicaSets, pod template hash, image digests, `helm history`, Git commit and deploy timestamp. |
| Rollout | Strategy, `maxSurge`, `maxUnavailable`, `minReadySeconds`, `progressDeadlineSeconds`, `revisionHistoryLimit`, PDB. |
| Conditions | Deployment conditions, ReplicaSet generations, available versus updated replicas, pod conditions and events. |
| Resources | Requests, limits, QoS class, LimitRange, ResourceQuota usage and hard limits. |
| Capacity | Node allocatable, requested versus allocatable, taints, affinity, topology spread, pod density and autoscaler state. |
| Autoscaling | HPA API version, metrics, targets, tolerance and behavior; VPA mode and recommendations; cluster autoscaler or node autoscaler. |
| Metrics | metrics-server availability, Prometheus and kube-state-metrics, dashboards, SLOs and deploy markers. |
| Logs and events | Current and previous container logs, events, audit and controller logs. |
| Rollback | Previous revision, image digest, schema compatibility, data migration state and decision owner. |

If the metrics pipeline or packaging history is unavailable, mark scaling and rollback claims unverified rather than estimating.

## Workflow

1. **Confirm context, namespace and target.** State the environment, workload, intended revision and success condition. A rollout without a success condition cannot be judged.
2. **Preserve evidence before mutation.** Collect `describe`, conditions, events, current and previous logs, EndpointSlices and metrics. Do not delete the failing pod, ReplicaSet or release record first.
3. **Classify the blocker.** Decide whether it is scheduling, image pull, configuration, readiness, resource limit, quota, policy, storage or node pressure. Each has a different next check.
4. **Read the rollout state.** Inspect Deployment conditions, ReplicaSet generations and the exact replica counts. Distinguish "not enough updated replicas" from "updated but not available".
5. **Check the real serving path.** Confirm the Service selects the new pods, endpoints are ready, and a request reaches the intended digest. A green `rollout status` is not proof of traffic.
6. **Validate the release artifact.** Render with `helm template` or `kubectl kustomize`, diff against live state, and use server-side dry run. Confirm chart, CRDs, values and digests.
7. **Choose the least destructive action.** Fix the cause and let the controller progress where possible. Roll back when the new revision is unsafe. Scale only with capacity and availability reasoning.
8. **Design the rollout.** State strategy, surge, readiness gate, canary population or blue/green switch, observation window and automatic or manual stop condition.
9. **Plan rollback and data compatibility.** Identify the previous ReplicaSet or Helm revision, the image digest, and whether the schema or configuration can serve the old code.
10. **Hand off execution and watch signals.** The user applies or upgrades. Then track rollout status, available replicas, endpoint readiness, error rate, latency, saturation and a real user path for the agreed window.
11. **Report and record.** Return the diagnosis or plan, evidence, revision and digest, commands the user ran, rollback, residual risk and cluster-administrator-owned gaps.

## Correctness, security, performance and operations

**Correctness**

- A Deployment revision is a ReplicaSet and pod template, not a version label. Compare pod template hashes and image digests.
- `rollout status` waits for the controller's progress; it does not prove the new pods serve traffic or that the Service routes to them.
- `maxUnavailable` and `maxSurge` are percentages or integers with rounding rules. `maxUnavailable: 0` requires a positive surge.
- `progressDeadlineSeconds` reports a stalled rollout; it does not abort or roll it back. Someone must decide.
- `minReadySeconds` changes when a pod counts as available. It does not replace a correct readiness probe.
- HPA compares observed metrics with targets and applies a tolerance before acting. For CPU or memory utilization targets it cannot scale a workload with no requests; custom, object or external metrics can, but the metrics pipeline must be healthy.
- VPA recommendations are advice unless the update mode applies them. A recommendation does not resize running pods by itself.
- A PDB limits voluntary disruption. It does not protect against node failure, OOM kill or a rollout that respects it while capacity is already insufficient.
- Helm and Kustomize can both claim ownership. Record which one owns each object before editing either.

**Security**

- Read-only by default. The user runs `kubectl apply`, `delete`, `scale`, `rollout undo`, `drain`, `helm upgrade` and `helm rollback`; this skill diagnoses, renders and plans.
- Confirm context and namespace before reading. Cluster-scoped reads and any destructive action need explicit confirmation.
- Do not print Secret values from Helm values, rendered manifests or environment variables. Use `--hide-secret` where the tool supports it.
- Preserve evidence and audit records before deleting pods, ReplicaSets or release metadata.
- A rollback can reintroduce a known vulnerability. Check why the previous revision was replaced, not only that it exists.
- Scaling or draining can reduce availability. Check the PDB, replica count, zone spread and capacity headroom first.
- Never use `--force` or a forced replacement to clear a failed release without naming the data and availability risk.

**Performance**

- Track rollout duration, pod startup, probe latency, HPA reaction, node scale-up time, API server latency and, where visible, etcd disk/write latency and compaction health. A fast rollout that violates latency is not healthy.
- Requests determine scheduling and HPA utilization; limits determine throttling and OOM behaviour. Compare requested, actual and limit values.
- Node scale-up is slower than pod scale-up. HPA can add pods that stay Pending until the node autoscaler catches up.
- HPA stabilization windows and policies prevent flapping but delay response. Tune with observed metrics, not defaults copied from another service.
- CPU throttling, memory pressure and disk or PID pressure are node-level signals. Distinguish them from application latency.
- A canary needs comparable traffic and per-population metrics. Aggregate dashboards can hide a failing canary.

**Operations**

- Name the cluster, namespace, packaging tool, revision and digest in every claim. A staging success is not a production guarantee.
- Keep the previous known-good revision until the new one passes its observation window.
- Use `helm diff` or `kubectl diff` before an upgrade. Blind `--force` hides drift rather than resolving it.
- Helm 4 changed flags: `--wait` takes a strategy, and Helm 4 documents `--rollback-on-failure` where Helm 3 used `--atomic`. Discover `helm version` before writing a command and do not assume the other major's flags behave the same way.
- CRDs, hooks and Jobs have lifecycle rules that a normal resource diff does not show. Review them separately.
- Record the deploy marker so logs, traces and dashboards can be read against the change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Stuck rollout | Updated replicas below desired; condition Progressing false | Read conditions and events; fix scheduling, image, config, readiness or quota; do not change strategy first |
| False healthy | `rollout status` succeeds but traffic fails | Check endpoints, Service selector, digest and a real request; treat as failed |
| Bad rollback assumption | Previous ReplicaSet exists but cannot run against current data | Check schema and config compatibility before rollback; choose forward fix if incompatible |
| Image pull failure | `ErrImagePull` or `ImagePullBackOff` | Check image name, digest, registry auth, pull secret and network; do not retag blindly |
| Crash loop | `CrashLoopBackOff`, restart count rising | Read current and previous logs, exit code and events; fix cause, not the backoff |
| OOM killed | Exit code 137, `OOMKilled` reason | Compare usage with limit; fix leak or raise limit with capacity reasoning |
| Pending | Unscheduable event | Check requests, quota, taints, affinity, PVC and node capacity |
| Evicted | Pod reason Evicted, node pressure | Identify Memory/Disk/PID pressure and QoS; relieve node pressure, do not only reschedule |
| Quota rejection | Admission error on create | Read ResourceQuota usage and hard limits; request a quota change with owner approval |
| HPA oscillation | Replica count flaps | Check metrics stability, requests, tolerance and stabilization windows |
| HPA cannot scale | Desired replicas stay flat | Check metrics-server, HPA conditions, quota and max replicas |
| Capacity gap | Pods pending while nodes look free | Fragmentation, taints, topology or autoscaler limits; check allocatable, not total |
| Helm timeout | Release pending-upgrade or failed | Inspect hooks, Jobs, CRDs and events; use `helm history` and a diff before retrying |
| Helm state divergence | Live objects differ from release manifest | Diff, identify manual edits or failed hooks, and reconcile deliberately; avoid `--force` |
| Stuck termination | Pod Terminating past grace period | Check finalizers, preStop, volume detach and node health; preserve evidence |
| Destructive cleanup | Namespace or PVC deletion proposed | Refuse; use revision rollback or object-level recovery and state the data-loss risk |

When blocked, report the namespace, revision, what could not be observed, why, the risk and the access or approval needed. Never present an unrun rollout, probe or dry run as passed.

## Verification and completion criteria

- Context, namespace, workload, packaging tool, current revision and image digest are recorded.
- Conditions, events, current and previous logs, endpoints and relevant metrics were captured before any mutation.
- The failure is classified as scheduling, image, configuration, readiness, resource, quota, policy, storage or node pressure.
- Rollout or rollback criteria, observation window and stop condition are defined.
- Helm template or Kustomize render and a diff or server-side dry run are recorded, or marked unavailable.
- A real user path or endpoint was measured, not only controller status.
- Rollback target, data compatibility and decision owner are stated.
- The user executed any apply, upgrade, scale, drain or rollback; this skill did not.
- Capacity, autoscaler and cloud-layer gaps are listed as unverified or handed off.

Complete when the requester can answer: what revision is running, why it is not healthy, what evidence proves it, what change is proposed, how to revert it, and what remains unobserved.

## Related first-party skills

- `kubernetes` — parent cluster context, version and child selection.
- `kubernetes-workloads` — probes, resources, controllers and termination contract.
- `kubernetes-networking` — Service, Ingress, DNS and NetworkPolicy causes of failed rollouts.
- `kubernetes-security` — RBAC, admission and Secret failures.
- `docker-images` — image identity, entrypoint and registry behavior.
- `devops-deployment` — immutable release verification, smoke tests and canary comparison.
- `devops-release` — versioning, changelog and release records.
- `devops-infrastructure` — node pools, cloud resources and capacity outside the cluster.
- `cloud` — managed control plane, autoscaler and load-balancer behavior.
- `observability` — metrics, logs, traces, dashboards and deploy markers.
- `reliability` and `reliability-incident-response` — SLO impact, incident command and communication.
- `reliability-rollback` — executing and verifying a rollback during an incident.
- `linux` and `linux-system` — node pressure, kubelet and container runtime issues.

Load only the skill that owns the failure. A stuck rollout normally needs this skill plus `kubernetes-workloads`; a connectivity failure needs `kubernetes-networking`.

## External recommendations

None bundled. No external chart, progressive-delivery tool or operations skill is recommended or installed. For container resource metrics, cAdvisor is the component the kubelet uses to expose per-container CPU, memory, network and filesystem usage (kubelet `/metrics/cadvisor`): <https://github.com/google/cadvisor> (v0.61.1, accessed 2026-12-09). This skill owns the diagnosis, rollout and capacity reasoning; cAdvisor and the kubelet own the metrics exposition and its product operations. Helm, autoscaler and metrics behavior differ by version and installation, and a pasted chart or command can change production state. Use the official documentation for the detected Kubernetes minor, Helm version, autoscaler and metrics stack. The first-party fallback is this skill, its references and those primary sources.

## Sources

All pages below were retrieved on 2026-12-08. Kubernetes documentation followed v1.37; Helm documentation reported version 4.3.1 on the site while the reference anchor is 4.3.3. Confirm both against the installed tools.

- Kubernetes, "Deployments" — strategy, surge, deadline, revision history and rollback. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- `kubectl rollout` reference — status, history and undo. https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/
- Kubernetes, "Horizontal Pod Autoscaling" — metrics, tolerance, behavior and stabilization. https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
- Kubernetes, "Resource metrics pipeline" — metrics-server and the resource metrics API. https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/
- Kubernetes, "Node Autoscaling" — cluster autoscaling concepts. https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/
- Kubernetes, "Pod Disruption Budgets" — voluntary disruption and availability. https://kubernetes.io/docs/tasks/run-application/configure-pdb/
- Kubernetes, "Troubleshooting Applications" — pod, service and stateful diagnosis. https://kubernetes.io/docs/tasks/debug/debug-application/
- Kubernetes, "Debug Running Pods" — logs, exec and ephemeral containers. https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
- Helm, "helm upgrade" — flags including `--wait`, `--rollback-on-failure` and dry-run. https://helm.sh/docs/helm/helm_upgrade/
- Helm, "Charts" — chart structure, values and templates. https://helm.sh/docs/topics/charts/
- Kustomize, "Declarative Management of Kubernetes Objects Using Kustomize" — overlays, patches and rendering. https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
- Prometheus documentation, only if detected — metrics, alerting and recording rules. https://prometheus.io/docs/

Rollout, autoscaling, Helm and metrics behavior differ by version and installed components. Confirm them before making a version-dependent claim.

## Reference map

| File | Load when |
|---|---|
| [Rollouts and rollback](references/rollouts-and-rollback.md) | A rollout is stuck, a strategy is being designed, or a revision must be reverted safely. |
| [Scaling and capacity](references/scaling-and-capacity.md) | HPA, VPA, node autoscaling, quotas, requests or scheduling capacity is the question. |
| [Helm and troubleshooting](references/helm-and-troubleshooting.md) | Helm or Kustomize state, release diff, events, logs or the diagnostic order is needed. |
| [Failure modes](references/failure-modes.md) | Pending, ImagePull, CrashLoop, OOM, Evicted, quota, PDB or stuck termination is in front of you. |
| [Sources](references/sources.md) | You need the dated source register, version boundaries or the evidence standard. |
