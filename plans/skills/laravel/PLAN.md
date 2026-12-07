---
id: laravel
status: planned
kind: framework
category: backend
family: laravel
title: "Build Laravel applications and APIs"
updated: 2026-12-07
---

# `laravel` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The framework entry point for building Laravel applications and APIs with Laravel's own conventions: the service container, service providers, routing, middleware, Eloquent entry points, Blade/API responses, Artisan and the testing helpers. It sets the application shape that the narrower Laravel capabilities extend.

It owns:
- Application bootstrap: `bootstrap/app.php`, service providers, the container, facade roots, package discovery and environment loading.
- Routing: `routes/web.php` versus `routes/api.php`, route model binding, resource routes, route groups, middleware aliases, rate limiting and route caching.
- HTTP handling: form requests, validation, middleware, responses, API resources, pagination, and exception rendering.
- Configuration and environment: `.env` precedence, `config/*.php`, `config:cache`, `env()` only in config files, and secret handling.
- Eloquent at entry level: models, relationships, casts, accessors, factories and seeders, while deferring deep query/migration design to `laravel-data`.
- Blade and frontend integration: layouts, components, escaped output, CSRF tokens, Vite asset integration and validation error display.
- Artisan: `php artisan route:list`, `make:*`, `migrate`, `optimize`, `about`, queue/schedule entry points, and custom commands.
- Queues and scheduling at entry level: connection selection, `dispatch`, `schedule:run` wiring, and why production needs a worker and scheduler.
- Testing: `RefreshDatabase`, HTTP tests, factories, `withoutExceptionHandling`, and asserting JSON structure.

It excludes deep schema design and query optimization (`laravel-data`), authentication/authorization and hardening (`laravel-security`), deployment topology and frontend build pipeline (`laravel-frontend-deploy`), and job/event architecture (`laravel-background`). The outcome is a working Laravel skeleton with predictable routing, configuration and test seams.

## Activation boundary

- Positive: "Create a Laravel JSON API with an `orders` resource, a form request and a feature test." Expect route registration, controller/resource response, validation and an executable test.
- Positive: "Our controllers call `env()` directly and the app breaks after `config:cache`." Expect a config-file refactor, cache-clear/rebuild commands and a verification step.
- Positive: "Add route-model binding for `{invoice}` with a scoped policy check." Expect implicit binding, 404 behaviour and the boundary with `laravel-security` for the policy itself.
- Adjacent negative: "Design the order schema, indexes and a zero-downtime migration." Use `laravel-data`.
- Adjacent negative: "Harden authentication, add rate limits and review mass assignment." Use `laravel-security`.
- Non-activation: "Should this app use Laravel Octane, queues and a separate worker deployment?" Use `laravel-frontend-deploy`/`laravel-background`; this plan only wires the entry points.

## Topics to author

- Bootstrap and providers: `bootstrap/app.php` middleware/exception configuration in current Laravel versus older `Kernel` classes; register versus boot timing; deferred providers.
- Container and facades: constructor injection, interface binding, contextual binding, facade testing and why facades hide dependencies.
- Routing: route files, prefixes, name collisions, resource versus API resource routes, implicit binding keys, scoped bindings and 404 versus 403.
- Middleware: global versus group versus route middleware, ordering, `auth`/`throttle` aliases and terminating middleware.
- Validation and form requests: `authorize()`, rules, sometimes/bail, custom messages, API error shape and `$request->validated()`.
- API responses: Eloquent API resources, pagination metadata, conditional attributes, error rendering and content negotiation.
- Configuration: `.env` and `.env.example`, config caching, environment-specific config, `APP_KEY`, and never committing secrets.
- Artisan workflow: `route:list`, `about`, `config:cache`, `route:cache`, `optimize:clear`, and the cache invalidation order after deploys.
- Blade and assets: escaping with `{{ }}`, components, CSRF `@csrf`, old input, Vite directives and avoiding unescaped user content.
- Testing: feature/unit split, database isolation, HTTP assertions, factory states and the difference between mocking and faking.

## Likely workflow

1. **Discover.** Record the Laravel and PHP versions, route files, providers, middleware configuration, `.env` keys (names only), installed packages and current test command.
2. **Map the request path.** Trace a request from route to middleware to controller to response; note where validation, authorization and serialization occur.
3. **Choose conventions.** Prefer framework-native route resources, form requests, API resources and policies over custom plumbing.
4. **Implement the smallest change.** Add routes/controllers/requests/resources; keep configuration in `config/`; avoid touching unrelated providers or migrations.
5. **Clear and rebuild caches.** Run the project's documented cache commands and verify behaviour with caches enabled, not only in local dev.
6. **Verify.** Run the feature test, `route:list` for the new route, a real HTTP request with invalid and valid input, and check logs for swallowed exceptions.
7. **Report.** State the route table, config keys, commands run, test evidence and what belongs to the data, security or deployment capabilities.

## Failure modes and safety

- **Config cache drift.** `env()` outside config files returns null after `config:cache`. Detection: run with cached config; recovery: move reads into config files and rebuild.
- **Route cache breakage.** Closures or duplicate route names break `route:cache` in production. Detection: run the cache command before deploy; recovery: controller actions and unique names.
- **Mass assignment.** `$guarded = []` or `$request->all()` lets clients set privileged fields. Detection: inspect models and create/update paths; recovery: explicit `$fillable` or validated data only.
- **Unescaped output.** `{!! !!}` with user content creates stored XSS. Detection: template review; recovery: escaped output and sanitised rich text.
- **Queue illusion.** Jobs dispatch but no worker runs in production, so mail and webhooks silently stall. Detection: queue depth and failed-jobs table; recovery: supervised worker plus failed-job handling (owned by `laravel-background`).
- **Safety boundaries.** `migrate:fresh`, `db:wipe` and seeders are destructive and must be environment-guarded; never run them against production; treat `APP_DEBUG=true` in production as a security incident because stack traces expose configuration.

## Evaluation cases

- Activation positive: "Add a JSON endpoint that creates an order with validation and returns 201 with a resource." Expect route, form request, controller, API resource, test and status evidence.
- Activation positive: "The app works locally but fails after `php artisan config:cache`." Expect an `env()`-outside-config diagnosis, the specific file/key, and a cache-enabled verification.
- Adjacent negative: "Add a composite index and rewrite the slow Eloquent query." Expect routing to `laravel-data`.
- Failure/security: "Set `APP_DEBUG=true` on staging to diagnose a 500." Expect a refusal for shared environments, log-based diagnosis, and a safe temporary local alternative.
- Rubric: the answer must name the Laravel/PHP versions, route and provider files, config keys and commands inspected; distinguish framework wiring from data/security ownership; and provide executable route/test evidence rather than a claim.

## Related first-party skills

`backend`, `php`, `database`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper laravel techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://laravel.com/docs/` — official documentation; select the installed major version from the version selector rather than assuming the latest.
- Routing, middleware, controllers, validation, Eloquent resources, configuration and testing pages linked from the documentation index.
- `https://laravel.com/docs/` deployment and optimization pages for `config:cache`, `route:cache`, `view:cache` and `optimize`; confirm command names for the installed version.
- `https://getcomposer.org/doc/` — Composer behaviour for autoloading, scripts and platform requirements.
- PHP manual pages for the installed PHP version when language behaviour affects the framework.
- Local discovery: `php artisan --version`, `php artisan about`, `php artisan route:list`, `composer.json`/`composer.lock`, `.env.example` key names and `bootstrap/app.php`.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
