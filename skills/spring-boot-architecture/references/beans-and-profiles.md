# Beans and profiles

Use this reference when injection is ambiguous, a bean appears in the wrong environment, or scope and lifecycle cause bugs.

## Discovery

`@SpringBootApplication` combines configuration, component scanning and auto-configuration. Scanning starts at that class's package and covers subpackages.

Stereotypes:

| Annotation | Intent | Notes |
|---|---|---|
| `@Component` | Generic bean | Fine for adapters and small collaborators |
| `@Service` | Domain/application service | Semantic only |
| `@Repository` | Persistence adapter | Enables exception translation |
| `@Controller` / `@RestController` | Web layer | `@RestController` adds `@ResponseBody` |
| `@Configuration` | Bean factory | `proxyBeanMethods` controls CGLIB proxying |
| `@Bean` | Explicit factory method | Method visibility does not matter for registration |

`@Configuration(proxyBeanMethods = false)` avoids CGLIB when `@Bean` methods do not call each other; use it unless inter-bean method calls must return the same proxy.

## Injection

- **Constructor injection** for required collaborators: fields can be final, tests can construct the object, cycles surface early.
- **`@Qualifier`** when several beans share a type and the choice is contextual.
- **`@Primary`** when one implementation is the sensible default and others are exceptional.
- **`ObjectProvider<T>`** for optional, multiple or lazy candidates without `@Autowired(required = false)`.
- Field injection hides dependencies and cycles; avoid it in application code.
- A single constructor needs no `@Autowired`; multiple constructors do.

```java
@Service
class PaymentService {
    private final PaymentGateway gateway;

    PaymentService(@Qualifier("stripe") PaymentGateway gateway) {
        this.gateway = gateway;
    }
}
```

## Scopes

| Scope | Lifetime | Watch |
|---|---|---|
| `singleton` (default) | One per context | Must be thread-safe |
| `prototype` | New per lookup | Spring does not manage destruction; the caller must release resources |
| `request` | One per HTTP request | Inject into singletons only through a scoped proxy |
| `session` | One per session | Serializable payloads if the session is persisted |
| `application` | One per servlet context | Rarely needed |
| `websocket` | One per WebSocket session | Web-specific |

A singleton that stores a request-scoped object directly either fails at startup ("no thread-bound request") or captures one request forever. Use a proxy or pass the value as a method parameter.

## Conditions

- `@ConditionalOnProperty(name = "...", havingValue = "...", matchIfMissing = ...)`
- `@ConditionalOnClass` / `@ConditionalOnMissingClass`
- `@ConditionalOnMissingBean` / `@ConditionalOnBean`
- `@Profile("...")`
- Custom `Condition` when the decision needs code.

Conditions are evaluated during context refresh. Order matters: a user-defined bean usually backs off an auto-configuration via `@ConditionalOnMissingBean`. The `--debug` report shows every match and miss with a reason; read it before changing conditions.

## Profiles

```yaml
spring:
  profiles:
    group:
      prod: [proddb, prodmq]
---
spring:
  config:
    activate:
      on-profile: prod
feature:
  seed-data: false
```

- Prefer properties-driven conditions over scattering `@Profile` across classes.
- Keep the default profile safe for local work and never for production.
- A profile is not a security boundary; a missing profile must fail, not silently grant dev behavior.
- Test each profile by starting a context, not by reading YAML.

## Lifecycle and order

- `@PostConstruct` runs after injection but before the bean is used; keep it short and dependency-safe.
- `@PreDestroy` releases resources; prototypes do not get it.
- `ApplicationRunner`/`CommandLineRunner` run after context refresh; use them for startup tasks, not for wiring.
- `@DependsOn` couples initialization order; usually a design smell better solved by explicit parameters or events.
- Lazy initialization delays failures to first use; do not enable it globally to make startup faster without measuring.

## Structure and dependency direction

- Domain code should not depend on web or persistence adapters; let adapters depend on the domain.
- Enforce direction at compile time with modules or package-private visibility where possible; a diagram alone drifts.
- A controller calls an application service, which owns transactions and domain rules, which uses repository ports.
- Keep framework annotations at the edges of the domain when the domain must stay testable without a context.

## Diagnosing ambiguous beans

```bash
java -jar app.jar --debug
rg -n "@Component|@Service|@Bean|@Primary|@Qualifier|@Profile|@Conditional" src/main/java
```

Name the candidates, their conditions and the intended winner in the report.
