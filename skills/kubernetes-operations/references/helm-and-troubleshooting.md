# Helm, Kustomize and structured troubleshooting

## When to load this reference

Load when a Helm release times out or diverges from live state, a Kustomize overlay must be rendered and diffed, or a failure needs the ordered evidence path from object status to node state.

## Helm release model

| Concept | What it means |
|---|---|
| Release | A named installation of a chart in a namespace |
| Revision | One upgrade or rollback attempt, stored in release history |
| Chart | Templates, default values, metadata and dependencies |
| Values | Defaults overridden by files and flags at install or upgrade |
| Hook | A resource annotated to run at a lifecycle point, such as pre-upgrade |
| Release record | Stored state used by history, rollback and diff |

Release records use the configured storage driver; Secrets is the common default. Treat them as sensitive: rendered manifests and values can contain credentials.

## Values precedence

1. Chart `values.yaml` defaults.
2. `-f`/`--values` files in the order given; the last file wins per key.
3. `--set`, `--set-string`, `--set-json`, `--set-file` in the order given.
4. `--reuse-values` merges the previous release values; `--reset-values` discards overrides.

Record the exact chart version, values files and flags. `helm get values` shows what the release actually used, which may differ from the repository.

## Helm 3 and Helm 4 differences

| Concern | Helm 3 | Helm 4 |
|---|---|---|
| Wait for readiness | `--wait` boolean | `--wait` takes a strategy such as `watcher`, `hookOnly` or `legacy` |
| Rollback on failed upgrade | `--atomic` | `--rollback-on-failure`; implies waiting |
| Dry run | `--dry-run` boolean | `--dry-run=none`, `client` or `server` |
| Server-side apply | Verify the installed Helm 3 minor; behavior varies | `--server-side` with `auto`, `true` or `false` |
| Conflict and ownership | Client-side update by default | `--force-conflicts`, `--force-replace`, `--take-ownership` |

Verified against the Helm 4.3.1 documentation on 2026-12-08; the reference anchor is Helm 4.3.3. Read `helm version` and the matching command reference before writing an upgrade command. Do not assume a Helm 3 `--atomic` command or boolean `--wait` behaves the same on Helm 4.

## Safe upgrade procedure

1. Record `helm list`, `helm history`, the current chart version and the live image digest.
2. Render with `helm template` and compare with the intended values.
3. Diff against live state with the helm-diff plugin if installed, or `kubectl diff` on the rendered output.
4. Use `--dry-run=server` where the installed version supports it.
5. Check hooks, Jobs and CRD changes separately; a normal resource diff does not show their lifecycle.
6. Confirm the rollback revision and data compatibility.
7. The user runs the upgrade with an explicit timeout, wait strategy and failure behavior.
8. Verify endpoints, digest and a real request, not only `helm status`.

## Common Helm failures

| Failure | Evidence | Recovery |
|---|---|---|
| Timeout waiting for resources | `helm status`, pod events, hooks | Inspect the resource that did not become ready; fix it, then retry or roll back |
| Hook Job failed | Hook pod logs, Job status | Fix the hook or its permissions; hooks are not ordinary resources |
| CRD not upgraded | CRD version and chart notes | CRDs are often not upgraded by `helm upgrade`; apply the documented path deliberately |
| Release in `pending-upgrade` | History and storage record | Determine whether the operation is still running before any retry |
| Live state diverged | Diff shows manual edits or failed hooks | Reconcile deliberately; `--force` or replacement hides the cause |
| Values not applied | `helm get values` versus repository | Correct the flag order or values file |
| Rollback target missing | `helm history` shorter than expected | History limit or storage cleanup removed it; use the image digest and manifest |
| Ownership conflict | Another release or tool manages the object | Resolve ownership before `--take-ownership` or adoption |

Never delete a release Secret or namespace to clear a failed state without explicit approval and a data-loss warning.

## Kustomize and GitOps

| Step | Check |
|---|---|
| Render | `kubectl kustomize <overlay>` produces the intended objects |
| Diff | `kubectl diff -k <overlay>` against the target context |
| Patches | Strategic merge or JSON patch applies to the intended field |
| Name and label prefixes | Service selectors and pod labels stay consistent |
| Images | Digest or tag override is the intended artifact |
| Prune | Removed objects are identified before deletion |
| Ownership | GitOps controller and manual changes do not fight |

GitOps sync waves, prune and drift correction are controller-specific. A repository that matches Git is not proof that the live cluster matches the rendered output; diff both.

## Troubleshooting order

| Order | Question | Evidence |
|---|---|---|
| 1 | What object and revision? | `kubectl get`, owner references, pod template hash |
| 2 | What does the controller say? | Conditions, status fields, generation versus observed generation |
| 3 | What happened? | `kubectl events`, `describe`, scheduler and kubelet messages |
| 4 | What does the process say? | Current logs, previous logs, exit code, restart count |
| 5 | Is it scheduled and mounted? | Node assignment, taints, quota, PVC and volume events |
| 6 | Is it ready and routed? | Pod conditions, EndpointSlices, Service selector |
| 7 | Is the node healthy? | Node conditions, pressure, kubelet and runtime state |
| 8 | Is the dependency healthy? | DNS, network policy, database, external API |

Stop at the first failing layer. Capture output before restarting, deleting or rolling back.

## Evidence commands

These are read-only examples. The user runs any mutating command.

```bash
kubectl config current-context
kubectl version
kubectl -n <namespace> get deploy,rs,pods -o wide
kubectl -n <namespace> rollout status deploy/<name> --timeout=<duration>
kubectl -n <namespace> rollout history deploy/<name>
kubectl -n <namespace> describe deploy/<name>
kubectl -n <namespace> get events --sort-by=.lastTimestamp
kubectl -n <namespace> logs <pod> --previous
kubectl -n <namespace> get endpointslice -l kubernetes.io/service-name=<service>
helm list -n <namespace>
helm history <release> -n <namespace>
helm get values <release> -n <namespace>
helm template <release> <chart> -f <values>
kubectl kustomize <overlay>
kubectl diff -k <overlay>
```

`--timeout` values and event sorting behavior depend on the client version. Record the version with the output.

## Sources

Retrieved 2026-12-08.

- Helm, "helm upgrade" — flags, wait strategies, dry-run and rollback-on-failure. https://helm.sh/docs/helm/helm_upgrade/
- Helm, "helm rollback" — revision rollback. https://helm.sh/docs/helm/helm_rollback/
- Helm, "Charts" — structure, values and templates. https://helm.sh/docs/topics/charts/
- Helm, "Helm 4 overview" — behaviour changes from Helm 3. https://helm.sh/docs/overview/
- Kubernetes, "Declarative Management Using Kustomize" — overlays, patches and rendering. https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
- Kubernetes, "Troubleshooting Applications" — ordered pod and service diagnosis. https://kubernetes.io/docs/tasks/debug/debug-application/
- Kubernetes, "Debug Running Pods" — logs, exec and ephemeral containers. https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
- `kubectl events` reference — event listing and sorting. https://kubernetes.io/docs/reference/kubectl/generated/kubectl_events/
