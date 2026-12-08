# Sources

## When to load this reference

Load when you need the dated register behind a workload, probe, resource or Service claim, or when a field, default or controller behavior must be re-checked against the installed cluster.

## Source register

| Source | Use for | Version or date noted |
|---|---|---|
| [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) | ReplicaSets, rollout strategy, revisions and status | Opened 2026-12-08; site banner v1.37 |
| [StatefulSets](https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/) | Identity, headless Service, claims, ordering and partition | Opened 2026-12-08 |
| [DaemonSets](https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/) | Per-node pods, eligibility and updates | Opened 2026-12-08 |
| [Jobs](https://kubernetes.io/docs/concepts/workloads/controllers/job/) | Completions, parallelism, backoff, deadlines and failure policy | Opened 2026-12-08 |
| [CronJobs](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/) | Schedule, concurrency, deadlines and history | Opened 2026-12-08 |
| [Pod Lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) | Pod and container states, conditions and restart | Opened 2026-12-08 |
| [Probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) | Startup, readiness and liveness mechanisms and fields | Opened 2026-12-08 |
| [Termination of Pods](https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/) | Grace period, `preStop`, SIGTERM and endpoint removal | Opened 2026-12-08 |
| [Resource Management](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) | Requests, limits, throttling and OOM | Opened 2026-12-08 |
| [Pod QoS](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/) | Guaranteed, Burstable and BestEffort | Opened 2026-12-08 |
| [PodDisruptionBudget](https://kubernetes.io/docs/tasks/run-application/configure-pdb/) | `minAvailable`, `maxUnavailable` and voluntary disruption | Opened 2026-12-08 |
| [Service](https://kubernetes.io/docs/concepts/services-networking/service/) | Types, selector, ports, headless and endpoints | Opened 2026-12-08 |
| [Assigning Pods to Nodes](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) | Node selectors, affinity and anti-affinity | Opened 2026-12-08 |
| [Topology Spread](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/) | Spreading across nodes and zones | Opened 2026-12-08 |
| [API reference](https://kubernetes.io/docs/reference/kubernetes-api/) | Kind, field and default detail | Verify against the served API |

## Version anchors

Checked 2026-12-08: Kubernetes 1.37.3 latest, 1.36.7 and 1.35.11; supported minors 1.37, 1.36 and 1.35.

These anchors are orientation only. Probe fields, resource features, scheduling behavior, sidecar semantics and API versions depend on the installed cluster and enabled feature gates. A managed distribution may differ from upstream.

## Defaults and fields to re-check

Do not rely on a remembered default for any of these. Read the installed schema with `kubectl explain` and the versioned page:

- Probe `initialDelaySeconds`, `periodSeconds`, `timeoutSeconds`, `failureThreshold` and `successThreshold`.
- Deployment `maxSurge`, `maxUnavailable`, `progressDeadlineSeconds`, `revisionHistoryLimit` and `minReadySeconds`.
- Job `backoffLimit`, `completions`, `parallelism`, `completionMode` and cleanup fields.
- CronJob `concurrencyPolicy`, `startingDeadlineSeconds`, success and failure history limits, and `timeZone`.
- `terminationGracePeriodSeconds`, sidecar container behavior and `preStop` ordering.
- PDB `unhealthyPodEvictionPolicy` availability and behavior.
- Service `targetPort` default, headless behavior and endpoint publication.

## Re-check rules

- A field that exists in current documentation may be absent or beta on the target cluster.
- API deprecations are per minor; read the migration guide and confirm with `kubectl api-resources`.
- Controller behavior can change across minors and distributions; verify against the target server, not only the page.
- Do not cite a page as reviewed unless it was opened and its retrieval date recorded.

## Sources

Opened 2026-12-08 unless stated otherwise.

- Kubernetes, *Deployments* — controller and rollout behavior. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- Kubernetes, *StatefulSets* — identity and storage. https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
- Kubernetes, *DaemonSets* — node coverage. https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
- Kubernetes, *Jobs* — finite work. https://kubernetes.io/docs/concepts/workloads/controllers/job/
- Kubernetes, *CronJobs* — scheduled work. https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
- Kubernetes, *Probes* — health checks. https://kubernetes.io/docs/concepts/workloads/pods/probes/
- Kubernetes, *Termination of Pods* — shutdown sequence. https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/
- Kubernetes, *Resource Management for Pods and Containers* — requests and limits. https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
- Kubernetes, *Pod Quality of Service Classes* — QoS criteria. https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/
- Kubernetes, *Specifying a Disruption Budget for your Application* — PDB behavior. https://kubernetes.io/docs/tasks/run-application/configure-pdb/
- Kubernetes, *Service* — exposure model. https://kubernetes.io/docs/concepts/services-networking/service/
