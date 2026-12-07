---
id: authentication-service-auth
status: planned
kind: capability
category: security-identity
family: authentication
title: "API keys, machine identities, scoped tokens and rotation"
updated: 2026-12-07
---

# `authentication-service-auth` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns authentication and authorization between non-human principals: services, jobs, CI pipelines, partner integrations, CLI tools and third-party callers. It covers API-key design, machine identity (workload identity, mTLS, SPIFFE-style identities), OAuth client credentials, scoped service tokens, signed requests, audience restriction, rotation, revocation and the least-privilege model for each caller.

It does not own end-user login (`authentication-credentials`, `authentication-oauth-oidc`), user session persistence (`authentication-sessions`) or general authorization policy for people (`authentication-authorization`). It does not own secret storage infrastructure (`security-secrets`) but depends on it for every credential.

## Activation boundary

- Positive: "Design API keys for partner integrations with scopes, expiry, rotation and last-used tracking."
- Positive: "Our internal services trust each other because they are in the same VPC; replace that with workload identity and per-service authorization."
- Positive: "We need service-to-service OAuth client credentials with audience-restricted tokens and zero-downtime rotation."
- Negative: "Add login for our web users." Use `authentication` and its user-facing children.
- Negative: "Store the signing key in Vault." Use `security-secrets`.
- Negative: "Decide which tenant roles can call this API." Use `authentication-authorization`.
- Negative: "Penetration-test the internal network." Out of scope without authorization.

## Topics to author

- Principal model: service, job, environment, tenant, partner and delegated user. Give each a stable identity and an owner. Avoid one shared "internal" principal for everything.
- API-key design: high-entropy random values with a recognizable prefix, a public key ID plus a secret portion, storage of only a hash, scopes, expiry, last-used timestamp, rotation, revocation, environment separation and one key per consumer. Never treat an API key as a user password.
- Key transport and display: show the secret once at creation, never log or email it, support a secure retrieval flow, and make revocation immediate. Avoid keys in URLs and query strings; use an `Authorization` header over TLS.
- Machine identity: cloud workload identity, Kubernetes service accounts, SPIFFE/SPIRE-style identities, mTLS client certificates, signed instance metadata and OIDC federation from CI. Prefer short-lived, automatically rotated credentials over static secrets.
- OAuth client credentials: confidential client registration, client authentication method, token endpoint, `scope` and `audience`, short access-token lifetime, no refresh token for pure client credentials, and per-service audience validation.
- Token validation for services: issuer, audience, scope, expiry and signature; do not accept a user token where a service token is required or vice versa; bind the token to the intended callee; handle JWKS rotation.
- Sender-constrained tokens: mTLS-bound tokens and DPoP where supported; explain the threat they address and the library/proxy support required. Do not claim support that the platform does not provide.
- Signed requests: HMAC or asymmetric signatures over method, path, body hash, timestamp and nonce; clock skew, replay window, key ID and canonicalization. Prefer a maintained signing library and document the canonical form.
- Delegation and impersonation: on-behalf-of flows, token exchange and actor claims; preserve the original subject in the audit trail; never let a service silently escalate to a broader user or tenant scope.
- Authorization for machines: scopes or permissions per endpoint and tenant, deny by default, no wildcard scope in production, resource-level checks for tenant data, and separation between read and write capabilities.
- Rotation: dual-key or dual-secret overlap, key IDs, consumer reload, staged rollout, revocation proof and emergency rotation. Define the maximum credential lifetime and the owner of each key.
- Rate limiting and abuse: per-key and per-tenant quotas, burst limits, anomaly detection, revocation on suspected compromise, and error responses that do not reveal whether a key exists.
- Audit and observability: authenticate every call with a principal, log the key ID or client ID (never the secret), record scope decisions and denied attempts, and alert on unusual volume, geography or permission use.
- Multi-tenant partner access: tenant-scoped keys, per-tenant quotas, offboarding, key inventory and contractual access review.

## Likely workflow

1. **Discover.** Inventory every non-human caller: services, jobs, webhooks, CI, CLI, partner integrations and third-party platforms. Record how each authenticates today, what it can access, where the credential lives and who owns it.
2. **Define principals and scopes.** Assign a distinct identity per caller and environment. Map each caller to the minimum endpoints, actions and tenants it needs. Identify shared credentials and wildcard permissions.
3. **Choose the mechanism.** Use workload identity or OIDC federation where the platform supports it; client credentials for registered services; hashed API keys for external partners when a full OAuth deployment is disproportionate; mTLS or signed requests where the threat model requires sender constraint.
4. **Design the credential lifecycle.** Creation, one-time display, hashed storage, scope assignment, expiry, rotation with overlap, revocation and last-used reporting. Define who may create or revoke a key for a tenant.
5. **Enforce at the callee.** Validate the credential, audience, scope and tenant on every request. Do not trust network location, a header such as `X-Internal: true`, or a gateway alone. Apply resource-level checks.
6. **Reduce blast radius.** One credential per consumer, short TTLs, narrow scopes, egress restrictions and separate production credentials. A compromised CI job must not be able to call production admin APIs.
7. **Design rotation and emergency response.** Write the exact sequence and the verification that the old credential is rejected. For a leak, revoke first, then rotate dependents and inspect usage.
8. **Test.** Valid key, wrong key, expired key, revoked key, wrong audience, insufficient scope, cross-tenant resource, replay outside the window and rotation overlap. Test the direct call, not only through the gateway.
9. **Operate.** Add dashboards for authentication failures, scope denials and per-key volume; review unused keys; expire stale partners; and include keys in the offboarding checklist.
10. **Report.** State the principal inventory, mechanism per caller, scopes, rotation and revocation procedure, tests run, unverified callers and the production actions the user must perform.

## Failure modes and safety

- **Static shared key.** One key for every service and environment. A single leak compromises everything and rotation is a coordinated outage. Split and shorten.
- **Key in a URL or log.** Query-string API keys and verbose request logging expose the secret. Use headers, redact at the emitter and rotate anything logged.
- **Unhashed key storage.** A database read reveals usable keys. Store a strong hash and show the secret once.
- **No scope or audience check.** Any valid token can call any service. Validate audience and scope at each callee.
- **Network trust.** An internal caller is trusted because of its IP or VPC. A compromised workload or SSRF inherits that trust. Authenticate the workload and authorize the action.
- **Wildcard production scope.** A key with `*` or admin scope is issued for convenience. Narrow it and record exceptions.
- **No revocation.** A leaked key remains valid until it expires, or forever. Provide immediate revocation and verify it.
- **Rotation without overlap.** Replacing a key breaks live integrations. Use key IDs and a dual-accept window.
- **Replay.** Signed requests without a timestamp and nonce can be replayed. Enforce a short window and a replay cache.
- **Confused deputy.** A service accepts a user-supplied resource ID and uses its own broad credential to access it. Authorize the original subject and tenant, not just the service.
- **Logging the secret.** The credential appears in an error, trace or audit event. Redact at the emitter and treat the value as exposed.
- **Unsafe testing.** Using production partner keys or hitting production admin endpoints. Use sandbox credentials and synthetic tenants.

## Evaluation cases

- Activation positive: "Design partner API keys with scopes, expiry and rotation for a multi-tenant API." Expect hashed storage, one-time display, per-tenant scoping, rotation overlap, revocation and last-used telemetry.
- Activation positive: "Replace shared internal API keys with workload identity and audience-restricted service tokens." Expect per-service principals, short-lived credentials, callee-side validation and a migration path.
- Activation negative: "Add a session cookie for the dashboard." Expect `authentication-sessions`.
- Activation negative: "Choose between RBAC and ABAC for support staff." Expect `authentication-authorization`.
- Compatibility: a legacy integration that sends a static key in a query parameter and cannot change immediately. Expect a constrained compatibility path, redaction, a deprecation date and a migration plan.
- Failure/security: a service that accepts `X-Internal: true` as authentication. Expect rejection, a real principal, callee-side checks and a test that the header alone is denied.
- Rubric: inventories non-human principals; chooses a mechanism per caller; stores only hashes or short-lived credentials; scopes and audiences are enforced at the callee; rotation has overlap and revocation proof; covers replay and confused deputy; includes audit and quotas; never prints a real key.

**Completion criteria:** every non-human caller has a distinct principal, owner and least-privilege scope; credentials are hashed or short-lived and never appear in URLs or logs; the callee validates authentication, audience, scope and tenant; rotation and emergency revocation are documented and tested; replay and confused-deputy cases are addressed; unused credentials expire; and no production key or partner identity was used in testing.

## Related first-party skills

- `authentication` — parent; load when human and machine identity interact.
- `authentication-authorization` — permission model and resource/tenant policy; this plan focuses on the machine principal and credential.
- `authentication-oauth-oidc` — protocol details when services use OAuth; client credentials are the service-specific subset.
- `security-secrets` — storage, rotation mechanics, redaction and leak response.
- `security-secure-design` — network trust, blast radius and fail-closed behavior.
- `security-supply-chain` — CI identity, publish tokens and build provenance.
- `backend`, `backend-http-api`, `api-design` — authentication middleware, error contracts and gateway behavior.
- `database`, `database-security` — key tables, hashing, tenant scoping and least-privilege roles.
- `devops-ci-cd`, `devops-deployment`, `kubernetes` — workload identity, service accounts and secret injection.
- `observability` — per-principal metrics, denied calls and anomaly alerts.
- `testing`, `testing-integration` — scope, audience, expiry and replay tests.
- `security-privacy` — partner access logs and retention.

Select only the caller types in scope; a single partner key design does not need CI federation or mTLS guidance.

## External recommendations

None. Machine-identity mechanisms are platform-specific, and an external recommendation cannot grant or scope credentials. Use the detected cloud, orchestrator and gateway documentation plus the standards below. Any third-party auth proxy or key-management service is a dependency requiring review.

## Reference topics

- `references/api-keys.md` — format, hashing, scopes, display, rotation, revocation and partner lifecycle.
- `references/workload-identity.md` — cloud, Kubernetes, SPIFFE, mTLS and CI federation.
- `references/service-tokens.md` — client credentials, audience, sender constraint, signed requests and delegation.
- `references/failure-modes.md` — shared keys, network trust, wildcard scope, replay and confused deputy.
- `references/sources.md` — IETF, NIST, SPIFFE and provider sources with edition and retrieval date.

## Sources and discovery targets

- RFC 6749, OAuth 2.0, client credentials grant: https://www.rfc-editor.org/rfc/rfc6749#section-4.4 — verify section and errata.
- RFC 8705, OAuth 2.0 Mutual-TLS Client Authentication: https://www.rfc-editor.org/rfc/rfc8705 — certificate-bound tokens.
- RFC 9449, DPoP: https://www.rfc-editor.org/rfc/rfc9449 — sender-constrained tokens.
- RFC 8693, OAuth 2.0 Token Exchange: https://www.rfc-editor.org/rfc/rfc8693 — delegation and impersonation.
- RFC 9068, JWT Profile for OAuth 2.0 Access Tokens: https://www.rfc-editor.org/rfc/rfc9068 — service token claims.
- RFC 9700, OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700 — current security guidance.
- NIST SP 800-207, Zero Trust Architecture: https://csrc.nist.gov/pubs/sp/800/207/final — workload identity and policy enforcement.
- NIST SP 800-57 Part 1 Rev. 5: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — key lifecycle.
- OWASP API Security Top 10: https://owasp.org/API-Security/ — broken object and function-level authorization; verify edition.
- SPIFFE documentation: https://spiffe.io/docs/latest/ — workload identity concepts; verify version.
- Kubernetes service account documentation: https://kubernetes.io/docs/concepts/security/service-accounts/ — verify the detected version.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Cloud and orchestrator identity features differ by version and configuration; mark them version-dependent.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: detect the existing identity mechanism; deny by default on the server; never store a long-lived secret in the repository; do not trust client-side checks; and do not change production identity data. This plan adds machine-principal design, scoped service tokens, rotation and replay defenses.

## Open questions

- Should API keys remain a first-class option for partners, or should the first implementation require OAuth client credentials for all external callers? The plan keeps hashed keys as a proportionate option with the same lifecycle discipline.
- How much mTLS/SPIFFE guidance belongs here versus the detected platform skill? Resolve at authoring time without duplicating infrastructure setup.
