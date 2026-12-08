# Family failure modes and triage

Load this when a symptom is reported and the owning child is not yet clear.

## Symptom table

| Symptom | First check | Likely owner |
|---|---|---|
| Endpoint reachable without auth | Registration order of auth vs route | `express-routing` |
| `req.body` is `undefined` | Parser registered before the route and matching `Content-Type` | `express-routing` |
| Request hangs on a thrown error | Express major; async handler returns a promise? | `express-routing` |
| Error page shows a stack trace in production | `NODE_ENV`, custom error handler | `express-security` |
| 413 or memory spike on large payloads | Parser limits, multipart limits | `express-security` |
| Client IP is always the proxy | `trust proxy` value | `express-security` |
| Secure cookie not set | Proxy trust / protocol detection | `express-security` |
| Login lost on restart or another replica | Session store | `express-production` |
| Requests dropped during deploy | Signal handling and drain | `express-production` |
| Logs contain tokens or PII | Logger redaction | `express-production` |
| Readiness flaps during DB slowness | Liveness doing dependency checks | `express-production` |
| Route matches in v4 but not v5 | Path-to-regexp syntax change | `express-routing` |

## Triage order

1. Establish the Express major and Node major.
2. Write down the middleware order for the affected route.
3. Decide whether the defect is lifecycle, trust boundary or operation.
4. Select one primary child; add a cross-domain skill only if the underlying decision is outside Express.
5. Require a failing HTTP test before the fix and a passing one after.

## Reporting blocked work

If the repository cannot be inspected, the version cannot be determined, or the proxy/auth topology is unknown, state the blocker and what would resolve it. Do not guess a version-dependent behavior or assert that a control is secure without testing it.
