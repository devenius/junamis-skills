# Filters, interceptors and clients

Use this reference when cross-cutting behavior is in the wrong layer, runs twice, or an outbound HTTP client hangs.

## Filter or interceptor

| Concern | Choose | Why |
|---|---|---|
| Character encoding, CORS at the container, security headers | Servlet `Filter` | Runs for every request, before the dispatcher |
| Correlation ID / MDC | `Filter` | Must cover requests that never reach a handler |
| Authentication / authorization | Security filter chain | Owned by `spring-boot-security` |
| Handler-aware timing or audit | `HandlerInterceptor` | Has access to the mapped handler |
| Per-controller logic | `HandlerInterceptor` registered for selected paths | Avoids global side effects |
| Response body transformation | `ResponseBodyAdvice` / message converter | Filters see bytes, not the model |

### Filters

```java
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class CorrelationFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req,
                                    HttpServletResponse res,
                                    FilterChain chain) throws IOException, ServletException {
        try (MDC.MDCCloseable ignored = MDC.putCloseable("correlationId", id(req))) {
            chain.doFilter(req, res);
        }
    }
}
```

- A `@Component` filter is registered automatically. If you also declare a `FilterRegistrationBean` for it, it runs twice; pick one registration path.
- `@Order` or `FilterRegistrationBean.setOrder` controls sequencing. Security, correlation and logging have an intended order.
- `OncePerRequestFilter` avoids duplicate execution on forwards/includes.
- Filter exceptions happen before `@ControllerAdvice` in the dispatch chain; handle them in the filter or with an `ErrorController`.

### Interceptors

```java
@Configuration
class WebConfig implements WebMvcConfigurer {
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new TenantInterceptor()).addPathPatterns("/api/**");
    }
}
```

- `preHandle` returns `false` to stop the chain; `postHandle` is skipped on error; `afterCompletion` runs for cleanup.
- Interceptors do not run for static resources unless mapped, and never for requests that fail before handler mapping.
- Registering the same interceptor twice runs it twice.

## Outbound HTTP clients

| Client | Model | Choose when |
|---|---|---|
| `RestClient` | Imperative, fluent | MVC / blocking service |
| `WebClient` | Reactive, fluent | WebFlux or fully reactive pipeline |
| `RestTemplate` | Imperative, template methods | Legacy only; deprecated in favor of `RestClient` in Spring Framework 7.1 |
| HTTP Service Client (`@HttpExchange`) | Declarative interface | A stable remote contract expressed as an interface |

Boot auto-configures prototype `RestClient.Builder` and `WebClient.Builder` beans. Inject and customize them rather than calling `RestClient.create()`/`WebClient.create()`, which bypass auto-configuration and customizers.

```java
@Service
class InventoryClient {
    private final RestClient client;

    InventoryClient(RestClient.Builder builder) {
        this.client = builder.baseUrl("https://inventory.example.com").build();
    }

    Inventory get(long sku) {
        return client.get().uri("/inventory/{sku}", sku)
                .retrieve()
                .onStatus(HttpStatusCode::isError, (req, res) -> {
                    throw new InventoryUnavailableException(sku, res.getStatusCode());
                })
                .body(Inventory.class);
    }
}
```

Rules:

- Set connect and read timeouts explicitly; a client without a timeout can pin request threads indefinitely.
- Retry only idempotent operations, with a bounded attempt count and backoff; never retry a non-idempotent POST blindly.
- Map downstream errors into your own exception type and, ultimately, a stable problem response.
- Propagate correlation IDs and only the headers the downstream service needs.
- Do not log authorization headers or bodies containing personal data.
- Bound connection pools per host and align them with the downstream capacity.
- Test against a stub or mock server for success, timeout and error status; do not call the real service in unit tests.

## Testing cross-cutting behavior

```java
@WebMvcTest(controllers = OrderController.class)
@Import(WebConfig.class)
class InterceptorTests { ... }
```

- Assert the ordering effect (the header is present before the handler, MDC is cleared after).
- For filters, use `MockMvc` with `.addFilters(...)` or a full `@SpringBootTest`.
- For clients, use `MockRestServiceServer` (RestTemplate), a mock web server, or the Boot client slice; assert timeout and error mapping, not just the happy path.

## Version caveats

- Spring Framework 7.1 lists `RestTemplate` as deprecated in favor of `RestClient`.
- Boot 4 starter names differ from Boot 3 (`spring-boot-starter-restclient`, `spring-boot-starter-webclient`); confirm with the dependency tree.
- Servlet and Jakarta packages are `jakarta.servlet.*`, not `javax.servlet.*`.
