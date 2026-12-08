# Operations source register and evidence standard

## When to load this reference

Load when you need the dated sources behind a rollout, scaling or Helm claim, the version boundary for a command or flag, or the evidence standard for calling a release healthy.

## Retrieval record

All pages below were retrieved on **2026-12-08**. Kubernetes documentation served the v1.37 line. The Helm site reported version **4.3.1** for the command reference while the reference version anchor is **4.3.3**; confirm the installed client with `helm version` and read the matching page. Helm 3 and Helm 4 differ in wait, rollback and dry-run flags.

## Primary sources

| Source | Used for | Version boundary |
|---|---|---|
| Kubernetes, "Deployments" — https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ | Strategy, surge, deadline, revision history, undo | Deployment API is stable; defaults are versioned |
| `kubectl rollout` — https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/ | Status, history, undo, `--to-revision` | Client version decides flags |
| Kubernetes, "Horizontal Pod Autoscaling" — https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/ | Algorithm, tolerance, behavior, metrics | `autoscaling/v2`; tolerance configurable in current versions |
| Kubernetes, "Resource metrics pipeline" — https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/ | metrics-server and the resource metrics API | Installed add-on and version decide |
| Kubernetes, "Vertical Pod Autoscaling" — https://kubernetes.io/docs/concepts/workloads/autoscaling/vertical-pod-autoscale/ | Recommendations and update modes | VPA is an add-on; modes vary |
| Kubernetes, "Node Autoscaling" — https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/ | Node scale-up concepts | Provider and autoscaler decide |
| Kubernetes, "Pod Disruption Budgets" — https://kubernetes.io/docs/tasks/run-application/configure-pdb/ | Voluntary disruption limits | `policy/v1` |
| Kubernetes, "Resource Quotas" — https://kubernetes.io/docs/concepts/policy/resource-quotas/ | Namespace limits | Admission behavior is versioned |
| Kubernetes, "Limit Ranges" — https://kubernetes.io/docs/concepts/policy/limit-range/ | Defaults and bounds | Versioned |
| Kubernetes, "Pod Quality of Service Classes" — https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/ | Guaranteed, Burstable, BestEffort | Stable |
| Kubernetes, "Node-pressure Eviction" — https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/ | Eviction signals and order | Versioned |
| Kubernetes, "Troubleshooting Applications" — https://kubernetes.io/docs/tasks/debug/debug-application/ | Diagnostic sequence | Read-only guidance |
| Kubernetes, "Debug Running Pods" — https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/ | Logs, exec, ephemeral containers | Feature availability is versioned |
| Kubernetes, "Kustomize" — https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/ | Overlays, patches, rendering | Kustomize version bundled with kubectl differs |
| Helm, "helm upgrade" — https://helm.sh/docs/helm/helm_upgrade/ | Wait strategy, rollback-on-failure, dry-run, server-side | Helm 4 page; Helm 3 differs |
| Helm, "helm rollback" — https://helm.sh/docs/helm/helm_rollback/ | Revision rollback | Helm 3 and 4 differ in details |
| Helm, "Charts" — https://helm.sh/docs/topics/charts/ | Chart structure and values | Chart API version decides |
| Helm, "Helm 4 overview" — https://helm.sh/docs/overview/ | Behaviour changes from Helm 3 | Helm 4 only |
| Prometheus — https://prometheus.io/docs/ | Metrics and alerting, only if detected | Installed version decides |

## Version boundaries to state explicitly

- **Kubernetes minor.** Deployment defaults, HPA fields, VPA availability and kubectl flags change.
- **Helm major.** Helm 3 uses `--atomic` and a boolean `--wait`; Helm 4 uses `--rollback-on-failure` and wait strategies. Dry-run and server-side flags also differ.
- **Kustomize.** The bundled version in `kubectl` may differ from a standalone binary. Field support and patch behavior follow that version.
- **Autoscaler.** Cluster autoscaler, Karpenter and provider autoscalers have different triggers and limits.
- **Metrics stack.** metrics-server, Prometheus, kube-state-metrics and adapters are separate installations with separate versions.
- **GitOps controller.** Argo CD, Flux and others own sync, prune and drift differently. Do not assume one from another.

## Evidence standard

| Grade | Meaning |
|---|---|
| Verified | A command output, metric or request proves the claim |
| Inferred | Consistent with status but not exercised |
| Unverified | Not observed; access or tooling was missing |
| Unsupported | The installed version or component lacks the capability |

A Deployment condition is not proof that the Service routes to the new pods. A Helm `deployed` status is not proof that the release is healthy. A green dashboard is not proof that the user path works. Each needs its own evidence.

## What this skill did not do

No cluster command, rollout, upgrade, scale or rollback was executed while authoring. The command examples are read-only templates; the user runs any mutation and its verification. No cloud or cluster-specific environment was inspected.

## Sources

Retrieved 2026-12-08.

- The primary sources listed above.
- Kubernetes documentation version selector, v1.37 / v1.36 / v1.35 — used to confirm the supported documentation lines.
- Helm command reference reported 4.3.1 on the page header; installed versions must be confirmed separately.
