# Edge controls: CORS, CSRF, headers, limits and trust

## When to load this reference

Load when configuring browser-facing security middleware, when preflight fails, or when deciding which headers and limits to trust at the edge.

## CORS

```ts
import { cors } from 'hono/cors'

app.use('/api/*', cors({
  origin: ['https://app.example.com', 'https://admin.example.com'],
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposeHeaders: ['X-Request-Id'],
  credentials: true,
  maxAge: 600,
}))
```

Verified option behavior:

| Option | Default | Note |
|---|---|---|
| `origin` | `*` | String, array or function; a function receives the origin and context |
| `allowMethods` | `GET, HEAD, PUT, POST, DELETE, PATCH, QUERY` | Array or function |
| `allowHeaders` | `[]` | Must list headers the browser sends |
| `exposeHeaders` | `[]` | Headers the browser may read |
| `credentials` | unset | Cannot be combined with a wildcard origin |
| `maxAge` | unset | Preflight cache seconds |

Rules:

- Register CORS before auth; otherwise the preflight `OPTIONS` request is authenticated and rejected.
- Never reflect an arbitrary origin when credentials are enabled. Validate against an allowlist.
- Add `Vary: Origin` when the response depends on the origin, so shared caches do not serve the wrong header.
- CORS is a browser policy, not authentication. A non-browser client ignores it.
- Dynamic configuration from `c.env` is common; wrap `cors(options)` in a middleware that reads the binding.

## CSRF

`csrf()` protects unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`, ...) that carry form-sendable content types (`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`) by validating `Origin` and `Sec-Fetch-Site`.

- It does not cover JSON APIs that authenticate with a bearer header, because a cross-site attacker cannot set that header.
- It depends on `Origin`/`Sec-Fetch-Site` being present and unmodified. Old browsers and proxies that strip them need a token scheme instead.
- Cookie-authenticated state changes should also use a double-submit or synchronizer token, and `SameSite`.
- `origin` and `secFetchSite` accept strings, arrays or functions; the default origin is the request's own origin and the default `Sec-Fetch-Site` is `same-origin`.
- A webhook endpoint may need a path-scoped exception; validate the webhook signature instead.

## Secure headers

```ts
import { secureHeaders } from 'hono/secure-headers'
app.use(secureHeaders())
```

Defaults documented at the checked version include: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, `Strict-Transport-Security: max-age=15552000; includeSubDomains`, `X-XSS-Protection: 0`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Origin-Agent-Cluster: ?1`, `X-DNS-Prefetch-Control: off`, `X-Download-Options: noopen`, `X-Permitted-Cross-Domain-Policies: none`, and removal of `X-Powered-By`.

- Add a Content-Security-Policy tailored to the app. Do not ship a permissive policy as a placeholder.
- HSTS only makes sense over HTTPS; mind preload.
- `overwrite` (default `true`) decides whether headers set by a handler are replaced. The option was added in a later 4.x release; verify the installed version.
- Middleware order matters when two middleware touch the same header.

## Body limits

```ts
app.post('/upload', bodyLimit({
  maxSize: 10 * 1024 * 1024,
  onError: (c) => c.json({ error: 'too large' }, 413),
}), handler)
```

- `maxSize` is required. The middleware checks `Content-Length` when present and otherwise reads the stream.
- The server or platform may enforce a lower limit before Hono runs; `onError` will not fire in that case.
- Bound multipart field count and size, not only the total.
- Put the limit before parsing and before auth that reads the body.

## Rate limiting

Hono's built-in set changes across versions, and platform rate limiting is often stronger. Discover what is installed:

```bash
npm ls | rg -i "rate|limit"
rg -n "rateLimit|rate-limit|RateLimit" src/
```

Use a platform rule or a verified middleware. Key on the authenticated principal when possible; IP keys are weak behind proxies. Return 429 with `Retry-After`.

## Client IP and proxy trust

- `X-Forwarded-For` is client-controlled unless a trusted proxy overwrites it.
- Prefer the platform's connection information, for example `getConnInfo` from the runtime adapter (`@hono/cloudflare-workers` on Workers).
- If you trust a proxy, trust a specific hop and document it.
- IP restriction is a coarse control, never the only auth.

## Secrets at the edge

- Read secrets from `c.env` (server side).
- Never put a secret in a `VITE_`/`PUBLIC_`/`NEXT_PUBLIC_` variable or in a response.
- Redact `Authorization`, `Cookie`, tokens and personal fields in logs.
- Rotate and scope secrets per environment.

## Configuration checklist

- [ ] CORS allowlist, credentials consistency, preflight before auth, `Vary: Origin`.
- [ ] CSRF for cookie auth; token scheme where headers are stripped.
- [ ] CSP, HSTS and the other headers reviewed, not defaulted blindly.
- [ ] Body and multipart limits below the platform limit.
- [ ] Rate limit with a defensible key and a 429 path.
- [ ] Client IP from a trusted source.
- [ ] Secrets server-side, redacted in logs.
