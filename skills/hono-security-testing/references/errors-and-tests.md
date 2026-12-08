# Errors and request tests

## When to load this reference

Load when defining the API error contract or writing `app.request` tests for security and failure behavior.

## Error contract

One envelope for the whole API:

```json
{ "error": "not found", "requestId": "..." }
```

Rules:

- Stable keys. If a field can be absent, say so in the contract.
- A correlation ID from the request, not from the client.
- No `stack`, `sql`, binding names, internal hostnames, user IDs you should not reveal, or platform HTML.
- Correct statuses: 400 malformed syntax, 401 unauthenticated, 403 forbidden, 404 absent, 405 method, 409 conflict, 413 too large, 415 unsupported media type, 422 semantically invalid, 429 rate limited, 500 unexpected, 503 unavailable.

## Hono error flow

```ts
import { HTTPException } from 'hono/http-exception'

app.get('/x', (c) => {
  throw new HTTPException(403, { message: 'forbidden' })
})

app.onError((err, c) => {
  const requestId = c.get('requestId')
  if (err instanceof HTTPException) {
    return c.json({ error: err.message, requestId }, err.status)
  }
  console.error({ requestId, err })
  return c.json({ error: 'internal error', requestId }, 500)
})

app.notFound((c) => c.json({ error: 'not found' }, 404))
```

- `HTTPException` accepts a message or a custom `res`; the status passed to the constructor wins for the generated response.
- `err.getResponse()` does not see headers already set on the context. Build a new `Response` if those headers matter.
- Middleware after `next()` sees `c.error` and can log or transform the response.
- In Hono 5, a thrown non-`Error` value is wrapped before reaching `onError`; the original is `err.cause`.
- An error thrown after a stream starts cannot change the status; handle it inside the stream.

## app.request

`app.request(pathOrRequest, options?, env?, executionCtx?)` dispatches through the app without a network socket. It accepts a path string or a `Request`, the usual `RequestInit` fields and an environment object for `c.env`.

```ts
const res = await app.request('/api/notes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ title: 'x' }),
}, { DB: fakeDb, JWT_SECRET: 'test-secret' })
```

Notes:

- Set `Content-Type` for JSON/form bodies; otherwise validators see `{}`.
- Cookie tests: capture `Set-Cookie` from one response and send it back in the next request's `Cookie` header. No browser jar is involved.
- Use the third argument for bindings instead of mutating globals.
- `executionCtx` can be passed when middleware uses `waitUntil`; provide a fake with `waitUntil` and `passThroughOnException` as needed.
- The response is a real `Response`; assert status, headers and parsed body.

## Denial suite

| Test | Setup | Assert |
|---|---|---|
| No credentials | No auth header | 401, envelope, no record |
| Malformed token | Garbage / wrong scheme | 401, not 500 |
| Wrong algorithm | `alg: none` or a different alg | 401 |
| Expired / not yet valid | Clock-shifted claims | 401 |
| Wrong issuer/audience/type | Valid signature, wrong claims | 401 |
| Cross-tenant | Valid token for tenant A, resource of B | 404/403, body has no B data |
| Insufficient role | Valid token, no permission | 403 |
| Preflight allowed | `OPTIONS` with allowed origin | Correct `Access-Control-Allow-*` |
| Preflight denied | `OPTIONS` with a foreign origin | No permissive header |
| CSRF | Cookie auth, unsafe method, no token | Rejected |
| Malformed JSON | Bad body | 400, not 500 |
| Oversized body | Over `maxSize` | 413 |
| Unknown route | Random path | 404 envelope |
| Handler throws | Stub throws | 500 envelope, no internals |
| Stream abort | Abort signal | Stream ends cleanly |

## Test data and isolation

- Generate a test key pair or use a fixed local secret, never a production one.
- Mock JWKS with a local key and a deterministic `kid`.
- Use in-memory or containerized bindings, not production D1/KV/R2.
- Reset state between tests; no shared mutable module state.
- Freeze or inject the clock for expiry tests.
- Assert the negative outcome as strongly as the positive one.

## Runtime harnesses

| Runtime | Harness |
|---|---|
| Cloudflare Workers | `@cloudflare/vitest-plugin` with Vitest |
| Deno | `Deno.test` + `@std/assert` |
| Bun | `bun:test` |
| Node | Vitest / node:test with `app.request` |

`app.request` covers routing, middleware and validation everywhere. Use the runtime harness only when you need bindings, limits or platform behavior.

## What not to claim

A passing unit suite does not prove the CORS behavior of a real browser, the platform's rate-limit behavior, or a deployed binding. State what ran and what remains unverified.
