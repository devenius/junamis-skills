# Failure modes

## When to load this reference

Load when a FastAPI security symptom needs a cause, a safe test and a recovery that does not weaken production: tokens accepted across services, authorization drift, verbose errors, CORS or CSRF failures, weak secrets or per-process limits. It assumes the trust model is defined; policy design belongs to `authentication-authorization`.

## Diagnostic table

| Symptom | Likely cause | Safe test | Recovery |
|---|---|---|---|
| Any signed token is accepted | Only the signature is checked | Mint a token with the right key and wrong `aud`/`iss` | Add exact issuer/audience checks; test cross-service tokens |
| `alg=none` or HS256 token accepted | Algorithm taken from the header, or a symmetric fallback | Generate an unsigned token in a test environment | Fixed allow-list; reject unknown algorithms and key types |
| Rotation breaks every session | New key replaced the old one with no overlap | Verify both keys during a staged rotation | Publish a `kid` set, sign with the new key, retire the old after max TTL |
| One route checks a role, another does not | Authorization in handlers | Enumerate routes and dependencies | Central guard plus route-by-route matrix |
| Another tenant's object readable | Tenant from the body/query, or a missing predicate | Use a second test tenant's ID | Derive tenant from claims, scope every query, add a direct-ID test |
| 422 echoes a password | Default validation handler includes `input` | Submit a secret field and inspect the body | Redact `input`/`ctx`; log server-side with a correlation ID |
| 401 reveals parser detail | The exception message is returned | Send a malformed token | Stable `error="invalid_token"`; log the detail server-side |
| CORS blocks the app | Origin not listed, or wildcard with credentials | Preflight from the real origin | Explicit origin, methods and headers; browser test |
| Credentialed request rejected | `allow_origins=["*"]` with credentials | Inspect preflight response | List origins; keep credentials only where needed |
| CSRF succeeds on a cookie flow | No token defense; `SameSite` assumed sufficient | Cross-origin form post in a test app | Synchronizer or double-submit token; `SameSite` as defense in depth |
| Host-header poisoning | `TrustedHostMiddleware` absent or `["*"]` | Send an unlisted `Host` | Explicit allowed hosts; preserve `Host` at the proxy |
| Rate limit resets per worker | In-process counter | Hit the limit on two workers | Shared counter store; test across workers |
| Client IP spoofable | Any proxy address trusted, or headers not stripped | Send `X-Forwarded-For` from a non-proxy client | Trust only known proxies; strip inbound headers at the edge |
| Token in logs | Full `Authorization` header or query string logged | Search logs for a canary token | Redact at the emitter; purge stores; rotate if exposed |
| Docs expose internals | `/docs` and `/openapi.json` public | Fetch them anonymously | Disable or protect at the edge; remove internal examples |

## Algorithm confusion

The classic failure is a verifier that reads `alg` from the token and uses it to choose the key. Reject any algorithm not in the configured list, never accept `none`, and do not allow a symmetric algorithm when the issuer signs asymmetrically. The key type must match the algorithm. Test with a token whose header claims a different algorithm and a signature produced with the public key as an HMAC secret; it must fail.

## Claim checks

- `iss` and `aud` must be compared to configuration, not merely present.
- `exp` must be required; a missing expiry is not "valid forever" by accident.
- `nbf` and `iat` need a small, documented leeway.
- `sub` must map to a local principal; do not authorize from an email or display name.
- Scope claim shape differs by issuer; parse the documented format and reject unknown values.

## CORS and CSRF

CORS is enforced by the browser, not the server. A disallowed origin can still send a request; the browser hides the response. Do not treat CORS as authorization. CSRF is about automatically attached credentials; a bearer token in an `Authorization` header is not attached by a cross-site form, but it is exposed to XSS. Choose the defense that matches the storage model.

## Secret handling

- A default signing key in code is a public key. Remove it, rotate anything that used it, and require the value at startup.
- Load credentials from a managed store through workload identity; an environment variable is delivery, not storage.
- Keep signing keys, client secrets and pepper values per environment; never share production material with staging.
- Redact `Authorization`, cookies, token-bearing query strings and exception locals at the emitter.
- A leak response starts with revocation, then dependent rotation, then misuse review, then repository cleanup.

## Rotation

1. Publish the new key or credential alongside the old one.
2. Deploy consumers that accept both.
3. Switch issuance to the new value.
4. Observe successful verification with the new `kid`.
5. Retire the old value after the maximum token or session lifetime.
6. Verify the old value is denied and record the evidence.

Never rotate by replacing the only key during peak traffic; that is a self-inflicted outage and a support incident.

## Reporting

State the flow, the claims checked, the secret source, the negative tests actually run and the residual gaps: revocation window, rotation rehearsal, unsupported clients, untested proxy hops. Do not claim a scan, penetration test or production verification that was not performed.

## Sources

- FastAPI, *OAuth2 scopes* and *Security*. https://fastapi.tiangolo.com/advanced/security/oauth2-scopes/ — accessed 2026-12-08.
- FastAPI, *CORS* and *Handling Errors*. https://fastapi.tiangolo.com/tutorial/cors/ — accessed 2026-12-08.
- PyJWT, *API reference* — algorithm allow-list warning and `PyJWKClient`. https://pyjwt.readthedocs.io/en/stable/api.html — accessed 2026-12-08.
- RFC 8725, *JWT Best Current Practices*, February 2020; RFC 9700, *OAuth 2.0 Security BCP*, January 2025. https://www.rfc-editor.org/rfc/rfc8725.html — accessed 2026-12-08.
- OWASP, *JSON Web Token for Java Cheat Sheet*, *CSRF Prevention Cheat Sheet* and *Logging Cheat Sheet*. https://cheatsheetseries.owasp.org/ — accessed 2026-12-08.
- Uvicorn, *Settings* — proxy trust. https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
