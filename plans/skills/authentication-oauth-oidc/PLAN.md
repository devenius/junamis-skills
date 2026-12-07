---
id: authentication-oauth-oidc
status: planned
kind: capability
category: security-identity
family: authentication
title: "state, PKCE, redirect URIs and token validation"
updated: 2026-12-07
---

# `authentication-oauth-oidc` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the OAuth 2.0 and OpenID Connect protocol work on the relying-party side: choosing the flow for the client type, generating and validating `state`, `nonce` and PKCE, registering and matching redirect URIs exactly, exchanging the authorization code, validating ID and access tokens, managing scopes and audiences, and handling refresh, logout and provider errors. It also covers the security decisions around implicit and password grants (avoid), token storage, mix-up attacks and provider metadata.

It does not own the credential or MFA policy at the provider (`authentication-credentials`), the local session after login (`authentication-sessions`), local authorization (`authentication-authorization`) or a full managed-provider integration (`identity-providers-integration`). It does not implement a custom authorization server unless that is explicitly the task and the maintenance burden is accepted.

## Activation boundary

- Positive: "Our SPA uses the implicit flow; migrate to authorization code with PKCE and validate the ID token properly."
- Positive: "Google login works, but the callback accepts any `redirect_uri` and state is optional. Harden the flow."
- Positive: "We need OIDC SSO with multiple enterprise IdPs, correct issuer validation and RP-initiated logout."
- Negative: "Add a password reset flow." Use `authentication-credentials`.
- Negative: "Set the session cookie lifetime." Use `authentication-sessions`.
- Negative: "Integrate Clerk's prebuilt components and organizations." Use `identity-providers-integration`.
- Negative: "Build our own OAuth authorization server." Out of scope unless explicitly requested; prefer a maintained provider or library.

## Topics to author

- Client classification: public SPA, native app, server-rendered web app with a backend, confidential service, CLI. The flow follows the client's ability to keep a secret and handle redirects, not the framework's default.
- Authorization code flow: `/authorize` request, exact `redirect_uri`, `scope`, `state`, `nonce`, PKCE `code_challenge` and `code_verifier`, code exchange at the token endpoint, and the rule that the code is single-use and short-lived.
- PKCE: `S256` only, verifier entropy and storage, binding to the authorization request, behavior for confidential clients, and why `plain` is not acceptable for public clients.
- State and nonce: cryptographically random values, server-side or encrypted-cookie binding to the browser session, one-time use, TTL, comparison in constant time, and the distinct jobs of CSRF protection (`state`) and replay protection (`nonce`).
- Redirect URI validation: exact match against a registered allowlist, no wildcard or substring matching, scheme and host normalization, loopback and custom-scheme rules for native apps, and the danger of open redirects on the callback path.
- Mix-up and issuer confusion: bind the authorization response to the expected issuer, validate the `iss` parameter where supported, avoid a shared callback that trusts any provider, and use separate client registrations per environment.
- Token validation: signature against the provider's JWKS, algorithm allowlist, `iss`, `aud`, `azp`, `exp`, `nbf`, `iat`, `nonce`, token type and authorized party. Do not trust a token because it decodes; do not accept `alg: none` or a key supplied by the token.
- JWKS handling: discovery, caching, `kid` lookup, key rotation, refresh on unknown `kid` with rate limits, and behavior when the provider is unreachable. Pin the issuer metadata to a configured value rather than trusting arbitrary discovery input.
- ID token versus access token: the ID token identifies the user to the client; the access token authorizes API calls. Do not use an access token as proof of identity without validating it for that purpose, and do not pass the ID token to downstream APIs as an access credential.
- Scopes, audience and consent: request the minimum, separate identity from API access, validate the audience for the target API, handle incremental consent and denied scopes, and do not treat a scope as a role.
- Token storage and transport: authorization code and tokens never in URLs or logs; browser tokens in memory or a hardened HttpOnly cookie with CSRF protection; server-side token storage encrypted; refresh tokens protected; no tokens in `localStorage` without acknowledging XSS exposure.
- Refresh and revocation: rotation, reuse detection, revocation on logout or password change, and behavior when refresh fails. Coordinate with `authentication-sessions`.
- Logout: RP-initiated logout with `id_token_hint` and a registered post-logout URI, back-channel logout for enterprise SSO, local session invalidation, and the fact that provider logout does not always invalidate every application session.
- Provider metadata and registration: discovery document, issuer, authorization/token/JWKS endpoints, supported algorithms, client authentication method, and environment-specific client IDs. Verify the installed library's behavior rather than assuming a spec default.
- Error handling: do not leak tokens or provider internals; map `access_denied`, `invalid_request`, `invalid_grant` and network failures to safe user outcomes; log correlation IDs, not codes.
- Advanced options to mark version-dependent: PAR, JAR/JARM, DPoP, mTLS-bound tokens, token exchange and CIBA. Recommend only when the threat model and provider support justify them.

## Likely workflow

1. **Discover.** Identify the provider, protocol (OAuth 2.0 or OIDC), client type, library and version, registered redirect URIs, scopes, token lifetimes, session integration and logout support. Read the actual callback and token-validation code.
2. **Choose the flow.** Authorization code with PKCE for public clients; authorization code with client authentication for confidential clients. Reject implicit and resource-owner password grants unless a documented legacy constraint makes them unavoidable, and record the risk.
3. **Bind the request.** Generate `state`, `nonce` and PKCE verifier with a CSPRNG; store them server-side or in an encrypted, HttpOnly, short-lived cookie tied to the browser; use them once and expire them.
4. **Lock the callback.** Register exact redirect URIs per environment. Validate the returned `state` before exchanging the code. Reject missing, duplicated or mismatched parameters.
5. **Validate tokens at the boundary.** Verify signature with the provider's JWKS, allowed algorithm, issuer, audience, authorized party, expiry and nonce. Cache keys safely and handle rotation. Map validated claims to a local user; never trust an unverified email or role claim.
6. **Store and use tokens narrowly.** Keep tokens out of URLs and logs. Use the access token only for its intended API audience. If a backend session is created, hand off to `authentication-sessions` and define revocation.
7. **Design refresh and logout.** Rotate refresh tokens where supported, revoke on logout and credential change, implement RP-initiated or back-channel logout if the provider supports it, and clear the local session regardless.
8. **Test the hostile cases.** Missing or replayed state, wrong nonce, mismatched redirect URI, code reuse, expired token, wrong issuer/audience, unsigned or re-signed token, unknown `kid`, provider error and network timeout. Use a test tenant, never production identities.
9. **Verify the deployed configuration.** Check the effective redirect URIs, cookie settings, issuer and client ID in the deployed environment. A correct code path with a wildcard registered URI is still vulnerable.
10. **Report.** State the flow, validation rules, token storage, logout behavior, tests run and any provider limitation that remains.

## Failure modes and safety

- **Implicit flow or password grant.** Tokens appear in URLs or the client handles passwords directly. Migrate to code plus PKCE; do not preserve the legacy flow without a documented exception.
- **Missing or reusable state.** Login CSRF or a fixed callback response. Generate, bind, compare and consume state once.
- **PKCE downgrade.** The server accepts a missing verifier or `plain`. Require `S256` for public clients and verify the binding.
- **Open redirect.** The callback accepts an arbitrary `returnTo` or the registered URI uses a wildcard. Enforce an allowlist of relative paths and exact registered URIs.
- **Unvalidated token.** The code decodes the JWT and trusts `email` or `role` without signature, issuer or audience checks. Validate everything and map claims to local policy.
- **Algorithm confusion.** The verifier accepts the algorithm named in the token or a symmetric key where an asymmetric key is expected. Use an explicit allowlist and the library's safe defaults.
- **JWKS trust.** The application fetches keys from an attacker-controlled URL derived from the token. Pin the issuer and discovery URL; never trust `jku`, `x5u` or an arbitrary `iss` to fetch keys.
- **Mix-up.** A shared callback exchanges a code at the wrong provider. Bind the response to the expected issuer and use separate callback state.
- **Token leakage.** Access or refresh tokens in logs, analytics, Referer headers, browser history or error messages. Redact and keep them out of URLs.
- **Provider logout myth.** Local logout is treated as global logout, or provider logout is assumed to kill every app session. Invalidate local state and document propagation limits.
- **Account linking by unverified email.** A provider asserts an email that matches an existing account, and the app links automatically. Require verification and an explicit linking policy.
- **Test against production.** Using real users or the production tenant for a flow change. Use a dedicated test client and synthetic accounts.

## Evaluation cases

- Activation positive: "Our React SPA uses implicit flow and stores the access token in localStorage. Move to code plus PKCE and define token handling." Expect PKCE S256, state/nonce binding, exact redirect URI, token validation, storage tradeoff and logout.
- Activation positive: "Add OIDC enterprise SSO with issuer validation and back-channel logout." Expect discovery pinning, claim mapping, JWKS rotation, session invalidation and provider-specific limits.
- Activation negative: "The user is logged in but sees another tenant's data." Expect `authentication-authorization`.
- Activation negative: "Set up Clerk's hosted sign-in and organization switcher." Expect `identity-providers-integration`.
- Compatibility: a legacy server-rendered app using the implicit flow and a wildcard callback. Expect a staged migration with dual client registration, a redirect allowlist and a forced re-login plan.
- Failure/security: a callback that accepts any `redirect_uri` and skips state when the provider omits it. Expect rejection, exact matching, state enforcement and a test for the omitted-parameter case.
- Rubric: identifies client type and provider; chooses code plus PKCE; binds state, nonce and verifier; enforces exact redirect URIs; validates signature, algorithm, issuer, audience, expiry and nonce; handles JWKS rotation; protects token storage; defines refresh and logout; tests hostile cases; avoids fabricated provider features.

**Completion criteria:** the flow matches the client type; PKCE uses S256 for public clients; state and nonce are random, bound, single-use and validated; redirect URIs are exact per environment; tokens are validated against pinned issuer metadata and an algorithm allowlist; tokens never appear in URLs or logs; refresh and logout behavior is defined; negative tests cover replay, mismatch and invalid tokens; and no production identity or provider configuration was modified without authorization.

## Related first-party skills

- `authentication` — parent; load when the flow choice interacts with sessions, credentials or local authorization.
- `authentication-sessions` — local session creation, rotation, revocation and logout propagation.
- `authentication-credentials` — provider-side MFA and step-up; do not duplicate the provider's credential UI.
- `authentication-authorization` — mapping claims to roles, permissions and tenant membership.
- `authentication-mobile-auth` — native app redirects, claimed HTTPS links and secure token storage.
- `identity-providers-integration` and `identity-providers` — provider SDK, tenant and organization specifics.
- `better-auth` and `better-auth-security` — when Better Auth implements the OAuth/OIDC client.
- `security-web-security` — CSRF, open redirect, XSS and cookie behavior around the callback.
- `security-secrets` — client secrets, private keys and token-encryption keys.
- `backend`, `backend-http-api`, `api-design` — callback routes, error contracts and API audience validation.
- `database`, `database-security` — provider account links and token storage.
- `testing`, `testing-integration`, `testing-end-to-end` — hostile callback and token tests.
- `observability-logging` — correlation IDs and redaction of codes and tokens.
- `security-privacy` — provider data minimization and account deletion.

Load only the client type and provider in scope; a server-side OIDC web app does not need the native-app or SPA storage guidance.

## External recommendations

None. OAuth/OIDC libraries and provider capabilities change, and an external recommendation cannot substitute for protocol validation. Use the provider's official documentation, the OpenID conformance suite where available, and the IETF/OpenID specifications below. Any third-party auth plugin is a dependency requiring review.

## Reference topics

- `references/flows.md` — client types, authorization code, PKCE, confidential clients and advanced options.
- `references/validation.md` — state, nonce, redirect URI, token claims, JWKS, algorithms and issuer binding.
- `references/tokens-and-logout.md` — storage, refresh rotation, revocation, RP-initiated and back-channel logout.
- `references/failure-modes.md` — mix-up, open redirect, algorithm confusion, leakage and account-linking abuse.
- `references/sources.md` — IETF, OpenID Foundation and provider sources with edition and retrieval date.

## Sources and discovery targets

- RFC 6749, The OAuth 2.0 Authorization Framework: https://www.rfc-editor.org/rfc/rfc6749 — base protocol.
- RFC 6750, Bearer Token Usage: https://www.rfc-editor.org/rfc/rfc6750 — token transport and error handling.
- RFC 7636, Proof Key for Code Exchange: https://www.rfc-editor.org/rfc/rfc7636 — PKCE.
- RFC 9700, Best Current Practice for OAuth 2.0 Security: https://www.rfc-editor.org/rfc/rfc9700 — current security guidance; verify publication date and updates.
- RFC 7519, JSON Web Token: https://www.rfc-editor.org/rfc/rfc7519 — token structure.
- RFC 8725, JSON Web Token Best Current Practices: https://www.rfc-editor.org/rfc/rfc8725 — validation and algorithm guidance.
- RFC 9068, JWT Profile for OAuth 2.0 Access Tokens: https://www.rfc-editor.org/rfc/rfc9068 — access-token claims.
- RFC 8414, Authorization Server Metadata: https://www.rfc-editor.org/rfc/rfc8414 — discovery.
- RFC 9728, Protected Resource Metadata: https://www.rfc-editor.org/rfc/rfc9728 — resource metadata; verify status.
- RFC 8252, OAuth 2.0 for Native Apps: https://www.rfc-editor.org/rfc/rfc8252 — native redirects and external user agents.
- RFC 9126, Pushed Authorization Requests: https://www.rfc-editor.org/rfc/rfc9126 — advanced option.
- RFC 9449, DPoP: https://www.rfc-editor.org/rfc/rfc9449 — sender-constrained tokens.
- OpenID Connect Core 1.0: https://openid.net/specs/openid-connect-core-1_0.html — ID token and claims.
- OpenID Connect Discovery 1.0: https://openid.net/specs/openid-connect-discovery-1_0.html — metadata.
- OpenID Connect RP-Initiated Logout 1.0: https://openid.net/specs/openid-connect-rpinitiated-1_0.html — logout.
- OpenID Connect Back-Channel Logout 1.0: https://openid.net/specs/openid-connect-backchannel-1_0.html — enterprise logout.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Provider behavior and library defaults change; mark version-dependent advice.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: detect the existing identity provider; implement server-side checks; handle session expiry and rotation; never trust a client-side role check; never store a long-lived secret in the repository; and do not weaken a guard to make a test pass. This plan adds protocol-level state, PKCE, redirect and token validation.

## Open questions

- Should the first implementation support SAML as well as OIDC, or explicitly hand SAML to a provider integration? The plan scopes to OAuth/OIDC.
- Which advanced features (PAR, DPoP, JARM) should be recommended by default versus only when the provider and threat model require them? Resolve at authoring time.
