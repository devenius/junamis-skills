# Sources and version notes

## When to load this reference

Load when a FastAPI security recommendation depends on a FastAPI, Starlette, Uvicorn, PyJWT or RFC version, or when recording what was reviewed for a trust-boundary decision. Record the page, version selector and access date; do not cite an unopened page.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| FastAPI release notes | 0.165.2, 2026-12-05 | Current release and behavior changes | Opened 2026-12-08 |
| FastAPI 0.165.2 `security/http.py` | 0.165.2 | `HTTPBearer` 401 with `WWW-Authenticate` | Opened 2026-12-08 |
| FastAPI, Security tutorial | living page | Schemes, current-user dependencies, OAuth2 password flow | Opened 2026-12-08 |
| FastAPI, OAuth2 scopes | living page | `Security`, `SecurityScopes`, `WWW-Authenticate` | Opened 2026-12-08 |
| FastAPI, Security Tools reference | living page | Scheme classes and parameters | Opened 2026-12-08 |
| FastAPI, CORS | living page | Middleware parameters and wildcard restriction | Opened 2026-12-08 |
| FastAPI, Handling Errors | living page | `HTTPException`, headers, validation handler | Opened 2026-12-08 |
| FastAPI release notes | 0.132.0, 2026-02-23 | `strict_content_type` and CSRF rationale | Opened 2026-12-08 |
| FastAPI release notes | 0.164.0 / 0.165.0 | `max_body_size` in 0.164.0; `form_limits` in 0.165.0 | Opened 2026-12-08 |
| Starlette, Middleware | 1.x, living page | `TrustedHostMiddleware`, `www_redirect`, CORS | Opened 2026-12-08 |
| Uvicorn, Settings | master, living page | Proxy headers and `forwarded-allow-ips` | Opened 2026-12-08 |
| PyJWT, API reference | stable, living page | `decode` parameters, `PyJWKClient`, algorithm warning | Opened 2026-12-08 |
| RFC 6749 / 7636 / 9700 | 2012 / 2015 / 2025 | OAuth flows, PKCE, security BCP | Opened 2026-12-08 |
| RFC 6750 / 7519 / 8725 | 2012 / 2015 / 2020 | Bearer errors, JWT structure, JWT BCP | Opened 2026-12-08 |
| OWASP API Security Top 10 | 2023 edition | BOLA, authentication, BFLA, misconfiguration | Opened 2026-12-08 |
| OWASP Cheat Sheets | living pages | CSRF, CORS, JWT, password storage, logging | Opened 2026-12-08 |
| OWASP ASVS | 5.0.0, 2025-05-30 | Verification requirements | Opened 2026-12-08 |

## Version-dependent behavior

- **`HTTPBearer` status.** In FastAPI 0.165.2, missing or malformed bearer credentials raise 401 with `WWW-Authenticate`; releases before 0.122.0 raised 403. A client contract that documents 403 may be stale.
- **Security schemes.** The available classes and parameters come from `fastapi.security`; confirm the installed version before using a rarely used scheme or keyword.
- **Strict content type.** `strict_content_type=True` has been the default since 0.132.0 and is explicitly motivated by CSRF against JSON endpoints. It does not replace a CSRF token for cookie-authenticated forms.
- **Body limits.** `max_body_size` exists since 0.164.0; `form_limits` since 0.165.0; 413 and 400 behavior is described by the 0.165 documentation.
- **Starlette middleware.** `TrustedHostMiddleware` and `CORSMiddleware` are Starlette implementations exposed through FastAPI. Their arguments and defaults belong to the installed Starlette, not to FastAPI's release number.
- **Proxy trust.** Uvicorn proxy headers are enabled by default but only trusted from `forwarded-allow-ips` (default loopback). Deployment platforms may change the effective configuration; verify the running command and environment.
- **Pydantic.** FastAPI 0.165.2 requires Pydantic `>=2.9.0`; validators, strictness and `SecretStr` behavior follow Pydantic 2.
- **JWT library.** PyJWT's `decode` signature and `PyJWKClient` options are library-version-specific; another library (Authlib, python-jose) has a different API and maintenance status. Record the library and version.

## Claim-to-source map

| Claim | Source |
|---|---|
| `HTTPBearer` raises 401 with `WWW-Authenticate` in 0.165.2 | FastAPI 0.165.2 `security/http.py` |
| `Security`/`SecurityScopes` declare and expose scopes | FastAPI, OAuth2 scopes |
| `WWW-Authenticate` carries bearer error values | RFC 6750 |
| CORS wildcard cannot be combined with credentials | FastAPI, CORS |
| `strict_content_type` default since 0.132.0 blocks content-type-less JSON | FastAPI release notes and Strict Content-Type |
| `max_body_size` since 0.164.0, 413 on excess | FastAPI release notes and Request Body Limits |
| `TrustedHostMiddleware` rejects invalid hosts with 400 | Starlette, Middleware |
| `www_redirect` defaults to `True` | Starlette, Middleware |
| Proxy headers trust only `forwarded-allow-ips` | Uvicorn, Settings |
| Algorithm must not be chosen from the token header | PyJWT API docs; RFC 8725 §2.1 |
| Authorization code with PKCE is required for public clients | RFC 9700; RFC 7636 |
| Implicit and password grants are deprecated for new work | RFC 9700 |

## Recording new evidence

Capture the page title, the version or date shown, the section, the URL and the access date. Prefer FastAPI, Starlette, Uvicorn, PyJWT, the RFC Editor and OWASP. A search result, generated snippet or blog post is a lead, not primary evidence.

Never record a token, cookie, key or secret value in the evidence. Record only the test name, the claim checked and the observed status.

## Sources

- FastAPI, *Release Notes*. https://fastapi.tiangolo.com/release-notes/ — accessed 2026-12-08.
- FastAPI 0.165.2, `security/http.py`. https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/security/http.py — accessed 2026-12-08.
- FastAPI, *Security*. https://fastapi.tiangolo.com/tutorial/security/ — accessed 2026-12-08.
- FastAPI, *OAuth2 scopes*. https://fastapi.tiangolo.com/advanced/security/oauth2-scopes/ — accessed 2026-12-08.
- FastAPI, *Security Tools reference*. https://fastapi.tiangolo.com/reference/security/ — accessed 2026-12-08.
- FastAPI, *CORS*. https://fastapi.tiangolo.com/tutorial/cors/ — accessed 2026-12-08.
- FastAPI, *Handling Errors*. https://fastapi.tiangolo.com/tutorial/handling-errors/ — accessed 2026-12-08.
- FastAPI, *Strict Content-Type Checking*. https://fastapi.tiangolo.com/advanced/strict-content-type/ — accessed 2026-12-08.
- FastAPI, *Request Body Limits*. https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- Starlette, *Middleware*. https://starlette.dev/middleware/ — accessed 2026-12-08.
- Uvicorn, *Settings*. https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
- PyJWT, *API reference*. https://pyjwt.readthedocs.io/en/stable/api.html — accessed 2026-12-08.
- RFC 6749, *OAuth 2.0*, October 2012. https://www.rfc-editor.org/rfc/rfc6749.html — accessed 2026-12-08.
- RFC 7636, *PKCE*, September 2015. https://www.rfc-editor.org/rfc/rfc7636.html — accessed 2026-12-08.
- RFC 9700, *OAuth 2.0 Security Best Current Practice*, January 2025. https://www.rfc-editor.org/rfc/rfc9700.html — accessed 2026-12-08.
- RFC 6750, *Bearer Token Usage*, October 2012. https://www.rfc-editor.org/rfc/rfc6750.html — accessed 2026-12-08.
- RFC 7519, *JSON Web Token*, May 2015. https://www.rfc-editor.org/rfc/rfc7519.html — accessed 2026-12-08.
- RFC 8725, *JSON Web Token Best Current Practices*, February 2020. https://www.rfc-editor.org/rfc/rfc8725.html — accessed 2026-12-08.
- OWASP, *API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-08.
- OWASP, *Cheat Sheet Series* (CSRF, CORS, JWT, Password Storage, Logging). https://cheatsheetseries.owasp.org/ — accessed 2026-12-08.
- OWASP, *Application Security Verification Standard 5.0.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-08.
