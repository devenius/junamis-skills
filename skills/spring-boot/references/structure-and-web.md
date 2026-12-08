# Structure and web stack

Use this reference when laying out a Boot project, choosing starters, or deciding between Spring MVC and WebFlux.

## Package layout

```
com.example.orders
├── OrdersApplication.java        # @SpringBootApplication at the root
├── order                        # feature slice
│   ├── OrderController.java
│   ├── OrderService.java
│   ├── OrderRepository.java
│   └── Order.java
├── billing
└── shared                       # cross-cutting, dependency-free helpers
```

Rules:

- Keep the `@SpringBootApplication` class in the root package so component scanning covers every slice. An explicit `@ComponentScan` narrows that and is easy to get wrong.
- Prefer feature slices over a global `controller/service/repository` split once there is more than one bounded area.
- Put configuration classes next to the feature they configure, or in a `config` package if they are truly application-wide.
- Keep `src/main/resources` for configuration and static/template assets; test-only configuration belongs in `src/test/resources` or `@TestConfiguration`.

## Starters

Starters are dependency descriptors; they bring both libraries and auto-configuration. Add the smallest one that names the capability.

| Need | Starter (Boot 4.2) | Notes |
|---|---|---|
| MVC REST API with Tomcat | `spring-boot-starter-webmvc` | `spring-boot-starter-web` is deprecated in favor of it |
| Reactive API | `spring-boot-starter-webflux` | Brings Reactor Netty by default |
| Bean validation | `spring-boot-starter-validation` | Hibernate Validator implementation |
| JPA/Hibernate | `spring-boot-starter-data-jpa` | Pair with a JDBC driver and migration tool |
| JDBC only | `spring-boot-starter-jdbc` | HikariCP pool |
| Spring Security | `spring-boot-starter-security` | OAuth2/SAML have dedicated starters |
| Actuator | `spring-boot-starter-actuator` | Production endpoints are opt-in |
| Tests | `spring-boot-starter-test` | JUnit Jupiter, AssertJ, Mockito, Spring Test |

Do not add a starter to obtain one class. Inspect its transitive tree and auto-configuration first; a test-scoped library or a direct dependency is often enough.

## MVC or WebFlux

| Factor | Spring MVC | WebFlux |
|---|---|---|
| Programming model | Blocking, one thread per request | Non-blocking, event loop |
| Typical store | JPA/JDBC, Hikari | R2DBC, reactive drivers |
| Blocking work | Expected | Must be offloaded or it stalls the event loop |
| When to choose | Default for CRUD and team familiarity | High concurrency with a fully reactive stack |
| Starter | `spring-boot-starter-webmvc` | `spring-boot-starter-webflux` |

If both starters are present, Spring MVC takes precedence in web-application-type detection. That is a configuration accident, not a feature: remove the unused stack.

## Dependency management

- Keep the Boot parent or import `spring-boot-dependencies`; let the BOM choose Spring and library versions.
- Override a version only for a specific, documented reason, and re-check compatibility on every Boot upgrade.
- Run the dependency tree before blaming your code for a `NoSuchMethodError` or a `javax`/`jakarta` clash.

```bash
./mvnw -q dependency:tree -Dincludes=org.springframework.boot:*
./gradlew dependencyInsight --dependency spring-boot
```

## Executable artifacts

- Maven: `spring-boot-maven-plugin` with the `repackage` goal.
- Gradle: the Boot plugin plus the `bootJar` task.
- Containers: Cloud Native Buildpacks (`bootBuildImage`) or a layered-jar Dockerfile.
- Keep the build JDK and runtime JDK recorded; class-file versions must match.
