# Sources and version notes

## When to load this reference

Load when a claim depends on a Hono major, a middleware option, a runtime behavior or a page's availability, or when recording what a security review covered.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Hono | 5.0.0 (`latest`) | ESM-only; middleware options may differ from 4.x. |
| Hono 4 line | 4.13.23 (2026-11-26) | Still widely installed; includes security fixes. |
| @hono/zod-validator | 0.9.1 | Peer ranges must match Hono and Zod. |
| @hono/valibot-validator | 0.6.2 | Alternative validator. |
| @hono/typebox-validator | 1.1.0 | Alternative validator. |
| Node.js | 26.14.0 | Authoring environment; Hono 5 needs 22.12+ on the Node adapter. |
| Deno / Bun | 2.9.8 / 1.4.5 | Latest at authoring; the project's versions matter. |

Identity providers, JWKS libraries and platform rate limiters are project-defined. Read the lockfile; do not assume a version.

## Sources consulted (opened 2026-12-08)

| Source | URL | Relevant content |
|---|---|---|
| Hono, *JWT Auth Middleware* | https://hono.dev/docs/middleware/builtin/jwt | `alg`, `cookie`, `headerName`, `realm`, `verification` (iss/aud/nbf/iat/exp/typ) |
| Hono, *Bearer Auth Middleware* | https://hono.dev/docs/middleware/builtin/bearer-auth | Token regex, `verifyToken`, prefix, error customization |
| Hono, *Basic Auth Middleware* | https://hono.dev/docs/middleware/builtin/basic-auth | `verifyUser`, `onAuthSuccess`, multiple users |
| Hono, *CORS Middleware* | https://hono.dev/docs/middleware/builtin/cors | Option names and defaults, credentials, dynamic origin |
| Hono, *CSRF Protection* | https://hono.dev/docs/middleware/builtin/csrf | Origin and Sec-Fetch-Site, unsafe methods, form content types |
| Hono, *Secure Headers Middleware* | https://hono.dev/docs/middleware/builtin/secure-headers | Header defaults, `overwrite`, CSP options |
| Hono, *Body Limit Middleware* | https://hono.dev/docs/middleware/builtin/body-limit | `maxSize`, `onError`, streaming check |
| Hono, *HTTPException* | https://hono.dev/docs/api/exception | Throw/handle, `getResponse`, cause |
| Hono, *Testing* | https://hono.dev/docs/guides/testing | `app.request`, env injection |
| Hono, *Middleware guide* | https://hono.dev/docs/guides/middleware | Order, `next()`, error propagation |
| Hono, *Context* | https://hono.dev/docs/api/context | `c.env`, `c.set`/`c.get`, `ContextVariableMap` |
| Hono, *Migration Guide* | https://raw.githubusercontent.com/honojs/hono/main/docs/MIGRATION.md | v5 error and adapter changes |
| npm registry | https://registry.npmjs.org/-/package/hono/dist-tags | `latest` 5.0.0 |

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| `jwt` `verification.typ` | Present in the installed Hono version |
| `secureHeaders` `overwrite` | Added in a later 4.x release |
| `bearerAuth` error option names | Renamed in v5 (old `*Message` options deprecated) |
| `csrf` coverage | Version-specific; check the installed docs |
| Adapter `getConnInfo` | Runtime-specific package |
| Cookie helpers | `hono/cookie` API may change across majors |
| Non-`Error` throws | Wrapped in v5 |

## What does not count as evidence

- A unit test that never asserts the denial.
- A CORS test in curl as proof of browser behavior.
- A token that decodes as proof of authentication.
- A local binding as proof of a deployed permission.
- A rate-limit claim without a test against the real limiter.
- Example snippets in this skill: illustrative, not executed as project tests.

## Recording a review

```text
Skill: hono-security-testing
Hono: <version>
Runtime: <runtime>
Auth: <mechanism and token source>
Principal: <type, setter>
Authorization: <checks and query filter>
CORS: <origins, credentials, order>
CSRF/headers/limits: <configuration>
Error envelope: <shape and statuses>
Tests: <denial cases run>
Not verified: <browser, deployment, platform limits>
```
