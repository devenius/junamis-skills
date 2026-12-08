# Health, observability and hosting

## Health checks

```csharp
builder.Services.AddHealthChecks()
    .AddDbContextCheck<AppDbContext>("db", tags: ["ready"])
    .AddCheck("self", () => HealthCheckResult.Healthy(), tags: ["live"]);

app.MapHealthChecks("/healthz/live", new HealthCheckOptions
{
    Predicate = registration => registration.Tags.Contains("live")
});

app.MapHealthChecks("/healthz/ready", new HealthCheckOptions
{
    Predicate = registration => registration.Tags.Contains("ready"),
    ResponseWriter = WriteJson
});
```

- Liveness: process-level only. A database outage must not restart every pod.
- Readiness: required dependencies and startup completion. Failing readiness removes the instance from traffic; failing liveness restarts it.
- Default status codes: `Healthy` and `Degraded` → 200, `Unhealthy` → 503. Configure `ResultStatusCodes` deliberately.
- A `DbContext` check calls `CanConnectAsync` by default; a custom query must be cheap (`SELECT 1`).
- Response writer: minimal JSON (`status`, check names, durations), never exception text or connection strings.
- `MapHealthChecks` is endpoint-aware and can be combined with `.RequireAuthorization()`, `.RequireHost()` and `.ShortCircuit()`. Restrict public exposure; a probe that reveals dependency names is information disclosure.
- Do not return unconditional 200 to silence a failing probe.

## Logging

- Inject `ILogger<T>`; use message templates with named fields (`"Order {OrderId} saved"`), not interpolation.
- Configure levels per category in `appsettings.{Environment}.json`; suppress noisy framework categories, keep `Microsoft.Hosting.Lifetime` visible.
- Use scopes for correlation IDs and tenant/user identifiers (never tokens or secrets).
- Avoid logging request/response bodies; if required, redact and gate by environment.
- Structured sinks (console JSON) are the norm for containers; the backend choice belongs to `observability-logging`.

## OpenTelemetry and metrics

```csharp
builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource.AddService("orders-api"))
    .WithTracing(tracing => tracing
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddEntityFrameworkCoreInstrumentation()
        .AddOtlpExporter())
    .WithMetrics(metrics => metrics
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddOtlpExporter());
```

- Export to the environment's collector via OTLP; do not hard-code a backend.
- Sample deliberately; head sampling is cheap but may miss rare errors, tail sampling needs a collector.
- Correlate logs and traces with trace/span IDs.
- Instrumentation package names and APIs change; confirm against the installed versions and `observability-tracing`.

## Hosting lifecycle

- Kestrel endpoints come from `ASPNETCORE_URLS`, `Kestrel:Endpoints`, or `UseUrls`; behind a proxy, trust forwarded headers only from known proxy addresses.
- `HostOptions.ShutdownTimeout` bounds graceful shutdown; confirm the default for the TFM rather than assuming it.
- `IHostApplicationLifetime.ApplicationStopping` signals stopping; in-flight requests drain within the timeout.
- `BackgroundService.ExecuteAsync` receives `stoppingToken`; pass it to every awaited operation and do not swallow `OperationCanceledException` on shutdown.
- Verify with a slow request plus SIGTERM: the request should complete or fail cleanly within the grace period, and the process should exit without being killed.

## Containers

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/Api/Api.csproj -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "Api.dll"]
```

- Pin the base image tag; verify the tag exists for the target .NET version.
- Run as non-root; the .NET images provide a non-root user.
- No secrets, user secrets, source, or tests in the final image.
- Configure via environment; keep the filesystem read-only where the app does not need writes.
- Match the probe port to the actual listen address.
- Set a termination grace period longer than `ShutdownTimeout` in the orchestrator.
