# OAuth flows by client type

## When to load this reference

Load when choosing an OAuth 2.0 or OpenID Connect flow, building an authorization request, configuring PKCE or client authentication, migrating off implicit/password grants, or evaluating an advanced option. Load [validation](validation.md) for the response checks and [tokens-and-logout](tokens-and-logout.md) for what happens after the exchange.

## Choose the flow from the client

| Client | Can keep a secret | Redirect mechanism | Flow | Client authentication |
|---|---|---|---|---|
| Browser SPA | No | HTTPS page | Authorization code + PKCE `S256` | None (public) |
| Native mobile/desktop | No | Custom scheme, loopback or claimed HTTPS | Authorization code + PKCE `S256`, external user agent | None (public) |
| Server-rendered web with backend | Yes | Backend callback | Authorization code + PKCE, tokens server-side | `client_secret_basic`, `client_secret_post` or `private_key_jwt` |
| Confidential service calling an API | Yes | None | Client credentials | `private_key_jwt` or mTLS |
| CLI, TV, limited input | No | Code display/polling | Device authorization grant (RFC 8628) | None (public) |
| First-party mobile with a backend | Yes (backend) | Backend callback or app link | Authorization code + PKCE | Backend authenticates |

The framework's default, a tutorial or an old registration does not decide the flow. The client's ability to keep a secret and receive a redirect does. When a public client is registered as confidential, it either ships a secret it cannot protect or breaks.

## Authorization request

```
GET /authorize
  ?response_type=code
  &client_id=<registered id>
  &redirect_uri=<exact registered URI>
  &scope=openid%20profile%20email
  &state=<random, bound to browser session>
  &nonce=<random, OIDC>
  &code_challenge=<BASE64URL(SHA256(verifier))>
  &code_challenge_method=S256
```

| Parameter | Rule |
|---|---|
| `response_type` | `code` only for interactive login. Reject `token` and hybrid responses unless a documented requirement justifies them. |
| `client_id` | Environment-specific registration; never reuse production ids in test. |
| `redirect_uri` | Exact string from the registration; no query appended at runtime unless registered. |
| `scope` | Minimum needed. Request `openid` for OIDC; separate identity scopes from API scopes. |
| `state` | CSPRNG, at least 128 bits, bound to the browser session, single use, short TTL. |
| `nonce` | CSPRNG, bound to the request, validated in the ID token, single use. |
| `code_challenge` | `BASE64URL(SHA256(ASCII(verifier)))`; verifier 43–128 characters from an unreserved alphabet. |
| `code_challenge_method` | `S256`. `plain` only for a documented legacy exception, never for a public client. |

## PKCE

- Generate the verifier with a CSPRNG; 32 random bytes encoded base64url is a practical default.
- Store the verifier server-side, or in an encrypted `HttpOnly` cookie bound to the transaction. Never put it in the URL or client-readable storage.
- Send `code_verifier` only to the token endpoint, only with the matching code and client.
- The authorization server must reject a token request with a verifier when no challenge was sent, and reject a mismatched verifier.
- PKCE is required for public clients and recommended for confidential clients under RFC 9700. It mitigates code interception and injection; it is not a replacement for `state` in every topology.
- Never reuse a verifier or challenge across transactions.

## Code exchange

```
POST /token
  grant_type=authorization_code
  &code=<one-time code>
  &redirect_uri=<same exact URI as the request>
  &client_id=<client id>
  &code_verifier=<verifier>
```

- Perform the exchange from the backend whenever one exists, so the code and tokens never reach the browser script.
- The code is single use and short-lived. Do not retry a failed exchange with the same code; restart the flow.
- If the authorization server supports it, use `private_key_jwt` or mTLS for confidential clients instead of a shared secret.
- Verify the token endpoint response and the ID token before creating any session. A successful HTTP status is not authentication.

## Confidential client authentication

| Method | Use when | Notes |
|---|---|---|
| `private_key_jwt` | Provider supports it | Asymmetric; no shared secret to leak; rotate keys with a `kid`. |
| mTLS (`tls_client_auth`) | Provider and infrastructure support client certificates | Strong binding; certificate lifecycle is operational work. |
| `client_secret_basic` / `client_secret_post` | Simpler providers | Store the secret in a secret manager; rotate; never ship to a public client. |
| None | Public client | The client must still use PKCE. |

Prefer asymmetric methods where available. A shared secret in an environment variable is still a secret that can leak through logs, images and backups.

## Migrating legacy flows

| Legacy | Risk | Migration |
|---|---|---|
| Implicit (`response_type=token`) | Tokens in URL fragment, history, `Referer`; no code exchange or sender constraint | Add a code + PKCE client registration, run both during cutover, then remove the implicit client. Force re-login at cutover. |
| Resource-owner password grant | Client sees the password; no MFA or modern authenticator support | Move authentication to the provider's hosted page or an authorization code flow; migrate accounts with a reset or a verified link. |
| Wildcard redirect URI | Code/token exfiltration via lookalike host or open redirect | Register exact URIs per environment; test the old wildcard is rejected. |
| Optional `state` | Login CSRF and fixed callback | Enforce state; add a negative test; expire outstanding transactions. |
| Shared callback across IdPs | Mix-up and code injection | Bind issuer per transaction and verify `iss` (RFC 9207), or use distinct callback URIs. |

A staged migration keeps the old registration only as long as monitoring shows active use; record the removal date and owner.

## Advanced options

Mark these as version- and provider-dependent. Do not enable them by default.

| Option | Problem it addresses | Use when |
|---|---|---|
| Pushed Authorization Requests (RFC 9126) | Request parameters leak or are tampered with in the browser | The provider supports PAR and the request carries sensitive or integrity-critical parameters |
| JAR / JARM | Signed request/response integrity | High-assurance or regulated deployments with provider support |
| DPoP (RFC 9449) | Bearer token replay | APIs can validate proof-of-possession and the client can manage keys |
| mTLS-bound tokens (RFC 8705) | Token replay to another client | Infrastructure can terminate and validate client certificates |

Each option adds key management, library support and failure modes. Adopt one only when the threat model names the attack it removes and the provider confirms support.

## Native app redirects

- Use the system browser or an in-app browser tab, not an embedded web view, per RFC 8252.
- Prefer a claimed HTTPS link; a custom scheme is acceptable but another app can register it.
- Loopback redirects may use a variable port; the authorization server must allow the registered loopback host with any port.
- Do not use a client secret in the app. Use PKCE and bind the resulting tokens to the device's secure storage.
- Hand off token storage and biometric gating to `authentication-mobile-auth`.

## Review checklist

- [ ] The flow matches the client's ability to keep a secret and receive a redirect.
- [ ] Implicit and password grants are absent or carry a dated exception.
- [ ] `response_type=code`, `S256`, random `state` and OIDC `nonce` are present.
- [ ] The verifier is stored server-side or in an encrypted, bound cookie.
- [ ] The code is exchanged once, with the exact redirect URI and verifier.
- [ ] Confidential clients use an appropriate authentication method; public clients have no secret.
- [ ] Legacy registrations have a monitoring-backed removal plan.
- [ ] Advanced options are justified by the threat model and provider support.

## Sources

- RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012. https://www.rfc-editor.org/rfc/rfc6749 — accessed 2026-12-07.
- RFC 7636, *Proof Key for Code Exchange by OAuth Public Clients*, September 2015. https://www.rfc-editor.org/rfc/rfc7636 — accessed 2026-12-07.
- RFC 9700 (BCP 240), *Best Current Practice for OAuth 2.0 Security*, January 2025. https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-07.
- RFC 8252, *OAuth 2.0 for Native Apps*, October 2017. https://www.rfc-editor.org/rfc/rfc8252 — accessed 2026-12-07.
- RFC 9126, *Pushed Authorization Requests*, September 2021. https://www.rfc-editor.org/rfc/rfc9126 — accessed 2026-12-07.
- RFC 9449, *OAuth 2.0 Demonstrating Proof of Possession (DPoP)*, September 2023. https://www.rfc-editor.org/rfc/rfc9449 — accessed 2026-12-07.
