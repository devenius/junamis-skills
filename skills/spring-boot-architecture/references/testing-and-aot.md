# Testing and AOT

Use this reference to prove which beans and properties are active, keep test contexts honest, and understand native-image limits.

## Test levels

| Annotation | Loads | Use for |
|---|---|---|
| Plain JUnit | Nothing | Domain logic and pure services |
| `@SpringBootTest` | Full application context | Integration behavior, configuration wiring, transactions |
| `@WebMvcTest` | Web slice plus `@ControllerAdvice` etc. | Controller mapping, validation, error bodies |
| `@DataJpaTest` | JPA slice with an embedded/test database | Repositories, mappings, queries |
| `@JsonTest` | JSON mapper slice | Serialization shape and annotations |
| `@RestClientTest` | Client slice with a mock server | HTTP client configuration and error mapping |
| `ApplicationContextRunner` | Minimal, programmatic context | Auto-configuration and conditional bean tests |

Run the narrowest level that proves the claim. A full context test for a validation rule is slow and hides the cause.

## Proving the object graph

```java
class PaymentAutoConfigurationTests {
    private final ApplicationContextRunner runner =
            new ApplicationContextRunner()
                    .withUserConfiguration(PaymentConfiguration.class);

    @Test
    void stripeGatewayIsPrimaryWhenConfigured() {
        runner.withPropertyValues("app.payment.provider=stripe")
              .run(ctx -> assertThat(ctx).hasSingleBean(PaymentGateway.class));
    }
}
```

For profiles:

```java
@SpringBootTest
@ActiveProfiles("prod")
class ProdContextTests {
    @Autowired ApplicationContext ctx;

    @Test
    void seedDataBeanIsAbsent() {
        assertThat(ctx.getBeanNamesForType(SeedData.class)).isEmpty();
    }
}
```

Assert both presence and absence; a test that only checks the happy bean never catches leakage.

## Context caching

Spring caches contexts by a key derived from configuration classes, active profiles, property sources, context initializers and other customizers. Consequences:

- A test with different `properties` or `@ActiveProfiles` creates a second context; suites with many combinations become slow.
- `@MockitoBean`/`@MockitoSpyBean` changes the key and creates a new context.
- `@DirtiesContext` forces reloads; use it only when state truly cannot be isolated.
- A test that passes only after another test indicates shared mutable state, not caching luck.

Prefer a few explicit context configurations over many one-off annotations.

## Test configuration

- `@TestConfiguration` is additive and is not picked up by component scanning; import it explicitly.
- A nested `@Configuration` in a test replaces the primary configuration; usually not what you want.
- `@MockitoBean` replaces a bean in the context; `@TestBean` supplies a specific instance.
- `@DynamicPropertySource` supplies values that cannot be known statically (containers, ports); `@TestPropertySource` is for static values.
- Use Testcontainers for real databases or brokers rather than an H2 approximation when the behavior is engine-specific.

## Transactions in tests

`@Transactional` on a test rolls back by default. With `RANDOM_PORT` or `DEFINED_PORT` the server runs in another thread and transaction, so server-side writes are not rolled back. Prefer a test-specific database or explicit cleanup for real-HTTP tests.

## AOT and native images

- Boot 4.2 supports GraalVM 25+ native images.
- AOT processing generates bean definitions and reflection hints at build time. Dynamic constructs (reflection by name, dynamic proxies, `@Conditional` decisions that depend on runtime state) may need explicit hints or may behave differently.
- `@ConfigurationProperties`, `@Bean` methods and component scanning are AOT-friendly; ad-hoc `Class.forName`, dynamic bean registration and runtime proxies are not.
- Test the native image, not just the JVM build. Startup time and reflection errors appear only in the native binary.
- Build hints with the documented runtime-hints API; do not blanket-enable reflection.

## Verification commands

```bash
./mvnw -q test
./mvnw -q verify
./mvnw -q spring-boot:build-image       # if the project publishes an image
./gradlew nativeCompile               # if native is configured
```

Report which level ran, which profiles were active, and which paths were not exercised.

## Version caveats

`@MockitoBean` is the Spring Framework 7.x replacement for the older Boot `@MockBean` style. `@WebMvcTest` and other slice annotations moved packages across Boot 4 modules; trust the IDE/imports from the installed version rather than an old blog post.
