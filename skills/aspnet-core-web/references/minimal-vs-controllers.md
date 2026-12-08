# Minimal APIs versus controllers

Both styles produce endpoints in the same routing and middleware pipeline. Choose by team convention and feature needs, not by ideology, and keep one contract when they coexist.

## Parity table

| Concern | Minimal API | Controller |
|---|---|---|
| Declaration | `app.MapGet("/orders/{id:int}", handler)` | `[HttpGet("{id:int}")] public IActionResult Get(int id)` |
| Grouping | `MapGroup`, extension methods per feature | Controller class, `[Route]`, areas |
| Body binding | Complex parameter, `[FromBody]` | `[FromBody]`, inferred with `[ApiController]` |
| Validation | Explicit filter or `ValidationProblem` | Automatic 400 with `[ApiController]` |
| Authorization | `.RequireAuthorization("policy")`, route-group metadata | `[Authorize]`, `[AllowAnonymous]`, filters |
| CORS | `.RequireCors("policy")` | `[EnableCors]` |
| Filters | `AddEndpointFilter` | Authorization, resource, action, exception, result filters |
| Result | `TypedResults.Ok(dto)`, `Results<Ok<T>, NotFound>` | `Ok(dto)`, `ActionResult<T>` |
| OpenAPI | `AddOpenApi` + `MapOpenApi`, `.WithSummary`, `.Produces` | API explorer + attributes/conventions |
| Versioning | Conventions on route groups or endpoint metadata | `[ApiVersion]`, route constraints |
| Testing | `WebApplicationFactory<Program>` | Same |

## Choosing

Use minimal APIs when the service is small or endpoint-shaped, throughput matters, you want route groups and endpoint filters, or the team prefers explicit handler functions. Use controllers when you need MVC filter pipelines, model-state conventions, Razor views, API conventions, or an existing large controller codebase. Mixed apps are normal; keep serialization options, error shape and authorization policy identical across both.

## Migration checklist

When moving one action:

1. Record the current route template, methods, status codes, content types and error body from a test.
2. Recreate binding sources explicitly.
3. Recreate authorization and CORS metadata; verify with anonymous, forbidden and allowed callers.
4. Recreate validation and the error shape.
5. Recreate filters or replace them with endpoint filters; document behavioural differences.
6. Keep the OpenAPI operation id stable if clients generate code from it.
7. Run the old and new tests against the new endpoint before deleting the old one.

## Filters

| Filter type | Controllers | Minimal API equivalent |
|---|---|---|
| Authorization | `IAuthorizationFilter` | Authorization middleware / `RequireAuthorization` |
| Resource | `IResourceFilter` | Endpoint filter with metadata |
| Action | `IActionFilter` | Endpoint filter around the handler |
| Exception | `IExceptionFilter` | `IExceptionHandler` middleware or endpoint filter |
| Result | `IResultFilter` | Post-processing in an endpoint filter |

Filter order is registration order unless `IOrderedFilter` says otherwise; a filter that short-circuits stops later filters and the action.

## OpenAPI

- Minimal APIs: `builder.Services.AddOpenApi()`, `app.MapOpenApi()`, then `.WithName`, `.WithTags`, `.WithSummary`, `.Produces<T>()`, `.ProducesProblem(status)`.
- Controllers: `AddControllers`, API explorer, `[ProducesResponseType]`, XML comments when enabled.
- Generate the document from the running app, snapshot it, and review the diff with every contract change. Do not hand-maintain a second document.

## Testing both

```csharp
public class OrdersTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Theory]
    [InlineData("/api/orders/minimal")]
    [InlineData("/api/orders/controller")]
    public async Task Invalid_payload_returns_same_problem_shape(string path)
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync(path, new { quantity = 0 });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }
}
```

`Program` must be reachable from the test project: add `public partial class Program { }` at the end of `Program.cs` or use `InternalsVisibleTo`.
