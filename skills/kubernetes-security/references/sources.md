# Security source register and evidence standard

## When to load this reference

Load when you need the dated sources behind a Kubernetes security claim, the version boundary for an admission or token feature, or the evidence standard for saying a control is actually enforced.

## Retrieval record

All pages below were retrieved on **2026-12-08**. Kubernetes documentation served the v1.37 line; v1.36 and v1.35 remain available under versioned hosts. The cluster minor from `kubectl version`, the installed policy engine and the cloud identity provider govern what applies.

## Primary sources

| Source | Used for | Version boundary |
|---|---|---|
| Kubernetes, "Using RBAC Authorization" — https://kubernetes.io/docs/reference/access-authn-authz/rbac/ | Objects, rule fields, aggregation, bindings | Authorization API is stable; default roles vary |
| Kubernetes, "RBAC Good Practices" — https://kubernetes.io/docs/concepts/security/rbac-good-practices/ | Wildcards, Secret listing, escalation verbs | Guidance, not enforcement |
| Kubernetes, "Service Accounts" — https://kubernetes.io/docs/concepts/security/service-accounts/ | Automount, projected tokens, audiences, expiry | Token behavior depends on the minor |
| Kubernetes, "Managing Service Accounts" — https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/ | TokenRequest and legacy token cleanup | Legacy token behavior is versioned |
| Kubernetes, "Secrets" — https://kubernetes.io/docs/concepts/configuration/secret/ | Data model, size, immutability, mounts | Consumption behavior depends on kubelet |
| Kubernetes, "Good practices for Kubernetes Secrets" — https://kubernetes.io/docs/concepts/security/secrets-good-practices/ | Encryption and least privilege | Guidance |
| Kubernetes, "Encrypting Confidential Data at Rest" — https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/ | Providers, configuration, verification | Provider support depends on the minor and build |
| Kubernetes, "Pod Security Standards" — https://kubernetes.io/docs/concepts/security/pod-security-standards/ | Profile controls | Controls change across versions; pin the version |
| Kubernetes, "Pod Security Admission" — https://kubernetes.io/docs/concepts/security/pod-security-admission/ | Labels, modes, exemptions, version pinning | Stable in v1.25; beta in earlier minors |
| Kubernetes, "Configure a Security Context" — https://kubernetes.io/docs/tasks/configure-pod-container/security-context/ | Field semantics | Fields such as AppArmor depend on the minor |
| Kubernetes, "Validating Admission Policy" — https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/ | CEL, bindings, failure policy, actions | Graduation and fields depend on the minor |
| Kubernetes, "Auditing" — https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/ | Policy levels, stages, backends | Audit API version is versioned |
| OWASP, "Kubernetes Security Cheat Sheet" — https://cheatsheetseries.owasp.org/cheatsheets/Kubernetes_Security_Cheat_Sheet.html | Independent configuration checklist | Living page; treat as guidance |
| External Secrets Operator — https://external-secrets.io/ | Sync pattern, only if detected | Product version decides |
| Secrets Store CSI Driver — https://secrets-store-csi-driver.sigs.k8s.io/ | Volume mount pattern, only if detected | Product version decides |
| Kyverno — https://kyverno.io/docs/ | Policy engine, only if detected | Product and policy versions decide |
| OPA Gatekeeper — https://open-policy-agent.github.io/gatekeeper/website/docs/ | Policy engine, only if detected | Product and constraint versions decide |

## Version boundaries to state explicitly

- **Cluster minor.** Pod Security Admission, admissionregistration versions, AppArmor fields, token behavior and encryption provider support change.
- **Policy engine.** Kyverno, Gatekeeper and webhooks have their own versions, CRDs and failure modes.
- **Cloud identity.** Service account federation to a cloud IAM role is provider-specific and often requires an annotation or workload identity webhook.
- **Runtime.** seccomp and AppArmor profile availability depends on the container runtime and node image.
- **Encryption.** The active provider, key custody and rewrite state are cluster-specific and cannot be inferred from a manifest.
- **External store.** Sync, rotation, caching and bootstrap behavior belong to the installed operator or driver.

## Evidence standard

| Grade | Meaning |
|---|---|
| Verified | A command, audit record or admission result proves the control |
| Inferred | Consistent with configuration but not exercised |
| Unverified | Not observed; access or approval was missing |
| Unsupported | The cluster or policy engine lacks the feature |

A role definition is not proof of effective permission. `kubectl auth can-i` or an attempted action is. A namespace label is not proof of enforcement; a denied pod creation is. An encryption manifest is not proof of encrypted storage; a stored-object check is.

## What this skill did not do

No cluster command in this skill was executed against a live cluster while authoring. Examples are templates to be adapted to the detected versions and tested by the user. No RBAC, admission, Secret or encryption change was applied.

## Sources

Retrieved 2026-12-08.

- The primary sources listed above.
- Kubernetes documentation version selector, v1.37 / v1.36 / v1.35 — used to confirm the supported documentation lines.
