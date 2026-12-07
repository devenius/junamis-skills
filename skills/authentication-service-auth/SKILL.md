---
name: authentication-service-auth
description: "Authenticate non-human callers and authorize them with least privilege: design hashed API keys with scopes, expiry and rotation, adopt workload identity and short-lived service tokens, validate audience and sender constraint at the callee, sign requests against replay, and contain delegation and confused-deputy risk. Use when services trust a network location, share one internal key, need partner API keys, or must migrate CI and workloads off static secrets."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: capability
---

# Service and machine authentication

## Purpose and activation

Give every non-human caller a distinct principal, a credential proportionate to its threat model, and an authorization decision made at the callee. The deliverable is a principal inventory, a mechanism per caller, a credential lifecycle with rotation and revocation, callee-side enforcement of audience, scope and tenant, and tests that prove a leaked or replayed credential cannot exceed its grant.

Activate when:

- Services, jobs or CI pipelines trust each other because they share a VPC, subnet or `X-Internal` header.
- A partner integration needs API keys with scopes, expiry, one-time display, last-used tracking and revocation.
- A service-to-service call needs OAuth client credentials, audience-restricted tokens and zero-downtime rotation.
- One static key is shared across environments or consumers, or a key appears in a URL, log or repository.
- You must choose between API keys, workload identity, mTLS, signed requests and OAuth token exchange.
- A service accepts a user-supplied tenant or resource ID and uses its own broad credential to reach it.
- A signed request has no timestamp, nonce or canonical form, or the replay window is undefined.
- You need a migration from long-lived secrets to short-lived, automatically rotated credentials.

The question belongs here when the principal is a **workload, service, job, partner, CLI or delegated caller**. Human login, user sessions and the general permission model for people are owned by sibling skills.

## When not to use

- **End-user login, MFA, password policy or account recovery.** Use `authentication-credentials` and `authentication-oauth-oidc`.
- **Browser or mobile user sessions and refresh-token families.** Use `authentication-sessions` and `authentication-mobile-auth`.
- **RBAC, ABAC, object ownership or human role design.** Use `authentication-authorization`; this skill applies the machine principal and credential.
- **Secret storage infrastructure, encryption keys, vault policy or leak response.** Use `security-secrets` (planned); this skill defines the lifecycle requirement.
- **Network segmentation, zero-trust architecture or blast-radius design at the infrastructure layer.** Use `security-secure-design` (planned), `security` or the platform skill; this skill enforces identity at the API.
- **Cloud IAM, Kubernetes or mesh configuration mechanics.** Use `kubernetes` (planned), `devops-deployment` or the detected platform documentation; this skill selects the mechanism and the validation contract.
- **Choosing rate-limit thresholds from measured traffic.** Use `backend-resilience` and `backend-performance`; this skill defines per-key quotas and the denial response.
- **Penetration testing, credential dumping or attacking a live environment.** Out of scope without written authorization and an isolated target.

## Project discovery

Inventory callers and evidence before choosing a mechanism.

| Area | What to find |
|---|---|
| Caller inventory | Every service, job, webhook, CI pipeline, CLI, partner and third-party platform; how each authenticates today; who owns it. |
| Platform | Cloud, Kubernetes, service mesh, gateway, serverless, on-premises; versions and identity features actually enabled. |
| Credentials | Type, location, lifetime, scopes, sharing, creation and revocation path, and whether any value is in a URL, log or repository. |
| Token issuers | Authorization servers, cloud token services, SPIFFE/SPIRE, mesh identity, CI OIDC issuer; metadata and JWKS endpoints. |
| Enforcement | Where authentication and authorization run: gateway, mesh, sidecar, framework middleware or each handler; what is bypassable. |
| Tenancy | Tenant identity, resource ownership, cross-tenant paths, partner isolation and per-tenant quotas. |
| Audience | Which service each credential is intended to call, and whether the callee checks `aud`, issuer and scope. |
| Rotation | Dual-key support, reload mechanism, maximum lifetime, emergency revocation and the owner of each key. |
| Audit | Principal, key ID or client ID, scope decisions, denials, volume, geography and retention. |
| Acceptance | The leaked-credential, wrong-audience, replay, cross-tenant and rotation scenarios that must pass. |

Inspect the deployed gateway and service configuration, not only the application repository. A route that bypasses the gateway or a mesh policy that accepts plaintext inherits a different trust model.

## Workflow

1. **Inventory principals.** List every non-human caller, including the ones that only run monthly. Record owner, environment, current credential and what it can reach. Split any shared "internal" principal.
2. **Map least privilege.** For each caller, list the endpoints, actions and tenants it actually needs. Separate read from write and production from non-production. Record wildcard or admin grants as findings.
3. **Choose the mechanism.** Prefer platform-issued, short-lived identity where available. Use client credentials for registered services, hashed API keys for external partners when full OAuth is disproportionate, and mTLS or signed requests where sender constraint or integrity is required.
4. **Design the credential.** Assign a public key ID plus a secret portion, store only a strong hash, scope it to one consumer and environment, set an expiry, and show the secret once. Never use an API key as a user password.
5. **Validate at the callee.** Check authentication, issuer, audience, scope, tenant, expiry and signature on every request. Do not rely on network location, a gateway alone or a client-supplied internal header.
6. **Authorize the action.** Resolve the resource and tenant from the request, then check that this principal may act on that object. Do not let a broad service credential turn a user-supplied ID into access.
7. **Reduce blast radius.** Short TTLs, narrow scopes, one credential per consumer, egress restrictions and separate production credentials. A compromised CI job must not reach production admin APIs.
8. **Plan rotation and revocation.** Support two active credentials or key IDs during overlap, define who creates and revokes, and rehearse emergency revocation. Verify that the old credential is rejected, not just that the new one works.
9. **Add abuse controls.** Per-key and per-tenant quotas, burst limits, anomaly detection, revocation on suspected compromise, and errors that do not disclose whether a key exists.
10. **Test and operate.** Exercise valid, wrong, expired, revoked, wrong-audience, insufficient-scope, cross-tenant, replay and rotation-overlap cases against the service directly. Alert on authentication failures, scope denials and unusual volume.

### Mechanism selection

| Caller | Preferred mechanism | Use when | Avoid |
|---|---|---|---|
| Service in a cloud or orchestrator | Cloud workload identity, Kubernetes service account or SPIFFE/SPIRE identity | The platform can issue and rotate a short-lived credential bound to the workload | Copying a static key into an environment variable |
| Registered confidential service | OAuth client credentials with private-key JWT or mTLS client authentication | An authorization server exists and tokens can be audience-restricted | Shared client secret across services |
| External partner with a small API surface | Hashed API key with scopes, expiry and tenant binding | Full OAuth federation is disproportionate and the partner cannot use workload identity | Unhashed keys, keys in query strings, keys without expiry |
| High-value internal call | mTLS plus a service token, or DPoP-bound token | Sender constraint is required and the platform supports it | Claiming mTLS without verifying the certificate or binding it to the token |
| Request integrity over an untrusted hop | HTTP message signature with timestamp and nonce | A maintained signing library and key distribution exist | Ad-hoc HMAC over a concatenated string |
| CI pipeline | OIDC federation to the target cloud or API | The CI provider can issue a short-lived identity token with a constrained subject | Long-lived cloud keys stored as CI secrets |
| Delegated user action | Token exchange with an actor claim | A service must act for a user without becoming that user | Silently using a service's broad credential on user input |

### API key design

| Property | Rule | Failure if skipped |
|---|---|---|
| Format | Recognizable prefix, public key ID, high-entropy secret portion | Keys are hard to scan for and impossible to identify in logs |
| Entropy | Generated by a cryptographic random source with enough bits to resist guessing | Brute force or offline guessing |
| Storage | Store a hash keyed by the public ID; compare in constant time | A database read yields usable keys |
| Display | Show the secret once at creation; never email or log it | Permanent exposure through support channels and logs |
| Scope | Explicit permissions, tenant and environment; no wildcard in production | One key reaches everything |
| Lifetime | Expiry and rotation date, with a maximum reviewed by the owner | Forgotten keys remain valid forever |
| Usage | Last-used timestamp, source and operation class | Unused or compromised keys go unnoticed |
| Revocation | Immediate, verified and auditable | A leaked key remains valid until expiry |
| Transport | `Authorization` header over TLS; never a query string | Proxies, CDNs, referrers and logs capture the secret |

For a high-entropy random key, a fast hash such as SHA-256 or HMAC-SHA-256 with a server-side pepper is appropriate; a memory-hard password hash is usually too slow per request and is not needed for a random 128-bit-plus value. The hash must still be compared in constant time and the plaintext must never be recoverable.

### Service-token validation

| Claim or check | Required behaviour | Common mistake |
|---|---|---|
| Signature | Verify with the issuer's current keys; cache JWKS with a bounded refresh | Trusting a token because it parses, or fetching keys per request |
| Issuer | Exact match against the configured issuer | Accepting any issuer that signs with a known key |
| Audience | Exact match to this service, not a wildcard or a generic API | Accepting a token minted for another service |
| Subject and client | Identify the calling principal; reject a user token where a service token is required | Treating any valid token as the same caller |
| Scope | Required scope present for the operation; deny by default | Checking scope at the gateway only |
| Expiry and not-before | Small clock skew, then reject | Ignoring `exp` or accepting tokens with no expiry |
| Token type | Reject access tokens where an ID token is expected, and vice versa | Using an ID token as an API credential |
| Sender constraint | Verify the certificate or DPoP proof binds the token to this request | Reading a header that claims binding without verifying it |

### Rotation states

| State | Accepted credentials | Exit condition |
|---|---|---|
| Normal | Current credential only | Scheduled rotation or incident |
| Overlap | Current and next credential, both scoped identically | All consumers report success with the next credential |
| Cut-over | Next credential preferred; current still accepted | Verification window closes |
| Retired | Next only; current rejected | Old credential fails and is removed from the store |
| Emergency | Compromised credential revoked immediately; replacement issued | Incident review and dependent rotation complete |

## Correctness, security, performance and operability

- **Correctness.** Validate the credential before reading the body, resolve tenant and resource from trusted server state, and compare hashes and signatures in constant time. A rotation that updates the issuer but not the audience check, or a cache that serves a revoked key, is a correctness defect.
- **Security.** Prefer platform-issued short-lived credentials over static secrets. Never trust network location, `X-Internal`, a source IP or a gateway header as authentication. Bind tokens to the intended audience and, where the threat requires it, to the sender. Treat every credential as compromised once it appears in a URL, log, crash report or repository, and revoke before investigating.
- **Delegation.** Preserve the original subject and tenant in the audit trail. A service acting for a user must carry an explicit actor claim and a narrower scope, never silently escalate to its own broad grant. Confused deputy is an authorization bug, not only an authentication bug.
- **Performance.** JWKS and introspection caching must be bounded and must not delay revocation indefinitely. Hash verification and signature checks belong on every request; choose algorithms that fit the latency budget and measure them. Rate limits and per-key quotas are capacity controls, not authorization.
- **Operability.** Log the principal, key ID or client ID, audience, scope decision and outcome, never the secret or full token. Alert on authentication failure spikes, scope denials, unusual geography and per-key volume. Record credential owner, creation, expiry and last use; review unused keys and expire stale partners. Version-dependent advice: cloud identity features, Kubernetes token projection, mesh policy, gateway validation and authorization-server metadata vary by version and configuration. Verify the deployed platform before naming a default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Static shared key | One leak compromises every service and environment; rotation is a coordinated outage | Split by consumer and environment, shorten lifetime, rotate with overlap, remove the shared value |
| Key in URL or log | Secret appears in proxy, CDN, referrer or request logs | Move to an `Authorization` header, redact at the emitter, revoke the exposed key |
| Unhashed key storage | A database read exposes usable keys | Store a strong hash, show the secret once, rotate existing keys |
| No audience or scope check | Any valid token can call any service | Validate `aud`, issuer and required scope at each callee |
| Network trust | A compromised workload or SSRF inherits internal trust | Authenticate the workload, authorize the action, do not trust IP or VPC alone |
| Wildcard production scope | A convenience key can administer everything | Narrow the grant, remove `*`, record time-bounded exceptions |
| No revocation | A leaked key stays valid until expiry or forever | Immediate revocation, dependent rotation and a verified rejection test |
| Rotation without overlap | Replacing a key breaks live integrations | Key IDs, dual acceptance, consumer reload and a cut-over checklist |
| Replay | A captured signed request is accepted again | Timestamp, nonce, short window, replay cache and canonical request form |
| Confused deputy | A service uses its broad credential on a user-supplied resource ID | Authorize the original subject and tenant; scope the service grant to the user's authority |
| Secret in an error or trace | Credential appears in an audit event or exception | Redact at the emitter, treat the value as exposed, rotate it |
| Unsafe testing | A production partner key or admin endpoint is used | Sandbox credentials, synthetic tenants and a separate test issuer |

When a caller cannot migrate immediately, define a constrained compatibility path: restricted scope, redaction, a deprecation date and an owner. Do not leave an unauthenticated legacy route as the permanent fallback.

## Verification and completion criteria

Test against the service directly, not only through the gateway:

1. **Valid credential:** the intended caller succeeds with the minimum scope; record the audience and tenant used.
2. **Wrong or malformed credential:** an invalid key, broken signature or unknown client is rejected with a generic error that does not reveal whether the principal exists.
3. **Expired and revoked:** an expired token fails; after revocation the old credential fails immediately and the new one works.
4. **Wrong audience:** a token minted for another service is rejected even though its signature is valid.
5. **Insufficient scope:** a read-only credential cannot perform a write; a cross-tenant resource is denied for every caller that does not own it.
6. **Network-trust bypass:** call the service directly with `X-Internal: true`, a spoofed source header or from an internal address; confirm denial.
7. **Replay:** resend a signed request outside the window and inside the window with a reused nonce; confirm rejection. Confirm a fresh nonce succeeds.
8. **Rotation overlap:** accept both credentials during the window, then retire the old one and prove it is rejected. Record the consumer reload.
9. **Storage and logs:** inspect the credential store to confirm only hashes are present; scan logs, traces and error payloads for the test secret.
10. **Unused and stale:** confirm an unused key expires and appears in a review report; confirm partner offboarding revokes access.

Record the caller, mechanism, scopes, issuer, audience, test performed and observed result. Mark anything not exercised as `unverified`.

Complete when every non-human caller has a distinct principal, owner and least-privilege scope; credentials are hashed or short-lived and never appear in URLs or logs; the callee validates authentication, audience, scope and tenant; rotation and emergency revocation are documented and tested; replay and confused-deputy cases are addressed; unused credentials expire; and no production key or partner identity was used in testing.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `authentication` | Human and machine identity interact, or you must choose among auth capabilities | Family context; this skill owns machine principals. |
| `authentication-authorization` | The permission model, tenant derivation or object-level policy for machines is unresolved | This skill applies the principal and credential. |
| `authentication-oauth-oidc` | Full OAuth/OIDC protocol design, client registration or token validation depth is needed | This skill covers the service-specific subset. |
| `authentication-sessions` | A service also issues or consumes user sessions | This skill stays on non-human credentials. |
| `security` | You need a threat model, trust-boundary decision or risk acceptance | This skill supplies machine-auth mechanics. |
| `security-secrets` (planned) | Secret storage, envelope encryption, vault policy or leak response dominates | This skill defines the lifecycle, not the vault. |
| `security-secure-design` (planned) | Network trust, blast radius or fail-closed architecture is the main issue | This skill enforces identity at the API. |
| `security-supply-chain` (planned) | CI identity, publish tokens or build provenance is in scope | This skill covers the caller credential and its audience. |
| `backend-http-api` | The `401`/`403` contract, headers or error envelope must change | This skill names the authentication result. |
| `backend-resilience` | Quotas, rate limits, retry behaviour or dependency failure dominate | This skill defines per-principal limits. |
| `api-design` | Resource, scope and error-contract design is still open | This skill implements machine authorization. |
| `database` | Key tables, hashing indexes, tenant filters or least-privilege roles are involved | This skill owns the credential model. |
| `devops-deployment` | Credential injection, rollout, rotation orchestration or platform identity setup is needed | This skill defines the requirement and verification. |
| `devops-ci-cd` (planned), `kubernetes` (planned) | CI federation or workload identity configuration is the task | This skill selects the mechanism and the validation. |
| `observability` (planned) | Per-principal metrics, denied calls or anomaly alerts must be built | This skill names the signals. |

## External recommendations

None for this capability. Machine identity is platform- and issuer-specific, and an external skill cannot grant, scope or revoke a credential. Use the detected cloud, orchestrator, gateway and authorization-server documentation plus the standards below. Any third-party auth proxy, key-management service or signing library is a dependency requiring licence, maintenance and security review; defer to the `authentication` family recommendation only when the family itself is in scope.

## Sources

- IETF RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012 — client credentials grant (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc6749
- IETF RFC 8705, *OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens*, February 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8705
- IETF RFC 9449, *OAuth 2.0 Demonstrating Proof of Possession (DPoP)*, September 2023 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9449
- IETF RFC 8693, *OAuth 2.0 Token Exchange*, January 2020 — delegation and impersonation (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8693
- IETF RFC 9068, *JSON Web Token (JWT) Profile for OAuth 2.0 Access Tokens*, October 2021 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9068
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF RFC 9421, *HTTP Message Signatures*, February 2024 — signed requests and replay (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9421
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/207/final
- NIST SP 800-57 Part 1 Rev. 5, *Recommendation for Key Management*, May 2020 (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final
- OWASP, *API Security Top 10*, 2023 edition — broken object and function-level authorization (checked 2026-12-07): https://owasp.org/API-Security/
- SPIFFE, *SPIFFE Overview* (current documentation; checked 2026-12-07): https://spiffe.io/docs/latest/
- Kubernetes, *Service Accounts* (current documentation; verify the detected version; checked 2026-12-07): https://kubernetes.io/docs/concepts/security/service-accounts/

Platform identity features, token formats and gateway validation change by version. Confirm the deployed versions and configuration before treating a default as a guarantee.

## Reference map

| File | Load when |
|---|---|
| [API key design and lifecycle](references/api-keys.md) | Creating, storing, scoping, displaying, rotating or revoking partner and internal API keys. |
| [Workload identity](references/workload-identity.md) | Choosing and validating cloud, Kubernetes, SPIFFE/SPIRE, mTLS or CI-federated identity. |
| [Service tokens and delegation](references/service-tokens.md) | Client credentials, audience, sender constraint, signed requests, token exchange and confused deputy. |
| [Failure modes](references/failure-modes.md) | Diagnosing shared keys, network trust, wildcard scope, replay, rotation outages or cross-tenant access. |
| [Sources and version register](references/sources.md) | A claim depends on a platform, issuer, gateway or library version, or you need the citation register. |
