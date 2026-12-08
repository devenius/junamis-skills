# Authentication

## When to load this reference

Load when choosing an OAuth 2.0/OIDC flow, verifying access tokens, caching JWKS, handling browser sessions and cookies, hashing passwords, or deciding the `401` contract for a FastAPI service. Authorization policy after identity is in [authorization guards](authorization-guards.md); protocol design remains with `authentication-oauth-oidc`.

## Flow selection

| Flow | Client type | Key controls | Do not use when |
|---|---|---|---|
| Authorization code + PKCE | Browser SPA, mobile, server-rendered app | Exact redirect URI, `state`, PKCE `S256`, server-side exchange | A confidential service can use client credentials instead |
| Client credentials | Service-to-service | Scoped client, secret or private-key assertion, short TTL | A human is the subject |
| Refresh token rotation | Long-lived user session | Rotation, reuse detection, revocation, secure storage | Tokens are stored where JavaScript or another app can read them |
| Device authorization | TV, CLI, limited input | User code, polling interval, expiry | A browser with a redirect URI is available |
| Token introspection | Opaque tokens | Introspection endpoint, bounded cache by token hash | The token is a locally verifiable JWT |

Avoid implicit flow and the resource-owner password grant. RFC 9700 treats them as unsafe for new work.

## FastAPI schemes

| Scheme | Use | Notes |
|---|---|---|
| `OAuth2PasswordBearer(tokenUrl=..., scopes={...})` | Bearer access tokens with a documented token endpoint | Reads `Authorization: Bearer`; `auto_error` raises 401 in 0.165.2 |
| `OAuth2AuthorizationCodeBearer(authorizationUrl=..., tokenUrl=..., scopes=...)` | Documenting the authorization-code flow | Documentation and token extraction; the flow is implemented by the provider/client |
| `OpenIdConnect(openIdConnectUrl=...)` | OIDC discovery | The URL must be reachable by docs consumers; it does not verify tokens |
| `HTTPBearer(auto_error=False)` | Custom error contract or optional auth | Returns `None` when absent; you raise the error |
| `APIKeyHeader` / `APIKeyQuery` / `APIKeyCookie` | Service keys or legacy clients | Header is preferred; query keys leak into logs and referrers |
| `HTTPBasic` | Internal tools or legacy | Send only over TLS; not for browser sessions |

The documented scheme must match runtime behavior. Declaring OAuth scopes in OpenAPI without checking them is worse than declaring none: it teaches clients a false contract.

## Token verification

```python
import jwt
from jwt import PyJWKClient

jwks = PyJWKClient(settings.jwks_url)

def verify_token(token: str) -> Principal:
    key = jwks.get_signing_key_from_jwt(token).key
    claims = jwt.decode(
        token,
        key,
        algorithms=["RS256"],
        audience=settings.audience,
        issuer=settings.issuer,
        leeway=30,
    )
    return Principal(sub=claims["sub"], scopes=(claims.get("scope") or "").split())
```

Checklist:

- **Algorithm allow-list.** Pass a fixed list; never derive it from the token header. Reject `none` and unexpected symmetric algorithms.
- **Key selection.** Use `kid` against the issuer's JWKS; refresh on an unknown `kid`, not on every request.
- **Issuer and audience.** Both are required and compared exactly to configuration. A token minted for another service must fail.
- **Time.** Require `exp`; validate `nbf`/`iat`; use a small leeway (for example 30 seconds) for clock skew.
- **Subject.** Require a non-empty `sub`; map it to a local principal rather than trusting other identity claims.
- **Scopes or roles.** Parse the claim format the issuer actually uses (`scope` string, `scp` array or a custom claim); do not guess.
- **Revocation.** Short TTL plus a token version, denylist or introspection; state the maximum window in which a revoked token still works.
- **Errors.** One `401` path with `WWW-Authenticate`; do not reveal whether the signature, issuer or audience failed.

PyJWT documents the algorithm-confusion warning; treat it as a requirement, not a suggestion.

## JWKS cache

- Cache the key set in memory with a TTL; refresh when a `kid` is unknown.
- Bound the refresh rate and the response size; a malicious or broken JWKS endpoint must not exhaust the worker.
- If the JWKS fetch fails, fail closed for tokens that need an uncached key; do not fall back to a bundled key.
- On rotation, publish the new key first, sign with it after consumers can fetch it, and keep the old key until the maximum token lifetime has passed.
- Record the key ID in logs (not the token) so a verification failure can be traced to a rotation event.

## Cookies and sessions

| Attribute | Value | Reason |
|---|---|---|
| `HttpOnly` | Set | Blocks JavaScript reads of the cookie |
| `Secure` | Set in production | Prevents transmission over plain HTTP |
| `SameSite` | `Lax` or `Strict` | Reduces cross-site sending; not a complete CSRF defense |
| `Path` | Narrowest practical | Limits exposure across routes |
| `Domain` | Omit unless required | Widens exposure to subdomains |
| `Max-Age` / `Expires` | Short, with rotation | Bounds a stolen cookie |

A browser-facing service should prefer a backend-for-frontend that keeps tokens server-side and gives the browser an opaque session cookie. If tokens must live in the browser, avoid `localStorage` for high-value tokens and document the XSS exposure. Cookie-authenticated state changes need a CSRF token; see [browser and transport](browser-and-transport.md).

## Passwords

- Use Argon2id or bcrypt through a maintained library; the FastAPI documentation currently demonstrates `pwdlib` with `PasswordHash.recommended()`.
- Tune the cost to the deployed hardware and measure login latency; do not copy a cost parameter from a blog.
- Verify with the library's constant-time routine. For unknown users, verify against a dummy hash so response time does not reveal account existence.
- Never log, return or store plaintext; never put a password hash in a response model.
- Password reset tokens are single-use, high-entropy, hashed at rest, short-lived and invalidated on use.

## Error contract

- Missing or invalid credentials: `401` with `WWW-Authenticate: Bearer` (or `Basic realm="..."`).
- Invalid token details: a stable `error="invalid_token"` where the client can act on it, never the parser exception.
- Insufficient scope: `403` with `error="insufficient_scope"` and the required scope, or `401` if the service follows that convention; choose one.
- Do not distinguish "user not found" from "wrong password" in the response.
- Do not return a token fragment, claim dump or key ID to the client.

## Checklist

- [ ] Flow matches the client type; no implicit or password grant.
- [ ] PKCE, `state` and exact redirect URIs are enforced for user login.
- [ ] Algorithm allow-list and key selection are fixed in configuration.
- [ ] `iss`, `aud`, `exp`, `nbf` and `sub` are validated.
- [ ] JWKS caching is bounded and rotation has an overlap.
- [ ] Cookie flags and CSRF defense match the storage model.
- [ ] Password hashing is maintained, tuned and constant-time.
- [ ] 401/403 bodies and headers are stable and non-revealing.
- [ ] Revocation bound is stated and tested.

## Sources

- FastAPI, *Security* tutorial and *OAuth2 scopes*. https://fastapi.tiangolo.com/tutorial/security/ and https://fastapi.tiangolo.com/advanced/security/oauth2-scopes/ — accessed 2026-12-08.
- FastAPI, *Security Tools reference*. https://fastapi.tiangolo.com/reference/security/ — accessed 2026-12-08.
- FastAPI 0.165.2, `security/http.py` — `HTTPBearer` 401 behavior. https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/security/http.py — accessed 2026-12-08.
- PyJWT, *API reference* — `jwt.decode(algorithms=..., audience=..., issuer=..., leeway=...)`, `PyJWKClient`. https://pyjwt.readthedocs.io/en/stable/api.html — accessed 2026-12-08.
- RFC 6749, *OAuth 2.0*, October 2012; RFC 7636, *PKCE*, September 2015; RFC 9700, *OAuth 2.0 Security BCP*, January 2025. https://www.rfc-editor.org/rfc/rfc9700.html — accessed 2026-12-08.
- RFC 6750, *Bearer Token Usage*, October 2012; RFC 8725, *JWT BCP*, February 2020. https://www.rfc-editor.org/rfc/rfc8725.html — accessed 2026-12-08.
- OWASP, *Password Storage* and *Session Management* Cheat Sheets. https://cheatsheetseries.owasp.org/ — accessed 2026-12-08.
