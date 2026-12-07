# OAuth and OIDC response validation

## When to load this reference

Load when implementing or reviewing the callback, transaction state, redirect URI matching, ID/access-token validation, JWKS caching, issuer binding or claim-to-account mapping. Load [flows](flows.md) for the request and code exchange.

## Transaction state

Store one record per authorization attempt, tied to the browser session, and consume it on callback.

| Field | Purpose |
|---|---|
| `state` (hashed or random id) | CSRF protection and lookup key |
| `nonce` | Replay protection for the ID token |
| `code_verifier` | PKCE binding; encrypted or server-side only |
| `issuer` | Mix-up defense: the provider this transaction was started with |
| `redirect_uri` | Exactly what was sent, for comparison at exchange |
| `scope` | What was requested, to interpret the response |
| `created_at`, `expires_at` | Short TTL, for example 10 minutes |
| `consumed_at` | Single-use enforcement |

Rules:

- Generate `state` and `nonce` with a CSPRNG, at least 128 bits, and never derive them from the user id, timestamp or a counter.
- Bind the record to the browser session with an encrypted `HttpOnly`, `SameSite=Lax` or `Strict`, short-lived cookie, or store it server-side against a session id.
- Compare `state` in constant time, then mark the record consumed before exchanging the code. A replay must find it consumed.
- Reject a callback with missing, duplicated, unknown or expired state.
- Do not accept `state` from a query parameter that also controls the redirect target.

## Redirect URI matching

| Rule | Detail |
|---|---|
| Match type | Exact string comparison after the provider's documented normalization |
| Registration | One URI per environment and purpose; no wildcards, prefixes or substrings |
| Scheme | HTTPS for web; HTTP only for native loopback per RFC 8252 |
| Host | Exact host; no userinfo, no trailing-dot tricks, no case confusion beyond DNS rules |
| Port | Exact except the native loopback variable-port exception |
| Path | Exact; a trailing slash is a different URI |
| Query | Only if registered; otherwise reject unexpected parameters |
| Fragment | Never allowed in a redirect URI |
| Post-logout | Same exact-match discipline for `post_logout_redirect_uri` |

Validate the application's own `returnTo` separately. Parse it as a URL, allow only a relative path or an explicit origin allowlist, and reject `//evil.example`, absolute URLs, encoded variants and `javascript:`.

## ID token validation

Perform every check before mapping claims to a local user. Use the library's verifier rather than hand-decoding.

| Check | Rule |
|---|---|
| Signature | Verify with the key selected by `kid` from the pinned JWKS |
| Algorithm | Explicit allowlist from provider metadata; reject `none` and unexpected algorithms |
| Issuer | Exact match to the configured issuer, including trailing slash |
| Audience | Contains this client's `client_id` |
| Authorized party | If multiple audiences, `azp` must equal this client |
| Expiry | `exp` in the future with small clock skew |
| Not before | `nbf` not in the future beyond skew, if present |
| Issued at | `iat` plausible; reject implausibly old or future values |
| Nonce | Equals the nonce stored for this transaction |
| Subject | `sub` present and stable for this issuer |
| Token type | For access tokens, the expected `typ` (`at+jwt` where RFC 9068 applies) |
| Claims | Treat `email`, `email_verified`, `name` and roles as assertions, not authorization |

Do not use an ID token as an access token for an API, and do not accept an access token as proof of identity unless the API was designed and validated for that purpose.

## Access token validation

- Verify signature, algorithm, issuer, audience and expiry on every API that accepts a self-contained token.
- Check that `aud` names this API, not merely any audience the provider issues.
- Check `scope` or `authorization_details` for the operation, then apply local authorization policy.
- For opaque tokens, use introspection with client authentication and cache the result briefly; do not call introspection on every request without a cache.
- Reject a token whose `typ`, `iss` or key does not match the configured provider, even if the signature verifies.
- Do not accept a token because it decodes or because a gateway already parsed it; validate at the resource boundary.

## JWKS and discovery

| Concern | Control |
|---|---|
| Source | HTTPS `jwks_uri` from the pinned discovery document; never from the token's `jku` or `x5u` |
| Cache | Per issuer, bounded TTL (for example 5–60 minutes), size-limited |
| Lookup | Select by `kid`; if absent, use the single compatible key only under a documented policy |
| Rotation | On unknown `kid`, refresh once with rate limiting and retry; do not loop |
| Outage | Fail closed for new validations; keep a last-known-good cache within TTL |
| Algorithms | Use provider metadata and a local allowlist; never let the token choose the family |
| Startup | Fetch discovery at boot or first use with a timeout; surface a clear configuration error |

Pin the issuer and discovery URL in configuration. A discovery document fetched from an issuer supplied by the request lets an attacker choose the keys.

## Mix-up and issuer binding

When the client interacts with more than one authorization server:

1. Store the expected issuer in the transaction record before redirecting.
2. On callback, compare the `iss` response parameter (RFC 9207) or the ID token `iss` to the stored value before using the code.
3. Use a distinct redirect URI per issuer where the provider cannot send `iss`.
4. Reject a callback whose issuer was not the one this transaction started with, even if all other checks pass.
5. Keep separate client registrations per environment and, where practical, per IdP.

A shared callback that selects the token endpoint from a request parameter is a code-injection path.

## Account linking

- Resolve the local account by `(iss, sub)`. Email is mutable and not a stable identifier.
- If linking by email is a product requirement, require `email_verified` and an authenticated session, then ask the user to confirm.
- An unverified provider email must not take over an existing account or reset its password.
- Support multiple providers per user and an unlink path with a safety check (do not leave the account with no login method).
- Record the provider, subject, linked time and last login; do not store provider tokens longer than needed.
- On unlink, revoke sessions or tokens that depended on that identity if policy requires.

## Clock skew and time

- Allow a small skew, commonly 60–300 seconds, and make it configurable.
- Do not accept an expired token because the client clock is wrong; fix the clock source.
- Use the same time source for token validation, session expiry and audit timestamps.
- Log validation failures with the claim name and a reason code, never the token.

## Review checklist

- [ ] State, nonce and verifier are random, bound, single-use and short-lived.
- [ ] State is compared in constant time and consumed before the exchange.
- [ ] Redirect URIs match exactly per environment and purpose.
- [ ] The application `returnTo` is relative or allowlisted.
- [ ] Signature, algorithm, issuer, audience, `azp`, expiry and nonce are all checked.
- [ ] JWKS is cached, refreshed on unknown `kid` with a limit, and fails closed.
- [ ] The issuer is pinned; mix-up defense is present for multi-IdP clients.
- [ ] Accounts map by `iss` + `sub`; email linking is verified and confirmed.
- [ ] Access tokens are validated for the target API audience and scopes.

## Sources

- OpenID Connect Core 1.0, *ID Token validation*, §3.1.3.7. https://openid.net/specs/openid-connect-core-1_0.html — accessed 2026-12-07.
- OpenID Connect Discovery 1.0. https://openid.net/specs/openid-connect-discovery-1_0.html — accessed 2026-12-07.
- RFC 7519, *JSON Web Token (JWT)*, May 2015. https://www.rfc-editor.org/rfc/rfc7519 — accessed 2026-12-07.
- RFC 8725, *JSON Web Token Best Current Practices*, April 2020. https://www.rfc-editor.org/rfc/rfc8725 — accessed 2026-12-07.
- RFC 9068, *JWT Profile for OAuth 2.0 Access Tokens*, October 2021. https://www.rfc-editor.org/rfc/rfc9068 — accessed 2026-12-07.
- RFC 9207, *OAuth 2.0 Authorization Server Issuer Identification*, March 2022. https://www.rfc-editor.org/rfc/rfc9207 — accessed 2026-12-07.
- RFC 9700 (BCP 240), January 2025, §2.1 and §4.4–4.5. https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-07.
