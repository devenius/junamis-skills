# Authorization and CORS

## Policy building blocks

```csharp
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("orders.write", policy => policy
        .RequireAuthenticatedUser()
        .RequireClaim("scope", "orders.write"));

    options.AddPolicy("employee.mfa", policy => policy
        .RequireRole("Employee")
        .AddRequirements(new MfaRequirement()));

    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});
```

- `RequireClaim(type, params values)` passes when any listed value matches.
- `RequireRole` checks role claims; role names are case-sensitive.
- `RequireAssertion` is convenient but hides intent; prefer a requirement for anything reused or tested.
- Fallback policy protects endpoints without metadata, including ones added later. It also affects static files, health checks and error endpoints; mark those anonymous explicitly with a justification.
- `[AllowAnonymous]` and `.AllowAnonymous()` bypass authorization middleware entirely.
- Policy names are strings; a typo fails at request time unless a startup test enumerates policies.

## Custom requirements

```csharp
public sealed record MfaRequirement : IAuthorizationRequirement;

public sealed class MfaHandler(IHttpContextAccessor accessor)
    : AuthorizationHandler<MfaRequirement>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context, MfaRequirement requirement)
    {
        if (context.User.HasClaim("amr", "mfa")) context.Succeed(requirement);
        return Task.CompletedTask;
    }
}
```

Register the handler as scoped (`AddScoped<IAuthorizationHandler, MfaHandler>()`) when it depends on request state.

## Resource-based authorization

Route ids are not ownership proof. Load the resource and authorize against it:

```csharp
var order = await db.Orders.FindAsync(id);
if (order is null) return NotFound();

var result = await authorization.AuthorizeAsync(User, order, "orders.read");
if (!result.Succeeded) return Forbid();

return Ok(order);
```

Prefer returning `404` for resources the caller must not know exist, and `403` when existence is not sensitive. Never compare an id from the route with an id from the client as the only check.

## Endpoint coverage

- Minimal APIs: `.RequireAuthorization("policy")`, route-group metadata, `.AllowAnonymous()`.
- Controllers: `[Authorize(Policy = "...")]` on the controller or action, `[AllowAnonymous]` overrides.
- A route group policy covers only endpoints added to that group.
- Enumerate endpoints in a test and assert each has an expected policy or is explicitly anonymous:

```csharp
var endpoints = app.Services.GetRequiredService<EndpointDataSource>()
    .Endpoints.OfType<RouteEndpoint>();
foreach (var endpoint in endpoints)
{
    var authorize = endpoint.Metadata.GetOrderedMetadata<IAuthorizeData>();
    // assert against an allowlist of public routes
}
```

## CORS

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("spa", policy => policy
        .WithOrigins("https://app.example.test")
        .WithMethods("GET", "POST", "PUT", "DELETE")
        .WithHeaders("content-type", "authorization", "x-csrf-token")
        .WithExposedHeaders("x-request-id")
        .AllowCredentials());
});

app.UseRouting();
app.UseCors("spa");
app.UseAuthentication();
app.UseAuthorization();
```

- `UseCors` must run after routing and before authentication/authorization.
- Origins must not have a trailing slash; scheme, host and port must match exactly.
- `AllowAnyOrigin` + `AllowCredentials` is invalid and insecure. `SetIsOriginAllowed(_ => true)` with credentials is equally unsafe.
- Wildcard subdomain matching trusts every matching host; avoid it when subdomains are user-controlled.
- CORS is enforced by the browser, not the server. It is not a substitute for authentication.
- Preflight is an `OPTIONS` request; verify the response headers with a real `Origin` and `Access-Control-Request-Method`.
- On .NET 11 the CSRF middleware reuses CORS trust only when an origin is allowed and `AllowCredentials` is configured.

## Rate limiting

```csharp
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("api", limiter =>
    {
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.PermitLimit = 100;
    });
});

app.UseRateLimiter();
app.MapGet("/orders", GetOrders).RequireRateLimiting("api");
```

Partition by authenticated user or API key where possible, not only by IP, which can be shared behind a proxy. `UseRateLimiter` runs after routing when endpoint-specific policies are used. A rejected request returns `503` by default unless configured; choose the status deliberately.

## Tests

Build a matrix: anonymous, authenticated without permission, authenticated with permission, disallowed origin preflight, allowed origin preflight, rate-limit exceeded.
