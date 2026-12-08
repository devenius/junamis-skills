# Failure modes: routing, middleware and typing

## When to load this reference

Load when a route behaves differently from what the registration suggests, or when types and runtime disagree.

## Middleware order and control flow

| Symptom | Cause | Fix |
|---|---|---|
| Auth guard does not run | Registered after the route, or scoped to a different path | Move it above the route and match the exact path |
| Handler runs twice, response odd | Middleware called `next()` and also returned a response | Return one or the other |
| Context set but downstream sees nothing | `next()` not awaited, or setter runs after handler | Await `next()`; set before |
| Post-processing header missing | Code after `next()` not reached, or a later middleware replaced `c.res` | Check the onion order |
| Wildcard shadows a route | Wildcard registered first | Register specific routes first, fallback last |
| Mounted routes 404 | `app.route` called before the child routes existed | Register child routes, then mount |
| Trailing-slash 404 | Strict mode default | Match the exact path or set `strict: false` deliberately |
| Preflight rejected | Auth registered before CORS | Put CORS first; make OPTIONS public |

## Context and typing

| Symptom | Cause | Fix |
|---|---|---|
| `c.get('user')` undefined on one route | Middleware did not run for that route | Trace registration and scope |
| `c.get('x')` typed but undefined | `ContextVariableMap` global augmentation | Prefer `Variables`; verify setter coverage |
| `c.env.DB` undefined | Missing binding, wrong runtime, or untyped env | Validate required bindings; define `Bindings` |
| Sibling sub-app cannot see a value | Separate context scopes | Set in the shared parent or pass explicitly |
| `any` hides the bug | Untyped constructor | Add `Bindings`/`Variables` |

## Validation

| Symptom | Cause | Fix |
|---|---|---|
| Validator receives `{}` | Missing `Content-Type` | Send the matching header; set it in tests |
| Header always undefined | Mixed-case key | Use lowercase |
| `valid('json')` empty | Validator ran on another target | Align target and read |
| Empty string became `0`/`false` | Coercion | Explicit defaults, bounds |
| Huge array accepted | No max items | Bound it |
| Malformed JSON is a 500 | Uncaught parse error | Catch and return 400 in the route or `onError` |

## Response and error handling

| Symptom | Cause | Fix |
|---|---|---|
| HTML or stack trace to client | `onError` returns the raw error or platform handler | One envelope, safe status mapping |
| 404 body unknown in client | `c.notFound()` used for a typed route | `c.json(err, 404)` or augment `NotFoundResponse` |
| Headers set on `c` missing from `HTTPException` response | `getResponse()` ignores context | Build a new response with the headers |
| Error after stream start | Headers already sent | Handle inside the stream |
| Double `Content-Type` | Helper plus manual header | Use the helper only |

## Typed client drift

| Symptom | Cause | Fix |
|---|---|---|
| "Type instantiation is excessively deep" | Hono version mismatch or huge app | Align versions, split apps, project references |
| Client type says field exists, runtime lacks it | Stale `AppType` or wrong response helper | Re-export types; explicit statuses; contract test |
| Input type is `any` | No validator | Add validator at the boundary |
| Response type is `unknown` | `.then()` chain or `c.notFound()` | `async`/`await`; explicit `c.json` |
| `$url()` throws | Relative base URL | Use an absolute URL or `$path()` |
| Wrong path for a slash-containing param | `hc` does not encode params | Regexp constraint or `encodeURIComponent` |
| Client bundle contains server code | Runtime import used for types | `import type`; shared types module |

## Streaming and abort

- `stream()`/`streamText()` from `hono/streaming`; `c.stream()` is not available in v4+.
- Handle `c.req.raw.signal` abort; stop writing and release resources.
- Errors after the first chunk cannot change the status; log and close.
- Proxy buffering can hide streaming locally but break in production; test through the real proxy where possible.

## Reporting

When the Hono major or validator package cannot be established, say so and stop. Do not present a plausible pipeline as observed. State the tested route, the command output you relied on, and what remains unverified (other runtimes, streaming through a proxy, production latency).
