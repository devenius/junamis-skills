# Failure modes

Use this catalogue for HTTP-layer defects.

## Request and validation

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| Invalid body accepted | Missing `@Valid`, no starter, wrong DTO | Send an invalid payload in a test | Add the starter and `@Valid`; assert 400 |
| `BindingResult` always empty | Parameter not placed immediately after the model attribute | Inspect the method signature | Move it directly after the bound object |
| Constraints ignored on a method parameter | Class-level method validation not enabled | Check for `@Validated` / Spring MVC parameter validation | Enable the supported mechanism for the installed version |
| Wrong 400 message | Exception not mapped, or default error page | Inspect `Content-Type` and body | Map `MethodArgumentNotValidException` and `HandlerMethodValidationException` |
| Unknown JSON fields silently ignored | Mapper default | Add an unknown field in a test | Decide explicitly and configure consistently |

## Errors and status

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| 500 for a client mistake | Unhandled exception | Stack trace in logs | Add a specific handler and status |
| Stack trace in the response | Default error handling, `server.error.include-*` | Inspect the body | Explicit `ProblemDetail`, disable include-message/stack-trace |
| 200 with an error body | Handler returns a map instead of a status | Contract test | Return `ResponseEntity`/`ProblemDetail` |
| Advice never invoked | Exception caught earlier, wrong base package, ordering | Add a log or breakpoint; check `@Order` | Fix the catch site or advice scope/order |
| 404 instead of 400 | Path conversion failed before the handler | Path variable type | Accept a string, parse and return a clear 400 |

## Media types

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| 406 Not Acceptable | No converter for `Accept`, or `produces` too narrow | Repeat with `Accept: application/json` | Add the converter or widen `produces` |
| 415 Unsupported Media Type | Client sent the wrong `Content-Type` | Inspect the header | Use `consumes` and document the expected type |
| Error response is HTML | Default error page selected by `Accept` | `curl -H 'Accept: application/json'` | API-specific error handler producing problem JSON |
| `problem+json` not returned | Problem support disabled or advice returns a plain map | Check `spring.mvc.problemdetails.enabled` and return type | Return `ProblemDetail` or set the media type explicitly |

## Filters and interceptors

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| Runs twice | `@Component` plus explicit registration | Log a request ID twice | Keep one registration path |
| Wrong order | Missing or conflicting `@Order` | Observe headers/MDC at the handler | Set explicit order on registration |
| Interceptor never runs | Path pattern mismatch or pre-handler rejection | Log in `preHandle` | Fix patterns; check security filter ordering |
| MDC leaks between requests | Not cleared in a `finally` block | Assert after the request | Clear in `finally` or use try-with-resources |
| Filter exception bypasses advice | Filter runs outside the dispatcher | Stack trace location | Handle in the filter or a container error handler |

## Pagination

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| Huge page accepted | No maximum size | Request `size=100000` | Cap size in the resolver or a custom argument |
| Sort by a private column | No allowlist | Request `sort=password` | Validate against public fields |
| Duplicated or missing rows across pages | Unstable sort (no unique tiebreaker) | Compare page boundaries | Add a unique tiebreaker to the sort |
| Off-by-one with clients | Zero-based page index undocumented | Read the contract | Document or adapt the index explicitly |

## Clients

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| Requests hang forever | No read timeout | Stub that delays | Set connect/read timeouts |
| Thread pool exhaustion | Unbounded pool + slow dependency | Thread dump shows waiting threads | Bound the pool, add timeouts and bulkheads |
| Duplicate side effects | Retrying a non-idempotent request | Check retry configuration | Retry only idempotent calls with an idempotency key |
| Wrong base URL in prod | Hard-coded or profile default | Inspect bound properties | Externalize and validate at startup |
| SSL failure | Trust store or certificate chain | Exception message | Fix the trust configuration; never disable verification |

## Safety rules

- Never disable validation, CSRF or TLS verification to make a test pass.
- Never expose stack traces or internal details to clients.
- Test with synthetic data, not production traffic.
- State which statuses, media types and clients were not exercised.
