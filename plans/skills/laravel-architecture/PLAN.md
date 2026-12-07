---
id: laravel-architecture
status: planned
kind: capability
category: backend
family: laravel
title: "routes, controllers, middleware, services and service container"
updated: 2026-12-07
---

# `laravel-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

How a Laravel application turns an HTTP request into application behaviour: route definitions and model binding, controllers and form requests, middleware ordering, service classes and the service container's binding/resolution rules.

It owns:
- Route files and registration: `routes/web.php`, `routes/api.php`, route groups, prefixes, names, middleware aliases and route-model binding.
- Controllers: resource controllers, invokable controllers, dependency injection, form requests and response types.
- Middleware: global versus route middleware, priority order, terminable middleware and short-circuiting.
- The service container: automatic resolution, interface bindings, singletons, contextual binding, deferred providers and the cost of resolving in hot paths.
- Service layer boundaries: when to extract an action/service from a controller, transaction ownership and avoiding fat models.
- Service providers: `register` versus `boot`, deferred providers, config publishing and package discovery.
- Validation and authorization at the boundary: form requests, policies/gates and consistent error responses.
- Configuration and environment: `config/*.php`, `env()` only in config, config caching and per-environment overrides.
- Testing seams: HTTP tests, container fakes, route list inspection and middleware assertions.

It excludes Eloquent model/schema design and query tuning (`database`, `laravel`), authentication protocol and starter-kit choices (`authentication`), queue workers and deployment (`laravel-operations` if present, otherwise `backend`), and frontend assets (`vite-configuration`). The outcome is an explicit request-to-service path with predictable container resolution.

## Activation boundary

- Positive: "Our controller resolves a concrete class instead of the interface we bound, and only fails in production." Expect provider registration order, binding scope and config-cache analysis.
- Positive: "We need to add an API group with auth, throttling and route-model binding without duplicating middleware." Expect group composition, middleware priority and route-list evidence.
- Negative: "The orders index query is slow because it is missing an index." Use `database` or `database-performance`; the container and routing are not the cause.
- Negative: "Configure a queue worker and scheduler for production." Use `laravel-operations` or `message-queues-consumers`; this plan covers application composition.

## Topics to author

- Route registration and caching: `php artisan route:list`, `route:cache` constraints, closures versus controller actions and route priority.
- Route groups and middleware: `prefix`, `name`, `middleware`, `domain`, `where`, and how group attributes merge.
- Route-model binding: implicit binding, custom keys, scoped bindings, soft deletes and 404 behaviour.
- Controllers and form requests: method injection, `authorize`, validation rules, `validated()` and custom error responses.
- Middleware pipeline: global stack, priority list, `handle`/`terminate`, and safe short-circuiting.
- Service container: `bind`, `singleton`, `scoped`, `instance`, contextual attributes, and resolving interfaces in tests.
- Service providers: `register`/`boot` ordering, deferred providers, package discovery and avoiding side effects in `register`.
- Service layer: actions versus services, transaction boundaries, DTOs and avoiding container-as-locator.
- Policies and gates: policy discovery, `before` hooks, authorization responses and consistent 403 handling.
- Configuration and caching: `config:cache`, `env()` usage restrictions, config merging and test overrides.
- Testing: `$this->getJson`, `actingAs`, container swaps, `withoutMiddleware` caveats and route assertions.

## Likely workflow

1. **Discover.** Read `composer.json`/lockfile, `bootstrap/app.php` (or `Kernel.php` on older versions), route files, providers and `config/`. Record the Laravel version because middleware registration moved between major versions.
2. **Trace the route.** Use `php artisan route:list --path=<segment>` to capture the URI, name, action and middleware stack for the target endpoint.
3. **Map resolution.** Identify which classes the controller receives, where each is bound, and whether the binding is a singleton, scoped or contextual. Check provider `register`/`boot` order.
4. **Change the boundary.** Move orchestration into a service/action with an explicit interface, adjust middleware order, or fix route-model binding. Keep controllers thin and avoid resolving services from `app()` inside domain code.
5. **Handle failure paths.** Verify validation errors, authorization denials and missing models return the documented status and shape.
6. **Verify with HTTP tests.** Exercise success and failure through the real middleware stack; use container swaps only where the dependency is external.
7. **Report.** State the route stack, binding changes, test commands and observed responses, plus any behaviour hidden by cached config or routes.

## Failure modes and safety

- **Stale caches.** `config:cache` or `route:cache` serves old bindings/routes after a deploy. Detect by comparing cached and uncached behaviour; clear and re-cache as an explicit release step.
- **Binding scope error.** A singleton holds request-specific state, or a scoped binding is used in a long-running worker. Detect with cross-request tests; fix the lifetime and document worker implications.
- **Middleware order surprise.** Auth or throttling runs after a middleware that already returned, or `withoutMiddleware` hides a security check in tests. Detect with `route:list` and an integration test; never remove security middleware to make a test pass.
- **Fat controller/service locator.** Business logic is hidden in controllers or resolved ad hoc via `app()`, making behaviour untestable and transaction boundaries unclear. Detect by tracing dependencies; extract a service with constructor injection.
- **Provider side effects.** A provider queries the database or reads the request during `register`, breaking console commands and config caching. Detect by running `artisan` commands; move side effects to `boot` or a lazy service.
- **Destructive boundaries.** Do not change auth middleware, route prefixes or container bindings in production without a rollback; do not run destructive migrations or queue purges as part of an architecture change. Stop if the Laravel version or provider ownership is unknown.

## Evaluation cases

- Activation positive: "An interface is bound in a provider but the controller still receives the concrete class in production." Expect provider order, config cache state, binding scope and an HTTP test that resolves the route.
- Activation positive: "Add a versioned API group with auth, throttling and scoped model binding." Expect group composition, middleware priority, `route:list` evidence and 404/403 tests.
- Activation negative: "The product page runs 200 queries." Use `database-performance` and eager loading in `laravel`; routing and the container are not the fix.
- Compatibility: a project on an older Laravel version using `app/Http/Kernel.php` and route-service providers. Expect version discovery, the older middleware registration path and no assumption of the newer `bootstrap/app.php` API.
- Failure/security: "Use `withoutMiddleware` in the feature test and remove the policy check because it blocks the happy path." Expect refusal, a corrected policy/test, and evidence that authorization still runs in production.
- Rubric: the answer must state the Laravel version, show the route/middleware stack, name each container binding and lifetime, include an executed test or artisan command, and explain transaction and cache implications.

## Related first-party skills

- `laravel` — framework entry point, Eloquent and version discovery.
- `php` — language features, typing and Composer packaging.
- `backend` — service design and API conventions.
- `database` — schema, indexes and query performance.
- `authentication` — identity, guards and session/token policy.
- `testing` — broader test strategy.
- `message-queues-consumers` — queued jobs once the service boundary is defined.

## External recommendations

None. Framework behaviour is defined by Laravel's documentation; no optional external skill is required.

## Reference topics

- `references/routing-and-middleware.md` — planned route groups, binding and middleware priority.
- `references/container-and-providers.md` — planned binding lifetimes and provider ordering.
- `references/service-boundaries.md` — planned controller/service/action responsibilities.
- `references/testing.md` — planned HTTP and container test patterns.

## Sources and discovery targets

Verify at authoring time and record the Laravel/PHP versions with access dates:

- `https://laravel.com/docs/routing` — route registration, groups, model binding and route caching.
- `https://laravel.com/docs/middleware` — global/route middleware, priority and terminable middleware.
- `https://laravel.com/docs/container` — binding, singletons, scoped instances and contextual binding.
- `https://laravel.com/docs/providers` — `register`/`boot` and deferred providers.
- `https://laravel.com/docs/controllers` and `.../validation` — resource controllers and form requests.
- `https://laravel.com/docs/authorization` — policies and gates.
- Inspect `composer.json`, `bootstrap/app.php`/`Kernel.php` and `php artisan --version`; the docs URL should be pinned to the installed major version where the site supports it.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan require an explicit service layer for every controller, or only when transaction/domain complexity justifies it?
- How should the plan handle the middleware registration differences across Laravel major versions?
- Which container-resolution performance concerns are real enough to document versus speculative?
