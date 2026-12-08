# Server load and endpoints

Load when choosing between a server `load` and a `+server` handler, shaping a response, streaming data, or debugging what a handler actually received.

## Server `load`

`+page.server.js` and `+layout.server.js` export `load` that always runs on the server. It receives a `ServerLoadEvent`: the `RequestEvent` fields (`cookies`, `getClientAddress`, `locals`, `platform`, `request`, `setHeaders`, `url`, `params`, `route`) plus `parent`, `depends` and `untrack`.

- The return value must survive devalue serialization: JSON plus `Date`, `Map`, `Set`, `BigInt`, `RegExp`, repeated references and cycles. Custom classes need a transport hook.
- Return a DTO the page needs, not a raw ORM row. Strip password hashes, internal flags and other users' fields at this boundary.
- Nested promises are streamed to the browser. Attach a `catch` to every one; a rejected promise that fails before rendering can crash the server as an unhandled rejection. Headers and status cannot change once streaming starts.
- Use `error(status, message, extra)` for HTTP failures and `redirect(status, location)` for redirects. Both throw, so do not catch them in a broad `try`.
- `await parent()` gets parent layout data. Call it after independent work to avoid a waterfall.
- `depends('app:thing')` lets `invalidate('app:thing')` rerun the load. `fetch` registers its URL automatically.
- `setHeaders` works only during SSR and may set a given header once. It cannot set `set-cookie`; use `cookies`.

### Universal versus server

| | `+page.js` / `+layout.js` | `+page.server.js` / `+layout.server.js` |
|---|---|---|
| Runs | Server during SSR, then browser on navigation | Server only |
| Can use private env, DB, filesystem | No | Yes |
| Output | Anything, including classes and components | Devalue-serializable |
| Cookies/locals | No | Yes |

If it touches a secret, a database or a session, it belongs in a server file.

## `+server` endpoints

A `+server.js` exports HTTP method handlers (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`, `HEAD`, `QUERY`) that take a `RequestEvent` and return a `Response`. `fallback` catches other methods.

- `+layout` files do not apply. Cross-cutting request logic belongs in `handle`.
- If a `+page.server.js` and a `+server.js` share a directory, `GET`/`POST`/`HEAD` go to the page when `Accept` prefers `text/html`, otherwise to the endpoint. `PUT`/`PATCH`/`DELETE`/`OPTIONS` always go to the endpoint. Fetch clients that must hit an action can send `x-sveltekit-action: true`.
- A `GET` handler gives `HEAD` its `content-length`; `HEAD` prefers `GET` over `fallback`.
- Thrown errors become a JSON error body or an HTML fallback page based on `Accept`. `+error.svelte` is not rendered for endpoint errors.
- `OPTIONS` gets CORS headers from Vite in development only. Add them explicitly for production if you need CORS.
- Return `Response.json(data, init)`, `new Response(body, init)` or a `ReadableStream` for streaming/SSE on platforms that do not buffer.
- Set `Content-Type`, `Cache-Control` and `Vary` deliberately. Validate `request.headers`, `url.searchParams` and the parsed body as untrusted input.

## Request checklist

For every server entry point:

1. **Identity** - who is this? Read the session in `locals`, not from a client-supplied id.
2. **Authorization** - may they read or write this resource? Return `401` before `403` as appropriate, and do it before the query.
3. **Parsing** - read the body once (`request.json()` or `request.formData()`); bound its size and shape.
4. **Validation** - check type, range, length and allowed values; reject unknown fields where it matters.
5. **Execution** - one transaction or idempotent operation; no partial writes on error.
6. **Response** - correct status, headers and a minimal body. Validation failures use `fail` in actions and `400`/`422` in endpoints.
7. **Failure** - expected errors are typed; unknown errors are logged with an id and returned generically.

## Response shapes

| Situation | Status | Body |
|---|---|---|
| Successful read | `200` | Minimal DTO |
| Created | `201` | Id or representation |
| Successful mutation, then redirect | `303` | Empty, `Location` |
| Validation problem | `400` or `422` | Field errors and safe submitted values |
| Not authenticated | `401` | Generic message |
| Authenticated but not allowed | `403` | Generic message |
| Missing resource | `404` | Generic message |
| Method not handled | `405` | `Allow` header where possible |
| Unknown failure | `500` | Generic message plus correlation id |

## Pitfalls

- Reading `request.formData()` and then `request.json()` on the same request fails; the body is consumed once.
- Returning a `Response` with immutable headers and then mutating them throws; clone it first.
- Using `url` or `params` to authorize a remote-function request is unsafe, because they describe the calling page, not the endpoint.
- A universal `load` that quietly imports a server module either fails the build or leaks code; check the browser build.
- Do not put per-request state in module scope. A server module is shared across concurrent requests.
