---
name: laravel
description: "Use for broad or mixed Laravel work: discovering the installed Laravel and PHP versions; mapping the skeleton (bootstrap/app.php, bootstrap/providers.php, routes, config); tracing a request through routing, middleware, the container and Eloquent; keeping configuration cache-safe; and selecting among the five Laravel capabilities. Entry point to the Laravel family; it does not replace data modelling, security review, queue engineering or deployment skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: laravel
  category: backend
  kind: framework
---

# Laravel

## Purpose and activation

Laravel is an opinionated PHP framework whose conventions hide a lot of machinery: a service container resolves every controller, a `bootstrap/app.php` file wires routing, middleware and exceptions, and `config/*.php` files are evaluated once and then cached in production. Most defects live where those conventions meet reality — `env()` calls that return `null` after `config:cache`, a route that cannot be cached because it uses a closure, a queue that accepts jobs with no worker to run them, or `$request->all()` written straight into a model.

The outcome is a scoped Laravel change with recorded versions, an explicit request path, one owning capability, and evidence from the paths that usually break: invalid input, denied access, a cached-config boot and a failed background job.

Activate when:

- the request names Laravel but the concern is not yet clear ("make this API production-ready", "our app breaks after deploy");
- skeleton structure, service providers, routing/middleware, configuration and Eloquent interact;
- a change may cross the data, security, background or frontend/deploy boundary and must be routed;
- an upgrade changes Laravel major assumptions (skeleton layout, Eloquent APIs, queue drivers, Vite integration);
- the same symptom could belong to application code, cached config, a missing worker or the container.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a single route change.

Version anchor, verified on 2026-12-08: Laravel 13 is the current major (13.45.0, released 2026-12-01) and requires PHP 8.3–8.5. Laravel 12 (12.75.0) still receives security fixes until 2027-02-24 and accepts PHP 8.2–8.5. Laravel 11 and earlier are out of support. PHP itself supports branches 8.2–8.6 on this date; PHP 8.6.0 was released 2026-11-19. These are orientation points, not the project's versions: always read `composer.json`/`composer.lock` and run `php artisan --version`.

## When not to use

- **Schema, migrations, indexes, transactions or query performance**: use `laravel-data`; this family only wires Eloquent at the entry level.
- **Authentication, authorization, policies, sessions, CSRF hardening or mass-assignment review**: use `laravel-security`.
- **Queues, jobs, events, mail, scheduler, Horizon or worker operations**: use `laravel-background`.
- **Blade/Inertia assets, Vite build pipeline or production topology**: use `laravel-frontend-deploy`.
- **Container bindings, middleware ordering, route grouping or service-layer design as the whole task**: use `laravel-architecture`.
- **PHP language, typing, Composer packaging or an extension**: use `php` (planned) and record the gap rather than inventing language guidance.
- **Generic HTTP contract design, database engine behaviour or deployment**: use `api-design*`, `database*` or `devops*`.
- **A live incident**: stabilize and roll back with `reliability-incident-response` first; resume design after recovery.

## Project discovery

Record evidence; a tutorial memory of "a typical Laravel app" is not evidence. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Versions | `php artisan --version`, `php -v`, `composer show laravel/framework`, `composer.json` `require` block and `composer.lock` |
| Skeleton | Presence of `bootstrap/app.php`, `bootstrap/providers.php`, `routes/`, `app/Http/Kernel.php` (Laravel 10 and earlier), `config/` |
| Routing | `php artisan route:list`, the route files loaded by `withRouting`, group prefixes and middleware aliases |
| Middleware | `bootstrap/app.php` `withMiddleware`, or `Kernel.php` on older versions; global, group and route stacks |
| Providers | `bootstrap/providers.php` or `config/app.php` `providers`; each provider's `register`/`boot` split and deferral |
| Container | Interface bindings, singletons, scoped bindings, contextual binding, `App::make` calls in domain code |
| Eloquent | Models, `$fillable`/`$guarded`, casts, relationships, factories and the default connection |
| Configuration | `.env.example` key names (never values), `config/*.php`, `env()` usage outside `config/`, cache state |
| Frontend | Blade layouts and components, `@vite` usage, `vite.config.*`, Inertia presence |
| Background | `config/queue.php` default connection, jobs directory, failed-jobs table, scheduler entry |
| Quality gates | The exact test, static-analysis, lint and cache commands CI runs (`php artisan test`, Pest or PHPUnit) |
| Acceptance | One observable check: a failing feature test, a `route:list` row, a request/response pair or a cache-enabled boot |

Read-only discovery commands (run in the project environment; if PHP is unavailable, report "not run"):

```bash
php artisan --version
php artisan about
php artisan route:list
php artisan about --only=environment   # key names only; never print secrets
rg -n "env\(" app/ routes/ resources/
rg -n "withMiddleware|withRouting|withProviders" bootstrap/app.php
```

If the Laravel version, the PHP version or the deployment shape cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which user or caller must complete which task, and how success is observed.
2. **Inventory the runtime.** Complete the discovery table. Confirm the Laravel major and PHP version before using any skeleton, Eloquent or queue idiom.
3. **Trace one request.** Follow a representative write from route to middleware to controller to service to Eloquent to response. Mark validation, authorization, transaction scope, side effects and serialization.
4. **Classify the change.** Decide whether it is architecture, data, security, background or frontend/deploy. Name the siblings deliberately not loaded.
5. **Choose conventions.** Prefer framework-native route resources, form requests, API resources, policies, jobs and configuration over custom plumbing.
6. **Implement the smallest change.** Keep configuration in `config/`; avoid touching unrelated providers, migrations or middleware.
7. **Clear and rebuild caches.** Run the project's documented cache commands and verify with caches enabled, not only in local dev.
8. **Verify and report.** Run the narrow test, `route:list` for the new route, a real request with valid and invalid input, and check logs for swallowed exceptions.

### Child selection

All five children are ready and independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `laravel-architecture` | Container bindings, provider order, route groups, middleware priority, controllers/actions/services or policies at the boundary dominate | The defect is schema, query or worker behaviour | `laravel-data`, `laravel-background` |
| `laravel-data` | Eloquent models, relationships, migrations, seeders, transactions, query shape or indexes dominate | The task is routing or container wiring | `database`, `database-transactions` |
| `laravel-security` | Auth guards, policies/gates, validation of untrusted input, sessions, CSRF, mass assignment or hardening dominate | The question is generic protocol design | `authentication`, `security` |
| `laravel-background` | Queues, connections, jobs, retries/backoff, idempotency, failed jobs, scheduling, Horizon or worker restarts dominate | Work is synchronous and must finish in the request | `backend-background-work` |
| `laravel-frontend-deploy` | Blade/Inertia views, asset build, Vite, environment promotion, optimization or release topology dominate | Only one server-side endpoint changes | `vite`, `devops-deployment` |

### Cross-domain selection

Add these only when the task genuinely needs them.

| Skill | Load when |
|---|---|
| `php` (planned) | Language semantics, typing, Composer or an extension is the actual blocker; record the gap |
| `frontend` | The concern is markup, accessibility or UI behaviour independent of Laravel |
| `vite` | The asset pipeline itself (plugins, entrypoints, build output) is the task |
| `database` | Engine-level schema design, query plans or isolation behaviour are needed |
| `devops` | Process supervision, containers, CI or infrastructure own the change |

## Correctness, security and performance

- **Configuration is cached.** After `config:cache`, `env()` outside `config/*.php` returns `null`. Read environment values only inside config files and consume them with `config()`.
- **Routes must be cacheable.** `route:cache` fails on closures and duplicate route names; use controller actions and unique names.
- **Validate at the edge, shape at the exit.** Use form requests and `$request->validated()`, never `$request->all()`, and return API resources rather than raw models.
- **Escape output.** Blade `{{ }}` escapes; `{!! !!}` does not. Treat rich text with a sanitiser rather than trusting the stored field.
- **Authorize at the resource.** Middleware authenticates; policies and gates decide per-object access. Route-model binding yields a 404 for a missing model, not a 403 for a forbidden one.
- **One write, one transaction owner.** Keep transaction scope in a service or action, not sprinkled across controller and job.
- **Queues are at-least-once.** A dispatched job can run twice; make side effects idempotent before enabling retries (owned by `laravel-background`).
- **Version-dependent advice.** The Laravel 11+ slim skeleton moved middleware/exception registration into `bootstrap/app.php` and provider registration into `bootstrap/providers.php`; Laravel 10 and earlier used `app/Http/Kernel.php` and `config/app.php`. Confirm which applies.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Config cache drift | Works locally, breaks after `config:cache`; `env()` returns `null` | Move reads into `config/*.php`, rebuild the cache and re-test with caches enabled |
| Route cache breakage | `route:cache` errors or production loses a route | Replace closures with controller actions, make route names unique, rebuild |
| Mass assignment | A request can set `is_admin` or `tenant_id` | Use explicit `$fillable` or `validated()` data only; add a regression test |
| Unescaped output (XSS) | `{!! !!}` renders user content | Escape by default; sanitise allowed rich text |
| Queue illusion | Jobs enqueue but nothing processes; failed-jobs table grows | Supervise a worker and handle failures (`laravel-background`) |
| Stale container binding | A concrete class is resolved instead of the bound interface | Check provider order and cached config (`laravel-architecture`) |
| Destructive command | `migrate:fresh`, `db:wipe` or seeders run against a shared database | Guard by environment, confirm explicitly, never run against production |
| Debug exposure | `APP_DEBUG=true` on a shared environment | Treat as a security incident; diagnose from logs instead |

The diagnostic catalogue with commands and recovery evidence is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
php artisan route:list --path=<segment>
php artisan config:cache && php artisan config:clear
php artisan test --filter=<TestName>
./vendor/bin/pint --test        # or the project's formatter
./vendor/bin/phpstan analyse    # or the project's static analysis
```

Add task-specific evidence, adjusted to the project:

- a feature test covering success, validation failure and denied access through the real middleware stack;
- a `route:list` row showing the URI, name, action and middleware for the changed endpoint;
- a boot with cached config and routes, proving the change survives `config:cache`/`route:cache`;
- for background work, a duplicate-delivery or failed-job observation rather than "it dispatched".

Complete when:

- Laravel and PHP versions are recorded with evidence;
- the skeleton variant (slim `bootstrap/app.php` or legacy `Kernel`) is identified;
- one request path was traced end to end, including failure and denial;
- the owning child and deliberately unloaded siblings are named;
- configuration, authorization and transaction ownership are explicit;
- checks that ran are reported with their result, and unrun checks are labelled;
- cached-config, worker and production-only behaviour that was not exercised is listed as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `laravel-architecture`, `laravel-data`, `laravel-security`, `laravel-background`, `laravel-frontend-deploy` — select with the table above.
- `backend`, `backend-architecture`, `backend-http-api`, `backend-validation`, `backend-data-access`, `backend-background-work` — server-side context Laravel implements.
- `database`, `database-migrations`, `database-transactions`; `authentication`, `authentication-authorization`; `security`, `security-secrets`; `testing`; `vite`, `frontend`; `devops`, `devops-deployment`; `observability-logging`.
- `php` (planned) and `message-queues-consumers` (planned) — record the gap rather than inventing the guidance.

## External recommendations

None. This family uses official Laravel and PHP documentation plus the first-party skills above; no external skill is installed, bundled, required or implied. First-party fallback: this family, its references and the selected child.

## Sources

- Laravel, *Release Notes* (Laravel 13 requires PHP 8.3; support policy; Laravel 13 released 2026-03-17). https://laravel.com/docs/13.x/releases — accessed 2026-12-08.
- Laravel, *Routing* (default route files, `bootstrap/app.php`, groups, model binding, `route:list`). https://laravel.com/docs/13.x/routing — accessed 2026-12-08.
- Laravel, *Service Providers* (`bootstrap/providers.php`, `register`/`boot`, deferred providers). https://laravel.com/docs/13.x/providers — accessed 2026-12-08.
- Laravel, *Service Container* (`bind`, `singleton`, `scoped`, contextual binding, attributes). https://laravel.com/docs/13.x/container — accessed 2026-12-08.
- Laravel, *Queues* (connections versus queues, drivers, `queue:work`, failed jobs, Supervisor). https://laravel.com/docs/13.x/queues — accessed 2026-12-08.
- PHP, *Supported Versions* (8.2–8.6 support windows on 2026-12-08). https://www.php.net/supported-versions.php — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Skeleton and bootstrap](references/skeleton-and-bootstrap.md) | Mapping `bootstrap/app.php`, providers, the container and the request lifecycle |
| [Routing and middleware](references/routing-and-middleware.md) | Designing route groups, model binding, middleware order and route caching |
| [Configuration and environment](references/config-and-environment.md) | Fixing `env()` misuse, cache drift, per-environment overrides and secret handling |
| [Failure modes](references/failure-modes.md) | A Laravel symptom needs a cause, a detection command and a safe recovery path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim, or recording review evidence |
