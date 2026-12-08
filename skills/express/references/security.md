# Security baseline for an Express app

Load this when the family review needs the trust-boundary checklist. Detailed configuration lives in `express-security`.

## Middleware inventory to record

Read the actual registration order and note each of these, with its version and options:

| Control | What to record |
|---|---|
| Security headers | helmet version; CSP, HSTS, frame options, referrer policy |
| CORS | Allowed origins, credentials, methods, headers, `Vary` |
| Body parsers | `express.json`/`urlencoded` limit and type; raw-body routes |
| Uploads | Multipart parser, file/field/size limits, storage |
| Cookies | Parser, signed cookies, `HttpOnly`/`Secure`/`SameSite`/domain/path |
| Sessions | Store (memory or shared), secret source, rotation, name |
| Proxy trust | `app.set('trust proxy', ...)` value and the real hop chain |
| Rate limiting | Key function, shared store, per-route limits |
| Authentication | Strategy, where the principal is set |
| Authorization | Where ownership/tenant is checked |
| Error handler | Position, status mapping, redaction, `headersSent` |

## Quick red flags

- `cors({ origin: true, credentials: true })` or `*` with credentials.
- `app.set('trust proxy', true)` on an app reachable without the proxy.
- `express.json()` with no limit, or a very large limit, on public routes.
- Auth middleware that sets `req.user` but handlers that never scope queries by it.
- Tenant, role or user ID read from `req.body` or an unsigned header.
- `res.send(err.stack)` or SQL text in a response.
- Cookie without `HttpOnly`/`Secure`/`SameSite`, or the default session name.
- In-memory session or rate-limit store with more than one replica.
- Bearer token accepted from `req.query`.
- Tests that never assert a denial.

## What Express's guidance does and does not cover

The official security page covers TLS, helmet, `x-powered-by`, cookies, brute force and dependencies. It is a baseline. It does not model your authorization rules, tenant boundaries, proxy topology or error taxonomy; those are application decisions owned by `express-security` with `authentication-authorization`, `security-web-security` and `database-security`.
