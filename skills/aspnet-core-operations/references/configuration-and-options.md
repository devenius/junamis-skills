# Configuration and options

## Provider precedence

For a default `WebApplication.CreateBuilder` app, highest priority first:

1. Command-line arguments.
2. Environment variables not prefixed with `ASPNETCORE_` or `DOTNET_`.
3. User secrets when the environment is `Development`.
4. `appsettings.{Environment}.json`.
5. `appsettings.json`.
6. Fallback host configuration.

Host configuration additionally consumes `DOTNET_`- and `ASPNETCORE_`-prefixed variables and command-line arguments. App configuration wins over host configuration for the same key. Later providers override earlier ones; provider order is the model.

Environment variables map `__` to `:`:

```
ConnectionStrings__Default=...
Logging__LogLevel__Default=Warning
Features__Orders__Enabled=true
```

## Environments

- `ASPNETCORE_ENVIRONMENT` (or `DOTNET_ENVIRONMENT` for the generic host) selects the environment name; `Development`, `Staging` and `Production` are conventions, not a closed list.
- `launchSettings.json` can override the shell environment for local runs; it does not ship to production.
- `WebApplication.CreateBuilder` defaults to `Production` when no environment is set; the test host defaults to `Development` unless overridden.
- Never branch security behaviour on `IsDevelopment()` in the opposite direction (enabling strict behaviour only in development). Gate diagnostics on development, not protection.

## Options pattern

```csharp
public sealed class PaymentsOptions
{
    [Required] public string BaseUrl { get; init; } = "";
    [Range(1, 100)] public int TimeoutSeconds { get; init; } = 10;
    [Required] public string ApiKey { get; init; } = "";
}

builder.Services
    .AddOptions<PaymentsOptions>()
    .Bind(builder.Configuration.GetSection("Payments"))
    .ValidateDataAnnotations()
    .Validate(o => Uri.TryCreate(o.BaseUrl, UriKind.Absolute, out _), "BaseUrl must be absolute")
    .ValidateOnStart();
```

| Interface | Lifetime | Behaviour |
|---|---|---|
| `IOptions<T>` | Singleton | Computed once at first access |
| `IOptionsSnapshot<T>` | Scoped | Recomputed per request; sees reloaded configuration |
| `IOptionsMonitor<T>` | Singleton | Current value plus `OnChange`; for background work |

`ValidateOnStart` fails the host during startup. That is safer than failing on the first request, but during a rollout it fails every replica simultaneously. Validate in staging first, roll configuration before code, use a canary, and keep the previous image/configuration pair for rollback.

## Diagnosing safely

```csharp
#if DEBUG
var root = (IConfigurationRoot)app.Configuration;
foreach (var provider in root.Providers)
{
    Console.WriteLine(provider);
}
#endif
```

- Enumerate provider names and key names, not values.
- Compare the expected key (`Payments:BaseUrl`) with the variable actually set (`Payments__BaseUrl`).
- Reproduce with the same environment name and sanitised variables as the target environment.
- If a value changes only after restart, the provider may not have `reloadOnChange`; confirm which source is supposed to be live.

## Secrets

`appsettings*.json` must not contain secrets. Use user secrets in development and the platform secret store in deployed environments. Log presence and key names only. See `aspnet-core-security` for key material and rotation.

## Version notes

Defaults are version-dependent; confirm the project TFM and the documentation version selector before quoting one. See [sources](sources.md).
