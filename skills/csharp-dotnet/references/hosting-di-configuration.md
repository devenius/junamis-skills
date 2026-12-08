# Hosting, dependency injection and configuration

## Generic Host

`Host.CreateApplicationBuilder(args)` returns a builder that already wires configuration, logging, options and DI. `builder.Build()` returns `IHost`; `Run`/`RunAsync` starts hosted services and handles shutdown.

```csharp
HostApplicationBuilder builder = Host.CreateApplicationBuilder(args);
builder.Services.AddSingleton<IClock, SystemClock>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddHostedService<Worker>();
using IHost host = builder.Build();
await host.RunAsync();
```

For an ASP.NET Core app the same builder shape is supplied by the web host; the DI and configuration rules are identical.

## Service lifetimes

| Lifetime | Created | Disposed | Use for |
|---|---|---|---|
| Singleton | once per container | at shutdown | stateless services, caches, options |
| Scoped | once per scope (usually a request) | at scope end | per-request state, `DbContext`, unit-of-work |
| Transient | every resolution | with the owning scope | cheap stateless collaborators |

Rules:

- A singleton must not depend on a scoped service. That is a captive dependency and can leak request state across requests.
- Do not resolve a scoped service from the root provider.
- `IHostedService`/`BackgroundService` is a singleton: inject `IServiceScopeFactory` and create a scope per unit of work instead of injecting scoped services into its constructor.
- Register `IDisposable`/`IAsyncDisposable` services according to who owns them; the container disposes what it creates.

Enable scope validation in development (`ValidateScopes`), and consider `ValidateOnBuild` to fail at startup instead of at first request. Constructor selection is by the resolvable constructor with the most parameters; ambiguous resolvable constructors throw.

## Keyed services

Register with `AddKeyedSingleton<TService, TImpl>("key")` and resolve with `[FromKeyedServices("key")]`. `KeyedService.AnyKey` is a fallback registration; it cannot be used to resolve a single service (throws from .NET 10) but can query all keyed registrations.

## Options pattern

```csharp
builder.Services.AddOptions<OrderOptions>()
    .Bind(builder.Configuration.GetSection("Orders"))
    .ValidateDataAnnotations()
    .ValidateOnStart();
```

Inject `IOptions<T>` for singleton settings, `IOptionsSnapshot<T>` for per-scope reload, `IOptionsMonitor<T>` for change notifications. Validate at startup so a bad configuration is a startup failure, not a null in a request.

## Configuration precedence

With `Host.CreateApplicationBuilder`, the documented order is, from highest to lowest priority:

1. command-line arguments;
2. environment variables;
3. app secrets (Development only);
4. `appsettings.{Environment}.json`;
5. `appsettings.json`;
6. chained configuration.

Later providers override earlier ones. Environment variables use `__` for hierarchy, e.g. `Orders__TimeoutSeconds`.

Binding rules worth knowing:

- the binder ignores private setters and keys that do not match a property;
- one public parameterised constructor is supported (immutable types and records);
- `IReadOnlyList<T>`/`IReadOnlyDictionary<TKey,TValue>` are not bound directly: bind to a mutable property and expose the read-only view;
- `ConfigurationIgnoreAttribute` (available in .NET 11) excludes a property from binding;
- colon `:` is the hierarchy delimiter, so it cannot appear inside a dictionary key.

## Secrets

- Local development: user secrets (`dotnet user-secrets`) stored outside the repository.
- Deployment: environment variables or a managed secret store.
- Never log configuration values from secret sources; never commit `appsettings.Production.json` with credentials.
- Validate that required secrets are present at startup and fail with a message that names the key, not the value.
