---
name: spring-boot-web
description: "Use for Spring Boot HTTP layer work: choosing Spring MVC or WebFlux, annotated @RestController versus functional RouterFunction endpoints, request binding and Jakarta validation, @ExceptionHandler and @RestControllerAdvice with ProblemDetail (RFC 9457), content negotiation, servlet filters versus HandlerInterceptors, Pageable pagination, and RestClient/WebClient calls to other services. Select it when the defect is in the request/response contract rather than in persistence, security configuration or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: spring-boot
  category: backend
  kind: capability
---

# Spring Boot web

## Purpose and activation

The Spring Boot web layer is where a Java method becomes an HTTP contract. Defects cluster at that seam: a bean-validation constraint that never fires, an exception handler that returns 500 for a client error, a response entity that leaks an internal field, a filter that runs twice, or a `Pageable` that lets a caller sort by a private column.

The outcome is an explicit HTTP contract with correct status codes, a stable error body, validated input, bounded pagination, and evidence from success, validation failure and denial paths.

Activate when:

- controllers, functional routes, request/response DTOs or mappings are being added or reviewed;
- validation is missing, bypassed or mapped to the wrong status;
- exception handling is inconsistent or leaks internals;
- content negotiation, `Accept`/`Content-Type` or `produces`/`consumes` behaves unexpectedly;
- filters, interceptors or HTTP client configuration are the problem;
- pagination, sorting or query-parameter binding is unsafe or inconsistent.

Adjacent negative: repository queries and transaction boundaries belong to `spring-boot-data`; the security filter chain and authorization rules belong to `spring-boot-security`.

Version anchor, checked 2026-12-08: Spring Boot 4.2.0 (2026-11-19) pairs with Spring Framework 7.1.0 (2026-11-19), requires Java 17+ and supports Java 17–27. The MVC starter is `spring-boot-starter-webmvc`; `spring-boot-starter-web` is deprecated in favor of it. `spring-boot-starter-webflux` brings WebFlux and Reactor Netty. JDK 25 is the current LTS. Discover the project's actual stack first.

## When not to use

- **JPA, repositories, transactions, migrations or connection pools**: use `spring-boot-data`.
- **Authentication, authorization, sessions, OAuth2 or the security filter chain**: use `spring-boot-security`.
- **Actuator endpoints, metrics, health probes or deployment**: use `spring-boot-operations`.
- **Bean wiring, configuration properties or profiles**: use `spring-boot-architecture`.
- **API resource model, versioning policy or error-envelope standardization across frameworks**: use `api-design`, `api-design-rest` or `api-design-versioning`.
- **SQL or index design behind a slow endpoint**: use `database`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Stack | Boot/Framework/JDK versions; MVC or WebFlux; servlet container or Reactor Netty |
| Starters | `webmvc`/`webflux`, `validation`, `restclient`/`webclient`, `test`; whether both web stacks are present |
| Routes | `@RestController`/`@Controller`, `@RequestMapping` families, functional `RouterFunction`, path patterns and order |
| DTOs | Records/classes, `@RequestBody`/`@ModelAttribute`, `@Valid`/`@Validated`, `jakarta.validation` constraints, `BindingResult` |
| Errors | `@ExceptionHandler`, `@RestControllerAdvice`, `ResponseEntityExceptionHandler`, `ProblemDetail`, `spring.mvc.problemdetails.enabled` |
| Media types | `produces`/`consumes`, `Accept`, configured `HttpMessageConverter`s, JSON mapper (Jackson 3 or 2) |
| Cross-cutting | Servlet `Filter`s and their order, `HandlerInterceptor`s, CORS, correlation IDs, MDC |
| Pagination | `Pageable`/`Page`/`Slice`, `@PageableDefault`, page/size/sort binding, maximum size and sort allowlist |
| Clients | `RestClient`, `WebClient`, `RestTemplate`, `@HttpExchange` interfaces; timeouts, retries, error mapping |
| Tests | `MockMvc`/`MockMvcTester`, `RestTestClient`, `WebTestClient`, `@WebMvcTest`, `@SpringBootTest(webEnvironment=...)` |

```bash
rg -n "@(RestController|Controller|RequestMapping|GetMapping|PostMapping|Valid|Validated|ExceptionHandler|RestControllerAdvice|ControllerAdvice|PageableDefault)" src
rg -n "RouterFunction|HandlerFilterFunction|WebMvcConfigurer|HandlerInterceptor|OncePerRequestFilter|FilterRegistrationBean" src
rg -n "produces|consumes|problemdetail|spring\.mvc|spring\.data\.web\.pageable" src/main/resources
./mvnw -q dependency:tree -Dincludes=org.springframework.boot:*
```

If the web stack, mapper or test harness cannot be established, stop and report it.

## Workflow

1. **Discover.** Record versions, MVC or WebFlux, starters, route style and existing error handling.
2. **Define the contract.** Method, path, request body, parameters, success status and representation, error statuses and media type.
3. **Validate at the edge.** Bind to a dedicated request DTO; apply Jakarta constraints; reject unknown/extra fields where mass assignment matters.
4. **Implement one vertical slice.** Handler plus error mapping plus one test, using the project's existing conventions.
5. **Keep responses narrow.** Use a dedicated response DTO or record; never serialize the entity.
6. **Check cross-cutting order.** Filters outside the dispatcher, interceptors inside it; ensure they do not run twice and are ordered intentionally.
7. **Verify.** Exercise success, validation failure, not-found, conflict and denied access; assert status, `Content-Type` and body shape.

### Controllers or functional endpoints

| Style | Use when | Costs |
|---|---|---|
| `@RestController` + `@GetMapping` etc. | Team convention, rich argument binding, validation annotations, most CRUD APIs | Annotation density; behavior spread across advice classes |
| Functional `RouterFunction`/`HandlerFunction` | Small, explicit route tables, DSL-style composition, functional tests | Manual request parsing and response construction; less tooling familiarity |
| `@Controller` with views | Server-rendered HTML | Not an API; keep the view model separate |

Do not mix both styles arbitrarily in one bounded area. Choose one and document why.

### Pagination rules

- Accept `Pageable` (or explicit `page`/`size`) and return a stable envelope; do not serialize `PageImpl` directly.
- Cap `size`; a caller-controlled unbounded page size is a denial-of-service lever.
- Validate `sort` against an allowlist of public fields; Spring Data resolves sort properties without validating them against the domain model.
- Keep page numbering consistent (Spring Data is zero-based by default) and document it.

## Correctness, security and operations

**Correctness.** `@RestController` combines `@Controller` and `@ResponseBody`. Declare explicit status codes and use `ResponseEntity` when headers or status vary. Put `BindingResult` immediately after the model attribute it belongs to, or it is never populated. A `@ControllerAdvice` is global; a controller-local `@ExceptionHandler` wins for its own controller. Content negotiation decides between 406 (cannot produce) and 415 (cannot consume) — do not collapse both into 400.

**Security.** Never expose stack traces, SQL, class names or internal paths in an error body. Do not trust path, query or header values for authorization; enforce ownership in the handler or service. Bind request DTOs, not entities, to prevent mass assignment. Set CORS explicitly; do not combine wildcard origins with credentials. Sanitize pagination and sort inputs. Do not log secrets, tokens or full request bodies.

**Error contract.** Prefer `ProblemDetail` (RFC 9457) with a stable `type`, `title`, `status`, `detail` and `instance`. `spring.mvc.problemdetails.enabled=true` auto-configures handling for built-in exceptions; a custom advice ordered ahead of Boot's can override a specific exception. Return `application/problem+json`. Keep validation errors field-addressable without echoing the submitted value.

**Filters and interceptors.** A servlet `Filter` runs for every request, including static resources and requests that never reach a handler; a `HandlerInterceptor` runs inside the dispatcher with access to the chosen handler. Use filters for encoding, correlation IDs and security; interceptors for handler-aware concerns such as authorization context or timing. Register order explicitly.

**HTTP clients.** Inject the Boot-configured `RestClient.Builder` or `WebClient.Builder`; do not build ad hoc clients per call. `RestTemplate` is deprecated in favor of `RestClient` in Spring Framework 7.1. Set connect and read timeouts, bound retries to idempotent operations, and map downstream errors instead of leaking them. Prefer HTTP interface clients (`@HttpExchange`) for a stable contract.

**Version-dependent advice.** Spring Framework 7.1 supports `ProblemDetail`; as of 7.1 the `ProblemDetail` instance field is no longer set to the path automatically. Jackson 3 (`tools.jackson.databind`) is primary in this generation, with Jackson 2 deprecated. Boot 4's starter reorganization means `spring-boot-starter-webmvc` is the current MVC starter. Confirm names against the installed dependency tree.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Validation never fires | Handler has no `@Valid`, wrong DTO, or `BindingResult` misplaced | Annotate the request parameter, place `BindingResult` correctly, and test an invalid payload |
| Client error becomes 500 | `MethodArgumentNotValidException` or `HandlerMethodValidationException` unhandled | Map to 400 with field errors; extend `ResponseEntityExceptionHandler` or add advice |
| Over-broad error body | Stack trace, SQL or entity fields in JSON | Use `ProblemDetail` with a safe detail; log the cause server-side |
| Entity serialized directly | Lazy-loading exceptions or leaked columns | Introduce a response record and map explicitly |
| Wrong media type | Client gets 406/415 or JSON where `problem+json` was expected | Set `produces`/`consumes`, check converters, and test the `Accept` header |
| Filter runs twice | `@Component` filter also registered explicitly | Register once via `FilterRegistrationBean` or component scanning, not both |
| Unbounded pagination | Large `size` or arbitrary `sort` accepted | Cap size, allowlist sort fields, test the boundary |
| Client without timeout | Threads pile up when a dependency hangs | Configure connect/read timeouts and test with a delayed stub |

Detailed diagnostics are in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
./mvnw -q verify          # or ./gradlew check
./mvnw -q test -Dtest=OrderControllerTests
curl -sS -i http://localhost:8080/orders/1
curl -sS -i -X POST http://localhost:8080/orders -H 'Content-Type: application/json' -d '{"quantity":-1}'
```

Task-specific evidence:

- `MockMvc`/`MockMvcTester` or `WebTestClient` tests for 200, 400, 404, 409 and 401/403;
- an assertion on `Content-Type` and the error body fields;
- a pagination test for the maximum size and a rejected sort field;
- a client test with a delayed or failing stub proving the timeout/error mapping.

Complete when versions and web stack are recorded, the contract is stated, validation and error mapping are proven by tests, cross-cutting order is explained, and unrun scenarios are labeled.

## Related first-party skills

- Parent: `spring-boot` — start there for a broad or unclassified Boot task.
- Siblings, all ready: `spring-boot-architecture`, `spring-boot-data`, `spring-boot-security`, `spring-boot-operations` — load only when the task crosses into them.
- `backend` and `api-design`, `api-design-rest`, `api-design-versioning` — framework-neutral server and contract design.
- `database`, `database-transactions` — query, index and transaction design behind the handler.
- `authentication`, `authentication-oauth-oidc`, `authentication-sessions`, `authentication-authorization` — identity and policy design; `spring-boot-security` wires it.
- `java` (planned), `kotlin` (planned) — language details; record the gap.
- `testing`, `testing-integration` — test strategy; this skill owns the web-slice specifics.
- `observability-logging` — correlation IDs and structured logs around the request.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies, and no external skill is installed, bundled or required. First-party fallback: this skill, its references and `spring-boot`.

## Sources

- Spring Boot 4.2.0, *Build Systems* (starter names; `spring-boot-starter-web` deprecated for `spring-boot-starter-webmvc`). https://docs.spring.io/spring-boot/reference/using/build-systems.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Calling REST Services* (`RestClient` and `WebClient` builders, HTTP client detection). https://docs.spring.io/spring-boot/reference/io/rest-client.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Testing Spring Boot Applications* (`MockMvc`, `MockMvcTester`, `RestTestClient`, `WebTestClient`, `@WebMvcTest`, MVC precedence when both stacks are present). https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html — accessed 2026-12-08.
- Spring Framework 7.1.0, *Error Responses* (RFC 9457 `ProblemDetail`, `ErrorResponse`, `ResponseEntityExceptionHandler`, `spring.mvc.problemdetails.enabled`, 7.1 path change). https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html — accessed 2026-12-08.
- Spring Framework 7.1.0, *Exceptions* (`@ExceptionHandler`, controller advice ordering, media-type mapping). https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html — accessed 2026-12-08.
- Spring Framework 7.1.0, *REST Clients* (`RestClient`, `WebClient`, `RestTemplate` deprecated in favor of `RestClient`, HTTP Service Clients). https://docs.spring.io/spring-framework/reference/integration/rest-clients.html — accessed 2026-12-08.
- Spring Data Commons 4.2.0, *Spring Data Extensions* (`Pageable`/`Sort` resolver defaults page=0, size=20; `@PageableDefault`; `PagedModel`; sort values are not validated). https://docs.spring.io/spring-data/commons/reference/repositories/core-extensions.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *System Requirements* (Java 17–27, Spring Framework 7.1.0+). https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Request mapping and validation](references/request-mapping-and-validation.md) | Designing routes, DTO binding, Jakarta constraints, pagination and MVC versus functional style |
| [Errors and content negotiation](references/errors-and-content-negotiation.md) | Building `ProblemDetail` responses, advice precedence, media types and status mapping |
| [Filters, interceptors and clients](references/filters-interceptors-and-clients.md) | Ordering cross-cutting concerns and configuring RestClient/WebClient safely |
| [Failure modes](references/failure-modes.md) | A web symptom needs a cause and a testable recovery |
| [Sources](references/sources.md) | Confirming a version, URL or claim date |
