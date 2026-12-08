# Request lifecycle

Load this when tracing which code runs for a request or when middleware order is wrong.

## Layer model

The router holds a stack of layers. Each layer has:

- a path matcher (string pattern, array, or regular expression);
- an optional method;
- a handler or an array of handlers;
- for mounted routers, a nested stack.

A request walks the stack synchronously until a handler responds, calls `next`, or throws. `next` without an argument continues to the next matching layer. `next(err)` jumps to error layers.

## Order rules

1. Parsers before any handler that reads `req.body`.
2. Authentication before authorization before handler side effects.
3. Validation after parsing and before business logic.
4. Resource-specific routes before catch-all routes.
5. Terminal 404 after all routes.
6. Four-argument error handler last.

Router-level middleware only applies inside that router and only after the mount point. A middleware mounted at `/admin` does not run for `/api/...` even if it is defined earlier in the file.

## Async flow

| Style | Express 4 | Express 5 |
|---|---|---|
| `async (req, res) => { throw ... }` | Unhandled rejection; request may hang | Forwarded to error handler |
| `async (req, res) => { await p }` where `p` rejects | Same | Forwarded |
| `(req, res, next) => { p.catch(next) }` | Works | Works |
| Callback API with `next(err)` | Works | Works |
| Mixing `await` and `next()` | Can double-call | Can double-call |

A wrapper is acceptable in Express 4, but document it and test the rejection path. In Express 5, do not wrap unnecessarily; return the promise.

## Double response

Symptoms include `ERR_HTTP_HEADERS_SENT` and truncated bodies. Causes:

- `res.send(...)` followed by `next()`;
- a callback and a promise both responding;
- an error handler writing after headers were sent.

Rules: return immediately after sending; in an error handler, `if (res.headersSent) return next(err)`.

## Terminal handlers

```js
// after all routes
app.use((req, res) => {
  res.status(404).json({ error: { code: 'not_found', requestId: req.id } });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status ?? err.statusCode ?? 500;
  const safe = status >= 500 ? 'internal_error' : (err.code ?? 'request_error');
  // log err with requestId; do not return err.stack
  res.status(status).json({ error: { code: safe, requestId: req.id } });
});
```

The exact envelope is a project decision; the invariants are: one handler, safe fields, logged detail, and no second write.
