# Workload identity

## When to load this reference

Load when services or jobs currently trust a network location or a static secret, and you need short-lived identity bound to the workload: cloud workload identity, Kubernetes service accounts, SPIFFE/SPIRE, mTLS certificates, or OIDC federation from CI.

## What counts as workload identity

A workload identity is a stable name for running software plus a short-lived credential that proves the software is that workload. Properties:

| Property | Why it matters | Test |
|---|---|---|
| Bound to the workload | A token stolen from another pod or host should not identify as this service | Request a token from a different workload and confirm the identity differs |
| Short-lived and rotated | A leaked credential expires without human action | Inspect issued lifetime and rotation behaviour |
| Audience-restricted | A token for service A cannot be replayed to service B | Present A's token to B and expect rejection |
| Verifiable by the callee | The service checks issuer, audience and trust root, not a header | Call the service directly and test a forged header |

A service account, pod name, IP or node identity is not a workload identity until the platform attests it and issues a credential the callee verifies.

## Mechanism map

| Environment | Mechanism | What binds the identity | Main caveat |
|---|---|---|---|
| Kubernetes | Bound service account token projected into the pod | Service account, namespace, pod and configured audience | Legacy auto-mounted tokens are long-lived and broadly scoped; disable automount where possible |
| Kubernetes with SPIFFE/SPIRE | X.509 SVID or JWT-SVID issued after node and workload attestation | Trust domain, SPIFFE ID, selectors and attestation | Requires running and securing SPIRE agents and trust bundle distribution |
| Service mesh | mTLS workload certificate issued by the mesh control plane | Mesh identity, namespace and service account | Mesh identity is only useful if the application or sidecar enforces authorization, not just encryption |
| AWS | IAM role for service accounts or EKS Pod Identity | Kubernetes service account mapped to an IAM role | The node or metadata path may expose other credentials; scope the role and the trust policy |
| Google Cloud | Workload Identity Federation for GKE or external workloads | Kubernetes service account or external subject mapped to an IAM principal | Subject mapping and attribute conditions must be narrow; a wildcard provider trusts too much |
| Microsoft Azure | Microsoft Entra Workload ID | Federated credential bound to a Kubernetes service account or external issuer | Federated credential subject and issuer must be exact; token audience must match |
| CI platform | OIDC federation to the cloud or API | Repository, branch, environment, workflow and audience claims | A branch-protected subject is required; an any-branch subject lets a fork assume the role |

Names and features differ by platform and version. Confirm the installed Kubernetes, cloud identity and mesh configuration before naming a field or default.

## Kubernetes service accounts

- Disable automounting of the default service account token for pods that do not need Kubernetes API access (`automountServiceAccountToken: false`).
- Use projected, audience-bound, expiring tokens rather than a long-lived Secret token. Set a bounded expiration and let the kubelet rotate it.
- Give each workload its own service account. A shared service account merges identities and defeats per-service authorization.
- Do not grant broad RBAC because the caller is "only internal". The token is a credential; scope it to the operations the workload needs.
- A pod that can read another pod's files, the node's credential path or the metadata service may obtain identities that are not its own. Network policy and metadata restrictions are part of the boundary.

## Cloud workload identity

Cloud mechanisms generally work by letting the workload obtain a short-lived token from a metadata or identity endpoint, then exchanging it for a cloud credential. Consequences:

- Anything that can reach the metadata endpoint from inside the workload can usually obtain the identity. SSRF or a compromised dependency inherits it. Restrict egress and metadata access where the platform supports it.
- The cloud role's trust policy is the real authorization boundary. A trust policy that allows every service account in a namespace, or every repository in an organization, is a shared credential with extra steps.
- Environment variables and mounted files can leak the token to logs, child processes or crash dumps. Prefer in-process retrieval with a bounded cache and never print the token. A long-lived cloud key is the problem workload identity is meant to remove.

## SPIFFE and mTLS

SPIFFE defines a workload identity as a URI such as `spiffe://trust-domain/path`, issued as an X.509 SVID or JWT-SVID after attestation. The callee must verify the chain to the trust bundle and authorize the SPIFFE ID, not merely accept any certificate signed by the mesh.

| Check | Required | Failure if skipped |
|---|---|---|
| Trust bundle | Verify the certificate chain to the expected trust domain | Any certificate from any CA is accepted |
| SPIFFE ID | Match the exact workload path or an allowed prefix | A different workload in the same trust domain is accepted |
| Audience and expiry | Check the JWT-SVID audience, short lifetime and revocation path | A token for another service is replayed, or a stolen SVID stays valid |
| Authorization | Map the SPIFFE ID to permissions and tenant | Authentication succeeds but every workload can do everything |

mTLS encrypts and authenticates the connection, but it does not by itself authorize the action. A mesh that accepts any valid certificate and forwards to an application that trusts a header has moved the trust problem, not solved it.

## CI federation

CI jobs should obtain a short-lived token from the CI platform and exchange it for the target credential, not store a long-lived cloud key.

- Constrain the trust policy to the exact repository, branch, environment and workflow that needs access. An organization-wide or any-branch subject is a shared credential.
- Require the target audience, not the CI platform's default. A token minted for another audience should be rejected.
- Separate build, test and deploy identities. A pull-request job must not assume the production deploy role, and a fork's workflow is untrusted.
- Do not print the token, pass it to untrusted scripts, or persist it in a cache or artifact. Record which workflow obtained which credential and alert on unexpected subjects.

## Migration from static secrets

1. Inventory every static key or shared secret used by the caller, including CI variables, Helm values and environment files.
2. Provision the workload identity with the minimum permissions the caller actually uses, then issue it alongside the old credential and change the caller to obtain it at runtime.
3. Verify from the callee that the new identity is authenticated and authorized, and that the old credential is no longer used.
4. Revoke the old secret, remove it from the store and CI, confirm requests with it fail, and keep a rollback path for one release before deleting it.

## Verification

- Request a credential as the workload and decode its issuer, subject, audience and expiry; confirm the values match the design.
- Present it to the intended service: success. Present it to a different service, and present a token from another workload or namespace: rejection at the callee, not only at the gateway. Delete the identity and confirm new credentials cannot be obtained.
- For mTLS, test an untrusted CA, an expired certificate, a wrong SPIFFE ID and a token bound to a different certificate.
- Run the CI workflow from an unapproved branch or fork and confirm the trust policy denies it; inspect logs for tokens, cloud credentials and metadata responses.

## Sources

- SPIFFE, *SPIFFE Overview* and *SPIFFE ID* specifications (current documentation; checked 2026-12-07): https://spiffe.io/docs/latest/
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/207/final
- Kubernetes, *Service Accounts* and *Configure Service Accounts for Pods* (current documentation; verify the detected version; checked 2026-12-07): https://kubernetes.io/docs/concepts/security/service-accounts/
- AWS, *IAM roles for service accounts* and *EKS Pod Identity* (current documentation; checked 2026-12-07): https://docs.aws.amazon.com/eks/latest/userguide/iam-roles-for-service-accounts.html
- Google Cloud, *Workload Identity Federation* (current documentation; checked 2026-12-07): https://cloud.google.com/iam/docs/workload-identity-federation
- Microsoft, *Workload identity federation* (current docs; checked 2026-12-07): https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation
- GitHub, *About security hardening with OpenID Connect* (current documentation; checked 2026-12-07): https://docs.github.com/actions/deployment/security-hardening-your-deployments/about-security-hardening-with-openid-connect
