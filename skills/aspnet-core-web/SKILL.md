---
name: aspnet-core-web
description: "Use for the ASP.NET Core HTTP surface: diagnosing middleware order and short-circuiting, choosing between minimal APIs and MVC controllers, tracing model binding and validation, shaping ProblemDetails and status codes, configuring filters, OpenAPI metadata, versioning and content negotiation, and pinning the contract with WebApplicationFactory integration tests. Not for EF Core persistence, identity or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aspnet-core
  category: backend
  kind: capability
---

# ASP.NET Core web

## Purpose and activation

This capability owns how a request travels from Kestrel through middleware and endpoint routing to a minimal-API delegate or MVC action, how arguments are bound and validated, and how results and errors are shaped. The outcome is a correctly ordered, testable HTTP pipeline with a pinned request/response contract.

Activate when:

- a valid-looking request returns 400/415 and the cause could be binding, validation or content type;
- controllers and minimal APIs must return the same error shape;
- middleware order, CORS placement or exception handling affects status codes and headers;
- filters, endpoint metadata, OpenAPI output, versioning or content negotiation are the subject;
- an existing pipeline needs an integration test that exercises the real host.

## When not to use

- **Persistence, `DbContext`, migrations or query tuning**: use `aspnet-core-data`.
- **Token issuance, Identity stores, authorization policy design, CORS policy content, data protection**: use `aspnet-core-security`; this skill only places the middleware correctly.
- **Configuration precedence, health checks, telemetry, shutdown or containers**: use `aspnet-core-operations`.
- **SDK/hosting-model discovery when several concerns interact**: start with `aspnet-core`.
- **C# language design**: use `csharp` (planned).
- **API resource model, status-code conventions and versioning policy**: use `api-design`, `api-design-rest` or `api-design-versioning`; this skill implements the chosen contract.
- **Database schema or SQL plan analysis**: use `database` or `database-performance`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Framework | TFM, `Microsoft.AspNetCore.*` package versions, `dotnet --info` |
| Hosting | Top-level `Program.cs` or `Startup`; `WebApplication` automatic middleware |
| Pipeline | Every `Use*`/`Map*`/`Run` in order; terminal middleware; branches |
| Endpoint style | Minimal APIs, controllers, Razor Pages, or a mix; route groups |
| Binding | Parameter attributes (`[FromBody]`, `[FromQuery]`, `[FromRoute]`, `[FromForm]`, `[FromHeader]`, `[AsParameters]`), custom `BindAsync` |
| Validation | Data annotations, `IValidatableObject`, FluentValidation, `ModelState`, `[ApiController]` automatic 400, `InvalidModelStateResponseFactory` |
| Results | `TypedResults`, `IActionResult`, `Produces`/`Consumes`, `ProblemDetails` configuration |
| Cross-cutting | CORS, rate limiting, output caching, compression, forwarded headers, request size limits |
| Tests | Test project, `WebApplicationFactory<Program>`, `TestServer`, existing integration tests |
| Acceptance | Observed status, headers and body for success, invalid input and denial |

```bash
dotnet --info
rg -n "TargetFramework|Microsoft.AspNetCore" --glob "*.csproj" --glob "Directory.*.props"
rg -n "Use[A-Z]|Map(Get|Post|Put|Delete|Group|Controllers)|AddControllers|AddProblemDetails|AddOpenApi" Program.cs Startup.cs 2>/dev/null
rg -n "WebApplicationFactory|TestServer" tests/ 2>/dev/null
```

Stop when the TFM or hosting model cannot be determined; routing and minimal-API APIs differ across majors.

## Workflow

1. **Discover.** Read `Program.cs`, the project file, existing endpoints/controllers and the test project. Record the ASP.NET Core version.
2. **Map the pipeline.** List middleware in registration order and mark routing, authentication, authorization, CORS and exception handling. Identify terminal middleware and handlers that write after `next`.
3. **Trace one request.** For the target endpoint follow route match → binding source → validation → handler → result → exception path. Capture the actual status, headers and body.
4. **Change the smallest layer.** Fix binding metadata, validation attributes, filter order or middleware placement rather than rewriting the endpoint. Keep the public route and response contract stable unless the task requires a change.
5. **Verify with a test.** Add or run a `WebApplicationFactory` integration test for the real pipeline, including a negative case (invalid body, missing route value, unsupported content type).
6. **Check cross-cutting effects.** Re-run CORS preflight, authentication challenge and error-shape assertions; confirm no middleware swallows or duplicates the response.
7. **Report.** Name the changed file, observed before/after status and body, test command and result, and any pipeline behaviour not covered.

### Minimal APIs versus controllers

| Concern | Minimal APIs | MVC controllers |
|---|---|---|
| Routing | `MapGet`/`MapPost`, `MapGroup` | `[Route]`, `[HttpGet]`, conventional routes |
| Binding | Inferred from parameter type and attributes | Value providers, `[From*]`, complex-type inference |
| Validation | Explicit (`Results.ValidationProblem`, filters) unless a filter is added | `[ApiController]` automatic 400 with `ValidationProblemDetails` |
| Filters | Endpoint filters (`AddEndpointFilter`) | Authorization, resource, action, exception, result filters |
| Results | `TypedResults`, `Results`, `IResult` | `IActionResult`, `ActionResult<T>` |
| OpenAPI | `AddOpenApi`/`MapOpenApi`, endpoint metadata | `AddControllers` + API explorer conventions |
| Metadata | `.WithName`, `.WithTags`, `.Produces`, `.RequireAuthorization` | Attributes and conventions |

Both can coexist. When migrating, preserve route template, status codes, content type, validation body and authorization metadata; verify each with the same test.

### Binding sources

| Source | Minimal API | Controller |
|---|---|---|
| Body | Complex type by default; `[FromBody]` explicit | `[FromBody]`; `[ApiController]` infers for complex types |
| Route | Name matches route parameter | `[FromRoute]` or name match |
| Query | Simple types by default | `[FromQuery]` or name match |
| Header | `[FromHeader]` | `[FromHeader]` |
| Form | `[FromForm]`, `IFormFile` | `[FromForm]`, `IFormFile` |
| Services | Injected parameter | Constructor injection |
| Cancellation | `CancellationToken` | `HttpContext.RequestAborted` |

A mismatch between what the client sends and the inferred source produces 415 or a misleading 400. Set the source explicitly and test with the real media type.

### Error contract

- Register `AddProblemDetails()` and use `Results.Problem`/`TypedResults.Problem` or `ValidationProblemDetails`.
- Match the RFC 7807/9457 field names (`type`, `title`, `status`, `detail`, `instance`, `errors`) and keep extensions stable.
- For controllers, customise `ApiBehaviorOptions.InvalidModelStateResponseFactory` if the automatic 400 body differs from the documented shape.
- Do not leak exception messages or stack traces in non-development environments; correlate with a trace ID instead.
- Never write an error after the response has started; check `HttpContext.Response.HasStarted`.

## Correctness, security and operations

**Correctness.** Route order matters: literal segments before parameterised ones. Binding is decided by parameter type, attributes and `[ApiController]` inference; do not guess. `ModelState.IsValid` is still required when automatic 400 is disabled. Results are serialized with the configured JSON options (`PropertyNamingPolicy`, enum converters, reference handling) — inconsistent options between minimal APIs and MVC are a common contract drift.

**Security.** Authorization metadata must be applied to every protected endpoint; a route group policy covers only endpoints added to that group. Validate and length-limit input at the boundary. CORS is not a security control: do not combine wildcard origins with credentials. Keep the developer exception page and detailed errors in `Development` only. Avoid binding over-posting-sensitive fields with `[BindNever]`/dedicated DTOs.

**Performance.** Project and paginate at the query level, not in memory after binding. Avoid synchronous I/O in handlers. Request size limits, output caching and compression belong in the pipeline with deliberate order. Measure before adding caching.

**Operations.** Log correlation IDs and status codes, not bodies or secrets. Ensure exception handling wraps the pipeline and that health endpoints are not accidentally hidden by a fallback route. Confirm OpenAPI output reflects the real contract before publishing it.

**Version-dependent advice.** `TypedResults`, endpoint filters, route groups, `[AsParameters]`, OpenAPI generation and antiforgery integration differ across majors; ASP.NET Core 11 adds automatic CSRF protection. Confirm each API against the project TFM.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong binding source | 415/400 with a valid payload; log content type and inferred source | Add explicit `[From*]`, align DTO with media type, add a test for the real content type |
| Middleware order inversion | 401 without challenge, missing CORS headers on preflight, truncated errors | Write effective order, reorder, assert observable outcome |
| Double response write | Exception after response start, corrupted body | Short-circuit correctly; use `IExceptionHandler`; check `HasStarted` |
| Validation contract drift | `[ApiController]` 400 body differs from documented schema | Customise `InvalidModelStateResponseFactory` or return `ValidationProblem` explicitly; compare OpenAPI |
| CORS masking | One environment allows everything, another fails | Explicit origins/methods/headers; verify preflight from a real origin |
| OpenAPI fiction | Documented fields or statuses the service never returns | Generate from the app, snapshot in CI, review the diff |
| Route shadowing | `/orders/me` captured as `{id}` and fails to parse | Reorder literal before parameterised routes; test both |

Do not change production route templates, authentication order or CORS policy without a rollback path. Do not run integration tests against production data or credentials.

## Verification and completion criteria

```bash
dotnet test --filter "FullyQualifiedName~<Area>Tests"
curl -i -X POST https://localhost:<port>/orders -H "Content-Type: application/json" -d @order.json
curl -i -X OPTIONS https://localhost:<port>/orders -H "Origin: https://app.example.test" -H "Access-Control-Request-Method: POST"
```

Evidence to capture: the TFM and package versions inspected; the effective middleware order; the binding source and validation path; status, headers and body before and after; one passing integration test for success and one for failure/denial; and the OpenAPI delta if the contract changed.

Complete when the contract is pinned by tests, no middleware swallows or duplicates the response, cross-cutting checks still pass, and unrun or environment-blocked checks are labelled. Never claim an unrun test passed.

## Related first-party skills

- `aspnet-core` — family entry point for runtime and hosting discovery.
- `aspnet-core-data` — persistence behind the endpoint.
- `aspnet-core-security` — schemes, policies, CORS content, antiforgery and keys.
- `aspnet-core-operations` — configuration, health, telemetry and hosting.
- `backend`, `backend-http-api`, `backend-validation` — general service and API conventions.
- `api-design`, `api-design-rest`, `api-design-versioning` — contract and compatibility policy.
- `authentication`, `authentication-authorization` — protocol-level identity design.
- `csharp` (planned) — language features in handlers and filters.
- `testing`, `testing-integration` — test strategy beyond the harness.
- `database` — schema and query concerns behind the endpoint.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies; pipeline behaviour is framework-defined. First-party fallback: this skill, its references and the family entry.

## Sources

All opened 2026-12-08.

- ASP.NET Core middleware, updated 2026-12-03. https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0
- Integration tests in ASP.NET Core, updated 2026-12-03. https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests?view=aspnetcore-11.0
- Enable Cross-Origin Requests (CORS) in ASP.NET Core, updated 2026-12-04. https://learn.microsoft.com/en-us/aspnet/core/security/cors?view=aspnetcore-11.0
- What's new in ASP.NET Core in .NET 11, updated 2026-11-23. https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11?view=aspnetcore-11.0
- .NET and .NET Core Support Policy, updated 2026-11-10. https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Pipeline and routing](references/pipeline-and-routing.md) | Ordering middleware, reasoning about short-circuiting, route groups, endpoint metadata or link generation |
| [Binding and validation](references/binding-and-validation.md) | A payload binds incorrectly, validation shape drifts, or content negotiation is wrong |
| [Minimal vs controllers](references/minimal-vs-controllers.md) | Choosing an endpoint style or migrating one action with contract parity |
| [Sources](references/sources.md) | Confirming a version, page or date behind a claim |
