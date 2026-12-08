# Request mapping and validation

Use this reference when designing routes, binding request data, or making Jakarta validation actually run.

## Mapping basics

```java
@RestController
@RequestMapping("/api/orders")
class OrderController {

    @GetMapping("/{id}")
    OrderResponse get(@PathVariable long id) { ... }

    @GetMapping
    PagedModel<OrderSummary> list(@Valid OrderQuery query, Pageable pageable) { ... }

    @PostMapping
    ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrder body) { ... }
}
```

- `@RestController` = `@Controller` + `@ResponseBody`; every return value is serialized.
- Use `@RequestMapping` at class level and the method-specific shortcuts (`@GetMapping`, `@PostMapping`, ...) at method level.
- Path patterns support `{name}`, `{name:regex}` and `*`; more specific patterns win, but do not rely on declaration order for overlapping literals.
- `produces`/`consumes` constrain the mapping by media type; they also drive 406/415 responses.
- Return `ResponseEntity<T>` when status, headers or conditional bodies vary; otherwise return the DTO directly with `@ResponseStatus` or a `ProblemDetail`.

## Parameter binding

| Source | Annotation | Notes |
|---|---|---|
| Path | `@PathVariable` | Converted to the declared type; a bad conversion is 400 |
| Query | `@RequestParam` | `required`, `defaultValue` |
| Header | `@RequestHeader` | Do not trust for authorization |
| Cookie | `@CookieValue` | Same |
| Body | `@RequestBody` | Uses message converters; malformed JSON is 400 |
| Form | `@ModelAttribute` | Field binding; `BindingResult` must follow immediately |
| Page | `Pageable` | Resolved by Spring Data web support |

- Use a dedicated request DTO, not an entity. This prevents mass assignment and keeps validation at the edge.
- Mark optional fields with `Optional<T>` or a default, not `null` checks scattered in the handler.
- Unknown JSON fields: configure the mapper to fail on unknown properties when silently ignoring them would hide a client bug. Check the project's mapper setting rather than assuming a default.

## Jakarta validation

```java
record CreateOrder(
        @NotNull @Positive Long customerId,
        @NotEmpty List<@Valid OrderLine> lines,
        @Size(max = 500) String note) {
}
```

- Add `spring-boot-starter-validation`; without an implementation the constraints are inert.
- `@Valid` on the parameter triggers cascading validation; `@Validated` on the class activates method-level validation for constraints directly on parameters.
- Container element constraints (`List<@Valid Line>`) need the right placement and cascading.
- Validation failures from a request body surface as `MethodArgumentNotValidException`; method-parameter validation surfaces as `HandlerMethodValidationException` in recent Spring MVC. Map both explicitly.
- Do not catch validation exceptions and convert them to 500.

## Pagination

```java
@GetMapping
PagedModel<OrderSummary> list(@PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
    Page<OrderSummary> page = service.find(pageable);
    return new PagedModel<>(page);
}
```

Defaults from Spring Data: `page=0`, `size=20`, `sort` in `property[,asc|desc][,ignorecase]` form, repeatable.

Rules:

- Cap `size`; unbounded size is a denial-of-service lever.
- Allowlist sortable properties. Spring Data converts sort values without validating them against the domain, so an arbitrary property name reaches the query.
- Return a stable envelope (`PagedModel`, or your own record with content and page metadata); do not serialize `PageImpl` directly.
- Document whether pages are zero-based.
- Do not let a client choose an expensive sort or huge offset without limits.

## Functional endpoints

```java
@Bean
RouterFunction<ServerResponse> routes(OrderHandler handler) {
    return route()
            .GET("/api/orders/{id}", accept(APPLICATION_JSON), handler::get)
            .POST("/api/orders", handler::create)
            .build();
}
```

- `RouterFunction` + `HandlerFunction<ServerResponse>` is the functional alternative to annotations.
- Predicates compose; nesting `RouterFunctions.route().nest(RequestPredicates.path("/api"), ...)` keeps prefixes explicit.
- Request parsing and validation are manual: call the validator or a helper, and map errors yourself.
- Prefer one style per bounded area; mixing makes the route table hard to reason about.

## MVC or WebFlux

- MVC is blocking and thread-per-request: suitable for JPA/JDBC.
- WebFlux is non-blocking: every blocking call on the event loop stalls other requests. Use it only with a reactive stack or explicit offloading.
- When both starters are present, MVC wins web-type detection. Remove the unused stack.

## Tests

```java
@WebMvcTest(OrderController.class)
class OrderControllerTests {
    @Autowired MockMvc mvc;

    @Test
    void rejectsNegativeQuantity() throws Exception {
        mvc.perform(post("/api/orders")
                .contentType(APPLICATION_JSON)
                .content("{\"quantity\":-1}"))
           .andExpect(status().isBadRequest())
           .andExpect(content().contentType(PROBLEM_JSON));
    }
}
```

Assert status, media type, error fields and the happy path. A controller test that only checks 200 proves little.
