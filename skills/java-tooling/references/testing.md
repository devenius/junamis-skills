# Testing

Use this reference to wire the JVM test stack correctly and to decide what a test actually needs.

## JUnit generations

| Generation | Model | When |
|---|---|---|
| JUnit 4 | `@Test` from `org.junit`, runners, `@Rule` | Legacy; keep only while migrating |
| JUnit 5 (Jupiter) | `@Test`, extensions, parameterized, nested, dynamic tests | Common baseline in existing projects |
| JUnit 6 | Jupiter programming model on the JUnit Platform; requires Java 17+ at runtime | Newer projects, checked on 2026-12-08 at 6.1.3 |
| Vintage | Engine that runs JUnit 3/4 tests on the platform | Temporary bridge only; deprecated |

Rules:

- Pick one engine deliberately. Mixing Jupiter and Vintage hides duplicates and order effects.
- `junit-bom` aligns the platform, Jupiter and Vintage versions.
- Maven: surefire for unit tests, failsafe for `*IT` integration tests bound to `verify`.
- Gradle: `test { useJUnitPlatform() }`; else tests are silently not discovered.

## Useful JUnit features

- `@ParameterizedTest` with `@ValueSource`, `@CsvSource`, `@MethodSource`.
- `@Nested` for grouping and shared setup.
- `assertAll` to report all assertions, not just the first.
- `assertThrows` and `assertTimeoutPreemptively` (the latter runs in another thread; understand the trade-off).
- `@Tag` for suites, `@Disabled` with a reason, assumptions for environment-dependent tests.
- Extensions (`@ExtendWith`) for reusable setup, including Testcontainers and Spring.
- Dynamic tests and test templates for generated cases.

## Testcontainers

```java
@Testcontainers
class OrderRepositoryTest {
    @Container
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:17-alpine");

    @Test
    void savesOrder() { ... }
}
```

- Requires a reachable Docker/Podman engine. In CI, the socket must be available; tests that silently skip without it can hide failures, so decide explicitly.
- Pin images by tag or digest. `latest` makes tests non-reproducible.
- Use the `testcontainers-bom` to align module versions (2.0.5 at the time checked).
- Reuse (`withReuse(true)`) is an optimization and was labelled experimental in the documentation; understand cleanup before enabling it.
- Spring Boot's `@ServiceConnection` can wire a container to application properties; framework details belong to `spring-boot-*`.
- Startup is slow: share a static container per class or suite where isolation permits, and wait for readiness with the module's built-in waits rather than `Thread.sleep`.
- Ryuk (the resource reaper) removes containers; in restricted CI it may need configuration or disabling with explicit cleanup.

## Test strategy

| Layer | Tool | Speed | What it proves |
|---|---|---|---|
| Unit | JUnit, assertions, mocks | Fast | Logic and edge cases |
| Slice | JUnit + framework test slices | Medium | One layer (web, JPA) |
| Integration | Testcontainers, real DB/broker | Slow | Real protocol and schema behaviour |
| Contract | Pact or similar | Medium | Provider/consumer agreement |
| End-to-end | Separate skill (`testing-end-to-end`) | Slowest | A user-visible path |

- Test behaviour, not implementation. A test that breaks on every refactor is a cost.
- One assertion per concept, not necessarily one per method.
- Use deterministic inputs; avoid `LocalDateTime.now()` without a clock.
- Prefer real collaborators in integration tests and fakes over deep mock chains.
- Keep test data isolated: a container per class, a transaction rollback, or unique schemas.

## Flaky tests

- Never call a flaky test "passing". Record the reproduction rate and the suspected non-determinism (ordering, time, network, shared state, concurrency).
- Run the test repeatedly (`-Djunit.jupiter.execution.parallel...`, `--tests`, or a loop) to reproduce.
- Fix the cause: inject a clock, isolate state, remove sleeps, add explicit waits.

## Coverage and quality gates

- Line coverage is a weak signal; branch and mutation testing are stronger and more expensive.
- A coverage threshold is a policy decision; do not add one silently to a project.
- Static analysis (SpotBugs, Error Prone, Checkstyle, PMD, Sonar) belongs to a reviewed configuration, not an unreviewed plugin bump.

## Deterministic checks

```bash
./mvnw test
./mvnw verify                  # integration tests bound to failsafe
./gradlew test
./gradlew check
./gradlew test --tests 'com.example.Order*'
```

Report **passed**, **failed**, **skipped** and **not run** separately. A test that was skipped because Docker was unavailable is not a passing container test.
