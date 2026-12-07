# Service authentication sources and version register

## When to load this reference

Load when a service-auth claim depends on a platform, issuer, gateway, mesh or library version; when you need the source behind audience, sender constraint, signed requests or delegation; or when recording what was inspected before recommending a change.

## Discovery commands

```bash
# Credential material and likely leaks
rg -n "api[_-]?key|client[_-]?secret|bearer|Authorization|X-Api-Key|X-Internal|token" src config deploy .github --glob '!node_modules' 2>/dev/null

# Token endpoint, issuer and audience configuration
rg -n "token_endpoint|issuer|audience|resource|scope|jwks|client_credentials|private_key_jwt|DPoP" . --glob '!node_modules' 2>/dev/null

# Workload and cloud identity
rg -n "serviceAccountName|automountServiceAccountToken|projected|audience|SPIFFE|spiffe|workloadIdentity|federatedCredential|roleArn" . --glob '!node_modules' 2>/dev/null

# Gateway and mesh enforcement
rg -n "RequestAuthentication|AuthorizationPolicy|jwtRules|audiences|ext_authz|verify_certificate|X-Forwarded-Client-Cert" . --glob '!node_modules' 2>/dev/null

# Rotation and revocation paths
rg -n "rotate|rotation|revoke|revocation|last_used|expires_at|kid" src config deploy --glob '!node_modules' 2>/dev/null
```

Inspect the deployed gateway, mesh and cloud trust policy, not only the application repository. A route that bypasses the gateway or a trust policy that allows every service account inherits a different security model.

## Version register

| Component | Verify | Why it changes the advice |
|---|---|---|
| Authorization server | Issuer, supported grants, client auth methods, audience/resource support, JWKS and rotation | Token shape, revocability and sender-constraint support vary |
| Kubernetes | Version, service-account token projection, bound-token audience and expiry | Legacy auto-mounted tokens differ from projected tokens |
| Cloud identity | AWS, Google Cloud or Azure feature and configuration | Trust policy fields, metadata endpoints and credential lifetime differ |
| SPIFFE/SPIRE | Version, trust domain, attestation and bundle distribution | Identity format and rotation mechanics are deployment-specific |
| Service mesh | Product and version, mTLS mode, authorization policy, header handling | Encryption without authorization is a common false sense of safety |
| Gateway | Validation rules, audience checks, header stripping, cache TTL | A gateway check that the service does not repeat can be bypassed |
| Signing or JWT library | Version, supported algorithms, canonicalization, replay helpers | Algorithm defaults and verification APIs change by major |
| CI platform | OIDC issuer, subject claims, audience, environment protection | An any-branch subject is a shared credential |

Record each version and the date inspected. Do not present a platform default as a security guarantee.

## Source register

| Source | Supports | Limit |
|---|---|---|
| RFC 6749, OAuth 2.0 | Client credentials, token endpoint, client authentication | Protocol only; implementation and policy are yours |
| RFC 8705, mTLS and certificate-bound tokens | Certificate binding and `cnf` validation | Requires certificate lifecycle and proxy support |
| RFC 9449, DPoP | Sender-constrained tokens and proof validation | Requires client key storage and server support |
| RFC 8693, Token Exchange | Delegation, impersonation and actor chains | Does not define your tenant or policy model |
| RFC 9068, JWT access-token profile | Claims and validation for service tokens | Not every issuer uses this profile |
| RFC 8707, Resource Indicators | Audience/resource restriction | Issuer support varies |
| RFC 9421, HTTP Message Signatures | Signed requests, replay and canonicalization | Library and key-distribution support vary |
| RFC 9700, OAuth 2.0 Security BCP | Current OAuth security guidance | General protocol guidance, not platform configuration |
| NIST SP 800-207, Zero Trust | Workload identity and policy enforcement concepts | Architecture guidance, not a product recipe |
| NIST SP 800-57 Part 1 Rev. 5 | Key lifecycle and cryptoperiods | General key-management guidance |
| OWASP API Security Top 10 | Object and function-level authorization risks | Awareness baseline, not a complete control set |
| SPIFFE documentation | Workload identity, SVIDs and trust domains | Implementation details vary by deployment |

## Facts and limits

- A valid signature does not make a token acceptable. Issuer, audience, expiry, type and scope still have to match this service and this operation.
- A bearer token is usable by anyone who holds it. Sender constraint reduces replay value but does not replace audience restriction.
- Network location is not authentication. A VPC, pod IP, internal DNS name or `X-Internal` header can be reached or spoofed by a compromised workload.
- A gateway check is not enforcement if the service can be called directly. Repeat the critical checks at the callee, or prove the bypass is impossible.
- Hashing an API key is necessary but not sufficient. Scope, expiry, tenant binding and revocation decide the blast radius.
- A high-entropy random key does not need a memory-hard password hash; a low-entropy key cannot be rescued by one.
- Client credentials should not issue a refresh token for a pure machine client. A refresh token adds a second long-lived secret without a user consent step.
- JWKS caching is a trade-off between latency and revocation. Bound the cache and refresh on an unknown `kid`.
- Rotation without overlap is an outage plan. Rotation with permanent dual acceptance is a shared-credential plan. Use a bounded window.
- A timestamp without a replay cache permits replay inside the window; a nonce without a timestamp permits indefinite storage.
- Token exchange preserves the original subject only if the implementation carries it. An actor claim that replaces the subject hides the user.
- A device or workload identifier is not an authenticator unless the platform attests it and the callee verifies the attestation.
- Secrets in environment variables are still static secrets. Workload identity is preferable when the platform can issue short-lived credentials.

## Citation format

Use the page title, the version or publication date, the access date and the canonical URL:

```text
Source, "Page title" (version or date; checked YYYY-MM-DD): https://...
```

Mark drafts and previews as such. Mark platform- and issuer-version-dependent advice explicitly. Do not invent a default, field name or version. If the installed version is unknown, write `unverified` and name what is needed.

## What to record in the report

- Principal inventory: caller, owner, environment and current mechanism.
- Mechanism per caller and why alternatives were rejected.
- Credential format, hashing, scope, tenant, audience and lifetime.
- Enforcement points: gateway, mesh, sidecar and handler; what each validates.
- Rotation and revocation procedure, overlap window and verification result.
- Delegation model and how the original subject and tenant are preserved.
- Tests run directly against the service, with observed results.
- Unverified callers, residual risk and the owner who accepted it.
- Sources checked, with dates, and claims that remain unverified.

## Sources

- IETF RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc6749
- IETF RFC 8705, *OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens*, February 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8705
- IETF RFC 9449, *OAuth 2.0 Demonstrating Proof of Possession (DPoP)*, September 2023 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9449
- IETF RFC 8693, *OAuth 2.0 Token Exchange*, January 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8693
- IETF RFC 9068, *JSON Web Token (JWT) Profile for OAuth 2.0 Access Tokens*, October 2021 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9068
- IETF RFC 8707, *Resource Indicators for OAuth 2.0*, June 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8707
- IETF RFC 9421, *HTTP Message Signatures*, February 2024 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9421
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/207/final
- NIST SP 800-57 Part 1 Rev. 5, *Recommendation for Key Management*, May 2020 (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final
- OWASP, *API Security Top 10*, 2023 edition (checked 2026-12-07): https://owasp.org/API-Security/
- SPIFFE, *SPIFFE Overview* (current documentation; checked 2026-12-07): https://spiffe.io/docs/latest/
- Kubernetes, *Service Accounts* (current documentation; verify the detected version; checked 2026-12-07): https://kubernetes.io/docs/concepts/security/service-accounts/
