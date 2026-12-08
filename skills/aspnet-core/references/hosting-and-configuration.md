# Hosting and configuration

## Hosting shapes

| Shape | Entry point | Notes |
|---|---|---|
| Minimal hosting | `Program.cs` with `WebApplication.CreateBuilder(args)` | Default for new apps on .NET 6+. `WebApplication` is both builder and pipeline. |
| `Startup`-based | `Program.cs` calls `Host.CreateDefaultBuilder(...).ConfigureWebHostDefaults(...)`; `Startup.ConfigureServices` and `Startup.Configure` | Still supported. Registration order in `Configure` is the pipeline order. |
| Generic host worker | `Host.CreateDefaultBuilder(args).Build().Run()` | No ASP.NET Core HTTP defaults unless `ConfigureWebHostDefaults` or explicit services are added. |

If both a top-level `Program.cs` and a `Startup` class exist, find which one actually runs. Do not assume the newer file wins.

## Builder responsibilities

`WebApplication.CreateBuilder(args)` preconfigures:

- the Kestrel server and the `ASPNETCORE_`/`DOTNET_` host configuration;
- the JSON, environment-variable, user-secret (Development) and command-line providers;
- logging (console, debug, event source);
- the service container and the request pipeline, with automatic routing, authentication, authorization and — on .NET 11 — automatic CSRF middleware when their services are present.

`builder.Services` is for registrations; `builder.Configuration` is for values; `builder.Environment` is for the environment name and content root. Read configuration before `builder.Build()`; after it, `app.Configuration` and `app.Services` are the live instances.

## Configuration precedence

For default app configuration, highest priority first:

1. Command-line arguments.
2. Environment variables not prefixed with `ASPNETCORE_` or `DOTNET_`.
3. User secrets when `Development`.
4. `appsettings.{Environment}.json`.
5. `appsettings.json`.
6. Fallback host configuration.

Host configuration adds `DOTNET_`- and `ASPNETCORE_`-prefixed variables and command-line arguments. When the same key exists in host and app configuration, app configuration wins. Later providers override earlier ones, so provider order is the whole model.

Environment-variable keys are case-insensitive and use `__` where JSON uses `:`:

```
ConnectionStrings__DefaultConnection=...   # ConnectionStrings:DefaultConnection
Logging__LogLevel__Default=Warning
```

`DOTNET_ENVIRONMENT` and `ASPNETCORE_ENVIRONMENT` both influence the environment name; `launchSettings.json` can override the shell environment for local runs. Record which value is active rather than guessing.

## Options pattern

| Type | Lifetime and reload | Use for |
|---|---|---|
| `IOptions<T>` | Singleton, read once | Immutable settings resolved at startup |
| `IOptionsSnapshot<T>` | Scoped, recomputed per request | Settings that may reload between requests |
| `IOptionsMonitor<T>` | Singleton with change callbacks | Background services and hot-reload scenarios |

Validate at startup:

```csharp
builder.Services.AddOptions<ApiOptions>()
    .Bind(builder.Configuration.GetSection("Api"))
    .ValidateDataAnnotations()
    .ValidateOnStart();
```

`ValidateOnStart` fails the host at startup. That is desirable in staging and dangerous during a broad rollout: a missing variable can take down every replica. Validate in a canary first and keep the previous image and configuration pair available for rollback.

## Diagnosing precedence safely

- Log configuration keys and provider names, not values. Cast `IConfiguration` to `IConfigurationRoot` to enumerate providers in read order.
- Compare the key the app reads (`ConnectionStrings:DefaultConnection`) with the variable that was set (`ConnectionStrings__DefaultConnection`); a typo drops the value silently.
- Reproduce with `dotnet run --environment <name>` and the same environment variables as the deployment, never with production secrets on a developer machine.
- Check `Properties/launchSettings.json`: it can inject URLs and environment variables that exist only locally.

## Version notes

Configuration provider behaviour is stable across recent majors, but ASP.NET Core 11 adds automatic CSRF middleware and changes several defaults. Confirm the version selector on the documentation against the project TFM before quoting a default. See [sources](sources.md).
