---
name: laravel-architecture
description: "Use when a Laravel application's shape is the problem: route groups and middleware order, controller versus action versus service boundaries, DTOs, repository versus Eloquent trade-offs, service container binding lifetimes, provider register/boot ordering, policies at the boundary, directory conventions and testability. Traces one request to a named binding and a thin handler, then verifies with HTTP tests and route:list rather than restructuring for its own sake."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: laravel
  category: backend
  kind: capability
---

# Laravel architecture

## Purpose and activation

Laravel gives you many places to put behaviour: closures in routes, fat controllers, model methods, service classes, actions, jobs, listeners. The architecture question is not aesthetic. It decides whether a transaction has one owner, whether a dependency can be swapped in a test, whether middleware runs in a safe order, and whether a change can be verified without booting the whole product.

The outcome is an explicit request-to-service path: a route, its middleware stack, the container bindings it resolves, the handler that owns the logic, and a test that exercises the real path.

Activate when:

- a controller resolves the wrong implementation, or a binding works locally but not in production;
- you are adding an API group with auth, throttling and scoped binding without duplicating middleware;
- business logic is buried in controllers or resolved ad hoc with `app()`;
- a repository or service layer is being introduced (or removed) and the trade-off needs a decision;
- provider ordering, singleton versus scoped lifetime, or config caching affects behaviour;
- directory conventions or module boundaries are the actual question.

Do not activate for schema/query tuning (`laravel-data`), authentication protocol or hardening (`laravel-security`), worker/queue operations (`laravel-background`) or asset builds (`laravel-frontend-deploy`).

Version anchor, checked 2026-12-08: Laravel 13 (13.45.0) requires PHP 8.3–8.5. Laravel 11+ configures middleware and routing in `bootstrap/app.php` and providers in `bootstrap/providers.php`; Laravel 10 and earlier use `Kernel.php` and `config/app.php`. Discover the installed version before recommending structure.

## When not to use

- **Missing index or slow query**: `laravel-data` or `database-performance`; routing and the container are not the cause.
- **Auth guards, password rules, CSRF, mass assignment, session security**: `laravel-security`.
- **Queue workers, retries, scheduler, Horizon**: `laravel-background`.
- **Blade/Inertia layout, Vite config, deployment topology**: `laravel-frontend-deploy`.
- **Public API contract design** (resources, status codes, versioning policy): `api-design*`; this skill implements the contract in Laravel.
- **A generic backend decision not specific to Laravel**: `backend` or `backend-architecture`.
- **A pure PHP typing or Composer issue**: `php` (planned); record the gap.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `php artisan --version`, `php -v`, `composer.lock` |
| Skeleton | `bootstrap/app.php` vs `app/Http/Kernel.php`; `bootstrap/providers.php` vs `config/app.php` |
| Routes | `php artisan route:list -vv` for the target endpoint (URI, name, action, middleware) |
| Middleware | Group definitions, aliases, priority list, any global middleware |
| Providers | Each provider's `register`/`boot` body; deferred providers with `provides()` |
| Bindings | `rg -n "\->(bind|singleton|scoped|instance)\(" app/`; `app()`/`App::make` in domain code |
| Boundaries | Controllers, form requests, actions/services, repositories, policies, events/listeners |
| Conventions | Namespace layout, whether a domain/module folder exists, test layout |
| Config | `env()` outside `config/`, cache state, per-environment overrides |
| Acceptance | A failing HTTP test or a `route:list` diff that proves the change |

```bash
php artisan route:list -vv --path=<segment>
php artisan about
rg -n "app\(|App::make|resolve\(" app/
rg -n "\->(bind|singleton|scoped|instance)\(" app/Providers
```

Stop and report if the Laravel version or provider ownership is unknown.

## Workflow

1. **Discover.** Read `composer.json`/lock, `bootstrap/app.php` (or `Kernel.php`), route files, providers and `config/`.
2. **Trace the route.** Capture the middleware stack and action for the target endpoint with `route:list -vv`.
3. **Map resolution.** For each class the controller receives, find where it is bound and whether the lifetime is transient, singleton or scoped. Check provider `register`/`boot` order.
4. **Change one boundary.** Move orchestration into an action or service with an explicit interface, fix middleware order, or correct a binding. Keep controllers thin and remove `app()` calls from domain code.
5. **Handle failure paths.** Confirm validation errors, authorization denials and missing models return the documented status and shape.
6. **Verify with HTTP tests.** Exercise success and failure through the real middleware stack; swap the container only for external dependencies.
7. **Report.** State the route stack, binding changes, test commands and observed responses, plus what cached config or routes could hide.

### Where does this logic belong?

| Place | Use when | Avoid |
|---|---|---|
| Controller | Thin HTTP adaptation: validate, authorize, call one collaborator, return a resource | Any query building, transaction or branching business rule |
| Form request | Input validation and boundary authorization (`authorize()`) | Returning transformed domain objects |
| Action (single-purpose class) | One use case with a clear name and one public method | Sharing mutable state across calls |
| Service (multi-method) | Several related operations over one domain, with injected collaborators | Becoming a god object that wraps everything |
| Repository | Genuinely swappable storage, or complex query assembly reused across callers | A thin wrapper that just forwards every Eloquent method |
| Eloquent model | Relationships, casts, scopes and small domain methods | Hiding heavy orchestration or HTTP concerns |
| Event + listener | Side effects that can be queued or are cross-cutting | Using events to hide a required return value |
| Job | Work that can leave the request | Relying on the request's in-memory state |

### Repository versus Eloquent

Eloquent is already a repository and unit of work. Introduce a repository interface only when you need to swap the storage in tests, enforce a query boundary, or reuse a complicated query across callers. A repository that mirrors every Eloquent method adds indirection without a seam. If you do add one, bind the interface in a provider and inject it by constructor type-hint.

### Container lifetimes

| Binding | Lifetime | Use for | Risk |
|---|---|---|---|
| `bind` | New instance each resolve | Stateless collaborators | None major |
| `singleton` | One per process | Config, clients, expensive shared state | Holds request state across requests/workers |
| `scoped` | One per request/job lifecycle | Request-scoped state in Octane or workers | Needs a real lifecycle boundary |
| `instance` | Pre-built object | Fakes and already-constructed services | Hidden coupling to construction |

A singleton that stores the current user or request is a classic cross-request leak. Prove it with two sequential requests in one test process.

## Correctness, security and operations

- **Provider order.** `register` runs for all providers before any `boot`. A binding that depends on another provider's binding must be registered after it, or moved to `boot`.
- **No side effects in `register`.** No database, request or filesystem reads there; they break console commands and `config:cache`.
- **Middleware order is security.** Auth before authorization before throttling. Never remove middleware to make a test pass; fix the policy or the test.
- **Bind interfaces, inject by type.** Constructors take the interface; only providers name the concrete class.
- **Transactions have one owner.** Put `DB::transaction` in the action or service, not split across controller and job.
- **Policies at the boundary.** `authorize()` in a form request or a `$this->authorize()` call, not scattered conditionals.
- **Cached config and routes.** Verify the change with `config:cache`/`route:cache` in place, not only in dev.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Stale caches | Cached and uncached behaviour differ | `optimize:clear`, rebuild, re-test |
| Binding scope error | State leaks between requests or jobs | Change to `scoped`; test two lifecycles |
| Middleware order surprise | `route:list -vv` shows auth after a terminating step | Reorder in `bootstrap/app.php`; add an integration test |
| Fat controller / service locator | `app()` calls in domain code; untestable branches | Extract an action with constructor injection |
| Provider side effects | Artisan commands or caching touch the database | Move to `boot` or a lazy service |
| Hidden security check in `withoutMiddleware` | Test passes but production denies or, worse, allows | Restore the middleware; fix the policy and add a denial test |

Container and routing recovery details are in [container and providers](references/container-and-providers.md); the family-wide diagnostic catalogue is in the `laravel` skill's failure-modes reference.

## Verification and completion criteria

```bash
php artisan route:list -vv --path=<segment>
php artisan config:cache && php artisan test --filter=<TestName>
./vendor/bin/pint --test
./vendor/bin/phpstan analyse
```

Add task-specific evidence:

- an HTTP test that hits the route through the real middleware stack (success, validation failure, 403, 404);
- a test proving the interface resolves to the intended implementation;
- a two-request test proving a binding does not leak state;
- `route:list` output for the changed group.

Complete when the Laravel version, route stack, each binding and its lifetime, the owning service boundary, and the executed evidence are all recorded, and any behaviour hidden by cached config or routes is listed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `laravel` — framework entry point, skeleton and version discovery.
- `laravel-data` — Eloquent, migrations, transactions and query performance.
- `laravel-security` — policies, gates, validation, sessions and auth.
- `laravel-background` — queued work once the service boundary is defined.
- `laravel-frontend-deploy` — Blade/Inertia and deployment.
- `backend`, `backend-architecture`, `backend-http-api`, `backend-validation`; `database`, `database-transactions`; `authentication`, `authentication-authorization`; `testing`; `php` (planned).

## External recommendations

None. Laravel's documentation defines the framework behaviour and no optional external skill is required. First-party fallback: this skill, its references and the `laravel` family entry.

## Sources

- Laravel, *Service Container* (binding types, contextual binding, attributes). https://laravel.com/docs/13.x/container — accessed 2026-12-08.
- Laravel, *Service Providers* (`bootstrap/providers.php`, `register`/`boot`, deferred providers). https://laravel.com/docs/13.x/providers — accessed 2026-12-08.
- Laravel, *Routing* (groups, middleware, model binding, `route:list`). https://laravel.com/docs/13.x/routing — accessed 2026-12-08.
- Laravel, *Release Notes* (Laravel 13 requires PHP 8.3). https://laravel.com/docs/13.x/releases — accessed 2026-12-08.
- PHP, *Supported Versions*. https://www.php.net/supported-versions.php — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Routing and middleware](references/routing-and-middleware.md) | Designing route groups, middleware priority, model binding and route caching |
| [Container and providers](references/container-and-providers.md) | Choosing binding lifetimes and reasoning about provider order |
| [Service boundaries](references/service-boundaries.md) | Deciding controller vs action vs service vs repository, DTOs and event placement |
| [Testing](references/testing.md) | Writing HTTP, container and middleware tests that exercise the real stack |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
