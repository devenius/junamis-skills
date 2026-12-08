# Skeleton, bootstrap and the request lifecycle

## When to load this reference

Load when you need to explain where a Laravel application is wired: which file registers routes, middleware, providers and exception handling, and how a request flows from entry point to response. Load it before changing bootstrap code, adding a provider or debugging "works in one environment only".

## Two skeleton generations

Laravel 11 introduced a slim skeleton. The difference matters because half the tutorials on the internet describe the older layout.

| Concern | Laravel 10 and earlier | Laravel 11+ (including 13) |
|---|---|---|
| HTTP kernel | `app/Http/Kernel.php` with `$middleware`, `$middlewareGroups`, `$middlewareAliases` | Configured in `bootstrap/app.php` via `->withMiddleware(...)` |
| Console kernel | `app/Console/Kernel.php` | `routes/console.php` plus `->withCommands(...)` |
| Exception handling | `app/Exceptions/Handler.php` | `->withExceptions(...)` in `bootstrap/app.php` |
| Provider list | `config/app.php` `providers` array | `bootstrap/providers.php` |
| Route registration | `RouteServiceProvider` | `->withRouting(...)` in `bootstrap/app.php` |
| Default middleware groups | Kernel properties | Framework defaults, adjusted fluently |

Discover which applies before advising. `app/Http/Kernel.php` existing means the legacy layout; `bootstrap/providers.php` means the slim one.

## `bootstrap/app.php`

The modern entry point is a fluent builder:

```php
return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // append, prepend, alias, priority
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // render, report, dontReport
    })
    ->create();
```

Read it first. It is the single place that decides what a request passes through, and it is frequently the file that differs between environments.

## Service providers

- `register()` runs first for every provider. It should only bind into the container. Never register routes, listeners or anything that depends on another service there.
- `boot()` runs after all providers have registered, so every binding is available. Put view composers, macros, event listeners and route configuration here.
- `bootstrap/providers.php` returns the provider class list. Order matters when one provider depends on another's binding.
- Deferred providers implement `DeferrableProvider` and declare `provides()`; they load only when one of their bindings is resolved. Use them for purely binding-only providers.

A provider that queries the database or reads the request in `register()` breaks console commands and `config:cache`. Detect it by running `php artisan about` or `php artisan config:cache` with no web request.

## The request lifecycle in order

1. `public/index.php` loads the Composer autoloader and bootstraps the application.
2. The HTTP kernel (or the slim equivalent) resolves the request through the container.
3. Global middleware runs, then the route's middleware group, then route middleware.
4. Route-model binding resolves typed parameters (404 if missing).
5. The route action is resolved through the container and invoked.
6. The response travels back out through the middleware in reverse; terminable middleware runs after it is sent.
7. Exceptions are rendered or reported by the exception handler configured in `bootstrap/app.php`.

## Where things live in a default app

| Concern | Location |
|---|---|
| Controllers | `app/Http/Controllers` |
| Requests | `app/Http/Requests` |
| Middleware | `app/Http/Middleware` |
| Resources/API transformers | `app/Http/Resources` |
| Models | `app/Models` |
| Providers | `app/Providers` |
| Jobs/events/listeners | `app/Jobs`, `app/Events`, `app/Listeners` |
| Policies | `app/Policies` |
| Config | `config/*.php` |
| Routes | `routes/web.php`, `routes/api.php`, `routes/console.php` |
| Migrations/seeders | `database/migrations`, `database/seeders` |
| Views | `resources/views` |
| Tests | `tests/Feature`, `tests/Unit` |

## Bootstrap failure signatures

| Symptom | Likely cause | First check |
|---|---|---|
| Works with `php artisan serve`, fails under the web server | Document root not `public/`, or permissions on `storage/`/`bootstrap/cache` | Server config and directory ownership |
| `Target class does not exist` after deploy | Cached config or a stale autoloader | `composer dump-autoload`, `php artisan optimize:clear` |
| Binding resolves to a concrete class | Provider not registered, or config cached from before the binding | `bootstrap/providers.php` and cache state |
| Console command fails but HTTP works | Side effect in a provider's `register()` | Provider `register` bodies |

## Safety

Never edit bootstrap files on a production host without a rollback. Do not disable providers or middleware to "make it boot"; find the failing dependency. If the Laravel major is unknown, stop: the layout differs and advice based on the wrong skeleton wastes work.
