# Routing, middleware and model binding

## When to load this reference

Load when the task is about how a request reaches code: route files, groups, names, middleware ordering, rate limiting, route-model binding or route caching. Deep container and service-layer design belongs to `laravel-architecture`.

## Route files

- `routes/web.php` is loaded with the `web` middleware group: session state, cookie encryption, CSRF protection and `old()`/error flash.
- `routes/api.php` is loaded with the `api` group, is stateless, and gets an automatic `/api` prefix. `php artisan install:api` creates it and installs Sanctum.
- `routes/console.php` holds console commands and the scheduler in modern Laravel.
- `bootstrap/app.php` decides which files load through `->withRouting(...)`; a custom file is registered there, not assumed.

Never put stateful session logic on an API route or CSRF-dependent forms on a stateless one. The middleware group, not the URL, decides that.

## Groups

```php
Route::middleware(['auth', 'throttle:api'])
    ->prefix('v1')
    ->name('api.v1.')
    ->group(function () {
        Route::apiResource('orders', OrderController::class);
    });
```

Nested groups merge: middleware and `where` conditions combine, while name and URI prefixes append. Middleware runs in the order listed within a group, subject to the kernel's priority list.

## Middleware

- **Global** middleware runs on every request; **group** middleware on a bundle; **route** middleware on one route.
- Ordering is significant. Authentication before authorization before throttling is the usual safe shape; a middleware that returns early stops everything after it.
- Terminable middleware does its `terminate()` work after the response is sent; do not put correctness-critical work there.
- In Laravel 11+, register aliases, groups, priorities and appends in `bootstrap/app.php` `->withMiddleware(...)`. In Laravel 10 and earlier, use `Kernel.php`.

The `web` group provides CSRF protection; an HTML form posting to a `web` route must include `@csrf` or it will be rejected with 419.

## Rate limiting

Define named limiters (often in `AppServiceProvider::boot`) with `RateLimiter::for('api', fn ($request) => Limit::perMinute(60)->by($request->user()?->id ?: $request->ip()))` and attach with `throttle:api`. A limiter keyed only by IP punishes NATed clients; key authenticated traffic by user.

## Route-model binding

| Form | Behaviour |
|---|---|
| `Route::get('/users/{user}', fn (User $user) => ...)` | Implicit binding by primary key; 404 when missing |
| `{post:slug}` or `#[RouteKey('slug')]` | Resolve by a custom column |
| Nested `{user}/posts/{post:slug}` | Auto-scopes by convention on custom keys |
| `->scopeBindings()` | Forces child scoping even without a custom key |
| `->withTrashed()` | Includes soft-deleted models in binding |
| `->missing(fn () => ...)` | Custom response when the model is absent |

Binding yields **404** for a missing model. Authorization yields **403** for a model that exists but is forbidden. Conflating them leaks existence; decide deliberately which you return.

Explicit bindings are registered in `Route::model(...)` (usually in a provider's `boot`).

## Route caching

`php artisan route:cache` is a production optimisation with hard constraints:

- no closure routes;
- unique route names;
- no route definitions that depend on runtime state.

Always test the cache command in CI before deploy. A route that works uncached can vanish or error once cached. Clear with `php artisan route:clear` or `optimize:clear`.

## Inspecting the table

```bash
php artisan route:list
php artisan route:list -v          # include middleware
php artisan route:list -vv         # expand middleware groups
php artisan route:list --path=api
php artisan route:list --except-vendor
```

Use the output as evidence in reports: URI, name, action and middleware stack for the changed route.

## Common mistakes

- Duplicate route names silently override each other and break `route:cache`.
- A wildcard route defined before a literal route captures it; declare specific routes first.
- `withoutMiddleware` in a test hides a security check; fix the underlying failure instead.
- Applying `auth` but no policy leaves object-level access open.
- A route group prefix changed without updating clients and named-route generation.
