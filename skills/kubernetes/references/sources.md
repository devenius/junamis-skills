# Sources

## When to load this reference

Load when you need the dated register behind a Kubernetes claim, when a version-specific behavior is in doubt, or when you must decide which primary page to re-open before advising on a cluster.

## Source register

| Source | Use for | Version or date noted |
|---|---|---|
| [Kubernetes documentation](https://kubernetes.io/docs/home/) | Concepts, tasks, tutorials and reference for the detected minor | Site banner showed v1.37 when opened 2026-12-08 |
| [Kubernetes API reference](https://kubernetes.io/docs/reference/kubernetes-api/) | Kind, field, default and version detail | Verify the served version with `kubectl api-resources` |
| [Deprecated API Migration Guide](https://kubernetes.io/docs/reference/using-api/deprecation-guide/) | Removed versions per minor and replacement APIs | Opened 2026-12-08 |
| [Kubernetes Deprecation Policy](https://kubernetes.io/docs/reference/deprecation-policy/) | API stability tracks and removal windows | Opened 2026-12-08 |
| [Version Skew Policy](https://kubernetes.io/releases/version-skew-policy/) | Client, server, kubelet and component skew | Opened 2026-12-08; example used 1.37 |
| [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) | Context, namespace, diff, apply, dry-run and discovery commands | Opened 2026-12-08 |
| [Objects In Kubernetes](https://kubernetes.io/docs/concepts/overview/working-with-objects/) | Object model, labels, namespaces, ownership and finalizers | Opened 2026-12-08 |
| [Server-Side Apply](https://kubernetes.io/docs/reference/using-api/server-side-apply/) | Field managers, conflicts and ownership | Opened 2026-12-08 |
| [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/) | Privileged, baseline and restricted profiles | Opened 2026-12-08 |
| [Pod Lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) | Pod and container states, conditions and restart behavior | Opened 2026-12-08 |
| [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) | Rollout, ReplicaSet, revision history and status | Opened 2026-12-08 |
| [Helm docs](https://helm.sh/docs/) | Chart, release, values and rollback model | Banner showed 4.3.1 when opened 2026-12-08 |
| [Kustomize](https://kubectl.docs.kubernetes.io/guides/introduction/kustomize/) | Bases, overlays and rendered output | Opened 2026-12-08 |
| [Argo CD auto sync](https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/) | Desired versus live state, prune and self-heal | Opened 2026-12-08 |
| [Flux core concepts](https://fluxcd.io/flux/concepts/) | GitOps, sources, reconciliation and Kustomization | Opened 2026-12-08 |
| [CNCF landscape](https://landscape.cncf.io/) | Vocabulary and project discovery only | Not an authority; verify each project's own docs |

## Version anchors

Checked 2026-12-08: Kubernetes 1.37.3 latest, 1.36.7 and 1.35.11; supported minors 1.37, 1.36 and 1.35. Helm 4.3.3, with 3.22.2 as the final v3 line.

These are orientation points. Managed distributions, enterprise clusters and feature gates differ. Never present an anchor as the installed version and never assume a kind or field exists because the current documentation shows it.

## Re-check rules

- API deprecations are per minor. Read the migration guide for the target server minor, then confirm with `kubectl api-resources` and `kubectl explain`.
- Probe fields, defaults, scheduling features and admission behavior are version- and configuration-dependent. Verify with the installed schema.
- Helm 3 and Helm 4 differ in chart API, CLI behavior and release handling. Identify the installed major before giving commands.
- GitOps behavior depends on the controller, its version, sync policy, prune setting and health checks. Read the detected controller's documentation.
- CNI and ingress behavior depends on the implementation and version, not only on the Kubernetes API object.
- Do not cite a page as reviewed unless it was opened and its version or retrieval date recorded.

## Reporting a source-backed claim

State the page, the version or retrieval date, and the cluster fact that confirms it. When the page and the cluster disagree, the cluster wins; record the discrepancy rather than forcing the documentation onto the environment.

## Sources

Opened 2026-12-08 unless stated otherwise.

- Kubernetes, *Documentation home* — entry point for the current docs and version selector. https://kubernetes.io/docs/home/
- Kubernetes, *Kubernetes API Reference* — generated API and field reference. https://kubernetes.io/docs/reference/kubernetes-api/
- Kubernetes, *Deprecated API Migration Guide* — removals by minor. https://kubernetes.io/docs/reference/using-api/deprecation-guide/
- Kubernetes, *Kubernetes Deprecation Policy* — stability and removal rules. https://kubernetes.io/docs/reference/deprecation-policy/
- Kubernetes, *Version Skew Policy* — supported version combinations. https://kubernetes.io/releases/version-skew-policy/
- Kubernetes, *kubectl Reference* — command behavior and flags. https://kubernetes.io/docs/reference/kubectl/
- Helm, *Docs Home* — packaging documentation; banner 4.3.1. https://helm.sh/docs/
- Kustomize, *Introduction* — overlay model. https://kubectl.docs.kubernetes.io/guides/introduction/kustomize/
- Argo CD, *Auto Sync* — sync policy. https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/
- Flux, *Core Concepts* — reconciliation model. https://fluxcd.io/flux/concepts/
