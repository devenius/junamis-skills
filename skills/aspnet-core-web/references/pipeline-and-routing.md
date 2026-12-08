# Pipeline and routing

## Middleware mechanics

- A component runs before and after `await next(context)`. Not calling next makes it terminal.
- `Run` is always terminal; `Use` may call next; `Map` branches on a path prefix and moves the prefix into `PathBase`; `MapWhen` branches on a predicate without rejoining; `UseWhen` rejoins when the branch is not terminal.
- Do not call next after the response has started. `HttpResponse.HasStarted` is the check; writing status or headers afterwards throws.
- Exception-handling middleware must be early enough to wrap everything that can throw.

## Automatic middleware

`WebApplication` adds middleware when the corresponding services exist and the developer did not add it explicitly:

- developer exception page first in `Development`;
- `UseRouting` when endpoints are configured;
- `UseAuthentication` immediately after routing;
- `UseAuthorization` next;
- `UseEndpoints` at the end;
- on .NET 11, automatic CSRF protection runs after authentication and authorization.

An explicit `UseAuthentication`/`UseAuthorization` call relocates the middleware to that point. Re-derive the order after every edit.

## Ordering reference

| Position | Middleware | Symptom when misplaced |
|---|---|---|
| Before everything | Forwarded headers | Wrong scheme/host/client IP behind a proxy |
| Early | Exception handler / developer exception page | Errors escape as raw 500s or truncated bodies |
| After exception handling | HSTS, HTTPS redirection | Insecure redirects; HSTS missing |
| Before routing | Static files (usually) | Unnecessary routing work; static requests intercepted |
| Before endpoint matching | Routing | `GetEndpoint()` is null for auth/CORS metadata |
| After routing, before auth | CORS | Preflight misses headers; browser blocks the real request |
| After CORS | Authentication | `User` is anonymous when policies run |
| After authentication | Authorization | 401 instead of 403, or policies evaluated without identity |
| After authorization | Antiforgery / CSRF | Form posts rejected with 400, or unprotected writes |
| After routing | Rate limiter (endpoint-specific) | Endpoint limiter metadata not applied |
| Last | Endpoints | Unreachable handlers |

## Route matching and generation

- Templates support literals, parameters `{id}`, optional `{id?}`, catch-all `{*path}`, defaults and constraints (`{id:int}`, `{slug:alpha}`, `:minlength(3)`).
- Precedence is by specificity, but a literal segment is always safer than relying on precedence. Declare `/orders/me` before `/orders/{id}` and test both.
- Route groups (`MapGroup("/api/v1")`) apply prefixes, tags, filters, authorization and metadata to everything added to the group. An endpoint added outside the group is not covered.
- `[ApiController]` + attribute routing is required for controller API conventions; conventional routes are still valid for MVC pages.
- Link generation uses `LinkGenerator` or `IUrlHelper`; a changed route name or template silently breaks clients.

## Endpoint metadata

Authorization, CORS, rate limiting and OpenAPI conventions are endpoint metadata. Inspect it rather than assuming an attribute applied:

```csharp
app.Use(async (context, next) =>
{
    var endpoint = context.GetEndpoint();
    var policies = endpoint?.Metadata.GetOrderedMetadata<IAuthorizeData>();
    // log names only, never tokens
    await next(context);
});
```

## Short-circuiting

`app.MapGet("/health", () => "ok").ShortCircuit()` skips middleware registered after routing. Use it for probes and static endpoints that need no auth, logging or rate limiting. Use `UseWhen` when a branch must rejoin the main pipeline.

## Testing the order

Assert observable behaviour: an anonymous request to a protected route (401 or redirect), an `OPTIONS` preflight (CORS headers), a handler that throws (`ProblemDetails` versus HTML), and a POST without an antiforgery token when cookie auth is used. Order is only proven by what the client observes.
