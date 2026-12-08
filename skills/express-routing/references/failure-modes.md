# Routing failure modes

Load this when a route misbehaves and the cause is not yet known.

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Auth skipped | Middleware after route | Source order | Move before route; deny test |
| 404 for a known path | Wrong mount prefix or v5 path syntax | Full URL vs mount + route | Correct prefix or syntax |
| `:orgId` undefined | `mergeParams` omitted | Router options | `express.Router({ mergeParams: true })` |
| Handler never runs | Earlier route ends response | Matching routes | Remove the shadowing route |
| Request hangs | Express 4 async rejection | Major and handler shape | `next(err)`/wrapper |
| Error handler ignored | Arity not four | Function signature | Add `next` parameter |
| Error handler not reached | Registered before routes | Position | Move last |
| Double response | `next()` after send | Code path | Return after send |
| `req.body` undefined | Parser missing or wrong type | Parser registration and `Content-Type` | Add the right parser before the route |
| Validation ignored | Parsed value not assigned | Handler reads original | Use the parsed result |
| Page size unbounded | No max | Schema | Add bounds |
| Static/health swallowed | Catch-all route | Route order and scope | Scope or reorder |
| Params differ after upgrade | path-to-regexp v8 | Path pattern | Rewrite with braces/named wildcards |
| RegExp DoS | User-influenced regex | Pattern source | Bound input, use safe patterns |

## Diagnostic sequence

1. Reproduce with a single HTTP request and record method, path, headers and body.
2. Enable router debug logs only if needed (`DEBUG=express:*,router,router:*` on Express 5; `express:router` namespaces on v4).
3. Print the registered stack (`app._router` is internal; prefer reading source or `app.router` where available in v5).
4. Add a temporary middleware that logs `req.method`, `req.originalUrl`, `req.params`, `req.query` and `req.body`.
5. Remove the temporary logging before finishing.

## Do not

- Reorder middleware by trial and error without writing the intended order down.
- "Fix" a v4 async hang by upgrading to v5 as part of an unrelated change.
- Catch errors in a global `uncaughtException` handler to keep the process alive; the process state is unreliable.
- Validate with a schema but authorize with raw input.
