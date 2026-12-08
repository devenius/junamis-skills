# Failure modes

Use this catalogue for wiring, configuration and profile defects.

## Context startup

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| `NoSuchBeanDefinitionException` | Class outside scan path, condition false, missing starter | Conditions report (`--debug`), package layout | Move the class, add an explicit bean, or correct the condition |
| `NoUniqueBeanDefinitionException` | Multiple candidates | Stack trace lists candidates | Qualifier, primary or a narrower condition |
| `BeanCurrentlyInCreationException` | Constructor cycle | Stack trace shows the loop | Extract a collaborator or publish an event |
| `ConfigurationPropertiesBindException` | Missing or malformed property | Error names prefix and field | Provide the value, fix the key, improve the message |
| `BeanDefinitionOverrideException` | Two definitions with one name | Enable trace logging or inspect `@Bean` names | Rename, or allow overriding only deliberately |
| `UnsatisfiedDependencyException` | A dependency failed deeper in the chain | Read the root cause, not the wrapper | Fix the root cause |

## Environment and profiles

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| Dev behavior in production | Missing profile, default profile, included profile | Startup profile log; context test per profile | Explicit profile groups; safe defaults; fail-fast required properties |
| Property has the wrong value | Higher-precedence source | `env` endpoint (protected) or explicit override | Remove the stale source; document precedence |
| Profile-specific file ignored | Wrong name, wrong location, invalid multi-document use | Check `spring.config.name`/location and document rules | Rename or move; `spring.profiles.active` cannot be in a profile document |
| Test config leaks | Shared context key or static state | Run tests in isolation and in random order | Isolate properties, avoid mutable statics, use `@DirtiesContext` sparingly |
| Unknown property silently ignored | No validation on the bound object | Start with an invalid value | Add `@Validated` and constraints; test startup failure |

## Scopes and lifecycle

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| "No thread-bound request" | Request-scoped bean injected into a singleton | Stack trace at first use | Scoped proxy or pass the value as a parameter |
| Prototype resource leak | Spring does not call `@PreDestroy` for prototypes | Pool or file-handle growth | Caller closes, or move to a managed scope |
| Race in a singleton | Mutable shared state | Concurrency test, thread dump | Remove state, synchronize minimally, or use request scope |
| Slow startup | Eager bean graph or network call in `@PostConstruct` | Startup timing, bean dependency graph | Move I/O to runners or lazy providers |

## Conditions and auto-configuration

| Symptom | Cause | Detect | Recover |
|---|---|---|---|
| Auto-configuration not applied | Condition missed | `--debug` report shows "did not match" with reason | Supply the missing class/property or remove an exclusion |
| Exclusion broke something else | Excluded too broadly | Integration test fails later | Exclude narrowly or override the specific bean |
| Custom bean ignored | Auto-configuration evaluated first | Conditions report order | Rely on `@ConditionalOnMissingBean`, or exclude explicitly |
| YAML profile document invalid | `spring.profiles.active` inside a profile document | Startup parse error | Move activation properties to the top-level document |

## Upgrade failures

- Boot 4 + Spring Framework 7 removed deprecated APIs; compile errors often point at the replacement.
- Starter reorganization means a dependency may now bring a different web stack.
- Property renames are not always aliases; compare the bound properties and the `configprops` output after upgrade.
- Conditions that depended on class names can flip when modules split.

## Safety rules

- Do not disable validation, security or a test to get a green build.
- Do not activate a production profile or change shared-environment conditions without approval and a rollback path.
- Do not commit secrets to make a property resolve.
- Report unverified environments explicitly; a test-profile pass is not production evidence.
