---
name: spring-boot-architecture
description: "Use for Spring Boot application wiring and structure: package and module boundaries, layered versus hexagonal organization, bean discovery and scopes, constructor injection, @ConfigurationProperties binding and validation, profile mechanics, auto-configuration conditions, dependency direction and testability. Select it when the defect is in how the object graph is composed rather than in an HTTP contract, a query or a security rule."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: spring-boot
  category: backend
  kind: capability
---

# Spring Boot architecture

## Purpose and activation

Spring Boot does not remove architecture; it makes the wiring implicit. This capability owns the composition layer beneath web, data, security and operations: how configuration becomes typed properties, how beans are discovered and injected, how auto-configuration is ordered or excluded, and how profiles change the object graph between environments.

The outcome is a predictable object graph in every profile, configuration that fails fast when invalid, dependency direction that matches the intended boundaries, and tests that prove which beans and properties are active.

Activate when:

- scattered `@Value` fields or unvalidated configuration cause startup or environment failures;
- two implementations of one interface produce `NoUniqueBeanDefinitionException`;
- a profile activates beans it should not, or a missing profile silently falls back to development defaults;
- package boundaries, module boundaries or layer direction are being designed or reviewed;
- bean scope, lifecycle, circular dependency or initialization order is the problem;
- test contexts leak configuration or beans into each other.

Adjacent negative: a `@RestController` with validation and problem details belongs to `spring-boot-web`; Hikari sizing, repositories and transaction boundaries belong to `spring-boot-data`.

Version anchor, checked 2026-12-08: Spring Boot 4.2.0 (2026-11-19) requires Java 17+, supports Java 17–27, and requires Spring Framework 7.1.0+ (released 2026-11-19). JDK 25 is the current LTS; JDK 27 is the latest non-LTS. The Spring Framework 7.x line uses a Jakarta EE 11 baseline. Discover the project's actual versions before relying on any API.

## When not to use

- **HTTP mapping, validation, error responses, content negotiation, filters or pagination**: use `spring-boot-web`.
- **JPA entities, repositories, transactions or migrations**: use `spring-boot-data`.
- **Security filter chains, authentication or authorization rules**: use `spring-boot-security`.
- **Actuator exposure, metrics, health probes, packaging or deployment**: use `spring-boot-operations`.
- **Java language semantics, modules or compiler configuration**: use `java` (planned) or `java-language` (planned).
- **Generic architecture vocabulary without a Spring context**: use `backend` or `software-architecture`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Boot, Spring Framework, JDK, Kotlin if present; build tool |
| Entry point | `@SpringBootApplication` package; explicit `@ComponentScan`, `@Import`, `@Configuration` classes |
| Configuration | File names and locations, profile documents, `spring.config.import`, environment variables |
| Profiles | Active/default profiles, `spring.profiles.group.*`, `@Profile` usage, test profiles |
| Beans | Component stereotypes, `@Bean` methods, `@Primary`, `@Qualifier`, `ObjectProvider`, scopes |
| Conditions | `@ConditionalOnProperty`, `@ConditionalOnClass`, `@ConditionalOnMissingBean`, custom conditions |
| Auto-configuration | Exclusions at annotation or property level; overridden beans |
| Properties | `@ConfigurationProperties` classes, `@Value` count, validation annotations, generated metadata |
| Lifecycle | `@PostConstruct`, `@PreDestroy`, `ApplicationRunner`, `CommandLineRunner`, lazy initialization |
| Tests | `@SpringBootTest`, slice tests, `@TestConfiguration`, `@MockitoBean`, `ApplicationContextRunner`, context cache keys |

```bash
./mvnw -q dependency:tree -Dincludes=org.springframework.boot:*
rg -n "@SpringBootApplication|@ComponentScan|@ConfigurationProperties|@Value|@Profile|@Conditional|@Qualifier|@Primary|@Scope|@Lazy" src test
rg -n "spring\.(profiles|config|autoconfigure|main)|management\." src/main/resources src/test/resources
java -jar target/app.jar --debug
```

The `--debug` startup flag prints the auto-configuration conditions report. If the build or entry point cannot be established, stop and report it.

## Workflow

1. **Discover.** Record versions, starters, entry-point package, configuration files, active profiles and the exact startup failure or ambiguous injection.
2. **Read the condition report.** List which auto-configuration classes matched and which did not, with the reason.
3. **Model configuration.** Group related keys into one typed properties class per bounded concern; add defaults, validation and metadata.
4. **Resolve the graph.** Prefer constructor injection for required collaborators; use qualifiers, primary beans or conditions deliberately; remove cycles by extracting a collaborator instead of hiding them with `@Lazy`.
5. **Constrain profiles.** Make environment-specific beans conditional, keep production defaults safe, and make a missing required profile or property fail rather than silently use development settings.
6. **Verify per profile.** Start the context for each profile, assert bean presence and absence, and print effective properties with secrets redacted.
7. **Report.** Property sources, conditions, profiles tested, startup evidence and remaining environment-specific risk.

### Choosing a structure

| Structure | Use when | Costs |
|---|---|---|
| Layered by technical role (`controller`, `service`, `repository`) | Small service, one team, CRUD-heavy | Domain boundaries blur; changes span layers |
| Feature-first packages (`order`, `billing`) | Multiple bounded areas, growing team | Shared technical concerns need an explicit home |
| Hexagonal (domain plus inbound/outbound adapters) | Business rules must be independent of web, persistence or messaging | More interfaces; not worth it for a thin CRUD service |
| Multi-module build | Enforced compile-time boundaries or separate deployables | Build complexity; version alignment across modules |

Choose the smallest structure that makes the intended dependency direction enforceable. A package diagram that the compiler does not enforce will drift.

### Bean and configuration rules

- Constructor injection for required dependencies; field injection hides cycles and breaks testability.
- One `@ConfigurationProperties` record/class per external concern, `@Validated`, with `jakarta.validation` constraints and no secret defaults.
- `@Configuration(proxyBeanMethods = false)` when `@Bean` methods do not call each other; it avoids unnecessary CGLIB proxying.
- Singleton beans must be stateless or thread-safe. Request/session-scoped dependencies injected into singletons need scoped proxies, not manual storage.
- Use `ObjectProvider<T>` for optional or lazy collaborators instead of `@Autowired(required = false)`.
- Exclude an auto-configuration narrowly by class or property, never disable a whole starter to hide one wrong bean.

## Correctness, security and operations

**Correctness.** Property precedence is defined: later sources override earlier ones. Test annotations and command-line arguments outrank config files; OS environment variables and Java system properties outrank packaged `application.properties`. Within config data, external files override packaged files and profile-specific files override the default file. Keep one canonical key spelling (kebab-case) and let relaxed binding handle environment variables. A profile group can hide which profiles actually run; assert the resolved profile list.

**Security.** Secrets belong in a secret manager or environment injection, never in committed config or defaults. `env` and `configprops` Actuator endpoints are sanitized by default, but exposure is still a decision. A missing secret should fail startup, not fall back to a development key. Do not disable configuration validation to make an environment start.

**Operations.** Bean conditions change between profiles; a green `test` profile says nothing about `prod`. Profile-specific startup that was not run is residual risk. With AOT/native images, reflection-dependent configuration may need hints; verify rather than assume.

**Version-dependent advice.** Boot 4 is Jakarta-based and paired with Spring Framework 7.x. In Boot 4 many capabilities moved into dedicated modules, and `spring-boot-starter-web` is deprecated in favor of `spring-boot-starter-webmvc`. `@MockitoBean` (Spring Framework) replaces the older Boot `@MockBean` style; confirm what the installed version supports. Constructor binding, `@ConfigurationPropertiesScan` and metadata generation are version-sensitive: check the reference for the installed version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Ambiguous or missing bean | `NoUniqueBeanDefinitionException`, `NoSuchBeanDefinitionException`, condition report | Add an explicit qualifier/primary or fix the condition; do not broaden scanning |
| Profile leakage | Dev bean active in production; context test per profile differs | Make beans conditional, use explicit groups, require properties at startup |
| Property drift | Key present in one environment only; relaxed binding maps an unexpected name | Canonical keys, validation, generated metadata, per-environment tests |
| Circular dependency | Startup cycle error, or behavior depends on initialization order | Extract a collaborator or use an event; `@Lazy` only as a documented last resort |
| Over-broad exclusion | Missing bean surfaces later at runtime | Exclude narrowly or override the bean |
| Test context pollution | A test passes only after another test ran | Isolate properties/profiles, inspect context cache keys, use `@DirtiesContext` sparingly |
| Mutable singleton | Race conditions or cross-request state | Remove state, use request scope with a proxy, or synchronize the minimal section |

Detailed diagnostics are in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
./mvnw -q verify          # or ./gradlew check
./mvnw -q test -Dtest=ContextProfileTests
java -jar target/app.jar --debug --spring.profiles.active=test
```

Add task-specific evidence:

- an `ApplicationContextRunner` or `@SpringBootTest` assertion that a bean exists in one profile and not another;
- a startup failure test proving a required property is validated;
- the conditions report excerpt for the beans that changed;
- a printed effective-properties snapshot with secrets redacted.

Complete when versions and profiles are recorded, the active bean set is proven per profile, property precedence is explained, dependency direction is stated, and unrun environments are labeled as residual risk.

## Related first-party skills

- Parent: `spring-boot` — start there for a broad or unclassified Boot task.
- Siblings, all ready: `spring-boot-web`, `spring-boot-data`, `spring-boot-security`, `spring-boot-operations` — load only when the task crosses into them.
- `backend` — framework-neutral server architecture.
- `database`, `database-transactions` — persistence and transaction design when the boundary is a repository.
- `java` (planned), `kotlin` (planned) — language details; record the gap.
- `security`, `security-secrets` — secret lifecycle and threat modeling.
- `testing`, `testing-integration` — test strategy; this skill owns the Boot context-test specifics.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies, and no external skill is installed, bundled or required. First-party fallback: this skill, its references and `spring-boot`.

## Sources

- Spring Boot 4.2.0, *System Requirements* (Java 17–27, Spring Framework 7.1.0+, Gradle/Maven versions). https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Externalized Configuration* (property source order, config data order, `spring.config.import`). https://docs.spring.io/spring-boot/reference/features/external-config.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Profiles* (`spring.profiles.active`/`default`/`include`, groups, multi-document rules). https://docs.spring.io/spring-boot/reference/features/profiles.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Auto-configuration* (conditions report with `--debug`, exclusions, `spring.autoconfigure.exclude`). https://docs.spring.io/spring-boot/reference/using/auto-configuration.html — accessed 2026-12-08.
- Spring Boot 4.2.0, *Testing Spring Boot Applications* (slices, `@TestConfiguration`, context caching). https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html — accessed 2026-12-08.
- Spring Framework 7.1.0 documentation, *Bean Scopes* and *@MockitoBean and @MockitoSpyBean*. https://docs.spring.io/spring-framework/ and https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-Versions — accessed 2026-12-08.
- Spring Boot release announcements 4.2.0, 4.1.3, 4.0.10 (all 2026-11-19). https://spring.io/blog/2026/11/20/spring-boot-4-1-3-available-now — accessed 2026-12-08.
- OpenJDK, *JDK 27* (GA 2026-09-15); Oracle, *Java Downloads* (JDK 25 latest LTS). https://openjdk.org/projects/jdk/27/ and https://www.oracle.com/java/technologies/downloads/ — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Configuration properties](references/configuration-properties.md) | Designing typed configuration, validation, metadata and precedence |
| [Beans and profiles](references/beans-and-profiles.md) | Diagnosing scopes, injection ambiguity, conditions, lifecycle and profile leakage |
| [Testing and AOT](references/testing-and-aot.md) | Proving the graph per profile, context caching, slices, native-image limits |
| [Failure modes](references/failure-modes.md) | A wiring symptom needs a cause and a recovery path |
| [Sources](references/sources.md) | Confirming a version, URL or claim date |
