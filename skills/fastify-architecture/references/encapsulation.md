# Encapsulation and dependency boundaries

## When to load this reference

Load when drawing the instance tree, deciding whether a plugin is infrastructure or a feature, designing configuration and client plugins, or diagnosing a decorator that is invisible outside its branch.

## Graph vocabulary

- **Root instance** — created by `Fastify(options)`.
- **Scope** — the context created by `register`. A child inherits ancestors; the parent and siblings do not inherit the child.
- **Encapsulated plugin** — a normal plugin; its decorators, hooks and error handlers stay in its subtree.
- **Global plugin** — a plugin wrapped with `fastify-plugin`; it shares the parent scope.
- **Prefix** — a URL prefix applied to routes registered inside that scope. It is not a visibility boundary by itself.
- **Decorator** — a named property on the instance, request or reply, owned by the scope where it was declared.

## Drawing the tree

Record for every plugin:

```text
name | file | prefix | encapsulated? | decorators added | hooks added | resources | consumers
```

Example:

```text
root
├── config        fp  -> config
├── db            fp  -> db (pool), onClose close pool
├── metrics       fp  -> metrics, onResponse
├── /api/v1       enc
│   ├── auth      enc -> onRequest verify, request.user
│   ├── users     enc -> routes (uses request.user, db)
│   └── orders    enc -> routes (uses request.user, db)
└── /health       enc -> routes (no auth hook)
```

A useful tree answers three questions immediately: who owns each decorator, which hooks run for a given route, and what closes each resource.

## Infrastructure versus feature

| Kind | Examples | Default | Why |
|---|---|---|---|
| Infrastructure | Config, logger, DB pool, cache, metrics, clock | Global (`fastify-plugin`) | Every feature needs one instance and one owner |
| Feature | Users, orders, billing, admin | Encapsulated | Own routes, hooks, error mapping and tests |
| Adapter | Provider client, storage, mailer | Global if shared; scoped if one feature owns it | Avoid leaking provider types everywhere |
| Policy | Auth, tenant guard, rate limit | Encapsulated at the protected boundary | A global guard silently protects or misses public routes |
| Test helper | Fake clock, fake provider | Scoped to the test app | Must not become production behavior |

## `fastify-plugin` decision table

| Signal | Wrap with `fastify-plugin` | Stay encapsulated |
|---|---|---|
| The decorator must be visible to routes registered later at the root | Yes | No |
| The plugin adds routes for a feature | No | Yes |
| The plugin adds an auth hook for a protected area | No | Yes |
| The plugin overrides `setErrorHandler` for a subtree | No | Yes |
| The plugin is a connection pool with one `onClose` | Yes | Sometimes |
| The plugin is published for reuse | Usually | Sometimes |
| The plugin needs `prefix` on its routes | No | Yes |

Wrapping with `fastify-plugin`:

- removes the scope, so the decorator is global;
- makes `prefix` ineffective for routes inside;
- changes error-handler and hook scope;
- raises collision risk for generic names like `db`, `config`, `user`.

Use namespaced names for global decorators and keep feature decorators local.

## Decorator design

- Declare the shape once; assign values per request in a hook.
- Request/reply decorators reject reference types. Use `null` or `''` as the default and assign a fresh object in `onRequest`.
- Duplicate names in one scope throw at boot; a child may shadow a parent.
- `getDecorator`/`setDecorator` fail fast on typos and can validate dependencies at registration.
- Async decoration is not supported; wrap async setup in a plugin and `register` it.
- A decorator dependency list is checked before boot, not at request time.

## Configuration boundary

Configuration is infrastructure:

1. Read environment variables once at startup.
2. Validate and coerce them (schema or explicit parsing).
3. Fail boot on missing or invalid values.
4. Expose the validated object as a global decorator, or pass it explicitly into feature plugins.
5. Never read `process.env` inside route handlers.

Validation belongs to the config plugin. Feature plugins receive typed options or the validated config; they do not re-parse the environment. This keeps tests able to construct the app with explicit values.

## Client and pool boundary

- One pool or client per process, created in its plugin.
- Register `onClose` in the same plugin.
- Expose a narrow interface, not the raw driver, when features only need a few operations.
- Do not create a client per request or per route registration.
- Make the pool size an explicit option; do not hide it in a module constant.
- If a feature needs a different client (tenant-specific, region-specific), scope it deliberately and document the lifetime.

## Prefixes and route layout

- Prefix at the plugin boundary, not on every route.
- Do not double-prefix (`/api` plugin plus `/api/users` route).
- Prefix is not authorization. A prefix boundary still needs its own auth hook.
- Route ordering is by router specificity, not registration order; do not rely on "registered first wins".
- Use `printRoutes()` to review the final table after composition.

## Collision and shadowing checks

- Search for duplicate decorator names before adding one.
- Prefer a feature-specific name (`billingProvider`) over a generic one (`provider`).
- If a child shadows a parent decorator, document why and test both paths.
- Do not let two plugins write the same request property with different shapes.

## Sources

- Fastify 5.12.8, *Plugins* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Plugins/
- Fastify 5.12.8, *Decorators* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Decorators/
- Fastify 5.12.8, *Routes* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Routes/
- fastify-plugin (accessed 2026-12-08): https://github.com/fastify/fastify-plugin

Checked 2026-12-08. Behavior is specific to the installed major.
