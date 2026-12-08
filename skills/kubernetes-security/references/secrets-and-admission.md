# Secrets, encryption, Pod Security Standards and admission policy

## When to load this reference

Load when Secret storage, encryption at rest, an external secret store, Pod Security Admission, a validating policy or an admission webhook is the design question. It covers the control plane and namespace guardrails; application credential lifecycle stays with `security-secrets`.

## Secret fundamentals

- A Secret stores base64-encoded data. Encoding is not encryption.
- Secrets are stored unencrypted in etcd by default unless encryption at rest is configured.
- The data field is limited to 1 MiB. Large certificates or bundles need a different mechanism.
- `immutable: true` prevents updates; a change requires creating a new Secret and updating consumers.
- Mounted Secret volumes are updated eventually by kubelet. Environment variables are read at container start and do not update. `subPath` mounts do not receive updates.
- A pod that can read a Secret can use it from anywhere it can reach. Combine RBAC, NetworkPolicy and workload identity rather than relying on one control.
- `stringData` is a write convenience; the API stores and returns `data`.

## Access control

| Consumer | Recommended access |
|---|---|
| Workload | Its own Secret, mounted read-only, via a dedicated service account |
| Controller | Only the Secrets it reconciles, ideally namespace-scoped |
| Human operator | Break-glass only, audited, time-boxed |
| CI pipeline | Short-lived identity, not a stored cluster Secret |
| Monitoring | No Secret read; expose derived health, not values |

`list` and `watch` on Secrets reveal contents even without `get`. Restrict all three.

## Encryption at rest

Encryption at rest is configured on the API server with an `EncryptionConfiguration` that lists resources and providers. KMS-backed providers keep the data encryption key outside etcd; local key providers store key material on the control-plane host. The identity provider is the no-encryption fallback.

| Step | Evidence |
|---|---|
| Configuration present | API server flag and `EncryptionConfiguration` reviewed by the cluster administrator |
| Provider healthy | KMS or key provider status and API server logs |
| Write and read | Create a test Secret after enabling, read it back, and confirm the stored bytes are not plaintext |
| Key custody | Key owner, rotation and break-glass documented |
| Failure mode | What happens when KMS is unavailable is tested and accepted |
| Existing data | Whether old Secrets were rewritten after enabling encryption |

Do not claim a Secret is encrypted because a configuration file exists. Confirm the active provider and a stored-object check with the cluster administrator.

## External secret stores

| Pattern | How it works | Trade-off |
|---|---|---|
| External Secrets Operator | CRDs sync a provider secret into a Kubernetes Secret | A synced copy remains in etcd; sync and rotation behavior matter |
| Secrets Store CSI driver | Mounts provider secrets into a pod volume | No long-lived Kubernetes Secret; provider availability is in the pod start path |
| Vault agent or sidecar | Authenticates and renders or injects credentials | Extra component and template surface |
| Cloud secret manager SDK | Workload identity fetches at runtime | Application coupling and provider SDK |

Design questions:

1. Which identity authenticates to the external store, and how is it federated from the service account?
2. What happens when the store is unavailable at pod start and during rotation?
3. Is the value cached in a Kubernetes Secret, on disk, in memory or in an environment variable?
4. How does rotation reach the consumer without a restart, and what is the maximum exposure window?
5. Where does the bootstrap credential live, and who can read it?
6. Are values redacted from logs, events and crash output?

Do not copy a provider's sample manifests or policies into this repository. Use the installed version's documentation.

## Pod Security Standards

| Profile | Intent | Typical controls |
|---|---|---|
| `privileged` | Unrestricted | No restrictions; known escalations allowed |
| `baseline` | Prevent known escalations | No privileged containers, host namespaces, hostPath, added capabilities beyond the allowlist, or unsafe sysctls |
| `restricted` | Current hardening practice | Everything in baseline plus non-root, no privilege escalation, all capabilities dropped, seccomp `RuntimeDefault` or `Localhost`, restricted volume types |

Namespace labels:

```yaml
metadata:
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: v1.37
    pod-security.kubernetes.io/audit: restricted
    pod-security.kubernetes.io/audit-version: v1.37
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/warn-version: v1.37
```

| Mode | Effect |
|---|---|
| `enforce` | Rejects pods that violate the profile |
| `audit` | Records the violation in the audit log; pod is admitted |
| `warn` | Returns a warning to the client; pod is admitted |

Rules:

- Only `enforce` blocks. A namespace labelled only `warn` still admits privileged pods.
- The version label pins the policy definition. Without it, the cluster's default version applies; a control-plane upgrade can change what is allowed.
- Exemptions are configured in the admission controller configuration, not by a namespace label. Record the owner and review date.
- PSA evaluates pods at admission. Existing pods are not evicted when a label changes.
- A workload that needs a deviation should get a narrowly scoped exception, not a namespace-wide downgrade.

## Validating admission policy

```yaml
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: require-non-root
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
      - apiGroups: [""]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["pods"]
  validations:
    - expression: "object.spec.containers.all(c, has(c.securityContext) && has(c.securityContext.runAsNonRoot) && c.securityContext.runAsNonRoot == true)"
```

```yaml
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: require-non-root
spec:
  policyName: require-non-root
  validationActions: [Deny]
```

| Field | Choice |
|---|---|
| `failurePolicy` | `Fail` blocks on evaluation error; `Ignore` admits |
| `validationActions` | `Deny`, `Warn`, `Audit`; `Deny` and `Warn` cannot be combined |
| `matchConstraints` | Limits which requests are evaluated; too broad a match increases blast radius |
| `paramKind` | Optional parameter object for reusable policy |

This example checks container-level fields only. Adapt it to accept a pod-level `runAsNonRoot` if that is the project's convention, and test both an allowed and a denied pod before adding `Deny`.

Stage with `Warn` and `Audit`, inspect the audit records, then add `Deny`. A CEL expression that errors under `Fail` can block every matching request, including controllers that reconcile the policy.

## Webhooks and policy engines

- A validating webhook with `failurePolicy: Fail` is an availability dependency. Check scope, timeout, namespace exclusions and the webhook's own availability.
- Mutating webhooks can change the object before validation. Review order and reinvocation behavior.
- Kyverno and Gatekeeper are conditional: use only when installed, pin the version, and review the policy source and license.
- Exclude the policy engine's own namespace and critical system namespaces deliberately, not by accident.
- Test a denied object and an allowed object after every policy change.

## Audit

| Event | Why it matters |
|---|---|
| Role, ClusterRole, binding changes | Privilege changes |
| Secret `get`, `list`, `watch` | Credential access |
| `pods/exec` and `attach` | Interactive access |
| Token creation | Identity minting |
| Admission denials | Guardrail activity and false positives |
| Webhook or policy changes | Control-plane trust |

Audit level `Metadata` records who, what and when without the request body; `Request` adds the body and can capture Secrets. Choose deliberately and restrict access to audit storage.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Secrets" — data model, size, immutability and consumption. https://kubernetes.io/docs/concepts/configuration/secret/
- Kubernetes, "Good practices for Kubernetes Secrets" — encryption and least privilege. https://kubernetes.io/docs/concepts/security/secrets-good-practices/
- Kubernetes, "Encrypting Confidential Data at Rest" — providers, configuration and verification. https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
- Kubernetes, "Pod Security Standards" — profile controls. https://kubernetes.io/docs/concepts/security/pod-security-standards/
- Kubernetes, "Pod Security Admission" — labels, modes, version pinning and exemptions. https://kubernetes.io/docs/concepts/security/pod-security-admission/
- Kubernetes, "Validating Admission Policy" — CEL, bindings, failure policy and actions. https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
- Kubernetes, "Auditing" — policy levels and stages. https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
- External Secrets Operator and Secrets Store CSI Driver documentation, only if detected: https://external-secrets.io/ and https://secrets-store-csi-driver.sigs.k8s.io/
