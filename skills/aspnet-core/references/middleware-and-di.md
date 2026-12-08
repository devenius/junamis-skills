# Middleware and dependency injection

## Pipeline semantics

Middleware is a nested chain. Each component runs code before `await next(context)`, decides whether to call next, and may run code after it returns. A component that does not call next is terminal. The response travels back out in reverse order.

`Run` is always terminal. `Map` branches on a path prefix and strips the matched segments into `PathBase`. `MapWhen` branches on a predicate and does not rejoin. `UseWhen` rejoins when the branch has no terminal middleware.

Never call next after the response has started. Check `HttpResponse.HasStarted` before writing status or headers in a wrapper.

## Effective order

Write the order that actually executes, including middleware injected automatically:

```
forwarded headers            (behind a proxy)
exception handler / developer exception page
HSTS
HTTPS redirection
static files
routing
cors
authentication
authorization
antiforgery / automatic CSRF
rate limiter / output cache (as required)
endpoints
```

Rules that matter:

- `UseCors` after `UseRouting` and before `UseAuthentication`/`UseAuthorization`.
- `UseAuthentication` before `UseAuthorization`.
- Antiforgery after authentication and authorization, before endpoints.
- `UseRateLimiter` after routing when using endpoint-specific limiters.
- Exception handling earliest, so it wraps everything that can throw.
- Forwarded headers before anything that reads scheme, host or client IP.

`WebApplication` inserts routing, authentication and authorization automatically when the corresponding services exist and the developer did not add them. Adding one explicitly changes where the automatic one would have gone, so re-derive the order after any edit.

## Diagnosing order

- Reproduce with a request that exposes the order: an unauthenticated call (401 versus redirect), an `OPTIONS` preflight (CORS headers present or absent), or an endpoint that throws (HTML error page versus `ProblemDetails`).
- Add a temporary terminal middleware that prints `HttpContext.GetEndpoint()?.DisplayName` and the response status; remove it before committing.
- Inspect `IEndpointConventionBuilder` metadata for authorization and CORS policies rather than assuming attributes applied.

## Service lifetimes

| Lifetime | Created | Use for |
|---|---|---|
| Singleton | Once per application | Stateless services, caches, options, `IHttpContextAccessor` |
| Scoped | Once per request scope | `DbContext`, request-bound services, unit-of-work |
| Transient | Per resolution | Lightweight stateless helpers; avoid in hot loops |

Captive dependency: a singleton resolves a scoped service once and holds it forever. Symptoms are stale data, cross-request leakage and intermittent concurrency exceptions on a `DbContext`.

Enable validation in non-production:

```csharp
builder.Host.UseDefaultServiceProvider(options =>
{
    options.ValidateScopes = true;
    options.ValidateOnBuild = true;
});
```

Recovery: move the scoped dependency into the consuming method's scope, inject `IServiceScopeFactory` and create a scope explicitly, or make the singleton depend only on singletons. Never store `HttpContext` in a singleton.

## Background work

`IHostedService`/`BackgroundService` are singletons. Create a scope per unit of work:

```csharp
using var scope = _scopeFactory.CreateScope();
var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
```

Propagate the `stoppingToken` and keep shutdown bounded by `HostOptions.ShutdownTimeout`.

## Keyed, open-generic and factory registrations

- Prefer constructor injection; service locator hides dependencies and defeats validation.
- Use `AddDbContextPool` only when the context has no per-request state that leaks between requests.
- `TryAdd*` prevents duplicate registrations; `Add*` appends and the last registration wins for a single-service resolution.
- Register filters and handlers as scoped when they depend on request state.

See [sources](sources.md) for the middleware documentation version.
