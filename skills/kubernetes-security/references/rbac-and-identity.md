# RBAC, identity and service account tokens

## When to load this reference

Load when you are mapping who can do what in a cluster, reducing a broad identity, reviewing a privilege-escalation path, or designing service accounts and token projection for a workload or CI pipeline.

## Identity model

| Identity | Authenticated by | Typical use | Risk |
|---|---|---|---|
| Human user | Client certificate, OIDC, provider SSO | Operators and developers | Shared kubeconfigs and long-lived certificates |
| Group | Provider or certificate groups | Binding target for teams | Over-broad group membership |
| Service account | Token, bound projected token | Workloads, controllers, CI | Token leakage and broad bindings |
| Node | Node authorizer and credentials | kubelet | Compromise exposes pods on the node |
| Controller | Service account token | Operators and add-ons | Cluster-wide watches and writes |

Kubernetes has no User object. Users and groups come from the authenticator. A `RoleBinding` can name a user, group or service account as a subject; only service accounts are API objects you can create and delete.

## RBAC objects

| Object | Scope | Contains |
|---|---|---|
| `Role` | Namespace | Rules for resources in that namespace |
| `ClusterRole` | Cluster | Rules for cluster-scoped resources, or reusable rules bound into namespaces |
| `RoleBinding` | Namespace | Binds a Role or ClusterRole to subjects in that namespace |
| `ClusterRoleBinding` | Cluster | Binds a ClusterRole to subjects across the cluster |

A rule has `apiGroups`, `resources`, `verbs` and optionally `resourceNames` and `nonResourceURLs`. Subresources use `resource/subresource`, for example `pods/exec` or `deployments/status`. `resourceNames` does not constrain `list`, `watch` or `create`.

## Least-privilege derivation

1. List the API calls the workload actually makes. Use audit logs, client code or the controller's documented requirements.
2. Map each call to group, resource, subresource and verb.
3. Start with a namespaced Role and add one rule per real need.
4. Bind it to a dedicated service account in the same namespace.
5. Test allowed and denied actions with `kubectl auth can-i --as=system:serviceaccount:<ns>:<sa>`.
6. Remove rules that no call needs, then re-test.

Common verbs:

| Verb | Grants |
|---|---|
| `get`, `list`, `watch` | Read; `list`/`watch` on Secrets reveals contents |
| `create` | Create objects; dangerous for pods, bindings and token requests |
| `update`, `patch` | Modify existing objects |
| `delete`, `deletecollection` | Remove objects |
| `exec`, `attach`, `portforward` | Enter or tunnel into a pod |
| `impersonate` | Act as another user, group or service account |
| `bind`, `escalate` | Create or modify roles beyond your own rights |

## Privilege-escalation paths

| Path | Why it matters | Mitigation |
|---|---|---|
| `get`/`list`/`watch` Secrets | Reads credentials for other workloads | Restrict to the workloads that need them; prefer external stores |
| `create pods` | Can schedule a privileged pod, mount host paths or use a powerful service account | Constrain with admission; treat as privileged |
| `pods/exec`, `pods/attach` | Command execution inside a running container | Limit to break-glass roles with audit |
| `create serviceaccounts/token` | Mints a token for another service account | Restrict and audit |
| `impersonate` | Becomes another identity, including an admin | Grant only to controlled tooling |
| `escalate` on roles | Edits a role beyond the editor's own rights | Remove from normal roles |
| `bind` on roles | Binds a powerful role to a subject | Remove from normal roles |
| `nodes/proxy` | Reaches kubelet and pod endpoints | Restrict to system components |
| `create`/`update` webhooks | Can intercept or mutate admissions | Treat as cluster-admin equivalent |
| Namespace admin | Often includes Secret read and pod creation | Recognise it as broad, not "just namespace" |

A subject that can create a pod with any service account in the namespace can use that account's API rights. Namespace admin is therefore not a small privilege.

## Service accounts and tokens

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: api
  namespace: team-a
automountServiceAccountToken: false
```

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: api
  namespace: team-a
spec:
  serviceAccountName: api
  containers:
    - name: api
      image: registry.example.com/api@sha256:<digest>
      volumeMounts:
        - name: token
          mountPath: /var/run/secrets/tokens
          readOnly: true
  volumes:
    - name: token
      projected:
        sources:
          - serviceAccountToken:
              path: token
              audience: api.example.com
              expirationSeconds: 3600
```

| Control | Effect |
|---|---|
| `automountServiceAccountToken: false` | No default API token in the pod |
| Projected `serviceAccountToken` | Bound token with audience and expiry, refreshed by kubelet |
| `expirationSeconds` | Requested lifetime; the API server may adjust it |
| `audience` | Restricts where the token is accepted; the application must check it |
| TokenRequest API | Mints a bound token for tooling or short-lived access |

Avoid long-lived token Secrets. They do not expire on pod deletion, are easy to copy, and are discouraged by the Kubernetes project. If a legacy token Secret exists, rotate it and migrate the consumer.

## Bindings and review

- Review `system:masters`, `cluster-admin`, `system:unauthenticated` bindings and any binding to `system:serviceaccounts` first.
- A ClusterRoleBinding to a group is only as safe as group membership. Verify the identity provider's group source.
- Aggregated ClusterRoles combine rules by label. Adding an aggregation label to an unrelated role can silently grant its rules.
- Use `kubectl auth can-i --list --as=...` to enumerate effective access, and `--as-group` to test group bindings.
- Impersonation itself requires permission; testing with `--as` is authorized only when the operator holds it.
- Record the review date and owner. Stale bindings accumulate and are rarely removed.

## Test matrix

| Test | Expected |
|---|---|
| Read a Secret in the workload namespace | Denied unless the workload truly needs it |
| Read a Secret in another namespace | Denied |
| Create a pod with a privileged spec | Denied by admission |
| Exec into another workload's pod | Denied |
| Mint a token for another service account | Denied |
| Perform the workload's real API calls | Allowed |
| Start and serve traffic | Successful |

Run tests in a disposable namespace with a disposable service account. Do not test by attempting a real destructive action in production.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Using RBAC Authorization" — objects, rules, aggregation and bindings. https://kubernetes.io/docs/reference/access-authn-authz/rbac/
- Kubernetes, "RBAC Good Practices" — wildcards, Secret listing and escalation verbs. https://kubernetes.io/docs/concepts/security/rbac-good-practices/
- Kubernetes, "Service Accounts" — automount, projected tokens, audiences and expiry. https://kubernetes.io/docs/concepts/security/service-accounts/
- Kubernetes, "Managing Service Accounts" — TokenRequest and legacy token cleanup. https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/
- Kubernetes, "User Impersonation" — `--as` and `--as-group` semantics. https://kubernetes.io/docs/reference/access-authn-authz/user-impersonation/
