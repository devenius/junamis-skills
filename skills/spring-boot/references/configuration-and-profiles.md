# Configuration and profiles

Use this reference when a property has the wrong value, a profile activates the wrong beans, or configuration must fail fast.

## Property source precedence

Later sources override earlier ones. The documented order for Spring Boot 4.2, summarized from most significant to least:

1. Devtools global settings (when devtools is active)
2. `@TestPropertySource` on tests
3. `@DynamicPropertySource` in tests
4. `properties` attribute on test annotations
5. Command-line arguments
6. `SPRING_APPLICATION_JSON`
7. `ServletConfig` / `ServletContext` init parameters
8. JNDI attributes from `java:comp/env`
9. Java system properties
10. OS environment variables
11. Random values (`random.*`)
12. Config data files (`application.properties`/`.yml`)
13. `@PropertySource` on configuration classes
14. Default properties from `SpringApplication.setDefaultProperties`

Practical consequences:

- A command-line flag beats everything in files; use it deliberately in scripts.
- Environment variables beat `application.yml`; a stale `SPRING_*` variable is a common surprise.
- Within config data: external files override packaged files, and profile-specific files override the default file. If both `.properties` and YAML exist in the same location, `.properties` wins.
- `spring.config.import` inserts the imported document immediately below the importing one, so imported values override the importer.

## Config data locations

Default search locations, in increasing precedence:

- classpath root
- classpath `/config`
- current directory
- `config/` subdirectory of the current directory
- immediate children of `config/` (wildcard)

`spring.config.name`, `spring.config.location` and `spring.config.additional-location` are read very early and must be supplied as environment variables, system properties or command-line arguments.

## Profile mechanics

```yaml
spring:
  profiles:
    active: dev
    group:
      production: [proddb, prodmq]
---
spring:
  config:
    activate:
      on-profile: prod
app:
  feature-x: true
```

- `spring.profiles.active` and `spring.profiles.default` may only appear in non-profile-specific documents.
- The default profile is named `default` unless changed.
- `spring.profiles.include` adds profiles before the active ones.
- Profile groups expand one name into several.
- Multi-profile files use last-wins ordering; do not rely on file-name order across location groups.
- Keep production defaults safe and make required production values fail validation instead of silently using dev defaults.

## Typed configuration

```java
@ConfigurationProperties(prefix = "app.payment")
@Validated
public record PaymentProperties(
        @NotBlank String baseUrl,
        @Positive Duration timeout,
        Map<String, String> headers) {
}
```

- Register with `@EnableConfigurationProperties(PaymentProperties.class)` or `@ConfigurationPropertiesScan`.
- Use kebab-case keys (`app.payment.base-url`); relaxed binding maps environment variables such as `APP_PAYMENT_BASE_URL`.
- Constructor binding keeps the object immutable; nested records and `Map<String, ...>` bind naturally.
- Validation runs at startup only when the class is `@Validated` and the constraints are on the bound object.
- The configuration processor generates metadata for IDE completion; add it to the annotation processor path.

## Diagnosing values

```bash
java -jar app.jar --debug
java -jar app.jar --spring.profiles.active=prod --app.payment.timeout=2s
```

- The conditions report explains auto-configuration, not property resolution.
- The Actuator `env` and `configprops` endpoints show sources (values are sanitized by default); expose them only in a protected environment.
- A startup failure naming a missing property is better than a default. Remove secret or environment defaults.

## Secrets

- Inject secrets from the environment or a secret manager; never commit them.
- `spring.config.import=optional:...` must not be used for required secrets; missing configuration should fail.
- Do not print resolved secrets in debug logs or startup banners.
