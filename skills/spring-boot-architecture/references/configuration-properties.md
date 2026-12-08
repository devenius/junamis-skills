# Configuration properties

Use this reference when moving scattered `@Value` keys into typed configuration or debugging why a bound value is wrong.

## Why typed configuration

`@Value("${app.timeout}")` gives you a string, no default validation, no metadata and no grouping. `@ConfigurationProperties` gives you a typed object, relaxed binding, validation, IDE metadata and one place to document an external contract.

```java
@ConfigurationProperties(prefix = "app.payment")
@Validated
public record PaymentProperties(
        @NotBlank String baseUrl,
        @NotNull Duration connectTimeout,
        @Min(1) @Max(20) int retries,
        Map<String, String> headers) {
}
```

Register it explicitly:

```java
@Configuration
@EnableConfigurationProperties(PaymentProperties.class)
class PaymentConfiguration {
}
```

or scan a package:

```java
@SpringBootApplication
@ConfigurationPropertiesScan
class Application {
}
```

## Binding rules

- Prefix must be kebab-case; keys bind in kebab-case, camelCase or environment-variable form (`APP_PAYMENT_BASE_URL`).
- Constructor binding works with records and single-constructor classes; no setters are required.
- Nested objects, lists, maps and `Duration`/`DataSize` convert through Spring's conversion service.
- Unknown keys under a bound prefix are ignored by default; do not assume they fail. Validate the resulting object instead.
- Defaults in code apply when no property is present. A default for a URL or credential is usually a production hazard.
- Validation runs when the class is `@Validated` and the bean is created. A validation failure aborts startup.

## Metadata

Add the configuration processor to the annotation processor path so `spring-configuration-metadata.json` is generated. It powers IDE completion and the Actuator `configprops` endpoint. Describe non-obvious properties with `additional-spring-configuration-metadata.json` only if the generated metadata is insufficient.

## Precedence

Property sources are ordered; later wins. For a bound key, the effective value can come from a test annotation, command line, environment variable, system property, profile-specific file or the default file. Before changing code, establish the source:

```bash
java -jar app.jar --debug
# protected environment only:
curl -sS localhost:8080/actuator/env/app.payment.baseUrl
curl -sS localhost:8080/actuator/configprops
```

If the `env` endpoint is not exposed, start with an explicit `--app.payment.baseUrl=...` to prove which source is winning.

## Profiles and documents

- `application-{profile}.yml` overrides `application.yml`.
- Multi-document YAML uses `spring.config.activate.on-profile`; `spring.profiles.active` cannot appear inside such a document.
- Profile groups expand one activation into several; assert the resolved list at startup.
- `@Profile` on a `@ConfigurationProperties` class works when the class is scanned; with `@EnableConfigurationProperties` put `@Profile` on the configuration class that enables it.

## Immutability and refresh

- Constructor-bound records are the safest default; they cannot be half-set.
- Runtime refresh (`@RefreshScope` or Spring Cloud Context) adds a proxy and partial-state risks; do not introduce it unless configuration really changes without a restart.
- Do not store mutable request state in a singleton properties bean.

## Common defects

| Symptom | Cause | Fix |
|---|---|---|
| Field is null | No setter and no constructor binding; class not a record | Use a record or a single constructor, or add setters |
| Value not overridden | Higher-precedence source exists | Inspect `env` or pass the value explicitly |
| Validation never runs | Missing `@Validated` or constraints on the wrong type | Annotate the properties class and test startup with an invalid value |
| Metadata missing | Processor not on the annotation processor path | Add `spring-boot-configuration-processor` |
| Object re-created oddly | Prototype scope or refresh proxy | Keep properties beans singleton |
