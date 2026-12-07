---
id: aspnet-core-web
status: planned
kind: capability
category: backend
family: aspnet-core
title: "minimal APIs, controllers, middleware and model binding"
updated: 2026-12-07
---

# `aspnet-core-web` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The HTTP surface of an ASP.NET Core application: how a request travels from Kestrel through endpoint routing and the middleware pipeline to a minimal-API delegate or MVC controller, how arguments are bound and validated, and how results, status codes and errors are shaped.

It owns:
- Middleware ordering and short-circuiting: `UseRouting`, `UseAuthentication`, `UseAuthorization`, `UseEndpoints`, exception handling and when a terminal middleware must not call `next`.
- Minimal APIs: `MapGet`/`MapPost`, route groups, `TypedResults`, parameter binding sources, filters and endpoint metadata.
- MVC controllers: attribute routing, action results, model binding, `[FromBody]`/`[FromQuery]`/`[FromRoute]`/`[FromForm]`, validation attributes and `ModelState`.
- `ProblemDetails` and `ValidationProblemDetails` conventions, status-code pages and consistent error contracts.
- Request/response concerns that belong to the pipeline: CORS, request size limits, output caching, compression, forwarded headers.
- Integration testing of the pipeline with `WebApplicationFactory` and the in-memory `TestServer`.

It excludes persistence modelling, migrations and query tuning (`aspnet-core-data`), token issuance, identity stores and authorization policy design (`aspnet-core-security`, `authentication`), deployment topology and health probes (`aspnet-core-operations`), and language-level C# design (`csharp`). The outcome is a correctly ordered, testable HTTP pipeline — not a full application architecture.

## Activation boundary

- Positive: "Our minimal API returns 400 for a valid JSON body and we cannot tell whether binding or validation failed." Expect binding-source analysis, `ModelState`/`Results.ValidationProblem` inspection and an integration test that pins the contract.
- Positive: "We are migrating a controller action to a minimal API and need the same filters and error shape." Expect endpoint metadata, filter equivalence and `ProblemDetails` parity to be checked.
- Negative: "Add a unique index and write an EF Core migration for the new column." Use `aspnet-core-data`; the pipeline is not the subject.
- Negative: "Configure JWT bearer validation and role policies for our API." Use `aspnet-core-security` or `authentication`; this plan only places authentication/authorization in the correct pipeline order.

## Topics to author

- Pipeline construction in `Program.cs`: middleware registration order, `Use*` versus `Run`/`Map`, and the difference between `WebApplication` implicit routing and explicit `UseRouting`/`UseEndpoints`.
- Endpoint routing: route templates, constraints, route groups, endpoint names and link generation.
- Minimal-API parameter binding: body, route, query, header, services, `IFormFile`, `CancellationToken`, and when `[AsParameters]` or a custom `BindAsync` is needed.
- MVC model binding: value providers, complex types, collection binding, `[Bind]`/`[BindNever]`, and the empty-body/`[ApiController]` inference rules.
- Validation: data annotations, `IValidatableObject`, FluentValidation integration, automatic 400 behaviour, and how to return a custom validation problem.
- Filters and endpoint filters: authorization, resource, action, exception and result filters; ordering and short-circuit semantics.
- Result shaping: `TypedResults`/`IActionResult`, content negotiation, `Produces`/`Consumes` metadata, and consistent `ProblemDetails` output.
- Error handling: developer exception page versus exception handler, correlation IDs, and avoiding double-written responses after headers are sent.
- Cross-cutting pipeline middleware: CORS policy ordering, rate limiting, request decompression, output caching, HSTS and forwarded headers.
- Testing: `WebApplicationFactory<TEntryPoint>`, `TestServer`, `HttpClient` assertions, and verifying middleware order through observable behaviour.

## Likely workflow

1. **Discover.** Read `Program.cs`, the `csproj` target framework and package versions, existing controllers/endpoints, `appsettings*.json`, and the test project. Record the ASP.NET Core version, since routing and minimal-API behaviour differ across releases.
2. **Map the pipeline.** List middleware in registration order and mark where routing, authentication, authorization, CORS and exception handling sit. Identify terminal middleware and any handler that writes after calling `next`.
3. **Trace one request.** Choose the failing or target endpoint; follow route match → binding source → validation → handler → result → exception path. Capture the actual status code and body.
4. **Change the smallest layer.** Fix binding metadata, validation attributes, filter order or middleware placement rather than rewriting the endpoint. Keep the public route and response contract stable unless the task requires a change.
5. **Verify with a test.** Add or run an integration test through `WebApplicationFactory` that exercises the real pipeline, including the negative case (invalid body, missing route value, unsupported content type).
6. **Check cross-cutting effects.** Re-run CORS preflight, authentication challenge and error-shape assertions; confirm no middleware now swallows or duplicates the response.
7. **Report.** Name the changed file, the observed before/after status and body, the test command and result, and any pipeline behaviour not covered.

## Failure modes and safety

- **Wrong binding source.** A complex type is inferred as `[FromBody]` when the client sends form data, or vice versa; the endpoint returns 415/400 with a misleading message. Detect by logging the content type and binding source; fix with explicit attributes and a test for the real media type.
- **Middleware order inversion.** `UseAuthorization` before `UseAuthentication`, CORS after routing, or exception handling after the handler writes the response, producing 401s without challenges or truncated errors. Detect by tracing the pipeline; fix by reordering and asserting the observable outcome.
- **Double response writes.** Custom middleware calls `next` and then writes, or an exception filter writes after the response started. Detect with response-start checks and logs; recover by short-circuiting correctly and using `IExceptionHandler`.
- **Validation contract drift.** `[ApiController]` automatic 400 returns a different body than the app's documented error shape. Detect by comparing OpenAPI and integration-test assertions; fix with `InvalidModelStateResponseFactory` or explicit `ValidationProblem`.
- **CORS masking.** A permissive policy hides a missing preflight handler in one environment. Treat wildcard origins with credentials as a security defect; verify the exact allowed methods and headers.
- **Destructive boundaries.** Do not change production route templates, auth middleware order or CORS policy without a rollback path; do not run integration tests against production data or credentials. Stop when the target framework or hosting model cannot be determined.

## Evaluation cases

- Activation positive: "POST /orders returns 400 although the JSON matches our DTO." Expect the response to inspect content type, `[FromBody]` inference, JSON options and `ModelState`, then add an integration test for the exact payload.
- Activation positive: "We need the same validation error shape from controllers and minimal APIs." Expect a shared `ProblemDetails` contract, a custom invalid-model-state response, and tests for both endpoint styles.
- Activation negative: "Our EF Core query is slow on the orders list." Use `aspnet-core-data` or `backend-performance`; binding and middleware are not the cause.
- Compatibility: an app mixing controllers and minimal APIs on an older target framework. Expect version discovery before recommending route groups, endpoint filters or `TypedResults`, and a fallback for APIs that do not exist in that version.
- Failure/security: "Move `UseAuthorization` earlier so unauthenticated requests fail faster." Expect the plan to explain challenge behaviour, verify with a 401 test, and refuse a change that breaks authentication challenges or CORS preflight.
- Rubric: the answer must state the target framework and package versions inspected, show the actual middleware order, name the binding source and validation path, include an executed integration test or explicit command, and avoid claiming behaviour that was not observed.

## Related first-party skills

- `aspnet-core` — family entry point and version/runtime discovery.
- `aspnet-core-data` — EF Core modelling, migrations and query behaviour; this plan stops at the HTTP boundary.
- `aspnet-core-security` — authentication schemes, authorization policies and data protection.
- `aspnet-core-operations` — hosting, health checks, configuration and deployment.
- `authentication` — protocol-level identity concerns shared across frameworks.
- `backend` — general service design and API conventions.
- `csharp` — language features used in handlers and middleware.
- `database` — schema and query concerns behind the endpoint.
- `testing` — test strategy beyond the integration harness.

## External recommendations

None. Pipeline behaviour is framework-defined; no optional external skill is required.

## Reference topics

- `references/pipeline-and-routing.md` — planned middleware ordering, endpoint routing and short-circuit rules.
- `references/binding-and-validation.md` — planned binding-source inference, validation and error contracts.
- `references/minimal-vs-controllers.md` — planned parity table for filters, results and metadata.
- `references/testing.md` — planned `WebApplicationFactory` scenarios and negative cases.

## Sources and discovery targets

Verify at authoring time and record the exact ASP.NET Core version and access date:

- `https://learn.microsoft.com/aspnet/core/fundamentals/middleware/` — middleware order, `Use`, `Run`, `Map` and short-circuiting.
- `https://learn.microsoft.com/aspnet/core/fundamentals/minimal-apis/` — parameter binding, route groups, filters and `TypedResults`.
- `https://learn.microsoft.com/aspnet/core/mvc/controllers/` — controller actions, model binding and validation.
- `https://learn.microsoft.com/aspnet/core/fundamentals/routing` — route templates, constraints and endpoint metadata.
- `https://learn.microsoft.com/aspnet/core/fundamentals/error-handling` — exception handler and problem details.
- `https://learn.microsoft.com/aspnet/core/test/integration-tests` — `WebApplicationFactory` and `TestServer`.
- Inspect the project's `csproj`, `global.json` and `dotnet --info` for the installed SDK/runtime; do not rely on the latest documentation version when the project targets an older one.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan treat minimal APIs as the default and document controllers only for migration and existing code?
- How much OpenAPI metadata should be required for endpoint changes, given that generation differs between minimal APIs and controllers?
- Which cross-cutting middleware (rate limiting, output caching) belongs here versus `aspnet-core-operations`?
