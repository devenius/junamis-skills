# Failure modes

Use this catalogue when a Spring Boot symptom needs a cause, a detection command and a safe recovery.

## Startup failures

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| `NoSuchBeanDefinitionException` | Missing stereotype, scan boundary, condition never matched | `--debug` conditions report; `rg "@ComponentScan"` | Move the class under the scanned package, add an explicit bean, or fix the condition |
| `NoUniqueBeanDefinitionException` | Two implementations of one type | List candidates in the stack trace; `rg "implements PaymentGateway"` | `@Primary`/`@Qualifier`, or make one conditional |
| `BeanCurrentlyInCreationException` | Constructor cycle | Dependency graph or stack trace | Extract a collaborator or use an event; `@Lazy` only as documented last resort |
| `ConfigurationPropertiesBindException` | Missing/invalid property | Error names the prefix and key | Supply the value, fix the key, or add validation messages |
| `ClassNotFoundException: javax.*` | Old library mixed with Jakarta Boot | Dependency tree | Remove the old artifact or upgrade it |
| `NoSuchMethodError` | Version mismatch outside the BOM | `dependency:tree` | Align on the Boot-managed version |

## Runtime failures

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| Dev behavior in prod | Profile not active, wrong default, included profile | `/actuator/env` (protected) or startup profile log | Conditional beans, explicit groups, fail-fast properties |
| Property ignored | Higher-precedence source overrides it | Compare env, system properties, command line | Remove the stale source; document precedence |
| 500 on invalid input | Validation not triggered or exception unhandled | Test an invalid payload | Add `@Valid`, map the exception, assert status |
| Slow or hanging requests | Downstream client without timeout, pool exhaustion | Thread dump, metrics, client config | Timeouts, bounded pool, circuit breaker |
| Memory growth | Prototype beans holding resources, unbounded caches | Heap dump, Actuator metrics | Bounded caches, correct scope, close in `@PreDestroy` |
| Actuator leak | Broad exposure on a public port | `curl` each endpoint | Restrict exposure/access, rotate leaks, secure the management port |

## Upgrade failures (Boot 3 to 4)

- Jakarta namespace is already required in Boot 3; Boot 4 does not return to `javax`.
- Starters were reorganized: `spring-boot-starter-web` is deprecated for `spring-boot-starter-webmvc`; many features have dedicated modules.
- Spring Framework 7.1 changes defaults and removes deprecated APIs; check the release notes rather than assuming.
- Jackson 3 is primary in this generation; Jackson 2 is deprecated.
- Configuration property names and defaults move between lines; run with `--debug` and compare the conditions report and bound properties.

## Safety rules

- Do not disable validation, CSRF, security or a failing test to get a green build.
- Do not change production profile behavior or bean conditions in a shared environment without explicit approval and a rollback path.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable; state exactly what was not verified.
