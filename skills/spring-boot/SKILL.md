---
name: spring-boot
description: "Use for broad or mixed Spring Boot work: discovering the installed Spring Boot, Spring Framework and JDK versions; reading Maven or Gradle dependency management; choosing starters; shaping the package layout; handling application.yml, profiles and typed configuration; exposing Actuator safely; and routing a task to spring-boot-architecture, spring-boot-web, spring-boot-data, spring-boot-security or spring-boot-operations. Entry point to the Spring Boot family; it does not replace Java language, database, authentication or deployment skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: spring-boot
  category: backend
  kind: framework
---

# Spring Boot

## Purpose and activation

Spring Boot is an opinionated assembly of Spring Framework, embedded servers and auto-configuration. Most production defects are not in application code alone: they come from a starter that was never meant to be on the classpath, a profile that leaks development defaults into production, a property bound to the wrong key, or a health endpoint that exposes more than intended.

The outcome is a scoped Spring Boot change with recorded versions, an explicit starter and auto-configuration inventory, one owning capability, and evidence from startup, a narrow test and the affected HTTP or data path.

Activate when:

- the request names Spring Boot but the concern is not yet clear ("make this production-ready", "why won't it start");
- starters, auto-configuration, configuration, profiles and package layout interact;
- a change may cross the web, data, security or operations boundary and must be routed;
- a Boot major or minor upgrade changes the JDK baseline, starter names or Jakarta namespace assumptions;
- the same symptom could come from auto-configuration, a missing bean, a profile or a dependency conflict.

Deactivate once the task resolves to one capability; load that child directly.

Version anchor, checked 2026-12-08: Spring Boot 4.2.0 (released 2026-11-19) is current; 4.1.3 and 4.0.10 shipped the same day. Boot 4.2 requires Java 17+, supports Java 17 through 27, requires Spring Framework 7.1.0+, Maven 3.6.3+ or Gradle 8.14+/9.x, and embeds Tomcat 11 or Jetty 12.1. Spring Framework 7.1.0 was released 2026-11-19. JDK 25 is the current LTS; JDK 27 is the latest non-LTS release. These are orientation points, not the project's versions.

## When not to use

- **Java language, generics, records, virtual threads or build tooling only**: use `java` (planned), `java-language` (planned) or `java-tooling` (planned); apply this skill's method and record the gap.
- **Web contract, validation or error mapping only**: use `spring-boot-web`.
- **Bean wiring, configuration properties or profiles only**: use `spring-boot-architecture`.
- **JPA, transactions, repositories or migrations only**: use `spring-boot-data`.
- **Spring Security, sessions, OAuth2 or authorization only**: use `spring-boot-security`.
- **Actuator, health probes, metrics, containers or deployment only**: use `spring-boot-operations`.
- **SQL shape, isolation levels or migration design**: use `database`, `database-transactions` or `database-migrations`.
- **A live incident**: stabilize and roll back first with `reliability-incident-response`; resume design after recovery.

## Project discovery

Record evidence; "a typical Boot app" from memory is not evidence.

| Area | Evidence to collect |
|---|---|
| JDK and build | `java -version`; `./mvnw -v` or `./gradlew -v`; toolchain and `sourceCompatibility`/`release` |
| Boot and Framework | Parent/plugin version in `pom.xml`, `build.gradle(.kts)` or version catalog; startup banner; `spring-boot-dependencies` BOM |
| Starters | Declared starters and transitive tree (`dependency:tree` or `dependencies`); servlet vs reactive; test starters |
| Application class | `@SpringBootApplication` location and package; whether component scanning covers the code |
| Web stack | Spring MVC or WebFlux; embedded server; `server.port`; context path |
| Configuration | `application.properties`/`application.yml`, profile files, `spring.config.import`, environment variables, command-line args |
| Profiles | Active/default profiles, profile groups, multi-document YAML, which beans are conditional |
| Data and security | Data source, JPA/JDBC, migrations; Security filter chain; session or token strategy |
| Actuator | Exposed endpoints, access levels, management port, health details, sanitization |
| Quality gates | Exact formatter, check, test and integration-test commands CI runs |

Read-only discovery:

```bash
java -version
./mvnw -q dependency:tree -Dincludes=org.springframework.boot:*
./gradlew dependencyInsight --dependency spring-boot
rg -n "@SpringBootApplication|@ConfigurationProperties|@Profile|@Conditional|spring\.(profiles|config|autoconfigure)|management\.|server\." src test
```

If the JDK, Boot version, build entry point or web stack cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** Which caller or operator must complete which task, and how success is observed.
2. **Inventory the runtime.** Complete the discovery table. Confirm Boot, Spring Framework, JDK and web stack before using any API.
3. **Trace one path.** Follow a representative request or startup path through the controller, service, repository, security and configuration that affect it.
4. **Classify the change.** Architecture, web, data, security, operations or family-wide. Name the siblings deliberately not loaded.
5. **Wire the smallest slice.** Prefer changing an existing starter or bean over adding another; never add a starter to fix a missing class without checking what it auto-configures.
6. **Check the boundaries.** No secrets in config committed to the repository; no new endpoint without an authorization decision; no production-profile change without a rollback path.
7. **Verify and report.** Run the project's own build and narrow tests, start the context for each affected profile, exercise success and failure, and record what was not checked.

### Child selection

All five children are ready and independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `spring-boot-architecture` | Beans, scopes, `@ConfigurationProperties`, profiles, auto-configuration ordering, test context | The task is an endpoint, query or deployment detail | `spring-boot-web`, `spring-boot-operations` |
| `spring-boot-web` | Controllers, functional routes, validation, error responses, content negotiation, filters, pagination, HTTP clients | The defect is persistence, identity or runtime topology | `spring-boot-data`, `spring-boot-security` |
| `spring-boot-data` | JPA/JDBC, repositories, transactions, migrations, connection pools | The concern is HTTP contract or bean wiring | `database`, `spring-boot-web` |
| `spring-boot-security` | Filter chain, authentication, sessions, OAuth2/OIDC, authorization rules, CSRF, CORS policy | The task is only a generic secret-handling question | `security-secrets`, `authentication-authorization` |
| `spring-boot-operations` | Actuator, health probes, metrics, logging, JVM containers, packaging, native images, deployment | A single config property or web mapping is the whole task | `devops-deployment`, `observability` |

### Cross-domain selection

| Skill | Load when | Defer because |
|---|---|---|
| `java` / `java-language` / `java-tooling` (planned) | Language semantics, modules, compiler flags, build tool internals | The Spring family owns the framework adaptation, not Java itself |
| `database` | SQL design, indexing, isolation, engine-specific behavior | `spring-boot-data` owns repositories and transaction boundaries |
| `database-transactions` | Propagation, rollback rules, outbox or locking design | Spring annotations only express the chosen policy |
| `authentication` / `authentication-oauth-oidc` / `authentication-authorization` | Identity protocol, token validation model, policy design | `spring-boot-security` owns the Spring Security wiring |
| `security-secrets` | Secret storage, rotation and leakage response | Boot only loads configuration |
| `devops` / `devops-deployment` | Container, pipeline, rollout and rollback mechanics | `spring-boot-operations` owns the application-side behavior |
| `observability-logging` | Log schema, correlation and retention policy | Actuator exposure is application configuration |

## Correctness, security and operations

**Correctness.** Bind configuration to typed properties and fail fast on invalid values. Keep one `@SpringBootApplication` class at the root of the scanned package. Do not mix Spring MVC and WebFlux starters without an explicit reason; when both are present, Spring MVC takes precedence in web-type detection. Prefer managed dependency versions from the Boot BOM over hand-pinned ones.

**Security.** Only `/actuator/health` is exposed over HTTP by default; exposing more requires an access decision, and the `shutdown` endpoint is disabled by default. Never commit credentials or production connection strings. Treat `management.endpoints.web.exposure.include=*` as a security change. Do not disable CSRF or security to make a test pass. Boot's default error page can leak exception details; route errors through an explicit handler in `spring-boot-web`.

**Operations.** Package an executable jar with the Boot plugin or a container image with the documented buildpack/plugin path. Keep liveness and readiness separate. Record the JDK used at build and at runtime; a native image needs GraalVM 25 or above on Boot 4.2. Profile-specific behavior that was not started is residual risk, not a pass.

**Version-dependent advice.** Boot 4 uses the Jakarta namespace and Spring Framework 7.x; Boot 3.x guidance about `javax` or old starters does not transfer. Starters were reorganized in Boot 4: `spring-boot-starter-web` is deprecated in favor of `spring-boot-starter-webmvc`, and many capabilities now have dedicated modules. Jackson 3 (`tools.jackson.databind`) is the primary mapper in this generation, with Jackson 2 deprecated. Confirm every name against the installed dependency tree before quoting it.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong starter for the web stack | Both MVC and WebFlux present; behavior differs from expectation | Remove the unused starter and its transitive server; retest the actual runtime |
| Auto-configuration not applied | `--debug` conditions report shows a negative match | Read the condition reason; supply the missing bean/property or narrow the exclusion |
| Duplicate or missing bean | `NoUniqueBeanDefinitionException` or `NoSuchBeanDefinitionException` at startup | Add a qualifier or primary, or fix the condition; do not blanket-scan |
| Profile leakage | Dev-only bean active in `prod`; production defaults come from `application.properties` | Make beans conditional, group profiles explicitly, and start a context test per profile |
| Property binding drift | Unknown or unbound keys; startup succeeds with defaults | Use canonical kebab-case keys, validation and generated metadata |
| Dependency mismatch | `NoSuchMethodError`, `ClassNotFoundException` or jakarta/javax clash | Use the Boot BOM; inspect the dependency tree for a competing version |
| Actuator over-exposure | `env`, `heapdump` or `shutdown` reachable | Restrict exposure and access, secure the management port, rotate anything leaked |
| Silent test context reuse | A test passes only with another test's profile or bean | Make the context key explicit; use `@DirtiesContext` sparingly |

The diagnostic catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
./mvnw -q verify          # or ./gradlew check
./mvnw -q spring-boot:run -Dspring-boot.run.profiles=test   # if the project uses it
java -jar target/app.jar --debug
```

Add task-specific evidence:

- a startup log for each affected profile, with the active profiles and server port;
- the conditions report lines for the beans that changed;
- one narrow test (slice or context) that fails before and passes after;
- an HTTP request for success and failure, or a repository/transaction test for data changes;
- an Actuator check proving exposure and access are what you claim.

Complete when versions are recorded, the owning capability is named, configuration and bean changes are proven per profile, checks that ran are reported, and unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `spring-boot-architecture`, `spring-boot-web`, `spring-boot-data`, `spring-boot-security`, `spring-boot-operations` — select with the tables above.
- `backend` — framework-neutral server context this family implements.
- `java` (planned), `java-language` (planned), `java-tooling` (planned), `kotlin` (planned) — language and build details; record the gap instead of inventing them.
- `database`, `database-transactions`, `database-migrations` — SQL, transaction and migration design consumed by `spring-boot-data`.
- `authentication`, `authentication-oauth-oidc`, `authentication-sessions`, `authentication-authorization` — identity and policy design consumed by `spring-boot-security`.
- `security`, `security-secrets` — threat model and secret lifecycle.
- `testing`, `testing-integration` — test strategy; `spring-boot-operations` owns Boot test slices.
- `observability`, `observability-logging` — logs, metrics and tracing around Actuator.
- `devops`, `devops-deployment` — pipelines, containers, rollout and rollback.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to Spring Boot, and none is installed, bundled, required or implied. First-party fallback: this family, its references and the selected child.

## Sources

- Spring Boot 4.2.0 documentation, including *System Requirements* and *Build Systems* (starters, Maven/Gradle, Tomcat 11, Jetty 12.1, GraalVM 25). https://docs.spring.io/spring-boot/ and https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Externalized Configuration* and *Profiles*. https://docs.spring.io/spring-boot/reference/features/external-config.html and https://docs.spring.io/spring-boot/reference/features/profiles.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Auto-configuration*. https://docs.spring.io/spring-boot/reference/using/auto-configuration.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Endpoints* and *Testing Spring Boot Applications*. https://docs.spring.io/spring-boot/reference/actuator/endpoints.html and https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html — accessed 2026-12-08.
- Spring Framework 7.1.0 documentation and *Spring Framework Versions* (JDK 17–27, Jakarta EE 11). https://docs.spring.io/spring-framework/ and https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-Versions — accessed 2026-12-08.
- Spring Boot release announcements: 4.2.0, 4.1.3 and 4.0.10, all released 2026-11-19. https://spring.io/blog/2026/11/20/spring-boot-4-1-3-available-now and https://spring.io/blog/2026/11/20/spring-boot-4-0-10-available-now — accessed 2026-12-08.
- OpenJDK, *JDK 27* (GA 2026-09-15). https://openjdk.org/projects/jdk/27/ — accessed 2026-12-08.
- Oracle, *Java Downloads* (JDK 25 is the latest LTS). https://www.oracle.com/java/technologies/downloads/ — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Structure and web stack](references/structure-and-web.md) | Laying out packages, choosing MVC or WebFlux, picking starters, reading the dependency tree |
| [Configuration and profiles](references/configuration-and-profiles.md) | Property precedence, profile mechanics, typed configuration and environment-specific defaults |
| [Operations](references/operations.md) | Actuator exposure, health, packaging, containers, native images and deployment checks |
| [Failure modes](references/failure-modes.md) | A Boot symptom needs a cause, a detection command and a safe recovery path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
