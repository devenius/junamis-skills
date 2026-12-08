# Kubernetes security failure modes

## When to load this reference

Load when access is too broad, a credential may be exposed, a policy blocks or fails to block a workload, or a webhook or encryption change threatens availability. Each entry names the signature, the confirming evidence and the recovery order.

## Recovery principles

1. Restore operator access before perfecting a policy. An RBAC change that locks out the responders is the incident.
2. Preserve audit and access evidence before revoking or rotating; if harm is actively ongoing, stop the harm first, then preserve what remains.
3. Revoke and rotate after the evidence needed for scope and attribution is captured.
4. Change one control at a time and test an allowed and a denied action after each.
5. Never relax a security control to make a deployment pass without a named exception and owner.

## Failure table

| Failure | Signature | Confirm with | Recovery |
|---|---|---|---|
| Cluster-admin for convenience | CI or workload has full access | Effective role enumeration and binding graph | Preserve audit evidence, replace with a namespaced Role, rotate any exposed credential, review recent activity |
| Wildcard RBAC | `*` verbs, resources or apiGroups | `kubectl auth can-i --list` and role rules | Narrow to explicit verbs and resources; re-test |
| Secret read as root | A subject reads Secrets broadly | Role rules plus audit records | Scope `get`/`list`/`watch`; preserve access evidence, rotate affected values, review use |
| Escalation via pods | Subject cannot edit roles but can create pods | Check `create pods`, service account use and admission | Remove the verb or constrain admission; review what ran |
| `bind`/`escalate` | A subject can create or bind powerful roles | Role rules and bindings | Remove the verb from normal roles |
| Impersonation | A subject can become another identity | `impersonate` rules and audit | Restrict to controlled tooling and alert on use |
| Token leakage | Long-lived token in a Secret, log or image | Token Secret age and consumers | Preserve token-use evidence, delete and rotate, move to projected tokens, review use |
| Token in environment | Token or password in an env var | Pod spec and process environment | Mount a file or use workload identity; restart to clear |
| Base64 as encryption | Secret values readable in etcd | Encryption configuration and stored-object check | Enable KMS-backed encryption, rewrite data, protect the key |
| Secret in Git | Value in a manifest or values file | Repository and history scan | Preserve access evidence, revoke and rotate, remove artifacts, add detection; assume disclosure |
| PSA label not enforcing | Privileged pods still admitted | Namespace labels, mode and exemptions | Set `enforce`, pin the version, and test a denied create |
| PSA version drift | A previously allowed pod is rejected after upgrade | Version label and cluster minor | Pin the version deliberately or fix the workload |
| Over-strict policy | Workload cannot start | Admission denial message and audit record | Reproduce in warn/audit, grant the narrowest exception with owner and expiry |
| Webhook outage | All admissions fail | Webhook status, timeout and policy engine pods | Restore the webhook or failure policy; use break-glass; review the outage |
| Policy expression error | Matching requests fail under `Fail` | API server and webhook logs | Fix or disable the policy, then re-stage |
| Image trust gap | Unsigned or vulnerable image runs | Registry, digest and admission decision | Enforce registry/signature policy and define vulnerability response |
| Audit blind spot | No record of RBAC or Secret access | Audit policy levels and backend | Raise the relevant level, restrict access, define retention |
| Exemption creep | Many namespaces bypass the policy | Exemption list and namespace labels | Review each exemption, remove stale ones, require owner and expiry |

## Escalation-path review

For every subject, ask:

1. Can it read Secrets in the namespace?
2. Can it create pods or controllers that use a service account?
3. Can it exec or attach into a pod?
4. Can it mint a service account token?
5. Can it bind, escalate or impersonate?
6. Can it change admission configuration or webhooks?
7. Can it reach the node or kubelet?

A "yes" to any of these is a privileged identity, even if the Role name sounds narrow.

## Secret exposure response

| Step | Action |
|---|---|
| 1 | Stop using the value; do not test it against a live service |
| 2 | Preserve audit, key-use and access evidence, and identify the exposure scope; if harm is actively ongoing, stop it first, then preserve what remains |
| 3 | Revoke or rotate at the source |
| 4 | Rotate dependents that shared or consumed it |
| 5 | Review the preserved access logs for unexpected identities or locations |
| 6 | Remove the value from Git, images, logs and tickets, then plan history cleanup |
| 7 | Add detection, re-test with a synthetic canary, and notify the owner |

Never paste the value into a report, ticket, chat or scanner. Cite the object name and namespace only.

## Policy rollout drill

```text
[ ] Policy tested in a non-production namespace
[ ] warn and audit enabled and observed for a full workload cycle
[ ] Violations triaged: fix workload, add exception, or reject
[ ] Exception owner and expiry recorded
[ ] Rollback policy or label saved
[ ] Break-glass admission path confirmed
[ ] Allowed and denied pod creations tested
[ ] Workload started and served after enforcement
```

If any box is unchecked, do not move to `enforce` in production.

## Reporting a failure

State the identity or object, the effective permission or control, the evidence, the change, the rollback, and the residual risk. Never report an unrun `auth can-i`, an unverified admission denial or an unconfirmed encryption state as passed.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "RBAC Good Practices" — escalation risks and review. https://kubernetes.io/docs/concepts/security/rbac-good-practices/
- Kubernetes, "Good practices for Kubernetes Secrets" — access and encryption. https://kubernetes.io/docs/concepts/security/secrets-good-practices/
- Kubernetes, "Pod Security Admission" — modes, labels and exemptions. https://kubernetes.io/docs/concepts/security/pod-security-admission/
- Kubernetes, "Validating Admission Policy" — failure policy and validation actions. https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
- Kubernetes, "Auditing" — evidence for RBAC, Secret and exec activity. https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
- OWASP, "Kubernetes Security Cheat Sheet" — control checklist. https://cheatsheetseries.owasp.org/cheatsheets/Kubernetes_Security_Cheat_Sheet.html
