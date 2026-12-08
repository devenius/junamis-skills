# Routing and middleware as architecture

## When to load this reference

Load when the shape of the route table or the middleware pipeline is the design question: grouping, prefixes, names, priority, binding scope or cacheability.

## Reading the current shape

```bash
php artisan route:list -vv --path=<segment>
php artisan route:list --except-vendor
```

The `-vv` output expands middleware groups into individual middleware, which is the only reliable way to see what actually runs. A route that "has auth" may also pass through a terminating middleware that logs or mutates after the response.

## Group composition

```php
Route::prefix('v1')
    ->name('api.v1.')
    ->middleware(['auth:sanctum', 'throttle:api'])
    ->group(function () {
        Route::apiResource('orders', OrderController::class)
            ->scopeBindings();
    });
```

Nested groups merge attributes: middleware and `where` constraints combine, while URI and name prefixes append. Understand the merge before duplicating `middleware()` on every route.

## Middleware priority

Some middleware must run in a fixed relative order regardless of how a route lists them: for example, `SubstituteBindings`, auth, throttling. The framework keeps a priority list; in Laravel 11+ you adjust it in `bootstrap/app.php` `->withMiddleware(function (Middleware $middleware) { $middleware->priority([...]); })`. In Laravel 10 and earlier it lives on the kernel.

Rules of thumb:

- Authentication establishes identity; authorization consumes it. Auth first.
- Throttling should usually run after auth so the limit can key on the user, not only the IP.
- A middleware that short-circuits (returns a response) stops everything after it. Put cheap rejection early, but never before the check that must reject it.

## Middleware that changes state

Prefer middleware for cross-cutting concerns (auth, throttling, trusted proxies, locale) and keep domain rules in the handler or a policy. A middleware that does a database write or business decision is hard to test alone and easy to reorder by accident.

Terminable middleware (`terminate()`) runs after the response is sent. Never put correctness-critical work there; the client already has a response.

## Model binding and scope

- Implicit binding resolves a typed parameter by primary key and 404s when absent.
- `{order:number}` or `#[RouteKey]` resolves by another column.
- Nested bindings auto-scope on custom keys; `->scopeBindings()` forces it generally.
- `->withTrashed()` includes soft-deleted rows; decide deliberately.
- Binding gives you the object; a policy still decides access. A 403 requires an existing object.

## Versioning the API

Choose one mechanism (URI prefix, header, or media type) and apply it consistently. A URI prefix (`v1`) is the easiest to see in `route:list` and to cache. Whatever you choose, keep deprecated routes alive long enough for clients and document the removal date; a version bump that silently changes a response shape is not a version.

## Route caching

`route:cache` fails on closures and duplicate names. Treat cacheability as a design constraint: controller actions, unique names, no runtime-dependent registration. Test `php artisan route:cache` in CI before it surprises you in production.
