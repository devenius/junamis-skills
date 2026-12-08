# Hooks and error scope

## When to load this reference

Load when auth runs too late or for the wrong routes, a hook order is surprising, a hook replies and the handler still runs, or error handlers produce inconsistent shapes across scopes.

## Request lifecycle

```text
onRequest
  → preParsing
  → preValidation
  → preHandler
  → handler
  → preSerialization
  → onSend
  → onResponse
onError (on failure, before the error handler)
onTimeout / onRequestAbort (socket-level)
```

Application hooks: `onReady`, `onListen`, `onClose`, `preClose`, `onRoute`, `onRegister`.

## Where each hook fits

| Hook | Use for | Do not use for |
|---|---|---|
| `onRequest` | Auth rejection, request ID, tenant resolution | Reading the body (not parsed yet) |
| `preParsing` | Decompression, payload transform | Validation |
| `preValidation` | Normalizing input before schema validation | Authorization that should reject earlier |
| `preHandler` | Loading resources needed by the handler | Body parsing |
| `preSerialization` | Wrapping or reshaping the payload | Streams, strings, buffers, `null` (skipped) |
| `onSend` | Final bytes, headers, signing | Business logic |
| `onResponse` | Metrics, audit completion | Sending a response |
| `onError` | Error logging and headers | Changing the error (throws) |
| `onTimeout` | Observing socket-level timeout | Per-route cancellation (use `handlerTimeout`/`request.signal`) |
| `onRequestAbort` | Cleanup after client disconnect | Guaranteeing delivery |

## Scope rules

- Every hook except `onClose` is encapsulated.
- Route-level hooks run after the shared hooks in their category.
- `onClose` runs for all plugins; children before parents.
- `onReady` runs before listening and cannot add routes.
- `onListen` is skipped by `inject()` and `ready()`.
- `preClose` handles state that blocks `server.close()`.

## Auth placement

| Requirement | Placement | Why |
|---|---|---|
| Reject before reading the body | `onRequest` on the protected plugin | Cheapest rejection; no parsing work |
| Reject after path/query validation | `preValidation` | Uses validated identifiers |
| Reject before handler but after body validation | `preHandler` | Body available; more work before rejection |
| One route only | Route-level hook | No effect on siblings |
| Public and protected routes in one prefix | Split plugins, or route-level hooks | A plugin-level hook applies to all routes in the scope |

Test both sides: the protected route denies an unauthenticated request, and the public route still works without a token. A global guard "to be safe" is how health checks and login endpoints get locked out.

## Early replies

Callback style:

```js
fastify.addHook('onRequest', (request, reply, done) => {
  if (!request.headers.authorization) {
    reply.code(401).send({ message: 'unauthorized' })
    return
  }
  done()
})
```

Async style:

```js
fastify.addHook('onRequest', async (request, reply) => {
  if (!request.headers.authorization) {
    return reply.code(401).send({ message: 'unauthorized' })
  }
})
```

Rules:

- Replying stops the chain; the handler does not run.
- In an async hook, `return reply` when sending outside the promise chain; otherwise the handler may continue and fail with `FST_ERR_REP_ALREADY_SENT`.
- Do not call `done()` in an async hook.
- Do not mix callback and promise styles in one hook.
- Throwing an error is equivalent to calling `done(error)` and goes to the error handler.

## Error scope

- `setErrorHandler` applies to the current scope and its descendants.
- A scoped handler can change the shape or status mapping for one feature; the root handler should define the public default.
- `setNotFoundHandler` is also scoped; a global one can hide route-specific 404 behavior.
- `onError` runs before the error handler and must not send a response.
- Validation errors carry `validation` and `validationContext`; normalize if they expose internals.
- Never double-send: check `reply.sent` before writing in a fallback path.
- Log the error once, with the request ID, route and status.
- A handler that swallows an error without logging makes incidents invisible.

## Hook registration order

Hooks run in registration order within a category, after inherited hooks. Consequences:

- Register a global request-ID hook at the root before feature hooks that log.
- Register metrics and tracing at the root; feature hooks inherit them.
- A route-level hook is always last in its category, so it can rely on shared preparation.
- `onClose` is the exception: child cleanup runs before parent cleanup.

## `onRoute` and metadata

`onRoute` receives the final route options, including the prefixed URL. Use it to:

- enforce that every route has a response schema;
- attach a shared route-level hook;
- collect a route inventory for docs or tests.

Do not register new routes from `onRoute` without a processed marker; the hook will loop.

## Testing hooks

- `inject` a request through the protected route and assert the denial.
- `inject` the public route and assert it is not denied.
- Assert side effects (request decoration, audit log) rather than only the status.
- For ordering, record an array of hook names and assert the sequence.
- For error scope, trigger the same failure in two scopes and compare the shape.
- For shutdown, assert `onClose` ran after the server stopped accepting.

## Sources

- Fastify 5.12.8, *Hooks* (order, scope, early reply, `onError`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Hooks/
- Fastify 5.12.8, *Lifecycle* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Lifecycle/
- Fastify 5.12.8, *Server* (`setErrorHandler`, `setNotFoundHandler`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Server/
- Fastify 5.12.8, *Routes* (route-level hooks; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Routes/

Checked 2026-12-08. Hook signatures are major-version specific.
