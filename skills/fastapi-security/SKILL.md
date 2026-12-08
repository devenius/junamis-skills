---
name: fastapi-security
description: "Use when securing a FastAPI request path: choosing OAuth 2.0/OIDC flows, verifying bearer tokens and JWKS, enforcing scopes and object-level authorization through dependencies, hardening CORS, CSRF and cookies, trusting hosts and proxy headers, adding security headers and rate limits, and keeping secrets out of code and responses. Integrates identity and policy skills; it does not define the business authorization model."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastapi
  category: backend
  kind: capability
---

# FastAPI security

## Purpose and activation

Own the trust boundary of a FastAPI service: who issued the credential, what the token proves, which route may act on which resource, what a browser is allowed to send, and what an attacker learns from an error. FastAPI supplies security schemes and dependency injection; it does not supply a policy model, a session system, CSRF tokens or rate limiting. Those must be designed, not assumed.

The outcome is a protected route whose signature, issuer, audience, expiry and scope checks are explicit in one verifier, whose authorization runs at the route and resource boundary, whose browser-facing configuration fails closed, and whose negative tests prove the deny path.

Activate when:

- a route accepts any token signed with the service key regardless of audience or issuer;
- OAuth 2.0/OIDC login, PKCE, client credentials or token exchange is being added;
- scopes, roles or object ownership must be enforced with dependencies;
- a cookie-based session, CORS policy, CSRF defense or trusted-host rule is being reviewed;
- rate limits, login lockout or brute-force protection are missing;
- security headers, error bodies, logs or OpenAPI security schemes need hardening;
- an access-control review must distinguish authentication, authorization and contract defects.

Version anchors, verified on 2026-12-08: FastAPI 0.165.2 ships `OAuth2PasswordBearer`, `OAuth2AuthorizationCodeBearer`, `OpenIdConnect`, `HTTPBearer`, `HTTPBasic`, `APIKeyHeader`, `APIKeyQuery`, `APIKeyCookie` and `SecurityScopes`. In 0.165.2, `HTTPBearer(auto_error=True)` raises `401` with a `WWW-Authenticate: Bearer` header; releases before 0.122.0 raised `403`, so verify the installed version before documenting the error contract. `strict_content_type` defaults to `True` since 0.132.0, and `max_body_size` exists since 0.164.0.

## When not to use

- **Designing the authorization model** (roles, attributes, relationships, tenant policy): use `authentication-authorization`; this skill enforces the decision.
- **OAuth/OIDC protocol design, client registration, PKCE details or provider configuration**: use `authentication-oauth-oidc` and `authentication-service-auth`.
- **Password hashing, reset tokens, MFA or passkeys**: use `authentication-credentials`.
- **Session cookie semantics, idle timeout, logout or revocation policy**: use `authentication-sessions`; this skill places the FastAPI integration.
- **Secret inventory, storage, rotation and leak response**: use `security-secrets`; this skill consumes a secret source and never invents one.
- **API contract shape, status semantics or OpenAPI metadata only**: use `fastapi-api` and `api-design-rest`.
- **Async execution, threadpool, streaming or background tasks**: use `fastapi-concurrency`.
- **Server topology, workers, containers, TLS termination or deployment hardening**: use `fastapi-testing-deployment`, `devops-deployment` and `reverse-proxy` (planned).
- **A live credential leak or account takeover**: start containment with `reliability-incident-response`; rotate first, then investigate.

## Project discovery

Map the security surface before changing a guard. Record evidence; do not infer a trust model from the framework.

| Area | Evidence to collect |
|---|---|
| Versions | Python, FastAPI, Pydantic, Starlette and the auth/JWT/password libraries actually installed |
| Entry points | Every route, router, mount, WebSocket, docs endpoint, admin surface, health check and internal endpoint |
| Credentials | Bearer token, cookie, API key, mTLS or signed request; where each is issued, stored and transmitted |
| Issuer and claims | Identity provider, discovery/JWKS URL, signing algorithm, `kid`, `iss`, `aud`, `exp`, `nbf`, `sub`, scopes and custom claims |
| Clients | Browser SPA, server-rendered app, mobile, service-to-service, partner; public versus confidential; redirect URIs |
| Authorization | Role/scope catalog, object ownership, tenant source, admin and support paths, deny default and concealment convention |
| Browser and edge | CORS origins, cookie flags, CSRF defense, TLS termination, proxy hops, forwarded headers, trusted hosts |
| Abuse controls | Per-IP and per-identity rate limits, login lockout, body and form limits, bot or WAF controls |
| Secrets | Signing keys, client secrets, pepper values, secret store, rotation overlap and last verification |
| Telemetry | Authorization header handling, token redaction, denied-access logs, correlation IDs, alerting on spikes |
| Tests | Existing 401/403/404 matrix, expired/tampered token tests, cross-tenant tests, CORS and CSRF tests |

Read-only discovery commands (run in the project environment; report "not run" if unavailable):

```bash
python - <<'PY'
from importlib.metadata import version
for name in ("fastapi", "pydantic", "starlette", "pyjwt", "pwdlib"):
    try:
        print(name, version(name))
    except Exception:
        print(name, "not installed")
PY
rg -n "OAuth2|OpenIdConnect|HTTPBearer|APIKey|Security\(|SecurityScopes|Depends\(|CORSMiddleware|TrustedHost|Set-Cookie|Authorization" app/
```

If the issuer, the audience, the client type or the authorization model cannot be established, stop and report the gap. A verifier without a trust model is guessing.

## Workflow

1. **Draw the auth surface.** List every entry point and the credential it accepts. Include docs, mounts, WebSockets and endpoints that "are internal".
2. **Write the trust model.** Name the issuer, the intended audience, the clients, the claims that matter, and what happens on key rotation, revocation and provider outage. Deny is the default.
3. **Select the flow.** Use the table below. Prefer authorization code with PKCE for user-facing clients and client credentials for service-to-service. Do not add implicit or password grants.
4. **Implement verification once.** Put signature and claim validation in one dependency or verifier. Allow-list algorithms, resolve keys by `kid`, check `iss`/`aud`/`exp`/`nbf`, apply small clock skew, and cache JWKS with a bounded refresh.
5. **Authorize at the boundary.** Use dependencies for coarse scope/role checks and a resource-level check after loading the object. Return `401` for missing or invalid credentials, `403` for authenticated-but-forbidden, and `404` where existence must be concealed.
6. **Harden the browser path.** Configure explicit CORS origins, cookie flags, CSRF protection and trusted hosts. Terminate TLS at a trusted proxy and accept forwarded headers only from known addresses.
7. **Bound abuse.** Add per-identity and per-IP rate limits with a shared store, login lockout with backoff, and request body/form limits. Return `429` with `Retry-After`.
8. **Fix the error and log boundary.** Return a stable error shape with no token, secret, SQL or traceback. Redact `Authorization`, cookies and token-bearing query strings at the emitter.
9. **Test the deny path.** Exercise expired, tampered, wrong-issuer, wrong-audience, low-scope, wrong-tenant, revoked and anonymous requests, plus CORS, CSRF and host-header cases.
10. **Report.** State the flow, claims checked, secret source, negative tests, residual revocation or rotation gaps, and every production action left to the owner.

### Flow selection

| Flow | Use for | Requirements | Avoid |
|---|---|---|---|
| Authorization code + PKCE | Browser and mobile user login | Exact redirect URI, `state`, PKCE verifier, server-side code exchange | Implicit flow, tokens in the URL fragment |
| Client credentials | Service-to-service | Scoped client identity, secret or private-key assertion, short TTL | Sharing a user token between services |
| Refresh token rotation | Long-lived user sessions | Rotation, reuse detection, revocation, secure storage | Non-rotating refresh tokens in a browser |

### Token verification checklist

| Check | Required behavior | Failure |
|---|---|---|
| Signature | Verify with the issuer key; allow-list `RS256`/`ES256` or the configured algorithm | `401`, never a fallback to `none` or HS256 with a public key |
| Algorithm source | Fixed configuration, not the token header | Algorithm confusion |
| Key selection | `kid` lookup against a bounded JWKS cache; refresh on unknown `kid` | Do not fetch per request without limits |
| Issuer | Exact configured `iss` | Cross-issuer token accepted |
| Audience | Exact configured `aud` for this service | Token minted for another service accepted |
| Time | `exp` required; validate `nbf`/`iat`; small leeway | Expired or not-yet-valid token accepted |
| Subject | Non-empty `sub`; map to a local principal | Identity spoofing through a missing subject |
| Scope/role | Compare against the route's declared requirement | Privilege escalation |
| Revocation | Short TTL, token version or denylist; state the bound | Removed user keeps access indefinitely |

### Authorization guard placement

| Layer | Check | Must not do |
|---|---|---|
| App or router dependency | Authentication, tenant resolution, coarse scope | Assume it covers mounted sub-apps or docs |
| Route dependency | Operation-specific scope or role | Duplicate policy in the handler body |
| Resource service | Ownership, membership, relationship, tenant filter | Trust a tenant or owner from the request body |
| Data query | Tenant/owner predicate and row policy | Fetch first and filter in Python after the fact |
| Response model | Field-level allow-list per role | Rely on the client to ignore hidden fields |

`Security(dep, scopes=[...])` declares scopes in OpenAPI; the dependency must still enforce them through `SecurityScopes`. A documented scope is not an enforced scope.

### Browser and transport controls

| Control | Decision | FastAPI/Starlette mechanism |
|---|---|---|
| CORS | Explicit origins; never `["*"]` with credentials | `CORSMiddleware(allow_origins=[...], allow_credentials=True)` |
| CSRF | Required for cookie-authenticated state changes | Synchronizer or double-submit token; `SameSite` is defense in depth |
| Cookies | `HttpOnly`, `Secure`, `SameSite`, narrow `Path`/`Domain`, short lifetime | Set on the response; session policy belongs to `authentication-sessions` |
| Host trust | Reject unknown `Host` values | `TrustedHostMiddleware(allowed_hosts=[...])`; `www_redirect` defaults to `True` |
| Proxy headers | Trust `X-Forwarded-*` only from known proxies | Uvicorn proxy headers are enabled by default but restricted to `forwarded-allow-ips` |
| Security headers | HSTS only on verified HTTPS; `nosniff`, referrer policy, CSP for HTML/docs | Middleware or the edge; APIs mostly need cache and content-type controls |

## Correctness, security, performance and operations

**Correctness.** One verifier, one decision contract, one error convention. A route that checks a role inline while its sibling forgets is the normal failure; centralize the guard and test a route matrix. Resolve the object before authorizing it, and take tenant and owner from trusted claims or server-side membership, never from a body or query parameter. Distinguish `401`, `403` and concealed `404` consistently.

**Security.** Deny by default and fail closed when claims, keys or policy data are missing. Never accept a token because it parses. Keep signing keys, client secrets and pepper values in a managed secret store with rotation overlap; a default key in code is a compromise. Hash passwords with Argon2id or bcrypt tuned to the deployed hardware, verify with a constant-time routine, and compare against a dummy hash for unknown users to reduce enumeration.

**Performance and operations.** JWKS fetches, introspection and per-request policy calls are network and CPU costs. Cache keys and introspection results with a bounded TTL keyed by token hash, never cache an allow decision without a revocation bound, and keep the cache key including issuer, audience and policy version. Rate-limit counters must live in shared storage; in-process counters multiply by worker and do not aggregate. Log the decision, reason code, policy version and safe identifiers; never log the token, cookie or full `Authorization` header. Alert on denied-access spikes and cross-tenant attempts. Rotate signing keys with a `kid` set and an overlap window, then verify the old key is denied. Keep docs and OpenAPI exposure a deliberate decision, and remember they are not an access control.

**Version-dependent advice.** `HTTPBearer` error status changed across FastAPI releases; confirm the installed behavior. Pydantic 2 changed validator signatures and strictness, and the auth library's JWKS API differs between majors. Starlette middleware arguments and Uvicorn proxy defaults also change; verify before quoting a default or a header value.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Algorithm confusion | A token signed with `none` or HS256 is accepted | Fixed algorithm allow-list; reject unknown algorithms and key types; tampered-token test |
| Audience/issuer omitted | A token minted for another service works | Require exact `iss` and `aud`; add cross-service negative tests |
| Authorization in handlers | One route checks a role, a sibling does not | Central dependency plus a route-by-route matrix test |
| Verbose errors | 401/422 bodies echo tokens, SQL or tracebacks | Stable error shape, redacted `input`, server-side correlation ID |
| Wildcard CORS with credentials | Any origin can send credentialed requests | Explicit origins and headers; re-test preflight from a hostile origin |
| Cookie without CSRF | A cross-site form changes state | CSRF token or same-site design; test with a cross-origin request |
| Shared or default key | One key across environments, or a fallback in code | Per-environment secret, rotation overlap, revoke the exposed value |
| Per-process rate limit | Limits reset per worker or deploy | Shared counter store; test across two workers |
| Trusting any proxy | Client-supplied `X-Forwarded-For` sets the rate-limit identity | Trust only known proxy addresses; strip inbound headers at the edge |
| Token in logs | Access logs or error trackers contain the bearer value | Redact at the emitter, purge affected stores, rotate if exposed |

The diagnostic catalogue with safe test recipes is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own checks and distinguish **passed**, **failed** and **not run**:

```bash
ruff check .
mypy app
pytest -q tests/test_auth.py tests/test_authorization.py
```

Add task-specific evidence:

- a token matrix: valid, expired, `nbf` in the future, tampered signature, wrong `iss`, wrong `aud`, unknown `kid`, low scope, revoked;
- a route matrix: anonymous `401`, authenticated-but-forbidden `403` or concealed `404`, owner allowed, other tenant denied;
- a CORS preflight from an allowed and a disallowed origin, with credentials;
- a CSRF test for the cookie-authenticated state change, if cookies are used;
- a host-header test proving an unlisted `Host` is rejected;
- a rate-limit test across two workers proving the shared counter and `Retry-After`;
- a redaction canary proving the token and cookie never reach logs, traces or error responses;
- an effective-configuration check showing the secret source and no fallback value.

Complete when the flow and clients are named, signature and every relevant claim are checked once, scopes and object authorization are enforced by dependencies and resource checks, browser controls fail closed, abuse controls use shared storage, errors and logs expose nothing sensitive, negative tests cover the deny path, and any revocation or rotation gap is stated with an owner.

## Related first-party skills

- `fastapi` — family entry point; `fastapi-api` for contract metadata, `fastapi-concurrency` for execution and `fastapi-testing-deployment` for the harness.
- `authentication` — identity model; `authentication-oauth-oidc` for flows and provider integration; `authentication-service-auth` for machine identity.
- `authentication-credentials` and `authentication-sessions` — password hashing, reset, MFA, cookie, timeout and logout semantics.
- `authentication-authorization` — RBAC/ABAC/ReBAC, tenant isolation, object-level policy and the decision contract this skill enforces.
- `security`, `security-secure-design`, `security-secrets`, `security-auditing` — threat model, isolation, credential lifecycle, independent review and retest.
- `api-design`, `api-design-rest` — error contract, `401`/`403`/`404` semantics; `backend-http-api` and `backend-validation` — header, cookie, CORS and validation mechanics.
- `database`, `database-security` — tenant keys, row policy and query scoping behind the authorization decision.
- `testing`, `testing-integration`, `observability`, `observability-logging` — negative-path harness, decision audit and redaction; `reliability-incident-response` owns containment during an active compromise.
- `python` (planned) — language and packaging behavior; record the gap rather than inventing it.

## External recommendations

None. This skill uses the official FastAPI, Starlette, Uvicorn, Pydantic and IETF/OWASP sources below; no external skill is installed, bundled or required. First-party fallback: this skill, its references, `authentication-authorization` and `security-secrets`.

## Sources

- FastAPI, *Security* tutorial (security schemes, `get_current_user`, OAuth2 password and bearer). https://fastapi.tiangolo.com/tutorial/security/ — accessed 2026-12-08.
- FastAPI, *OAuth2 scopes* (`Security`, `SecurityScopes`, `WWW-Authenticate`, scope enforcement). https://fastapi.tiangolo.com/advanced/security/oauth2-scopes/ — accessed 2026-12-08.
- FastAPI, *Security Tools reference* (`OAuth2PasswordBearer`, `OAuth2AuthorizationCodeBearer`, `OpenIdConnect`, `HTTPBearer`, `APIKey*`, `SecurityScopes`). https://fastapi.tiangolo.com/reference/security/ — accessed 2026-12-08.
- FastAPI, *CORS* (`CORSMiddleware`, wildcard and credentials restriction, preflight). https://fastapi.tiangolo.com/tutorial/cors/ — accessed 2026-12-08.
- FastAPI, *Handling Errors* (`HTTPException`, headers, custom handlers, `RequestValidationError`). https://fastapi.tiangolo.com/tutorial/handling-errors/ — accessed 2026-12-08.
- FastAPI 0.165.2, `security/http.py` (`HTTPBearer` 401 and `WWW-Authenticate` behavior). https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/security/http.py — accessed 2026-12-08.
- Starlette, *Middleware* (`TrustedHostMiddleware`, `HTTPSRedirectMiddleware`, CORS). https://starlette.dev/middleware/ — accessed 2026-12-08.
- Uvicorn, *Settings* (`--proxy-headers`, `--forwarded-allow-ips` trust model). https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
- Pydantic, *Models* (2.x strictness, `extra`, `SecretStr`, `from_attributes`). https://docs.pydantic.dev/latest/concepts/models/ — accessed 2026-12-08.
- RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012; RFC 7636, *PKCE*, September 2015; RFC 9700, *OAuth 2.0 Security Best Current Practice*, January 2025; RFC 6750, *Bearer Token Usage*, October 2012. https://www.rfc-editor.org/rfc/rfc9700.html — accessed 2026-12-08.
- RFC 8725, *JSON Web Token Best Current Practices*, February 2020; RFC 7519, *JSON Web Token*, May 2015. https://www.rfc-editor.org/rfc/rfc8725.html — accessed 2026-12-08.
- OWASP, *API Security Top 10 — 2023* (API1 BOLA, API2 broken authentication, API5 BFLA, API8 misconfiguration). https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-08.
- OWASP, *Cross-Site Request Forgery Prevention*, *CORS*, *JSON Web Token for Java* and *Password Storage* Cheat Sheets. https://cheatsheetseries.owasp.org/ — accessed 2026-12-08.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Authentication](references/authentication.md) | Choosing an OAuth/OIDC flow, verifying JWTs or JWKS, handling cookies and sessions, or defining the 401 contract |
| [Authorization guards](references/authorization-guards.md) | Placing scope, role and object-level checks, deriving tenant, or choosing 401/403/404 behavior |
| [Browser and transport](references/browser-and-transport.md) | Configuring CORS, CSRF, cookies, trusted hosts, proxy headers, security headers, body limits or rate limits |
| [Failure modes](references/failure-modes.md) | An auth symptom needs a cause, a safe test and a recovery sequence without weakening production |
| [Sources](references/sources.md) | Confirming the exact FastAPI, Starlette, RFC or OWASP version and date behind a claim |
