# Service tokens, sender constraint and delegation

## When to load this reference

Load when services use OAuth client credentials, need audience-scoped or sender-constrained tokens, sign requests against replay, or act for a user without silently escalating.

## Client credentials flow

1. Register a confidential client per service and environment. Give it its own client ID and a client authentication method; never share one client across services.
2. The service authenticates to the token endpoint and requests a token for a specific audience and scope.
3. The authorization server issues a short-lived access token. A pure client-credentials client should not receive a refresh token; it can obtain a new token with its client credential.
4. The service calls the resource server with the access token.
5. The resource server validates the token and authorizes the action for this client, audience and tenant.

| Client authentication method | Security | Use when |
|---|---|---|
| `private_key_jwt` | Strong; the private key stays with the service and the assertion is short-lived | The authorization server supports it; preferred for registered services |
| mTLS | Strong; the client certificate is bound to the token | Certificate lifecycle is manageable and the platform supports it |
| `client_secret_basic` or `client_secret_post` | Shared secret; can leak through logs, config and backups | Only when stronger methods are unavailable, with rotation and strict redaction |

A secret in an environment variable is still static. Prefer private-key JWT or mTLS; otherwise scope the secret to one service and environment with a bounded lifetime.

## Token request

| Parameter | Purpose | Rule |
|---|---|---|
| `grant_type=client_credentials` | Identifies the flow | Never send a user's username or password |
| `scope` | Requested permissions | Minimum required; no wildcard; narrower than the client's registered maximum |
| `audience` or `resource` | Intended callee | Request the specific service, not a generic API; the callee must enforce it |
| `client_assertion_type` / `client_assertion` | Private-key JWT authentication | Short expiry, unique `jti`, exact issuer and audience |

The response should carry `access_token`, `token_type`, `expires_in` and the granted `scope`. Treat a granted scope broader than requested as a finding. Do not cache beyond expiry or share a token across services.

## Access-token validation

Validate at the resource server before reading the body:

| Check | Expected | Failure |
|---|---|---|
| Signature | Allowed algorithm only; key from the issuer's JWKS | `alg: none`, algorithm confusion or an untrusted key |
| `typ` | `at+jwt` where the profile is used | An ID token or arbitrary JWT accepted as an access token |
| `iss` | Exact configured issuer | Any issuer with a known key accepted |
| `aud` | This service, not a wildcard or another API | Token replay across services |
| `exp` / `nbf` / `iat` | Within a small clock skew, then reject | Expired tokens accepted indefinitely |
| `scope` | Required scope for this operation | Gateway-only check that a direct call bypasses |

Cache JWKS with a bounded lifetime and refresh on an unknown `kid`. A cache that never refreshes breaks during rotation; one fetched per request adds a dependency to every call. Decoding a token is not validation.

## Audience and resource indicators

Audience restriction stops a token minted for a low-value service from being replayed against a high-value one. Request the specific audience and compare it exactly at the callee. Do not use one "internal API" audience for every service, accept any value in a list because a gateway checked, let a caller choose an audience outside its allowed set, or treat a scope name as an audience. Where resource indicators are supported, request the exact resource and validate the resulting token.

## Sender-constrained tokens

A bearer token is usable by anyone who possesses it. Sender constraint binds the token to a key or certificate so a stolen token alone is insufficient.

| Mechanism | Binding | Verification at the callee |
|---|---|---|
| mTLS | Token `cnf` contains the certificate thumbprint | Compare the verified client-certificate thumbprint; the proxy must forward it |
| DPoP | Token `cnf` contains the key thumbprint; each request carries a signed proof | Verify signature, `htm`, `htu`, `iat`, `jti`, token hash and key thumbprint |

For DPoP, the proof must bind to the exact method and URL, carry a recent `iat` and unique `jti`, cover the access-token hash, and match the token's `cnf`. For mTLS, do not trust a header such as `X-Client-Cert` unless the proxy strips client-supplied values and sets it after verification.

## Signed requests

Use HTTP message signatures or a maintained equivalent when the request itself must be integrity-protected across an untrusted hop.

- Sign the method, exact request target, selected headers and a body digest over a documented canonical form.
- Include a key ID, creation time and expiry or nonce. Enforce a short acceptance window and a replay cache keyed by the signature or nonce.
- Reject signatures with missing required components, a mismatched body digest, or clock skew beyond the window. Rotate signing keys with overlap and distribute verification keys through an authenticated channel.
- Log the key ID and verification result, never the signature material or a shared secret. A timestamp without a replay cache still permits replay inside the window; a nonce without a timestamp lets an attacker store the request indefinitely.

## Delegation and token exchange

A service acting for a user or another service must preserve the original subject. Token exchange can issue a narrower token with an actor chain; impersonation that replaces the subject hides who the action was for.

| Pattern | Token content | Rule |
|---|---|---|
| Service acts for a user | Subject is the user; actor is the service; scope is narrowed | Preserve the user and tenant in every audit event |
| Support impersonation | Subject is the user; actor is the support principal; explicit grant and expiry | Require approval, record the reason and expire quickly |

Each exchange must narrow audience and scope; reject a hop that broadens scope or changes tenant. Never let a service use its own broad credential on a user-supplied resource ID without checking that the user and tenant may access it: that is confused deputy, where the service is authorized but the request is not. Resolve the resource from trusted state, check the original subject's authority, and record both subject and actor.

## Rotation and revocation

- Rotate client keys and certificates with overlap: publish the new key, accept both during a cut-over window, then retire the old key. Keep the old JWKS key until the maximum token lifetime has passed, unless an incident requires immediate removal.
- Revocation of a client, certificate or token family must reach every callee within a documented window. Cache introspection and JWKS for less than that window.
- On compromise: revoke first, stop issuing tokens, inspect usage, rotate dependents and verify that the old credential fails.

## Verification

- Request a token for service A and call service B; expect rejection on `aud`. Then attempt an operation outside the granted scope and expect denial.
- Present an expired token, a token signed by an untrusted key and a token with `alg: none`; expect rejection.
- For mTLS or DPoP, replay the token without the certificate or proof; expect rejection. Replay a proof with the same `jti`; expect rejection.
- Tamper with the body, method, path or a covered header of a signed request; expect rejection. Resend outside the window and inside the window with a reused nonce.
- For delegation, confirm the audit trail contains the original subject and actor, and that the exchanged token cannot exceed the user's tenant or scope. Call the service directly with a forged internal header to prove the gateway is not the only enforcement point.

## Sources

- IETF RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012 — client credentials and token endpoint (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc6749
- IETF RFC 8705, *OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens*, February 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8705
- IETF RFC 9449, *OAuth 2.0 Demonstrating Proof of Possession (DPoP)*, September 2023 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9449
- IETF RFC 8693, *OAuth 2.0 Token Exchange*, January 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8693
- IETF RFC 9068, *JSON Web Token (JWT) Profile for OAuth 2.0 Access Tokens*, October 2021 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9068
- IETF RFC 8707, *Resource Indicators for OAuth 2.0*, June 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8707
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF RFC 9421, *HTTP Message Signatures*, February 2024 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9421
