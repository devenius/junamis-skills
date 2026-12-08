# Plugin and lifecycle model

## When to load this reference

Load when mapping a Fastify instance tree, deciding whether a plugin should break encapsulation, explaining a decorator that is missing in a sibling, or ordering registration so configuration and infrastructure load before consumers.

## The instance tree

`fastify.register(plugin, options)` creates a child scope. The child:

- inherits decorators and hooks from its ancestors;
- keeps its own decorators and hooks private from the parent and from sibling scopes;
- can create further children with their own prefixes.

This produces a directed acyclic graph at startup, not a runtime middleware list. Route lookup is flat by URL, but the hooks and decorators that apply to a route come from the plugin context that registered it.

```text
root
├── config plugin        (fastify-plugin: global config decorator)
├── db plugin            (fastify-plugin: global pool + onClose)
├── /api/v1               (encapsulated feature scope)
│   ├── auth hook         (runs only inside this scope)
│   └── routes            (see scoped decorators)
└── /health               (encapsulated, no auth hook)
```

Write this tree down before changing anything. Most "decorator is undefined" reports are a tree error, not a bug.

## Visibility rules

| From | Parent decorator | Own decorator | Child decorator | Sibling decorator |
|---|---|---|---|---|
| Parent | yes | yes | no | no |
| Child | yes | yes | yes | no |
| Sibling | yes | yes | no | no |

- A parent cannot read a child's decorator.
- A child sees every ancestor decorator that existed when it was created.
- Siblings are isolated from each other.
- Awaiting `register` "finalizes" the scope; later mutations are not reflected upward.

## `fastify-plugin` decision

| Use `fastify-plugin` when | Keep encapsulated when |
|---|---|
| The decorator is infrastructure every route needs (config, db, cache, metrics) | The feature owns its own routes, hooks or error handler |
| The plugin registers no routes or registers truly global hooks | The plugin adds an auth hook or tenant context for one area |
| You need to share a connection pool or logger across the app | You want to override a decorator for one subtree |
| You are publishing a plugin that must extend the parent instance | You are composing a bounded context |

Cost of `fastify-plugin`: it collapses the scope, so the decorator name is global and can collide. `prefix` is ignored for routes wrapped with it. Use `name` and a Fastify version range in the plugin metadata so compatibility failures surface at boot.

Do not wrap every plugin. A codebase where everything is global has the same name-collision and ordering problems as a flat middleware app, without the isolation Fastify offers.

## Decorators

- `decorate(name, value, [dependencies])` adds to the instance. The dependency list is checked before boot; a missing dependency throws.
- `decorateRequest` and `decorateReply` add to request/reply prototypes. Reference types are rejected because they would be shared across requests; initialize with `null`/`''` and assign per request in `onRequest`.
- Decorators are synchronous. An async decoration needs a plugin and `register`.
- Defining the same decorator name twice in one encapsulated context throws. A child may shadow a parent's decorator.
- `hasDecorator`, `getDecorator` and `setDecorator` help validate at registration time and avoid typos.
- Arrow functions break `this` binding to the Fastify instance; use regular functions for handlers and hooks that rely on `this`.

Request decoration pattern:

```js
fastify.decorateRequest('user', null)
fastify.addHook('onRequest', async (request) => {
  request.user = await authenticate(request)
})
```

This is illustrative. The real plugin must validate the token and handle failure before the handler runs.

## Hook order and scope

Request/reply hooks in the success sequence:

1. `onRequest`
2. `preParsing`
3. `preValidation`
4. `preHandler`
5. handler
6. `preSerialization`
7. `onSend`
8. `onResponse`

Failure and socket hooks are outside that sequence: `onError` runs on failure before the error handler, while `onTimeout` and `onRequestAbort` are socket-level events. `onError` is not "after `onResponse`"; they are alternative paths.

Application hooks: `onReady`, `onListen`, `onClose`, `preClose`, `onRoute`, `onRegister`.

Scope rules:

- Every hook except `onClose` is encapsulated.
- Route-level hooks run after the shared hooks in the same category.
- `onClose` runs for all plugins; child-plugin hooks run before parent hooks.
- `onReady` runs before listening and cannot add routes.
- `onListen` runs after listening and is skipped by `inject()`/`ready()`.
- `preClose` is for state that would block `server.close()` (WebSockets, SSE).

## Early replies and errors

- In a callback hook, call `reply.send()` and do not call `done()`.
- In an async hook, call `reply.send()` before the promise resolves and `return reply`; otherwise the request can continue and fail with `FST_ERR_REP_ALREADY_SENT`.
- Do not mix callback and promise styles in one hook.
- `reply.send()` from a hook stops the chain. This is the correct auth rejection path.
- `onError` is for logging, not for mutating the error; `reply.send()` there throws.
- Errors thrown in a hook go through the scoped error handler.

## Ordering and readiness

- Register configuration and infrastructure first, then auth, then routes.
- Use `await fastify.register(...)` only when you need the scope finalized before continuing; it also freezes that subtree.
- `await fastify.after()` waits for the current plugin subtree; `await fastify.ready()` waits for everything.
- Reading a decorator before its provider has loaded yields `undefined` at boot, not a helpful error.
- `pluginTimeout` defaults to 10 seconds; a plugin that hangs fails `ready()` with `ERR_AVVIO_PLUGIN_TIMEOUT`. Raise it only with evidence and a bounded startup budget.

## Lifecycle

- Acquire resources inside the owning plugin.
- Register `onClose` in that same plugin to release them.
- Call `await fastify.close()` from the signal handler; otherwise `onClose` never runs.
- A startup failure must reject `ready()`/`listen()` and exit non-zero.
- Avoid work in `onReady` that can be done during registration; it delays listening.

## Sources

- Fastify 5.12.8, *Plugins* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Plugins/
- Fastify 5.12.8, *Decorators* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Decorators/
- Fastify 5.12.8, *Hooks* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Hooks/
- Fastify 5.12.8, *Server* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Server/
- fastify-plugin (accessed 2026-12-08): https://github.com/fastify/fastify-plugin

Checked 2026-12-08. Hook lists, decorator behavior and plugin metadata can change across majors; verify against the installed version.
