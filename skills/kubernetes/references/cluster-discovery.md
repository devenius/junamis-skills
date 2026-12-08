# Cluster discovery

## When to load this reference

Load before judging any manifest, rollout or cluster symptom when the cluster identity, API version, context, namespace, installed components or object ownership is not already recorded. Do not give version-specific advice from the latest documentation without this record.

## Discovery order

1. **Context first, content second.** Resolve which cluster and user the current context points to before reading objects.
2. **Server version before manifest version.** The API server decides which kinds and fields exist.
3. **Namespace before object.** The same name in another namespace is a different object and a different blast radius.
4. **Installed components before assumptions.** CNI, ingress, storage, metrics and GitOps differ by distribution.
5. **Ownership before change.** A live object may be reconciled from a source you have not seen.

## Identity and version record

| Fact | Command | Why it matters |
|---|---|---|
| Current context | `kubectl config current-context` | Names the presumed cluster; it does not prove reachability. |
| Effective config | `kubectl config view --minify` | Shows cluster server, user, certificate authority and default namespace without dumping secrets. |
| Client version | `kubectl version --client` | Determines supported flags and output. |
| Server version | `kubectl version` | Determines served APIs, defaults and feature gates. |
| Namespace | `kubectl config view --minify -o jsonpath='{..namespace}'` | Empty output usually means `default`; confirm rather than assume. |
| Identity | `kubectl auth whoami` where supported, or the configured user | Shows the user or service account and groups used for authorization. |
| Permissions | `kubectl auth can-i --list -n <namespace>` | Shows what the identity may read or change; scope the query. |
| API resources | `kubectl api-resources` | Lists served kinds, namespaced status, short names and API group. |
| API versions | `kubectl api-versions` | Lists served group/versions, including CRDs. |
| Object schema | `kubectl explain <kind>.<field>` | Shows the schema and defaults served by this cluster. |

Do not paste kubeconfig contents, client keys, tokens or Secret data into a report. Record names and non-secret metadata.

## Version and skew rules

- `kubectl` is supported within one minor version older or newer than the API server.
- The API server is authoritative for served APIs; a newer client can still be unsupported against an older server.
- Kubelet may be older than the API server but must not be newer; check the current version-skew policy for the exact rule and supported range.
- Managed distributions may lag upstream minors, disable features or run a vendor API server. Record the distribution and its version, not only "Kubernetes".
- The reference anchors 1.37.3, 1.36.7 and 1.35.11 are orientation points, not installed facts.

If client and server are skewed beyond the supported range, say so and treat client-side rendering and validation as unreliable until the user aligns them.

## API discovery and deprecation

| Check | Command or source | Decision |
|---|---|---|
| Is the kind served? | `kubectl api-resources \| grep <kind>` | If absent, the manifest cannot apply. Check the CRD or controller installation. |
| Which version is served? | `kubectl api-resources --api-group=<group>` | Use the served version, not the version in an old example. |
| Is the field served? | `kubectl explain <kind>.<path>` | If absent, the field is unsupported on this cluster. |
| What was removed in this minor? | Deprecated API Migration Guide | Convert the manifest and any client before apply. |
| Are stored objects migrated? | `kubectl get <kind> -o yaml` and storage-version behavior | Persisted objects may be readable through a new API even when old manifests fail. |

Deprecations are per minor. Examples verified in the guide: `extensions/v1beta1` and `networking.k8s.io/v1beta1` Ingress removed in v1.22; `policy/v1beta1` PodDisruptionBudget and PodSecurityPolicy removed in v1.25; `batch/v1beta1` CronJob removed in v1.25; `autoscaling/v2beta2` HorizontalPodAutoscaler removed in v1.26. Do not generalize these dates to other kinds or other clusters.

## Installed components to record

| Component | Discovery | Consequence |
|---|---|---|
| CNI | Node processes, `kubectl get pods -n kube-system`, CNI CRDs, distribution docs | Determines pod networking, IP policy and whether NetworkPolicy is enforced. |
| Service datapath | kube-proxy mode or eBPF replacement, distribution docs | Changes Service routing, session affinity and observable behavior. |
| Ingress or Gateway | IngressClass, GatewayClass, controller pods, CRDs | Determines which routing API actually works. |
| DNS | CoreDNS pods and configuration, NodeLocal DNSCache | Explains name resolution and propagation delay. |
| Storage | CSIDriver, StorageClass, default class, VolumeSnapshotClass | Determines whether claims bind and whether snapshots exist. |
| Metrics | metrics-server, Prometheus, custom metrics API | Determines whether HPA and capacity queries have data. |
| Policy | Pod Security Admission labels, webhooks, policy engine CRDs | Determines whether a pod is admitted and whether policy is enforced. |
| Packaging | Helm release Secrets, Kustomize labels, Argo CD or Flux CRDs | Determines the owning layer and drift behavior. |
| Operators | CRDs with controllers and finalizers | Determines whether custom objects are reconciled and what deletion blocks. |

## Ownership record

For each live object that may change, record:

- `metadata.name`, namespace, kind and API version.
- `metadata.labels`, including recommended labels and the selector labels used by Services and policies.
- `metadata.ownerReferences` and controller references.
- `metadata.managedFields` managers that indicate Helm, GitOps, kubectl or an operator.
- The source repository, chart or overlay that renders it.
- Whether the live object differs from the rendered source, and who is allowed to reconcile it.
- The deletion and retention behavior, especially for claims and cluster-scoped objects.

An object with no owner may still be manually maintained. Do not assume it is safe to adopt or delete.

## Safety checks before any change

- [ ] Context and cluster name match the intended environment.
- [ ] Namespace is explicit and correct for every object, including cluster-scoped objects.
- [ ] Identity has only the permissions the task requires.
- [ ] Server and client versions are recorded and within support.
- [ ] Every kind and field is served by this cluster.
- [ ] The owning GitOps, Helm, Kustomize or operator layer is identified.
- [ ] A diff or server-side dry run is planned, not a live edit.
- [ ] Destructive actions have explicit approval and a data-loss statement.

## Sources

Opened 2026-12-08. Re-check against the installed distribution and API server.

- Kubernetes, *Version Skew Policy* — supported client, server and kubelet skew. https://kubernetes.io/releases/version-skew-policy/
- Kubernetes, *kubectl Reference* — context, namespace, discovery and authorization commands. https://kubernetes.io/docs/reference/kubectl/
- Kubernetes, *Kubernetes API Concepts* — groups, versions, resources and discovery. https://kubernetes.io/docs/reference/using-api/api-concepts/
- Kubernetes, *Deprecated API Migration Guide* — removed versions by minor. https://kubernetes.io/docs/reference/using-api/deprecation-guide/
- Kubernetes, *Kubernetes Deprecation Policy* — stability tracks and removal windows. https://kubernetes.io/docs/reference/deprecation-policy/
- Kubernetes, *Namespaces* — namespaced versus cluster-scoped objects and default namespace behavior. https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/
- Kubernetes, *Pod Security Admission* — enforce, audit and warn modes and namespace labels. https://kubernetes.io/docs/concepts/security/pod-security-admission/
- Kubernetes, *Owners and Dependents* — owner references, garbage collection and controller ownership. https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/
