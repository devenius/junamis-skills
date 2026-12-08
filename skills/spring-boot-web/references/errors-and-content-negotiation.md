# Errors and content negotiation

Use this reference when error responses are inconsistent, leak internals, or use the wrong status or media type.

## Error handling layers

| Mechanism | Scope | Precedence |
|---|---|---|
| `@ExceptionHandler` in a controller | That controller (and its nested advice) | First for matching exceptions |
| `@ControllerAdvice` / `@RestControllerAdvice` | Global (optionally selected by annotation or package) | After controller-local handlers |
| `ResponseEntityExceptionHandler` | Base class for Spring MVC exceptions | Usually extended by a global advice |
| Boot's default error handling | Fallback (`/error`, `BasicErrorController`) | Last |

`@RestControllerAdvice` combines `@ControllerAdvice` with `@ResponseBody`. Order advices with `@Order`; the built-in problem-details handler in Boot is ordered `0`, so a custom advice must be ordered ahead to take over a specific built-in exception.

```java
@RestControllerAdvice
class ApiExceptionHandler {

    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail notFound(OrderNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(NOT_FOUND, "Order not found");
        pd.setType(URI.create("https://api.example.com/problems/order-not-found"));
        pd.setTitle("Order not found");
        return pd;
    }
}
```

## ProblemDetail (RFC 9457)

- Spring Framework supports the "Problem Details for HTTP APIs" specification, RFC 9457.
- `ProblemDetail` carries `type`, `title`, `status`, `detail`, `instance` plus extension properties.
- Returning `ProblemDetail` from an `@ExceptionHandler` or `@RequestMapping` method renders `application/problem+json` (or `+xml`) through the Jackson codecs.
- The `status` property determines the HTTP status.
- `ErrorResponse` is the contract implemented by Spring MVC exceptions; `ErrorResponseException` is a convenient base.
- As of Spring Framework 7.1, the `ProblemDetail` instance field is no longer set to the path automatically; set `instance` yourself if clients rely on it.
- `spring.mvc.problemdetails.enabled=true` auto-configures a `ResponseEntityExceptionHandler` for built-in exceptions. If you extend it, you may prefer to override specific methods; otherwise add an advice ordered ahead of Boot's.

Guidance:

- Use a stable, documented `type` URI per problem class.
- `detail` is for humans but must not include stack traces, SQL, internal hostnames or the submitted secret.
- Field errors can go into an extension property (for example a list of `{field, code, message}`); do not echo the rejected value if it may be sensitive.
- Keep the same error shape for 400, 401, 403, 404, 409 and 422.

## Status selection

| Situation | Status |
|---|---|
| Malformed JSON or wrong type | 400 |
| Bean validation failed | 400 (or 422 if the project uses it consistently) |
| Unsupported request media type | 415 |
| Cannot produce an acceptable response type | 406 |
| Missing or invalid credentials | 401 |
| Authenticated but not allowed | 403 |
| Missing resource | 404 |
| Method not allowed | 405 |
| State conflict, optimistic lock, duplicate | 409 |
| Semantic rule violated | 422 |
| Unexpected server fault | 500, with a correlation ID and no internals |

Do not return 200 with an error body. Do not map every exception to 500.

## Content negotiation

- `Accept` selects the response representation; `Content-Type` describes the request body.
- `produces` on a mapping restricts the response types; `consumes` restricts request types.
- `HttpMessageConverter`s do the serialization. Jackson handles JSON in this generation (`tools.jackson.databind` for Jackson 3; Jackson 2 is deprecated).
- A client sending `Accept: application/problem+json` should receive the problem body, not HTML.
- The default error page may return `text/html`; an API should explicitly produce JSON/problem JSON.
- Configure negotiation deliberately (`ContentNegotiationConfigurer` via `WebMvcConfigurer`): path extension, parameter and header strategies change cache keys and security behavior.
- Test `Accept`, `Content-Type` and a missing/invalid combination.

## Logging and correlation

- Log the exception with its stack trace server-side; return only a safe detail and a correlation ID to the client.
- Do not log tokens, passwords, full card numbers or complete request bodies.
- Include the correlation ID in the problem extension properties so support can join the log.

## Tests

```java
mvc.perform(get("/api/orders/999"))
   .andExpect(status().isNotFound())
   .andExpect(content().contentType("application/problem+json"))
   .andExpect(jsonPath("$.type").value("https://api.example.com/problems/order-not-found"));
```

Cover each mapped status once, plus malformed JSON, validation failure and an unexpected exception (assert no internals leak).
