---
name: authentication-oauth-oidc
description: "Implement and review OAuth 2.0 and OpenID Connect on the relying-party side: choosing the flow for a public, native or confidential client, authorization code with PKCE, state and nonce binding, exact redirect URI allowlists, ID/access-token validation with JWKS, issuer and audience pinning, token storage, refresh rotation, revocation, RP-initiated and back-channel logout, and safe account linking. Use when migrating a SPA off implicit flow, hardening a permissive callback, adding enterprise OIDC SSO, or debugging token validation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: capability
---

# Authentication with OAuth 2.0 and OIDC

## Purpose and activation

Own the protocol work between the application and an authorization server: classifying the client, sending a correct authorization request, binding the response to the browser session, exchanging the code, validating tokens against pinned provider metadata, storing tokens narrowly, and defining refresh, revocation, logout and account linking. The deliverable is a named flow and provider, exact redirect URIs per environment, a validation checklist, a token-storage decision, a logout design and hostile-path tests.

Activate when:

- A SPA or native app uses the implicit flow or a password grant.
- The callback accepts any `redirect_uri`, `state` is optional, or `state` is reused.
- Login "works" but the app decodes a JWT and trusts `email` or `role` without verifying it.
- Enterprise SSO needs multiple IdPs, correct issuer binding and RP-initiated or back-channel logout.
- A provider rotates signing keys and token validation starts failing.
- An account is linked automatically because a provider asserted a matching email.
- Tokens appear in URLs, logs, `localStorage` or error reports.

The task belongs here when the question is **which OAuth/OIDC flow and how its messages and tokens are validated**. It does not belong here when the question is the local session, the provider's password policy, or what a role may do.

## When not to use

- **Password hashing, reset, MFA enrollment or recovery.** Use `authentication-credentials`.
- **Local session cookie, idle/absolute expiry, rotation and logout propagation.** Use `authentication-sessions`.
- **Mapping claims to roles, permissions or tenant membership.** Use `authentication-authorization`.
- **Native app secure storage, claimed HTTPS links and biometric gating.** Use `authentication-mobile-auth`.
- **A managed provider's hosted UI, SDK, organizations or tenant setup.** Use `identity-providers-integration`.
- **Machine-to-machine client credentials, API keys or workload identity.** Use `authentication-service-auth`.
- **Building a custom authorization server.** Out of scope unless explicitly requested; prefer a maintained provider or library and record the maintenance burden.
- **CSRF, XSS, open-redirect hardening and cookie flags outside the callback.** Use `security-web-security`.
- **Client secrets, private keys and token-encryption keys.** Use `security-secrets`.

## Project discovery

Record evidence before naming endpoints or parameters. Provider behavior and library defaults differ by version.

| Area | Evidence to collect |
|---|---|
| Provider and protocol | IdP, OAuth 2.0 or OIDC, discovery URL, issuer, tenant model, environment. |
| Client type | SPA, native, server-rendered web with backend, confidential service, CLI; ability to keep a secret and receive a redirect. |
| Library | SDK or library name and major version; whether it performs discovery, PKCE, validation and refresh or leaves it to application code. |
| Registration | Exact redirect URIs per environment, post-logout URIs, grant types, scopes, client authentication method. |
| Flow today | Response types, PKCE method, `state`/`nonce` handling, code lifetime, token endpoint call. |
| Validation | Signature/JWKS, algorithm allowlist, issuer, audience, `azp`, expiry, nonce, clock skew, claim mapping. |
| Storage | Where access, refresh and ID tokens live; cookie flags; server-side encryption; browser storage. |
| Session integration | How the validated identity becomes a local session; revocation and logout path. |
| Logout | RP-initiated logout support, `id_token_hint`, back-channel endpoint, local invalidation. |
| Linking | How provider accounts map to local users; email verification; multiple providers per user. |
| Tests | Test tenant, synthetic users, ability to replay a code/state, inspect redirects and logs. |

## Workflow

1. **Classify the client.** The flow follows whether the client can keep a secret and how it receives a redirect, not the framework's default. Choose with this table.

   | Client | Flow | Client auth |
   |---|---|---|
   | SPA in a browser | Authorization code + PKCE `S256` | None (public) |
   | Native app | Authorization code + PKCE `S256`, system browser | None (public); RFC 8252 redirects |
   | Server-rendered web with backend | Authorization code + PKCE, tokens server-side | `client_secret` or `private_key_jwt` |
   | Confidential service | Client credentials for its own resources | Asymmetric preferred |
   | CLI / TV / input-limited | Device authorization grant | None (public) |

   Reject implicit (`response_type=token`) and resource-owner password grants. If a legacy constraint makes one unavoidable, record the risk, the owner and the removal date.

2. **Pin provider metadata.** Use the configured issuer and discovery document, not an issuer supplied by the request or token. Verify the authorization, token, JWKS and logout endpoints and the supported algorithms. Separate client IDs per environment.
3. **Bind the request.** Generate `state`, `nonce` (OIDC) and the PKCE verifier with a CSPRNG. Store them server-side or in an encrypted, `HttpOnly`, short-lived, same-site cookie tied to the browser. Use each once and expire it.
4. **Lock the callback.** Register exact redirect URIs per environment and compare exactly. Accept only the registered path, reject duplicate or unexpected parameters, and validate `state` before exchanging the code.
5. **Exchange the code once.** Send `grant_type=authorization_code`, the code, the exact `redirect_uri` and the `code_verifier`. The code is single-use and short-lived; never retry a failed exchange with the same code. Use the client authentication method registered for the client.
6. **Validate tokens at the boundary.** Verify the signature with the provider's JWKS, an explicit algorithm allowlist, `iss`, `aud`, `azp`, `exp`, `nbf`, `iat`, `nonce` and token type. Treat the ID token as identity for this client and the access token as authorization for a specific API; never substitute one for the other.
7. **Map the identity deliberately.** Resolve the local user from `iss` + `sub`, not email. Require a verified email before using it for linking or recovery. Apply authorization policy separately.
8. **Store and use tokens narrowly.** Keep codes and tokens out of URLs, logs and analytics. Public clients keep tokens in memory or a hardened `HttpOnly` cookie; confidential clients keep them server-side, encrypted. Use the access token only for its intended audience.
9. **Design refresh, revocation and logout.** Rotate refresh tokens where supported and treat reuse as compromise. Revoke on logout, password change and account removal. Implement RP-initiated logout with a registered post-logout URI and, for enterprise SSO, back-channel logout. Always invalidate the local session.
10. **Test hostile paths and verify deployment.** Missing/replayed `state`, wrong `nonce`, mismatched redirect URI, code reuse, expired token, wrong issuer/audience, unsigned or re-signed token, unknown `kid`, provider error and timeout. Then read the deployed redirect URIs, issuer and client ID, because a correct code path with a wildcard registration is still vulnerable.

## Correctness and security

- **PKCE.** Use `S256` only. `plain` exposes the verifier in the authorization request and is not acceptable for public clients. The verifier is 43–128 characters from a CSPRNG; 32 random bytes encoded base64url is a practical default. Bind it to the authorization request and send it only to the token endpoint.
- **State and nonce.** `state` protects the callback against CSRF and request forgery; `nonce` binds the ID token to the request and limits replay. They are different jobs. Generate both randomly, bind to the browser session, compare in constant time and consume once. PKCE complements but does not replace `state` in every deployment.
- **Redirect URIs.** Exact string match only; no wildcards, prefixes or substring matching. Normalize scheme and host deliberately. Native apps may use loopback with a variable port or a claimed HTTPS link per RFC 8252. The callback path itself must not be an open redirect; accept only a relative `returnTo` or an allowlisted origin.
- **Tokens.** Reject `alg: none`, reject an algorithm not on the allowlist, reject a key supplied by the token (`jku`, `x5u`), and never let the token choose the verification key beyond `kid` lookup in the pinned JWKS. Validate `iss` exactly, `aud` for this client or API, `azp` when multiple audiences exist, and `nonce` for the ID token.
- **JWKS.** Cache keys with a bounded TTL, look up by `kid`, refresh on an unknown `kid` with rate limiting, and fail closed when the provider is unreachable. Do not refetch per request or trust a discovery URL taken from user input.
- **Mix-up.** When the client talks to more than one authorization server, store the expected issuer with the transaction and verify the `iss` response parameter (RFC 9207) or a distinct redirect URI per issuer. A shared callback that trusts any provider enables code injection.
- **Account linking.** Link only on `iss` + `sub` after an authenticated session, or on a verified email with an explicit confirmation step. A provider-asserted unverified email must not take over an existing account. Support unlinking and multiple providers per user.
- **Secrets.** Public clients have no secret; do not ship one. Confidential clients prefer `private_key_jwt` or mTLS over a shared secret. Keep secrets out of the repository and rotate them through the provider.

## Performance and operability

- Discovery and JWKS are cacheable; cache per issuer with a TTL and a size bound. A cold cache must not turn every login into a provider round trip.
- Token validation is CPU work. Use the library's verified path, avoid decoding the same token repeatedly, and do not add a network call per request when a cached JWKS suffices.
- Log the flow outcome, issuer, client id and a correlation id; never log codes, tokens, `state`, `nonce` or full claims. Redact authorization headers at the proxy.
- Monitor callback failure reasons separately: state mismatch, provider error, token validation, network timeout. A spike in one reason usually identifies a configuration change.
- Make provider outages graceful: a bounded timeout, a clear user message and no fallback to an unvalidated token. Decide whether existing sessions survive a provider outage.
- Keep clock skew small and monitored. Excessive skew weakens `exp`/`nbf`; too little causes spurious failures after provider changes.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Implicit flow | Tokens in fragment or URL, browser history | Migrate to code + PKCE; invalidate old client registration when safe. |
| Missing/reusable state | Login CSRF, fixed callback response | Generate, bind, compare and consume state once. |
| PKCE downgrade | Server accepts a missing verifier or `plain` | Require `S256`; reject a token request without the matching verifier. |
| Open redirect | Callback forwards to an arbitrary `returnTo` | Relative paths or an origin allowlist; reject schemes and `//host`. |
| Unvalidated token | App trusts decoded `email` or `role` | Verify signature, issuer, audience, expiry and nonce before mapping. |
| Algorithm confusion | Verifier accepts the token's `alg` or a symmetric key | Explicit allowlist and library safe defaults. |
| JWKS trust | Keys fetched from a token-supplied URL | Pin issuer/discovery; ignore `jku`/`x5u`; look up by `kid` only. |
| Mix-up | Code exchanged at the wrong provider | Bind the transaction to the expected issuer; verify `iss`. |
| Unknown `kid` outage | All logins fail after provider rotation | Refresh JWKS on unknown `kid` with rate limiting; alert. |
| Token leakage | Tokens in logs, `Referer`, analytics | Redact, keep tokens out of URLs, review third-party scripts. |
| Logout myth | Local logout assumed to end the provider session | Invalidate locally and implement RP-initiated/back-channel logout where supported. |
| Email-based takeover | Provider email auto-links to an existing account | Require verification and explicit linking; key on `iss` + `sub`. |
| Test against production | Real users or production tenant used for a flow change | Dedicated test client and synthetic accounts. |

Report blocked work explicitly: the provider capability you could not confirm, the deployed configuration you could not read, and the risk that remains.

## Verification and completion criteria

Use a test tenant and synthetic accounts. Record the command, redirect trace and result for each case.

- **Flow:** the authorization request uses `response_type=code`, `S256`, a random `state` and, for OIDC, a `nonce`; no token appears in the authorization response.
- **Callback:** a missing, duplicated, expired or mismatched `state` is rejected before any code exchange.
- **Redirect URI:** an unregistered, wildcard or lookalike URI is rejected; the deployed registration contains no wildcard.
- **Code:** replaying a consumed code fails; a code presented with the wrong verifier fails.
- **Token:** a token with a wrong signature, wrong `iss`, wrong `aud`, expired `exp`, wrong `nonce` or `alg: none` is rejected; an unknown `kid` triggers a bounded JWKS refresh.
- **Storage:** grep the callback, logs and client bundle for `access_token`, `refresh_token`, `id_token` and `code`; assert tokens are absent from URLs, logs and `localStorage` where the policy forbids it.
- **Refresh:** rotation issues a new refresh token; reusing the old one is rejected and, where supported, revokes the family.
- **Logout:** local session ends, the provider logout request uses `id_token_hint` and a registered post-logout URI, and a back-channel logout invalidates the local session.
- **Linking:** an unverified provider email cannot attach to an existing account; a verified link requires an authenticated confirmation.

Complete when the flow matches the client type; PKCE uses `S256` for public clients; `state` and `nonce` are random, bound, single-use and validated; redirect URIs are exact per environment; tokens are validated against pinned issuer metadata and an algorithm allowlist; tokens never appear in URLs or logs; refresh and logout behavior is defined; linking is explicit; negative tests cover replay, mismatch and invalid tokens; and no production identity or provider configuration was modified without authorization.

## Related first-party skills

- `authentication` — parent; load when the flow choice interacts with sessions, credentials or local authorization.
- `authentication-sessions` — local session creation, rotation, revocation and logout propagation.
- `authentication-credentials` — provider-side MFA and step-up; do not duplicate the provider's credential UI.
- `authentication-authorization` — mapping claims to roles, permissions and tenant membership.
- `authentication-mobile-auth` — native redirects, claimed HTTPS links and secure token storage.
- `authentication-service-auth` — client credentials, audience and workload identity.
- `identity-providers-integration` and `identity-providers` — provider SDK, tenant and organization specifics.
- `security` — threat framing and control selection.
- `security-web-security` — CSRF, open redirect, XSS and cookie behavior around the callback.
- `security-secrets` — client secrets, private keys and token-encryption keys.
- `backend-http-api` — callback routes, redirects, error responses and header handling.
- `api-design` — API audience and error-contract design.
- `database-migrations` — provider account links and token storage schema.
- `testing`, `backend-testing` — hostile callback and token tests.
- `observability-logging` — correlation ids and redaction of codes and tokens.
- `security-privacy` — provider data minimization and account deletion.

Load only the client type and provider in scope; a server-side OIDC web app does not need the SPA storage or native redirect guidance.

## External recommendations

None for this capability. OAuth/OIDC libraries and provider capabilities change, and no external skill is registered for `authentication-oauth-oidc`. A third-party recommendation cannot substitute for protocol validation. Use the provider's official documentation, the OpenID conformance suite where available, and the IETF/OpenID specifications below. The family-level `supabase-platform` recommendation applies only when Supabase is the selected identity platform and does not cover generic OIDC client behavior.

## Sources

- RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012 — base protocol and grant types.
- RFC 6750, *Bearer Token Usage*, October 2012 — transport and error handling.
- RFC 7636, *Proof Key for Code Exchange*, September 2015 — PKCE.
- RFC 9700 (BCP 240), *Best Current Practice for OAuth 2.0 Security*, January 2025 — current security requirements.
- RFC 7519, *JSON Web Token*, May 2015, and RFC 8725, *JWT Best Current Practices*, April 2020 — token structure and validation.
- RFC 9068, *JWT Profile for OAuth 2.0 Access Tokens*, October 2021 — access-token claims.
- RFC 8414, *Authorization Server Metadata*, June 2018, and RFC 9207, *Authorization Server Issuer Identification*, March 2022 — discovery and mix-up defense.
- RFC 8252, *OAuth 2.0 for Native Apps*, October 2017 — native redirects and external user agents.
- RFC 9126, *Pushed Authorization Requests*, September 2021, and RFC 9449, *DPoP*, September 2023 — advanced options.
- OpenID Connect Core 1.0 and Discovery 1.0 — ID token, claims and metadata.
- OpenID Connect RP-Initiated Logout 1.0 and Back-Channel Logout 1.0 — logout semantics.

Confirm the current RFC and OpenID specification status before citing an edition as authoritative.

## Reference map

| File | Load when |
|---|---|
| [Flows](references/flows.md) | Choosing a flow by client type, building the authorization request, PKCE and advanced options |
| [Authelia OIDC](references/authelia-oidc.md) | Authelia is the provider: client registration, redirect and consent pitfalls, token expectations |
| [Validation](references/validation.md) | Implementing state/nonce, redirect matching, token/JWKS/issuer/audience checks and account linking |
| [Tokens and logout](references/tokens-and-logout.md) | Choosing token storage, refresh rotation, revocation, RP-initiated and back-channel logout |
| [Failure modes](references/failure-modes.md) | Diagnosing mix-up, open redirect, algorithm confusion, leakage and linking abuse |
| [Sources](references/sources.md) | Checking which RFC, OpenID page or provider document supports a claim |
