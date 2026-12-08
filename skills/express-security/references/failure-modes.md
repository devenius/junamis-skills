# Security failure modes

Load this when auditing an Express app or investigating a suspected bypass or leak.

| Failure | How to detect | Safe fix |
|---|---|---|
| Reflected origin + credentials | Response echoes `Origin` with `Access-Control-Allow-Credentials: true` | Exact allowlist; `Vary: Origin` |
| `trust proxy: true` | Client-supplied `X-Forwarded-For` changes `req.ip` | Hop count or trusted CIDRs |
| Unlimited body | Large JSON accepted | Explicit parser and multipart limits, edge limit |
| Auth without authz (IDOR) | User A reads user B's resource by ID | Scope lookup by principal; deny test |
| Tenant from body/header | Changing a field changes the tenant | Derive from principal |
| Unsigned cookie state | Editing cookie changes role | Sign/encrypt; server-side session |
| Weak cookie flags | Missing `HttpOnly`/`Secure`/`SameSite` | Set all deliberately |
| Default session name/secret | `connect.sid`, hardcoded secret | Rename; secret from platform |
| In-memory session/limit | Different replica behaves differently | Shared store |
| Token in query | Token in access logs | Authorization header only |
| Stack/SQL leak | Error body has internals | Redacted envelope; log detail |
| Second response | `ERR_HTTP_HEADERS_SENT` | `headersSent` guard |
| Spoofable rate key | Limits bypassed with a header | Trusted IP/principal + shared store |
| Missing CSRF | Cross-site write succeeds with cookie | Token or strict SameSite + origin check |
| Header assumptions | No helmet or an unusable CSP | Tailored headers |
| Auth in controller | Route-level bypass possible | Middleware/guard at the router |
| Happy-path tests only | No 401/403/413/origin tests | Add abuse tests |

## Audit sequence

1. Inventory middleware in order; note versions.
2. Map each protected route to its authentication and authorization checks.
3. For each resource route, confirm the query is scoped by the principal.
4. Inspect proxy trust, CORS, limits, cookie/session options and the error handler.
5. Send abuse requests and record the actual responses.
6. Report verified controls separately from unverified assumptions.

## Severity guidance

Treat as high severity: cross-tenant read/write, auth bypass, credential or token leakage, arbitrary origin with credentials, and secret/stack leakage to clients. Treat as medium: missing rate limits, weak cookie flags without a concrete exploit, permissive headers. Do not inflate or dismiss without evidence; describe the actual attack path.
