# Integration tests and containers

## Test project setup

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net11.0</TargetFramework>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.Mvc.Testing" Version="..." />
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="..." />
    <PackageReference Include="xunit" Version="..." />
  </ItemGroup>
</Project>
```

`Microsoft.AspNetCore.Mvc.Testing` copies the app's dependency file, sets the content root to the app project and provides `WebApplicationFactory<TEntryPoint>` over `TestServer`.

Make the entry point reachable:

```csharp
// end of Program.cs
public partial class Program { }
```

or use `InternalsVisibleTo`. Without it the test project cannot reference the implicit `Program` class.

## Custom factory

```csharp
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:Default"] = "Host=localhost;Database=test;Username=test",
                ["Payments:BaseUrl"] = "https://payments.test"
            });
        });
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IPaymentClient>();
            services.AddSingleton<IPaymentClient, FakePaymentClient>();
        });
    }
}
```

- `ConfigureTestServices` runs after the app's own registrations, so it can replace them.
- `WithWebHostBuilder` applies per-test overrides to one client.
- Never point tests at a shared staging or production database. Use a disposable container, a per-run schema, or SQLite/in-memory only where semantics allow (SQLite is generally preferred over the in-memory provider for relational behaviour).
- Seed through the app's own services in a scope, not by copying production data.

## Test examples

```csharp
public sealed class HealthTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Ready_returns_payload_when_dependency_is_up()
    {
        var client = factory.CreateClient();
        var response = await client.GetAsync("/healthz/ready");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Unknown_route_returns_404_not_500()
    {
        var response = await factory.CreateClient().GetAsync("/does-not-exist");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
```

```bash
dotnet test --filter "FullyQualifiedName~HealthTests"
dotnet test --filter "Category=Integration"
```

## Authentication in tests

Override the test host's authentication with a test scheme and a handler that returns a `ClaimsPrincipal`, or mint a short-lived token from a test issuer. Never embed production tokens. Disable redirects (`AllowAutoRedirect = false`) to assert the first response (401/302) rather than the final login page.

## Containers for integration tests

- Prefer one disposable database container per test run, started once by a fixture, with a unique schema or database per collection.
- Wait for readiness, not a fixed delay.
- Run migrations against the container before tests, and drop it afterwards.
- CI without Docker: substitute a fake or skip with an explicit reason; do not silently use a production-like shared database.

## What the tests prove

Host wiring, middleware order, configuration overrides, DI substitution, authentication/authorization outcomes and health payloads. They do not prove a real orchestrator probe, a managed database failover, or container runtime behaviour. List those as residual risk and verify them in the deployment environment when possible.
