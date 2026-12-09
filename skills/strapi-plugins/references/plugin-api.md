# Plugin API

## When to load this reference

Load when you are implementing the server or admin half of a Strapi plugin, choosing between lifecycle functions, registering routes or hooks, or exposing plugin APIs to other plugins. It assumes the Strapi 5 plugin structure: `server/` for the back end and `admin/` for the admin panel.

## Package shape

A plugin package is detected by Strapi through its `package.json` `strapi` metadata. The generated structure separates concerns:

```text
my-plugin/
  admin/src/index.js|ts      # Admin Panel API entry
  admin/src/components/     # React UI
  admin/src/pluginId.js|ts
  server/src/
    index.js|ts             # Server entry: register(), bootstrap(), destroy()
    content-types/
    controllers/
    routes/
    services/
    policies/
    middlewares/
```

A server-only plugin is valid: it can own content types, controllers and routes with no admin UI. A project-only admin change does not need a plugin at all; use `src/admin/app.js|ts`.

## Server entry lifecycle

The server entry exports an object with lifecycle functions:

| Function | Runs | Use for |
|---|---|---|
| `register({ strapi })` | Before bootstrap, while plugins load | Registering routes, services, controllers, policies, middlewares, content types |
| `bootstrap({ strapi })` | After every plugin is registered | Work that depends on other plugins or on the final router tree |
| `destroy({ strapi })` | On shutdown | Closing connections, timers and external clients |

Rules that follow from the boot order:

- Add routes in `register()`. Strapi builds routers at the start of the bootstrap phase; a route pushed after that is never served.
- Read another plugin's interface in `bootstrap()`, not in `register()`.
- Keep `bootstrap()` idempotent. It runs on every boot, including in development restarts.
- Do not start background loops without a `destroy()` that stops them; multiple instances would each run the loop.

## Routes, controllers and services

- A route maps a method and path to `controller.action`, with an optional policy list and a `type` such as `content-api` or `admin`.
- A controller receives Koa `ctx`. Validate input and return explicit status codes; do not rely on thrown strings.
- A service holds reusable logic and is callable from controllers, lifecycle hooks and other plugins via `strapi.plugin('my-plugin').service('name')`.
- Policies are functions that run before a route handler and can deny access. Use them for authorization, not for data validation alone.
- Middlewares wrap the request pipeline. Register them deliberately; they affect every matching request.

## Content types owned by a plugin

A plugin's content types are namespaced as `plugin::my-plugin.article`. They participate in the same schema sync, RBAC and lifecycle as application content types. Because schema sync can drop tables, removing a content type from a plugin is a destructive migration: export or migrate its data first.

## Permissions and admin routes

- Admin routes require admin authentication and are governed by RBAC permissions. Declare the permissions a plugin exposes so roles can be granted them.
- Content API routes are governed by API tokens and Users & Permissions roles.
- Never rely on the admin UI hiding a button as authorization. Enforce the check on the server route.

## Hooks

The Admin Panel API exposes hooks for inter-plugin extension:

- `createHook('my-plugin/my-hook')` in `register()` declares an extension point.
- `registerHook('my-plugin/my-hook', callback)` in `bootstrap()` subscribes to it.
- Run hooks with `runHookSeries`, `runHookParallel` or `runHookWaterfall`. A waterfall subscriber must return the transformed value or the chain breaks.

Use namespaced hook IDs. Predefined hooks exist for the Content Manager List and Edit views, such as `Admin/CM/pages/ListView/inject-column-in-table`.

## Exposing an API to other plugins

`registerPlugin({ id, name, apis })` publishes an `apis` object that another plugin reads with `app.getPlugin('plugin-id').apis`. Keep this contract small and versioned; other plugins compile against it.

## MCP tool registration

Strapi 5 exposes an `strapi.ai.mcp` service through which a plugin can register custom MCP tools so AI clients can trigger plugin-specific actions. Treat a registered tool as a privileged entry point: validate its inputs and enforce the same authorization as the equivalent route.

## Testing a plugin

- Exercise the server route with an authenticated admin request, an API token and an unauthenticated request.
- Confirm a denied request returns the expected status rather than falling through.
- For admin code, rebuild and check the rendered surface.
- Test against the Strapi major you declare in `peerDependencies`, not only the one installed locally.

## Version notes

Checked 2026-12-09 against the Strapi 5 documentation. The Admin Panel API and injection zone names change between majors; re-read the current page for the installed version before copying an API name.
