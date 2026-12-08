# Edge controls: CORS, limits, proxy trust, cookies, CSRF, headers, rate limits

Load this when configuring the perimeter of an Express app.

## CORS

```js
const allow = new Set(['https://app.example.com']);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allow.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'content-type,authorization');
    return res.sendStatus(204);
  }
  next();
});
```

Rules: exact allowlist; never `*` with credentials; never reflect any origin with credentials; `Vary: Origin`; preflight must answer the methods/headers actually used. CORS is a browser control, not access control; the server must still authorize.

## Body and upload limits

- `express.json({ limit: '100kb' })` (the default is already 100kb), `express.urlencoded({ extended: false, limit })`.
- Use a smaller limit on most routes and a larger one only where justified.
- Multipart parsers need file count, field count, file size and total size limits.
- Enforce limits at the reverse proxy too; Express sees the request only after the proxy accepts it.
- Map `entity.too.large` to 413 with a safe body.
- Never buffer an unbounded stream; stream uploads to a bounded destination.

## Proxy trust

`app.set('trust proxy', value)`:

| Value | Meaning | Use when |
|---|---|---|
| `false` (default) | No forwarded headers trusted | App is directly exposed |
| `1` | Trust one hop | Exactly one known proxy |
| `'loopback'`, IP, CIDR, array | Trust matching addresses | Known proxy ranges |
| `true` | Trust all hops | Almost never on a reachable origin |

With `true`, a client can send `X-Forwarded-For: 1.2.3.4` and control `req.ip` and `req.protocol`, bypassing rate limits and secure-cookie decisions. Verify the real chain; prefer hop count or CIDRs.

## Cookies and sessions

- `HttpOnly: true`, `Secure: true` behind HTTPS, explicit `SameSite` (`lax` or `strict`; `none` requires `Secure`).
- Narrow `domain` and `path`; non-default cookie name.
- Sign or encrypt cookies; rotate session on login; expire and invalidate on logout.
- Use a shared session store in any multi-replica deployment.
- Keep secrets out of source; load from the platform (`security-secrets`).

## CSRF

Cookie-authenticated state-changing requests need protection: synchronizer tokens, double-submit with a signed cookie, or strict `SameSite` plus an origin check. Bearer tokens in a header are not automatically CSRF-safe if the app also accepts cookies. Protect all unsafe methods, not just forms.

## Security headers

Helmet gives a baseline. Tailor:

- CSP to the actual asset origins; avoid `unsafe-inline` where possible.
- HSTS only when HTTPS is guaranteed and with a deliberate max-age.
- `X-Frame-Options`/`frame-ancestors` to the desired embedding policy.
- Referrer policy and MIME sniffing protection.
- Disable `x-powered-by`.

## Rate limiting

- Key on a trustworthy identity (correct proxy config) or the authenticated principal.
- Use a shared store across replicas.
- Separate login/credential endpoints from general traffic.
- Return 429 with `Retry-After` and a safe body.
- Rate limiting does not replace authentication or authorization.

## Input trust

Validate `body`, `query`, `params` and headers. Never derive identity, tenant or role from client-controlled data. Use parameterized queries in the data layer.
