# Lifecycle and TypeScript

## When to load this reference

Load when planning startup order and resource ownership, diagnosing a shutdown that hangs or skips `onClose`, or typing decorators, plugin options and request augmentation across plugin boundaries.

## Startup sequence

1. Construct the root instance with options (logger, limits, `trustProxy`).
2. Register configuration and validate it.
3. Register shared clients and pools.
4. Register cross-cutting hooks (request ID, metrics, tracing).
5. Register feature plugins, which register auth and routes.
6. Await `ready()` or `listen()`; abort on error.

Rules:

- `register` is lazy; plugins load during `ready()`/`listen()`.
- `await register(...)` finalizes that subtree immediately. Use it only when the next statement depends on it.
- `await after()` waits for the current plugin subtree; `await ready()` waits for everything.
- Reading a decorator before its provider loads yields `undefined` or a boot error.
- `pluginTimeout` bounds plugin loading (documented default 10 s). A timeout fails `ready()`.
- A startup failure must reject `listen()` and exit non-zero; do not swallow it and serve a degraded app.
- Keep expensive initialization inside the owning plugin, not in `onReady`; `onReady` delays listening and cannot add routes.

## Resource ownership

| Resource | Owner | Release |
|---|---|---|
| Database pool | DB plugin | `onClose` in the same plugin |
| HTTP/provider client | Provider plugin | `onClose` closes it |
| Cache client | Cache plugin | `onClose` quits it |
| Message consumer | Consumer plugin | `preClose` stops intake; `onClose` drains |
| WebSocket/SSE registry | Feature plugin | `preClose` closes connections |
| Timers/intervals | Creating plugin | Clear in `onClose` |
| Temp files | Creating plugin | Remove in `onClose` |

If a plugin acquires a resource and does not own its release, the ownership is wrong. Move the acquisition to the owner or pass a release callback explicitly.

## Shutdown sequence

1. `SIGTERM` received; application sets a shutting-down flag.
2. `fastify.close()` stops the server from accepting new connections.
3. With `return503OnClosing` true, late requests get 503 and `Connection: close`.
4. In-flight requests finish; `preClose` closes WebSockets/SSE that would block `server.close()`.
5. `onClose` hooks run child-first, releasing pools and clients.
6. Process exits `0`; the platform force-kills after its grace period.

Use one idempotent signal handler. A second `SIGTERM` may shorten the deadline but must not start a second shutdown. Never call `process.exit()` before `close()` resolves unless the deadline has expired.

Test: send a request, deliver `SIGTERM`, assert the response completes or fails within the deadline, `onClose` ran once and the exit code is defined.

## TypeScript: instance decorators

```ts
declare module 'fastify' {
  interface FastifyInstance {
    config: AppConfig
    db: Db
  }
}

const dbPlugin: FastifyPluginAsync<{ url: string }> = async (app, opts) => {
  const pool = createPool(opts.url)
  app.decorate('db', pool)
  app.addHook('onClose', async () => { await pool.end() })
}

export default fp(dbPlugin, { name: 'db', dependencies: ['config'] })
```

Notes:

- Augment the interface next to the decorator so the declaration and runtime stay together.
- `FastifyInstance` augmentation is global once the file is included; ensure it is part of the program.
- Type plugin options explicitly; do not accept `any` and cast later.
- `dependencies` is checked at boot: a missing `config` fails early.

## TypeScript: request and reply

```ts
declare module 'fastify' {
  interface FastifyRequest {
    user: { id: string; tenantId: string } | null
  }
}

app.decorateRequest('user', null)
app.addHook('onRequest', async (request) => {
  request.user = await authenticate(request.headers.authorization)
})
```

- The declared type must include the initial value (`null`).
- A reference-type default is rejected at runtime; declare `null` and assign a fresh object per request.
- Avoid optional (`user?:`) unless the value truly may be absent after the hook; otherwise every consumer needs a guard.
- `setDecorator`/`getDecorator` are typed and throw on unknown names.

## Typed routes and schemas

- Use the project's chosen type provider (TypeBox, Zod, JSON Schema with generated types). Do not mix providers in one route.
- A type assertion on `request.body` does not replace schema validation.
- Keep response types aligned with response schemas; a mismatch is a runtime serialization bug.
- Type the handler's return value when a response schema exists; otherwise the compiler cannot catch a dropped field.
- Prefer `FastifyPluginAsync` for promise-based plugins and `FastifyPluginCallback` for callback-style ones; do not mix styles in one plugin.

## Testing types

- Run `tsc --noEmit` (or the project's typecheck) in CI; a passing runtime test does not prove the declarations.
- Add a small type-level test for a decorator's shape when it is widely consumed.
- Keep `skipLibCheck` decisions explicit; it can hide plugin declaration conflicts.
- Verify plugin option types at the registration site, not only inside the plugin.

## Common type failures

| Symptom | Cause | Fix |
|---|---|---|
| `Property 'db' does not exist` | Augmentation not included or wrong interface | Add the module augmentation next to the decorator; include the file |
| Decorator typed but `undefined` at runtime | Plugin not loaded before use | Fix registration order; use `dependencies` |
| Request property always optional | Declared with `?` or default not reflected | Declare `T | null` and assign in a hook |
| Plugin options are `any` | Generic omitted | Parameterize `FastifyPluginAsync<Opts>` |
| Response type allows extra fields | No response schema or loose type | Align type and schema; test serialization |

## Sources

- Fastify 5.12.8, *Server* (`register`, `after`, `ready`, `close`, `pluginTimeout`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Server/
- Fastify 5.12.8, *Hooks* (`onReady`, `preClose`, `onClose` order; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Hooks/
- Fastify 5.12.8, *TypeScript* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/TypeScript/
- Fastify 5.12.8, *Decorators* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Decorators/
- fastify-plugin (accessed 2026-12-08): https://github.com/fastify/fastify-plugin

Checked 2026-12-08. Type augmentation patterns and hook signatures follow the installed major.
