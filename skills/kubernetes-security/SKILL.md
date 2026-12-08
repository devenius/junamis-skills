---
name: kubernetes-security
description: "Review and design Kubernetes access and admission: RBAC roles and bindings, service accounts and projected tokens, Secret storage and encryption at rest, external secret stores, Pod Security Standards and admission policy, security context, seccomp and AppArmor, and image pull trust. Use when an identity can do too much, a pod is privileged, a Secret may be exposed, or namespace guardrails are being designed. Read-only review; the user applies RBAC, policy and workload changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kubernetes
  category: infrastructure-devops
  kind: capability
---

# Kubernetes security

## Purpose and activation

Map who and what can act on a cluster, reduce that access to the minimum the workload or operator needs, and put tested admission guardrails around what a pod may become. The deliverable is an identity matrix, an RBAC diff, a token and Secret design, a hardened pod security context, staged admission policy, allowed-and-denied test evidence, residual risk, and the controls the cluster administrator still owns.

Activate this skill when:

- A CI or workload identity holds `cluster-admin`, wildcard verbs or Secret read in more namespaces than it needs.
- A pod runs as root, is privileged, mounts the host filesystem or needs capabilities reduced.
- Secret storage, encryption at rest, rotation or an external secret store is being designed.
- Pod Security Admission labels, a validating policy, or an image trust gate is being introduced.
- A service account token, kubeconfig or Secret may have leaked.
- An audit trail for RBAC changes, exec sessions or admission denials is missing.

## When not to use

- **The pod cannot reach a Service or DNS because of NetworkPolicy.** Use `kubernetes-networking`.
- **The readiness probe or pod template is wrong.** Use `kubernetes-workloads`.
- **A Helm release, rollout or autoscaler is stuck.** Use `kubernetes-operations`.
- **The question is application login, sessions, roles or tenant authorization.** Use `authentication-authorization`; cluster RBAC is not application authorization.
- **The node's SSH, kernel, audit daemon or container runtime is the target.** Use `linux-security` or `docker-security`.
- **The task is cluster provisioning, control-plane flags or etcd operations.** Use `cloud` or the cluster administrator; this skill reviews configuration, it does not build the control plane.
- **Image signing, SBOM or dependency provenance is the main question.** Use `security-supply-chain`; image trust at admission is only one gate here.
- **A live compromise is in progress.** Use `reliability-incident-response` for command; this skill performs scoping and containment changes the user executes.

## Project discovery

Record evidence before proposing a control. Never print a Secret value while discovering.

| Area | Collect |
|---|---|
| Cluster | Context, server version, distribution, whether RBAC authorization is enabled, admission plugins and policy engines. |
| Identity | Human, CI, controller and workload identities; groups; authentication method; impersonation rights; `system:masters` membership. |
| RBAC | Roles, ClusterRoles, bindings, aggregated roles, wildcards, `escalate`/`bind`/`impersonate`, Secret read, `pods/exec`, `serviceaccounts/token`. |
| Service accounts | Dedicated accounts, `automountServiceAccountToken`, projected token audience and expiry, image pull secrets, cloud identity federation. |
| Secrets | Secret count and consumers, etcd encryption configuration and KMS, Secret size and immutability, mounts versus environment variables. |
| External stores | External Secrets Operator, Secrets Store CSI driver, Vault or cloud secret manager, sync and rotation behavior. |
| Pod security | Pod Security Admission labels on each namespace, exemptions, policy engine and version, existing violations, runtime class. |
| Pod spec | `securityContext`, capabilities, seccomp, AppArmor/SELinux, volumes, host namespaces, root filesystem. |
| Image trust | Registries, digest pinning, pull secrets, signature verification, scanning and admission enforcement. |
| Audit | Audit policy and level, log destination and retention, alerting on RBAC and Secret access. |
| Acceptance | The workload that must keep running, the denied action that must fail, and the owner who accepts residual risk. |

Mark any control you cannot inspect as unverified. A namespace label is not proof that admission enforced it.

## Workflow

1. **Confirm context and scope.** Read the current context and target namespaces. Separate cluster-scoped review from namespace-scoped change; never apply cluster-wide RBAC as a side effect of a workload fix.
2. **Build the identity matrix.** For each human, CI, controller and workload identity, record namespace, verbs, resources, resource names and the shortest path to cluster-admin or Secret read.
3. **Derive the minimum.** Use the workload's actual API calls and the controller's documented requirements. Prefer namespaced Roles, named resources and explicit verbs over wildcards.
4. **Review escalation paths.** `create pods`, `pods/exec`, `pods/attach`, `pods/portforward`, `escalate`, `bind`, `impersonate`, `serviceaccounts/token`, non-resource URLs, Secret read and node access can each lead to full control. Treat them as privileged even when the verb looks narrow.
5. **Reduce identity scope.** Create a dedicated service account per workload, disable automount when the API is not used, project a short-lived audience-scoped token only where needed, and bind the narrowest Role.
6. **Harden the pod.** Apply the restricted profile where possible: non-root, no privilege escalation, drop all capabilities, read-only root filesystem, `RuntimeDefault` seccomp, and explicit writable volumes only where required.
7. **Fix Secret handling.** Keep values in the cluster Secret mechanism or an external store, restrict read access, confirm encryption at rest, and define rotation and failure behavior. Never commit a value or print it.
8. **Stage admission.** Start with Pod Security Admission `warn` and `audit`, measure violations, then `enforce`. Add a validating policy only for the specific unsafe configurations the profile does not cover.
9. **Test allowed and denied actions.** Use `kubectl auth can-i --as` and a disposable namespace. Attempt a privileged pod, a Secret read and an exec that should fail. Confirm the workload still starts and serves.
10. **Review the audit path.** Confirm RBAC changes, Secret access, exec sessions and admission denials are logged and retained, and name who reviews them.
11. **Report and hand off.** Return the identity matrix, RBAC diff, pod security context, Secret design, policy tests, residual risk and cluster-admin-owned controls. The user applies and rolls back.

## Correctness, security, performance and operations

**Correctness**

- RBAC is additive. A subject's effective permission is the union of all bindings; a narrow Role does not subtract from a broad ClusterRoleBinding.
- `resourceNames` narrows `get`, `update` and `patch` for named objects; it does not make `list`, `watch` or `create` safe.
- `list` or `watch` on Secrets reveals contents even without `get`. Treat both as Secret read.
- A RoleBinding can bind a ClusterRole inside one namespace. Use that to reuse a role without granting cluster scope.
- Aggregated ClusterRoles inherit labels and can change when another role is added. Review the rules, not only the name.
- Pod Security Admission labels apply at admission time. Existing pods are not retroactively evicted; a version mismatch can change which controls apply.
- `warn` and `audit` report but do not block. Only `enforce` prevents admission.
- A validating policy with `failurePolicy: Fail` can block every matching request if its expression or parameters break.

**Security**

- Read-only by default. The user applies Roles, bindings, policies, labels, security contexts and Secret changes. Never change production RBAC or admission enforcement unilaterally.
- Treat Secret read, `pods/exec`, `create pods` and `impersonate` as root-equivalent. Any one can usually reach another workload's credentials or the node.
- Base64 is encoding, not encryption. Secrets are stored unencrypted in etcd unless encryption at rest is configured and the key is protected.
- Prefer projected, short-lived, audience-scoped service account tokens. Avoid long-lived token Secrets and shared kubeconfigs.
- Mount Secrets as files when the application can reload them; environment variables do not update and leak into process listings and crash dumps.
- Image digest pinning proves identity, not safety. Combine registry trust, signature or provenance policy and vulnerability response.
- Do not relax a policy to make a deployment pass without naming the exception, its owner, its expiry and the compensating control.
- Audit evidence can itself contain sensitive data. Restrict access and retention deliberately.

**Performance**

- Admission webhooks and policy engines sit in the request path. Measure latency and design for their unavailability; a failing `Fail` webhook can stop all admissions.
- Projected token refresh and Secret volume updates are eventually consistent. Applications must tolerate rotation without a restart.
- Large numbers of fine-grained Roles and bindings increase authorization cost and review burden. Prefer a small set of reviewed roles.
- Encryption at rest adds write cost at the API server and depends on KMS availability. Test the failure mode before enabling it in production.

**Operations**

- Name the cluster, namespace and policy engine version in every claim. Managed distributions differ in default admission.
- Store RBAC, PSA labels and policies in version control, not only in live objects.
- Keep a rollback binding or policy before reducing access; a bad RBAC change can lock out the operators who would fix it.
- Separate the break-glass identity from daily identities, alert on its use, and review it after every use.
- Record exemptions with an owner and a review date. Permanent exemptions become the real policy.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Cluster-admin convenience | CI or workload can do everything | Preserve audit evidence, replace with a namespaced Role, rotate any exposed credential, and review what it touched |
| Wildcard RBAC | `*` verbs or resources grant unexpected access | Enumerate effective rules, narrow to explicit verbs and resources, and re-test |
| Secret read as root | A subject reads Secrets across namespaces | Scope `get`/`list`/`watch`; preserve access evidence, rotate exposed values, and review use |
| Escalation through pods | A subject cannot edit Roles but can create privileged pods | Remove `create pods` or constrain admission; review the full escalation graph |
| Token leakage | Long-lived token in a Secret, image or log | Preserve token-use evidence, delete and rotate, switch to projected tokens, and review use |
| Base64 mistaken for encryption | etcd contains readable Secret values | Enable encryption at rest with a protected KMS key, then verify a read |
| Secret in Git or logs | A value appears in a manifest, values file or log | Preserve access evidence, revoke and rotate, remove the artifact, and add detection; assume disclosure |
| PSA label mismatch | Namespace labelled but privileged pods still admitted | Check enforce mode, version label and exemptions; verify with a denied create |
| Over-strict policy | Legitimate workload cannot start | Reproduce in audit mode, grant the narrowest exception, and record owner and expiry |
| Webhook outage | All admissions fail after a policy change | Restore the webhook or its failure policy, use the documented break-glass path, and review the outage |
| Image trust gap | A signed but vulnerable image runs | Combine provenance, scanning and registry policy; do not treat a signature as a vulnerability guarantee |
| Destructive scope | A binding or policy change locks out operators | Keep the prior object, use a break-glass identity, and apply in a non-production namespace first |

When blocked, state which identity, namespace or admission control could not be inspected, the risk that remains, and the approval needed. Never present an unrun `auth can-i` or a denied admission as passed.

## Verification and completion criteria

- The identity matrix covers human, CI, controller and workload identities, with namespaces and effective verbs.
- RBAC is namespaced least privilege, and the escalation paths (`create pods`, `exec`, `impersonate`, `bind`, `escalate`, Secret read) were reviewed.
- Service account automount is disabled where unused; projected token audience and expiry are stated where used.
- Secret storage, encryption at rest, rotation and the external-store failure mode are documented; no value was printed.
- The pod security context was evaluated against the restricted profile, and every deviation has a reason.
- Admission was staged in `warn` or `audit` before `enforce`, and the effective mode was verified.
- Allowed and denied actions were tested with `kubectl auth can-i --as` or a disposable namespace, or marked unverified.
- Audit coverage for RBAC, Secret access, exec and admission denial is stated with an owner.
- Residual risk and cluster-admin-owned controls are listed, and the user performed any change.

Complete when the requester can answer: who can do what, what a pod can access, what the cluster admits, how it was tested, how to revert it, and what remains unverified.

## Related first-party skills

- `kubernetes` — parent cluster context, version and child selection.
- `kubernetes-workloads` — pod spec, service account, probes and resource context.
- `kubernetes-networking` — NetworkPolicy and namespace isolation that complement RBAC.
- `kubernetes-operations` — policy rollout, Helm release state and troubleshooting.
- `security` — threat framing and risk acceptance.
- `security-secrets` — credential lifecycle, storage, rotation and redaction outside the cluster object.
- `security-supply-chain` — image signing, SBOM, provenance and vulnerability policy.
- `security-auditing` — evidence-backed review, severity and retest.
- `authentication-authorization` — application identity and authorization, not cluster RBAC.
- `linux-security` and `docker-security` — node and runtime isolation the cluster inherits.
- `cloud` — cloud IAM and workload identity federation.
- `observability` — audit logs, admission denials and alerting.
- `reliability-incident-response` — containment when an identity or workload is compromised.

Load only the control in question. An RBAC-only change normally needs this skill; add `security-secrets` when the secret store itself changes.

## External recommendations

None. No external policy bundle, chart or hardening script is recommended or bundled. Kubernetes admission APIs, policy engines and cloud identity integrations change by version and installation, and a pasted policy can widen or break access. Use the official documentation for the detected Kubernetes minor, the installed policy engine and the cloud identity provider. The first-party fallback is this skill, its references and those primary sources.

## Sources

All pages below were retrieved on 2026-12-08 against the v1.37 Kubernetes documentation; confirm the cluster minor before applying a claim.

- Kubernetes, "Using RBAC Authorization" — roles, bindings, aggregation and rule fields. https://kubernetes.io/docs/reference/access-authn-authz/rbac/
- Kubernetes, "RBAC Good Practices" — wildcards, Secret listing and escalation verbs. https://kubernetes.io/docs/concepts/security/rbac-good-practices/
- Kubernetes, "Service Accounts" — automount, projected tokens, audiences and expiry. https://kubernetes.io/docs/concepts/security/service-accounts/
- Kubernetes, "Secrets" — types, size, immutability and consumption. https://kubernetes.io/docs/concepts/configuration/secret/
- Kubernetes, "Good practices for Kubernetes Secrets" — encryption and least privilege. https://kubernetes.io/docs/concepts/security/secrets-good-practices/
- Kubernetes, "Encrypting Confidential Data at Rest" — EncryptionConfiguration and KMS. https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
- Kubernetes, "Pod Security Standards" — privileged, baseline and restricted controls. https://kubernetes.io/docs/concepts/security/pod-security-standards/
- Kubernetes, "Pod Security Admission" — namespace labels, modes and exemptions. https://kubernetes.io/docs/concepts/security/pod-security-admission/
- Kubernetes, "Configure a Security Context" — fields and examples. https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
- Kubernetes, "Validating Admission Policy" — CEL, bindings, failure policy and actions. https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
- Kubernetes, "Auditing" — policy levels, stages and backends. https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
- OWASP, "Kubernetes Security Cheat Sheet" — configuration and isolation checklist. https://cheatsheetseries.owasp.org/cheatsheets/Kubernetes_Security_Cheat_Sheet.html

Admission APIs, Pod Security Admission versions, policy engines and workload identity integrations differ by version and installation. Confirm them before making a version-dependent claim.

## Reference map

| File | Load when |
|---|---|
| [RBAC and identity](references/rbac-and-identity.md) | You are mapping subjects, reviewing escalation paths, or designing service accounts and tokens. |
| [Secrets and admission](references/secrets-and-admission.md) | Encryption, external stores, Pod Security Admission or a validating policy is the task. |
| [Pod hardening](references/pod-hardening.md) | You need the security context, capabilities, seccomp, filesystem and image trust controls. |
| [Failure modes](references/failure-modes.md) | Access is too broad, a Secret leaked, a policy locked out a workload or a webhook failed. |
| [Sources](references/sources.md) | You need the dated source register, version boundaries or the evidence standard. |
