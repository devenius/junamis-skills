# Nitro routing, middleware, plugins and utilities

## When to load this reference

Load when deciding where a server file belongs, which import surface a handler should use, or why middleware, a plugin or an auto-import is not behaving as expected. Check the installed Nuxt and Nitro versions first; this file records where behaviour changed.

## Directory to URL mapping

Nuxt scans `server/` at the project root and registers handlers with Nitro.

| File | URL |
|---|---|
| `server/api/hello.ts` | `/api/hello` |
| `server/api/users/[id].ts` | `/api/users/:id` |
| `server/routes/health.get.ts` | `/health` (GET only) |
| `server/api/foo/index.post.ts` | `/api/foo` (POST only) |
| `server/api/foo/[...slug].ts` | `/api/foo/**` with `event.context.params.slug` |

- `server/api` is prefixed with `/api`; `server/routes` is not.
- A `.get`, `.post`, `.put`, `.patch`, `.delete` suffix restricts the method. Without a suffix the handler serves every method.
- Catch-all segments use `[...]` or `[...name]`. Files with no matching route can be reached by the catch-all.
- Server routes do not support the full dynamic-route feature set of pages; verify a pattern against the installed version before relying on it.
- Nuxt 4.3+ provides the `#server` alias for imports anywhere inside `server/`, which avoids deep relative paths.

## The handler

```ts
// server/api/hello.ts
export default defineEventHandler((event) => {
  return { hello: 'world' }
})
```

- Returning a plain object or array sends JSON. Returning a string sends text. Returning a `Promise` is awaited.
- Return a `Response` when you need full control of status and headers; headers set on the event are still sent.
- Use `setResponseStatus(event, 202)` when the body is unchanged but the status differs.
- Use `sendRedirect(event, '/target', 302)` for redirects rather than returning a fake body.
- `event.waitUntil(promise)` keeps the handler alive for background work after the response. It is not a durable queue.

## Import surfaces

Three layers exist and they are not interchangeable:

1. **h3** (auto-imported in Nuxt 4 with Nitro 2): `defineEventHandler`, `readBody`, `getQuery`, `getRouterParam`, `getCookie`, `setCookie`, `sendRedirect`, `getRequestURL`.
2. **Nitro**: `useRuntimeConfig`, `useStorage`, `defineCachedEventHandler`, `defineNitroPlugin`, `useDatabase`. In Nitro 3 these need explicit imports from `nitro/*`.
3. **`nuxt/server`** (Nuxt 4.6+): builder-agnostic helpers such as `defineHandler`, `readValidatedBody`, `getValidatedQuery`, `useSession`, `deriveSecret`, `getRouteRules`, `handleCors`, `serverFetch`.

Rules of thumb:

- Prefer `nuxt/server` for the helpers it exports when the project is 4.6+, because the code survives a Nitro or h3 major.
- Use h3 directly for multipart parsing, raw bodies, proxying, `event.node`, or helpers `nuxt/server` does not export.
- Use Nitro APIs for storage, cache and tasks.
- Same-named helpers can differ. `readValidatedBody`, `handleCors` and `useSession` from `nuxt/server` are not the h3 versions; import the one you mean explicitly.

## Middleware

`server/middleware/*.ts` runs on every request before route handlers.

```ts
// server/middleware/request-id.ts
export default defineEventHandler((event) => {
  event.context.requestId = crypto.randomUUID()
})
```

- It must not return a value, close the response or send a body. Inspect or extend `event.context`, set headers, or throw an error.
- It is not a security boundary. The matcher is implicit and a handler can be reached in ways the middleware does not cover. Authorization belongs in the handler or the data function it calls.
- Ordering between middleware files is not a contract you should design around; make each middleware independent.
- To stop a request, throw `createError({ status: 401 })` rather than returning a response.

## Plugins

`server/plugins/*.ts` registers Nitro plugins that run once at startup.

```ts
// server/plugins/lifecycle.ts
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    // per-request hook
  })
})
```

- Use a plugin for startup work: storage mounts, lifecycle hooks, dependency wiring, cache warm-up.
- Do not put per-request business logic in a plugin hook when middleware or a handler is clearer.
- Under Nitro 3, `defineNitroPlugin` is imported explicitly and the hook names follow the Nitro 3 runtime.

## Utilities and types

- `server/utils/*.ts` exports helpers available to server code. Under Nitro 2 they are auto-imported; under Nitro 3 auto-imports are removed, so import them explicitly.
- Only files directly in `server/types/` are scanned for auto-imported types. Types shared with the Vue app belong in `shared/types/`.
- `server/utils` is server-only. Do not import it from `app/` or `shared/`.

## Error handling at the route level

- An uncaught error becomes a 500. Known failures should throw `createError` with a specific status.
- In production, error causes are not sent to the client.
- A `405` is returned when a method does not match a method-suffixed route, and when `readBody` is used on a GET request.

## Version notes

- **Nuxt 4 / Nitro 2:** h3 helpers and `server/utils` are auto-imported; `defineNitroPlugin` is global.
- **Nuxt 4.6+:** `nuxt/server` exists as a portable surface.
- **Nuxt 4.7 / Nitro 3 (opt-in):** Nitro 3 is a release candidate. Auto-imports are gone, H3 v2 changes headers and error APIs, route-rule names changed, and Node.js 22.22+ is required. Migrate imports deliberately; do not paste Nitro 2 examples into a Nitro 3 build.
- **Nuxt 3:** end of life since 2026-07-31. Do not present its conventions as current.

## Checklist

- [ ] File path, method and dynamic segment match the intended URL.
- [ ] Import surface matches the installed server builder.
- [ ] Middleware extends context or throws; it never returns a response.
- [ ] Plugins do startup work only.
- [ ] Server-only modules are not imported from the app.
- [ ] Version-specific choices name a minimum version and fallback.
