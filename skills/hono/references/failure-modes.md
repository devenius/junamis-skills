# Failure modes and recovery

## When to load this reference

Load when a Hono app misbehaves, especially when the same code behaves differently across runtimes or between local and deployed environments.

## Runtime and portability

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| `fs`, `path`, `Buffer`, `process` undefined or shimmed | Edge runtime without Node compatibility | Runtime adapter and compatibility flags | Replace with Web APIs, isolate in an adapter, or enable a documented compatibility flag and test it |
| `c.env.KV` undefined | Cloudflare binding assumed on Node/Deno/Bun | `c.env` type vs runtime config | Define the runtime's real bindings; validate required values |
| Works in `wrangler dev`, fails deployed | Binding, secret, compatibility date or limit differs | Local vs production config | Align config; never treat local emulation as deployed evidence |
| CPU or wall-time exceeded | CPU-heavy work on a request path | Platform limits | Move work to a queue or scheduled handler; bound the request path |
| `waitUntil` work lost | Work not guaranteed after response | Platform semantics | Use a durable queue for anything that must run |
| `nodejs_compat` works locally, bundle fails | Node-only dependency or export condition | Bundle output and package `exports` | Replace the dependency or choose an edge-safe alternative |
| Stream breaks behind a proxy | Buffering, missing flush or abort handling | Proxy and stream code | Disable buffering, handle `AbortSignal`, set headers |
| Second runtime fails though the first works | Hidden coupling | Import graph, bindings, globals | Document the coupling or abstract it; test both |

## Context and typing

| Symptom | Likely cause | Recovery |
|---|---|---|
| `c.get('user')` is `undefined` | Middleware did not run on this route, or ran later | Trace registration order and path scope; set before consumers |
| `c.get('x')` looks typed but is undefined | `ContextVariableMap` global augmentation | Prefer `Variables` on the app, or verify the setter is app-wide |
| `c.env` is `any` | Untyped constructor generic | Add `Bindings`; generate platform types where available |
| Variable set in a sub-app missing in a sibling | Each app has its own context type/scope | Set shared values in the middleware that wraps both, or pass explicitly |
| Shared mutable module state leaks between requests | Isolate reuse | Move state into `c.set` or explicit arguments |

## Middleware order

Hono executes in registration order. A common safe order:

1. request ID and logger;
2. CORS and secure headers;
3. body limit;
4. authentication;
5. authorization and tenant resolution;
6. validation;
7. handler;
8. error handling via `app.onError`/`app.notFound`.

Adjust for public routes and preflight, but keep the rule: things that must run on every request, including rejected ones, go first. Register middleware above the routes it guards.

## Validation and contracts

| Symptom | Likely cause | Recovery |
|---|---|---|
| Validator sees `{}` | Missing or wrong `Content-Type` | Send `application/json` (or matching type) and test with `app.request` |
| Header validator always fails | Header name not lowercase | Use lowercase keys |
| Handler re-parses raw input | `c.req.valid` not used | Read validated data only |
| Empty string becomes `0`/`false` | Coercion without bounds | Choose coercion deliberately; add min/max and defaults |
| Unbounded array or page size | Missing schema bounds | Add maximum items and numeric bounds |
| `hc` type says a field exists but runtime differs | Stale `AppType`, wrong response helper, or version mismatch between client and server | Re-export types, use explicit status returns, align Hono versions, add a contract test |
| Client bundle contains server code | Importing runtime modules for types | Use `import type` and a shared types module |

## Error handling

- `HTTPException` carries a status and either a message or a custom `res`; `err.getResponse()` is not aware of headers already set on the context.
- `app.onError` must return one stable envelope for the API. Do not return `err.stack`, SQL, platform HTML or internal IDs.
- In Hono 5, non-`Error` throws reach `onError` wrapped in an `Error` with the original value in `cause`.
- Throwing after a stream has started cannot replace the response; handle the error inside the stream.
- `c.notFound()` is typed as a generic 404 and does not help `hc` inference; return `c.json({...}, 404)` when the client needs the shape.

## Reporting blocked work

Report the Hono major, runtime, adapter and binding set you established, the exact failure, what you could not observe (production limits, other adapters, real bindings), and the smallest safe next step. Never present an unrun test, an untested adapter or a limit you did not verify as evidence.
