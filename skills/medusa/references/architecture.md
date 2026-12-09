# Medusa architecture

## When to load this reference

Load when you must explain how a Medusa application is layered, decide where a piece of code belongs, or trace a request before changing it. Verified against the Medusa documentation on 2026-12-09.

## The four layers

Medusa Commerce is headless. Clients (storefront, admin, third parties) call API routes. A request normally passes through four layers:

| Order | Layer | Responsibility | Typical location |
|---|---|---|---|
| 1 | API route (HTTP) | Parse and validate input, authenticate, call a workflow, shape the response | `src/api/**/route.ts`, `src/api/middlewares.ts` |
| 2 | Workflow | Opinionated business logic, step orchestration, compensation on failure | `src/workflows` |
| 3 | Module | Domain resource management, data models, service methods | `src/modules` or a Commerce/Infrastructure module |
| 4 | Data store | Persistence, commonly PostgreSQL | injected per module |

The point of the layering is that a business operation can be invoked from an API route, a subscriber or a scheduled job with the same consistency guarantees. A route should not contain the business logic, and a module should not know about HTTP.

## Request path

For a representative write:

1. Express receives the request. Global middlewares run, then route middlewares, then the route handler.
2. The route reads validated input from `req.validatedBody` or `req.validatedQuery`, and authentication details from `req.auth_context`.
3. The route calls `someWorkflow(req.scope).run({ input })`.
4. Each workflow step resolves module services from the container and performs one reversible action.
5. A module service writes through its injected database connection.
6. If a later step fails, earlier steps run their compensation functions in reverse order.
7. The route maps the workflow result, or a thrown `MedusaError`, to the response.

## Project structure

Confirm which directories exist rather than assuming:

| Path | Holds |
|---|---|
| `medusa-config.ts` | `defineConfig`: project config, admin, modules, plugins, feature flags, logger |
| `src/api` | Custom API routes and `middlewares.ts` |
| `src/modules` | Custom modules: `models`, `service.ts`, `index.ts`, `loaders`, `migrations` |
| `src/workflows` | Custom workflows and steps |
| `src/links` | Module link definitions |
| `src/subscribers` | Event subscribers |
| `src/jobs` | Scheduled jobs |
| `src/admin` | Admin widgets and UI routes |
| `src/scripts` | One-off scripts run with the Medusa CLI |

A Medusa application can also be packaged as a plugin, which carries modules, workflows, routes and other customizations that another application registers.

## Express 5 hosting

The Medusa server is Express-based. Starting with Medusa v2.23.0 it uses Express 5. Consequences:

- String matchers follow `path-to-regexp` v8 syntax. Use a named wildcard such as `/custom{*splat}` for "this path and everything under it".
- Express 4 patterns such as `(products|collections)`, `?` and `+` are not supported in string matchers and throw at startup. Use a `RegExp` matcher instead.
- A bare `*` in a string matcher is converted to an optional named wildcard for backward compatibility, so `/custom*` still works.
- Middlewares cannot override an existing middleware; they append to the stack. To change a core route's middleware, replicate the route instead.

## Modules and isolation

Every module gets its own container and its own database connection. A module cannot resolve another module's service or import its data models. To cross that boundary:

- **Extend another module's data:** define a module link in `src/links` and query it.
- **Use another module's functionality:** orchestrate both services inside a workflow.

## Commerce and Infrastructure modules

Commerce Modules own commerce domains (for example Product, Cart, Order, Payment, Pricing). Infrastructure Modules own cross-cutting infrastructure (Analytics, Caching, Event, File, Locking, Notification, Workflow Engine), each with replaceable providers. The Caching Module replaced the deprecated Cache Module in v2.11.0.

## Admin and storefront

The admin dashboard is served by the Medusa application at `/app` by default and can be disabled with `admin.disable`. Storefronts are separate applications that consume the Store API, usually through the JS SDK. Do not confuse the embedded admin with an external storefront.

## Version notes

- Medusa packages release in lockstep except the UI packages.
- Minor releases may include breaking changes; read the release notes before upgrading.
- The architecture is v2-specific. Medusa v1 used a different structure; do not apply v1 patterns to a v2 project.
