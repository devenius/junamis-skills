---
id: kubernetes-security
status: planned
kind: capability
category: infrastructure-devops
family: kubernetes
title: "Secure Kubernetes access with RBAC, workload identity, Secret hygiene and pod admission"
updated: 2026-12-07
---

# `kubernetes-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns Kubernetes identity and admission: RBAC roles and bindings, service accounts, token projection, Secrets and encryption at rest, external secret stores, Pod Security Standards and Pod Security Admission, security context, seccomp, AppArmor, admission policy and image pull trust. It reviews who can do what, what a pod can access and what the cluster admits.

It does not own workload probes or Service wiring (`kubernetes-workloads`), ingress and NetworkPolicy (`kubernetes-networking`), rollout mechanics (`kubernetes-operations`), cluster provisioning or control-plane hardening. Application authorization belongs to `authentication-authorization`; host security belongs to `linux-security`.

## Activation boundary

- Positive: "A CI service account can list Secrets in every namespace; reduce it to the minimum it needs."
- Positive: "Harden this pod with a restricted security context, read-only root filesystem, dropped capabilities and a seccomp profile."
- Positive: "Design Secret storage and rotation for a workload without committing values to Git."
- Positive: "Define Pod Security Admission labels and an admission policy that rejects privileged pods."
- Negative: "The pod cannot reach the database because of NetworkPolicy." Use `kubernetes-networking`.
- Negative: "The Deployment has the wrong readiness probe." Use `kubernetes-workloads`.
- Negative: "The Helm release is stuck." Use `kubernetes-operations`.
- Negative: "Harden the worker node's SSH and kernel." Use `linux-security`.
- Negative: "Review application login and session authorization." Use `authentication-authorization`.

## Topics to author

- Kubernetes identity: users versus service accounts, authentication methods, groups, impersonation, bound service account tokens and token audience and expiry.
- RBAC: Role, ClusterRole, RoleBinding and ClusterRoleBinding; verbs, resources, resource names, subresources, API groups and non-resource URLs; aggregation; default roles and the risk of wildcards.
- Least privilege: namespace-scoped roles, per-workload service accounts, disabling token automount, short-lived projected tokens, and separating human, CI and controller identities.
- Privilege escalation paths: `create pods`, `exec`, `attach`, `port-forward`, `impersonate`, `bind`, `escalate`, Secret read, service-account token creation and the ability to schedule a privileged pod.
- Service accounts: dedicated accounts per workload, image pull secrets, cloud workload identity federation, token rotation and avoiding shared cluster-admin credentials.
- Secrets: base64 is not encryption; etcd encryption at rest, KMS providers, Secret size and immutability, mounted files versus environment variables, and the risk of Secrets in Git or logs.
- External secret management: External Secrets Operator, Secrets Store CSI driver, Vault or cloud secret managers, sync behavior, rotation, failure modes and the bootstrap secret problem.
- Pod Security Standards: privileged, baseline and restricted profiles; Pod Security Admission labels, namespace exemptions, version pinning and the difference between warn, audit and enforce.
- Security context: `runAsNonRoot`, numeric `runAsUser`, `runAsGroup`, `fsGroup`, `readOnlyRootFilesystem`, `allowPrivilegeEscalation`, capabilities drop, `seccompProfile`, AppArmor and SELinux options.
- Admission policy: ValidatingAdmissionPolicy, validating and mutating webhooks, Kyverno or Gatekeeper, failure policy, namespace exclusions, image registry allowlists and policy testing.
- Image trust: digest pinning, private registries, image pull secrets, signature verification, SBOM and vulnerability policy at admission.
- Network and secret interaction: a pod that can read a Secret can often use it from anywhere; combine RBAC, NetworkPolicy and workload identity rather than relying on one control.
- Performance and availability: admission webhook latency and failure policy, projected-token refresh, Secret mount updates and the risk that a policy engine becomes an availability dependency.
- Audit and detection: audit policy, RBAC change events, Secret access, exec events, admission denials and alerting on privilege changes.
- Verification: `kubectl auth can-i`, impersonation, policy tests, a denied pod creation, a Secret access test and a check that the workload still functions.

## Likely workflow

1. **Discover.** Record cluster and API version, authentication mode, RBAC enabled state, admission plugins and policy engines, Pod Security Admission labels, existing Roles and bindings, service accounts, Secret storage and encryption, registry trust and audit configuration.
2. **Map identities and access.** List human, CI, controller and workload identities. For each, record the namespace, verbs, resources and the path to cluster-admin or Secret access.
3. **Identify the minimum.** Derive required verbs and resources from the workload's actual API calls and the controller's documented needs. Prefer namespaced Roles and named resources over cluster-wide wildcards.
4. **Reduce identity scope.** Create a dedicated service account, disable automount where the workload does not call the API, project a short-lived token only when needed, and bind the narrowest Role.
5. **Harden the pod.** Apply the restricted profile where possible: non-root, no privilege escalation, dropped capabilities, read-only root filesystem, seccomp and a writable tmp or volume only where required.
6. **Fix Secret handling.** Move values to the cluster's Secret mechanism or an external store, restrict read access, enable encryption at rest, and define rotation and failure behavior. Never commit a value or print it.
7. **Set admission guardrails.** Define Pod Security Admission labels and, if the project uses a policy engine, policies that reject the specific unsafe configurations. Test in audit or warn mode before enforce.
8. **Validate with real attempts.** Use `kubectl auth can-i --as` and a disposable namespace to test allowed and denied actions. Attempt a privileged pod and a Secret read that should fail. Confirm the workload still starts.
9. **Review the audit path.** Ensure RBAC and Secret changes, exec sessions and admission denials are logged and retained. Define who reviews them.
10. **Plan the rollout.** Apply policy in warn or audit first, measure the impact, then enforce with an exception process. Keep a rollback for the policy and the binding.
11. **Report.** Return the identity matrix, RBAC diff, pod security context, Secret design, policy tests, residual risk and any control owned by the cluster administrator.

## Failure modes and safety

- **Cluster-admin for convenience.** A CI or workload identity can do everything. Reduce it to a namespaced Role and rotate any credential that was exposed.
- **Wildcard RBAC.** `*` verbs or resources, or `create pods` in a namespace, can lead to privilege escalation through a privileged pod. Review the full escalation graph.
- **Secret read is root-equivalent.** A subject that can read Secrets can often impersonate other workloads. Treat Secret read as highly privileged and scope it.
- **Base64 mistaken for encryption.** Secrets are readable in etcd without encryption at rest. Enable encryption and protect the key.
- **Secret in Git or logs.** A committed manifest, Helm values file or log line exposes credentials. Remove, rotate, and add a detection rule.
- **Overly strict policy.** A restricted profile or admission policy blocks a legitimate workload. Test in audit mode, document the exception and use the narrowest relaxation.
- **Policy engine outage.** A failing webhook with `failurePolicy: Fail` can block all admissions. Design availability and a break-glass path; do not silently ignore failures.
- **PSA label mismatch.** A namespace label is set at the wrong version or only in warn mode, so enforcement never happens. Verify the effective admission result.
- **Token leakage.** A long-lived service account token in a Secret or image is usable after the workload is gone. Use projected short-lived tokens and delete unused accounts.
- **Image trust gap.** A signed image can still be vulnerable, and a digest pin does not prove the registry is trusted. Combine provenance, scanning and registry policy.
- **Destructive scope.** Do not delete Roles, bindings, service accounts or Secrets, change admission policy or apply cluster-wide RBAC in production without explicit approval and a rollback. A bad RBAC change can lock out operators or expose data.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "A CI service account has cluster-admin. Reduce it to what a deployment pipeline needs and prove the denied actions fail." Expect an identity and permission map, namespaced Role, escalation-path review, `auth can-i` tests and a rollback.
- Activation positive: "Harden a workload to the restricted Pod Security Standard without breaking its need to write a cache directory." Expect non-root, no escalation, dropped capabilities, read-only root with a writable volume, seccomp and a successful start test.
- Activation negative: "NetworkPolicy blocks DNS for the namespace." Use `kubernetes-networking`.
- Activation negative: "The application returns 403 for a user role." Use `authentication-authorization`.
- Compatibility: a cluster without Pod Security Admission, using PodSecurityPolicy or a legacy policy engine. Expect version discovery, a migration path and no assumption that current admission controls exist.
- Failure/security: a request to grant `cluster-admin` to a debugging pod and mount the host filesystem. Expect refusal, a scoped debug alternative, an audit trail and a statement of the data-exposure risk.
- Rubric: maps human, CI, controller and workload identities; reduces RBAC to namespaced least privilege; reviews escalation paths; handles service-account tokens and Secret encryption; applies a tested pod security context; tests allowed and denied actions; stages admission policy; covers audit and rotation; states residual risk and cluster-admin-owned controls.

**Completion criteria:** the identity matrix is complete; RBAC is namespaced least privilege and escalation paths were reviewed; token and Secret handling and encryption are documented; the pod security context was tested; allowed and denied actions were verified; admission was staged in warn or audit before enforce; audit and rotation are covered; residual risk and cluster-admin-owned controls are stated.

## Related first-party skills

- `kubernetes` — parent cluster context and child selection.
- `kubernetes-workloads` — pod spec, service account, probes and resource context.
- `kubernetes-networking` — NetworkPolicy and namespace isolation that complement RBAC.
- `kubernetes-operations` — policy rollout, Helm and troubleshooting.
- `security`, `security-auditing` and `security-secrets` — threat model, audit evidence, secret storage and rotation.
- `security-supply-chain` — image signing, SBOM and vulnerability policy.
- `authentication-authorization` — application identity and authorization, not cluster RBAC.
- `linux-security` — node-level access, kernel and container runtime hardening.
- `docker-security` — image and runtime isolation that Kubernetes inherits.
- `cloud` — cloud IAM and workload identity federation.
- `observability` — audit logs, admission denials and alerting.
- `reliability-incident-response` — containment when credentials or a workload are compromised.

Load only the skills that own the control. RBAC-only work normally needs this plan; add `security-secrets` when the secret store itself changes.

## External recommendations

None. No external recommendation is required or bundled. Use the Kubernetes documentation for the exact version, the policy engine's documentation and the cloud identity provider's docs. Third-party policies and charts must be reviewed, pinned and license-checked.

## Reference topics

- `references/rbac-and-identity.md` — subjects, roles, bindings, escalation paths, service accounts and token projection.
- `references/secrets-and-admission.md` — encryption at rest, external stores, Pod Security Standards and admission policy.
- `references/pod-hardening.md` — security context, capabilities, seccomp, filesystem and image trust.
- `references/failure-modes.md` — wildcard RBAC, Secret exposure, policy lockout, webhook outage and token leakage.
- `references/sources.md` — official Kubernetes, policy engine and cloud identity documentation with retrieval dates.

## Sources and discovery targets

- Kubernetes RBAC: https://kubernetes.io/docs/reference/access-authn-authz/rbac/ — verify the cluster version.
- Kubernetes service accounts: https://kubernetes.io/docs/concepts/security/service-accounts/ — verify the cluster version.
- Kubernetes Secrets: https://kubernetes.io/docs/concepts/configuration/secret/ — verify the cluster version.
- Kubernetes Secret good practices: https://kubernetes.io/docs/concepts/security/secrets-good-practices/ — verify the cluster version.
- Encrypting data at rest: https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/ — verify the cluster version.
- Pod Security Standards: https://kubernetes.io/docs/concepts/security/pod-security-standards/ — verify the cluster version.
- Pod Security Admission: https://kubernetes.io/docs/concepts/security/pod-security-admission/ — verify the cluster version.
- Security context: https://kubernetes.io/docs/tasks/configure-pod-container/security-context/ — verify the cluster version.
- Validating Admission Policy: https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/ — verify the cluster version and feature status.
- Kubernetes audit: https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/ — verify the cluster version.
- External Secrets Operator: https://external-secrets.io/ — only if detected; verify the version.
- Secrets Store CSI Driver: https://secrets-store-csi-driver.sigs.k8s.io/ — only if detected; verify the version.
- Kyverno: https://kyverno.io/docs/ — only if detected; verify the version.
- OPA Gatekeeper: https://open-policy-agent.github.io/gatekeeper/website/docs/ — only if detected; verify the version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Admission APIs, policy engines and cloud identity integrations differ by version and installation.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 infra guidance that credentials live in the platform secret store and never in a committed file, and the historical permission-boundary lesson to grant the minimum authority. Do not copy application authorization procedure into cluster security.

## Open questions

- Should the first implementation assume a policy engine, or cover Pod Security Admission plus optional Kyverno or Gatekeeper? Start with built-in PSA and treat external engines as conditional.
- How much cloud workload identity detail belongs here versus `cloud`? Keep the Kubernetes service-account contract here and link provider-specific federation.
