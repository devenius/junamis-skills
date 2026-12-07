---
id: spring-boot-architecture
status: planned
kind: capability
category: backend
family: spring-boot
title: "configuration, beans, dependency injection and profiles"
updated: 2026-12-07
---

# `spring-boot-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Spring Boot's application wiring: how configuration becomes typed properties, how beans are discovered and injected, how auto-configuration is ordered and excluded, and how profiles change the object graph between environments. It is the composition layer beneath web, data, security and operations concerns.

It owns:
- Configuration sources and precedence: `application.properties`/`application.yml`, profile-specific files, environment variables, command-line arguments, `spring.config.import` and external config locations.
- Typed configuration: `@ConfigurationProperties`, relaxed binding, validation with Jakarta Bean Validation, constructor binding, nested maps/lists and immutable property records.
- Bean definition: `@Component`, `@Service`, `@Repository`, `@Configuration`/`@Bean`, `@ComponentScan`, `@Import`, conditional beans (`@ConditionalOnProperty`, `@ConditionalOnMissingBean`, `@Profile`).
- Dependency injection: constructor injection, `@Qualifier`, `@Primary`, `ObjectProvider`, optional dependencies, scopes (`singleton`, `prototype`, request/session) and lifecycle callbacks.
- Auto-configuration: what Boot auto-configures, the conditions report, `@SpringBootApplication` exclusions, and overriding a default without disabling the whole starter.
- Profiles and environments: profile groups, activation order, `spring.profiles.active`/`default`, secrets per environment, and testing profiles.
- Bean initialization order: `@DependsOn`, `ApplicationRunner`/`CommandLineRunner`, `@PostConstruct` caveats, lazy initialization, and circular dependency resolution.
- Testing seams: `@SpringBootTest` versus slice tests, `@MockBean`/`@MockitoBean`, `@TestConfiguration`, context caching and profile-specific test config.
- Packaging and AOT: executable jar/war layout, layered jars, native-image hints, and the limits of runtime reflection.

It excludes HTTP endpoint design (`spring-boot-web`), persistence and transactions (`spring-boot-data`), security configuration (`spring-boot-security`), and deployment, metrics and health (`spring-boot-operations`). The outcome is a predictable object graph in every profile, configuration that fails fast when invalid, and tests that can prove which beans and properties are active.

## Activation boundary

- Positive: "Our service reads 30 `@Value` keys and fails when a profile overrides one; move them to validated `@ConfigurationProperties`." Expect typed binding, validation, metadata and a context test per profile.
- Positive: "Two implementations of `PaymentGateway` are injected and startup fails with `NoUniqueBeanDefinitionException`." Expect `@Primary`/`@Qualifier` or conditional bean design, plus a test that selects the intended one.
- Positive: "The `prod` profile still creates the local seed-data bean." Expect conditional bean analysis, profile groups and an assertion on the active bean set.
- Adjacent negative: "Add a `@RestController` with validation and problem-details errors." Use `spring-boot-web`.
- Adjacent negative: "Configure Hikari pool sizing, JPA repositories and transaction boundaries." Use `spring-boot-data`.
- Non-activation: "Why does the container fail to start in Kubernetes with an unknown property?" If the fix is configuration binding or bean conditions, this capability applies; if it is probe/health topology, use `spring-boot-operations`.

## Topics to author

- Property precedence: the documented order from defaults through config files, environment variables, system properties and command-line args; how `spring.config.import` and profile documents interact.
- `@ConfigurationProperties`: prefix rules, kebab-case binding, constructor binding, nested objects, `Map<String, ...>`, validation annotations, `@Validated`, and configuration metadata generation.
- Profile mechanics: `spring.profiles.active`, `spring.profiles.include`, profile groups, multi-document YAML (`---`, `spring.config.activate.on-profile`) and invalid profile combinations.
- Bean discovery: component scanning boundaries, `@SpringBootApplication` package placement, `@Bean` method visibility, proxying and `@Configuration(proxyBeanMethods = false)`.
- Conditional configuration: `@ConditionalOnProperty`, `@ConditionalOnClass`, `@ConditionalOnMissingBean`, custom `Condition`, and reading the condition evaluation report.
- Injection design: constructor injection for required collaborators, `ObjectProvider` for optional/lazy beans, avoiding field injection, and breaking circular dependencies by redesign rather than `@Lazy`.
- Scopes and lifecycle: singleton thread-safety, prototype injection pitfalls, request-scoped proxies, `@PostConstruct`/`@PreDestroy` and `SmartLifecycle`.
- Auto-configuration control: `@EnableAutoConfiguration` exclusions, `spring.autoconfigure.exclude`, overriding a starter's bean, and the risk of excluding too much.
- Testing the graph: `ApplicationContextRunner`, `@SpringBootTest(properties=...)`, slice annotations, context cache keys and avoiding test pollution from profile changes.
- Secrets: environment/secret-manager injection, never committing credentials, encrypted config only with a documented key source, and fail-fast on missing secrets.

## Likely workflow

1. **Discover.** Record the Boot and Java/Kotlin versions, starters, `@SpringBootApplication` location, config files, active profiles and the startup failure or ambiguous injection.
2. **Inspect the condition report.** Run with debug logging for the auto-configuration report and list which beans are created, skipped and why.
3. **Model configuration.** Group related keys into typed properties, add validation and defaults, and document precedence for each environment.
4. **Resolve the graph.** Choose constructor injection, qualifiers, primary beans or conditions; remove circular dependencies by extracting a collaborator where possible.
5. **Constrain profiles.** Make environment-specific beans conditional, keep production defaults safe, and ensure a missing profile fails rather than silently using dev settings.
6. **Verify.** Start the context with each profile, run `ApplicationContextRunner` or slice tests asserting bean presence/absence, and print effective properties without secrets.
7. **Report.** State the property sources, bean conditions, profiles tested, startup evidence and any remaining environment-specific risk.

## Failure modes and safety

- **Ambiguous or missing bean.** Two candidates or a condition that never matches causes startup failure. Detection: `NoUniqueBeanDefinitionException`/`NoSuchBeanDefinitionException` and condition report; recovery: explicit qualifier/primary or corrected condition.
- **Profile leakage.** Dev-only beans or defaults activate in production because a profile is missing or included. Detection: context test per profile; recovery: explicit profile groups, fail-fast required properties.
- **Property drift.** Config keys exist in one environment but not another, or relaxed binding maps an unexpected name. Detection: `@ConfigurationProperties` validation and startup failure; recovery: canonical kebab-case keys and per-environment tests.
- **Circular dependency masked by `@Lazy`.** Startup succeeds but behavior depends on initialization order. Detection: dependency graph review; recovery: extract a service or use events.
- **Over-broad exclusion.** Excluding an auto-configuration removes a required bean and surfaces later as a runtime failure. Detection: context and integration tests; recovery: exclude narrowly or override the bean.
- **Safety boundaries.** Do not disable configuration validation to make startup pass; do not commit secrets or production connection strings; activating a production profile or changing bean conditions in a shared environment requires explicit approval and a rollback path.

## Evaluation cases

- Activation positive: "Move five `@Value` fields into a validated properties class and prove startup fails when a required key is absent." Expect typed binding, validation, metadata and a failing-context test.
- Activation positive: "A test configuration leaks into other tests and changes which gateway bean is active." Expect context-cache analysis, profile/property isolation and a test-order-independent assertion.
- Adjacent negative: "Design the JPA entities and repository queries for orders." Expect routing to `spring-boot-data`.
- Failure/security: "Exclude `DataSourceAutoConfiguration` because the app starts without a database in CI." Expect a warning about masked production failure, a test-profile-scoped solution and evidence for both profiles.
- Rubric: the answer must name the Boot/Java versions, config files, profiles, bean definitions and conditions inspected; show the active bean set per profile; explain precedence; and provide a context test or startup command as measurable evidence.

## Related first-party skills

`backend`, `database`, `java`, `kotlin`, `security`, `spring-boot`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper spring-boot techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://docs.spring.io/spring-boot/` — official reference documentation; select the installed Boot version, not the current snapshot.
- Externalized configuration, `@ConfigurationProperties`, profiles, auto-configuration and testing chapters in the Spring Boot reference; confirm the property names for the installed version.
- `https://docs.spring.io/spring-framework/reference/` — bean scopes, dependency injection, lifecycle and `@Conditional` semantics.
- `https://docs.spring.io/spring-boot/docs/current/reference/html/configuration-metadata.html` (or the versioned equivalent) for configuration metadata generation.
- Spring Boot API documentation for annotations and `ApplicationContextRunner` in the installed version.
- Local discovery: `./mvnw spring-boot:run` or `./gradlew bootRun`, build file dependency versions, `application*.yml`, and the startup auto-configuration report.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
