---
name: symfony-architecture
description: "Use for Symfony structural wiring: service definitions, autowiring and autoconfiguration, decoration and compiler passes, tagged services, bundle extensions and Configuration trees, attribute versus YAML/PHP configuration, routing, Messenger bus and handler boundaries, the event dispatcher, and dependency direction. Owns how a Symfony application is assembled; it does not own Doctrine mapping, security policy, runtime deployment or PHP language mechanics."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: symfony
  category: backend
  kind: capability
---

# Symfony architecture

## Purpose and activation

This skill owns the structure of a Symfony application: how services are defined and wired, how bundles contribute configuration, how routes are declared, how messages and events flow, and which direction dependencies are allowed to point. The compiled container is the contract: if a service is not in it, is private and unused, or resolves to the wrong implementation, the application fails or silently uses the wrong object.

The outcome is a container whose services are explicit, lazily instantiated where intended, visible through `debug:container` and `debug:router`, free of accidental public services and hidden global state, and with dependencies pointing inward from infrastructure to domain.

Activate when:

- adding or fixing service definitions, autowiring aliases, bindings or arguments;
- decorating a service or ordering multiple decorators;
- writing or debugging a compiler pass or a tagged iterator;
- building or changing a bundle extension and its `Configuration` tree;
- choosing between attributes and YAML/PHP configuration;
- resolving route conflicts, prefixes or naming;
- designing the message bus, handler boundaries or event listeners;
- a service is stateful and leaks between requests or messages.

Version anchor, verified 2026-12-08: Symfony 8.2.0 is stable and requires PHP 8.4.0; Symfony 7.4.25 is the LTS and requires PHP 8.2.0. Attribute-based configuration is the current default; older projects may still use annotations. Always read the installed version from `composer.lock`.

## When not to use

- **Doctrine mapping, migrations, transactions, voters or authentication**: use `symfony-data-security`.
- **Messenger worker operation, cache clear/warmup, environment or deployment**: use `symfony-operations`.
- **Broad, unclear Symfony work or child selection**: start at `symfony`.
- **PHP syntax, types, enums or Composer**: use `php`, `php-language`, `php-composer`.
- **General backend layering independent of Symfony**: use `backend-architecture`.
- **A Laravel project**: use `laravel-architecture`.
- **Database engine or query design**: use `database`, `database-performance`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `php bin/console --version`, `composer.lock` for `symfony/framework-bundle` and `symfony/dependency-injection` |
| Service defaults | `config/services.yaml` or `services.php`: `_defaults` (`autowire`, `autoconfigure`), `resource`, `exclude`, `bind` |
| Bundles | `config/bundles.php`; third-party versus Symfony bundles |
| Config style | `config/packages/*` in YAML/XML/PHP; `when@env` blocks; how much lives in attributes |
| Container state | `php bin/console debug:container --parameters`, `debug:autowiring`, `debug:autoconfiguration` |
| Routing | `config/routes.yaml`, `config/routes/`, `#[Route]` usage, `php bin/console debug:router` |
| Messenger | `config/packages/messenger.yaml`: buses, transports, routing, handlers |
| Events | `#[AsEventListener]` / subscribers versus `services.yaml` tags |
| Lifecycle | Shared vs non-shared services, `kernel.reset` and `ResetInterface` usage |
| Quality gates | `php bin/phpunit`, PHPStan/Psalm level, `php bin/console lint:container` |

```bash
php bin/console about
php bin/console debug:container --parameters
php bin/console debug:autowiring
php bin/console debug:autoconfiguration
php bin/console debug:router
php bin/console lint:container
php bin/console lint:yaml config
```

## Workflow

1. **Inspect the wiring.** Record the version, the service defaults and the config style. Run `about` and `debug:container --parameters`.
2. **Locate the boundary.** Decide whether the task is wiring, configuration, routing, messaging/events, or actual domain logic that belongs in a service class (or another skill).
3. **Change definitions explicitly.** Prefer constructor injection. Add arguments, tags, bindings or decoration in configuration rather than reaching into the container.
4. **Keep services private.** `public: true` is an API decision; reserve it for test access with a documented reason or for legacy bridges.
5. **Validate the container.** Run `lint:container`, then `debug:container <id> --show-arguments` to confirm the resolved class and arguments.
6. **Validate configuration and routes.** `lint:yaml config`, `debug:config <bundle>`, `debug:router`; check the route table diff.
7. **Test the seams.** Assert service behavior and route responses in the `test` environment with `KernelTestCase`/`WebTestCase`, then warm the cache.
8. **Report.** State changed services/tags/routes, the container and route evidence, environment-specific behavior, and any deployment note.

### Where the decision belongs

| Concern | Owner |
|---|---|
| Service argument, alias, tag, decoration, compiler pass | This skill |
| Bundle extension `Configuration` tree | This skill |
| Route declaration, prefix, requirements, naming | This skill |
| Message bus/handler/event-listener boundaries | This skill |
| Doctrine mapping, repository query, transaction | `symfony-data-security` |
| Voter, firewall, authenticator, password hasher | `symfony-data-security` |
| Worker command, retry/failure transport, deploy order | `symfony-operations` |
| PHP type system, autoloading | `php-language`, `php-composer` |

### Attributes versus YAML/PHP configuration

Use attributes when the metadata is inseparable from the class (`#[Route]` on a controller, `#[AsMessageHandler]`, `#[AsCommand]`, `#[AsEventListener]`, `#[Autowire]`, `#[Target]`) and the project already does so. Use YAML/PHP when configuration is environment-specific, when a third-party service must be configured, when you need `when@env` overrides, or when the project's convention is file-based. Explicit configuration files take precedence over class attributes for routing and Messenger. Never mix styles within one feature just because a new tutorial used the other one.

### Messenger and event dispatcher as architecture

- A **command bus** dispatches messages whose handlers perform one use case; a **query bus** returns results; an **event bus** fans out to zero or more listeners. Keep message classes immutable data, handlers the place for orchestration, and domain services the place for logic.
- Route messages by class or interface, and keep transports in `symfony-operations`; here decide the bus topology, handler boundaries and whether a message must be handled after the current bus finishes (`DispatchAfterCurrentBusStamp`).
- Event listeners are decoupled from the dispatcher; prefer `#[AsEventListener]` with a clear priority over a global subscriber that listens to everything. Kernel events (`kernel.request`, `kernel.response`, `kernel.exception`) are a powerful but sharp tool: a listener that changes the response or throws affects every request.
- Avoid dispatching domain events synchronously inside an open transaction when their handlers have side effects; see `symfony-data-security` for transaction boundaries and `symfony-operations` for the outbox/worker.

### Dependency direction

Point dependencies inward: controllers and infrastructure depend on application/domain services, not the reverse. A domain service should not depend on `Request`, `Response`, `EntityManagerInterface` or the container. Inject narrow interfaces (a repository interface, a clock, an HTTP client) rather than the container or the entity manager. This keeps services testable with `KernelTestCase` or plain unit tests and prevents hidden state.

## Correctness, security and operations

**Correctness.** Autowiring resolves by type, so two implementations of one interface are ambiguous: fix with an alias, a `#[Target]`, a binding or a named argument, never by injecting the container. `autoconfigure: true` turns interfaces and attributes into tags; if a class implements the right interface but is excluded from `services.yaml`, it is never registered. Services are shared by default; a stateful service must be non-shared or reset. `debug:container` is the truth, not the YAML you edited.

**Security.** Configuration can leak secrets: never commit `APP_SECRET`, tokens or passwords, and never paste `debug:container` output with resolved secret values. A service that fetches from the container can bypass constructor visibility and hide dependencies. Event listeners that mutate the response can remove security headers; assert them in a test. Authorization policy itself belongs to `symfony-data-security`.

**Operations.** Compile for the target environment: `when@prod` definitions differ from dev. Route and service renames break generated URLs and external clients. Decoration priority and tag order can change behavior silently. These are developed further in `symfony-operations` for deploy-time impact.

**Version-dependent advice.** Symfony 8.x requires PHP 8.4 and removes APIs deprecated through 7.x; 7.4 LTS supports PHP 8.2. `Configuration` node APIs, `tagged_iterator` syntax and attribute names have changed across majors. Read `UPGRADE-*.md` for the installed version before rewriting configuration.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Autowiring ambiguity | `lint:container` fails; two classes match one interface | Add an alias/binding/`#[Target]`; do not inject the container |
| Decorator ordering | Unexpected chain behavior | `debug:container <id> --show-arguments`; set `decoration_priority`; test composed behavior |
| Public-service leakage | `public: true` scattered for convenience | `debug:container`, review each `public: true`; inject explicitly instead |
| Configuration tree drift | A typo'd key is silently ignored | `debug:config <bundle>` with an invalid key; add validated nodes |
| Stateful service reuse | Cross-request data leak in workers | Long-running worker test; mark non-shared or implement `ResetInterface` with the reset tag |
| Route rename breaks clients | `path()`/`generate()` errors, 404s | `debug:router` diff; keep a deprecated alias for one release |
| Listener overreach | Every request changes behavior | Narrow the event/priority; test the guarded condition |

Detailed diagnostics are in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
php bin/console lint:container
php bin/console lint:yaml config
php bin/console debug:router
php bin/console debug:container <service-id> --show-arguments
php bin/phpunit tests/<area>
```

Task-specific evidence:

- a `KernelTestCase` asserting the service is resolved to the intended class with the intended arguments;
- a route-generation or request test proving the route still resolves after any rename;
- a decoration test proving the composed chain, not just the outer class;
- a reset test for any stateful service used in a worker;
- the `APP_ENV` used for each check.

Complete when:

- the Symfony version and configuration style are recorded;
- each changed service, tag, route and listener is listed with its resolved evidence;
- `lint:container` passes for the target environment, or the blocker is reported;
- the public/private decision for every touched service is explicit;
- behavior was exercised in tests, and unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family links are advisory, not transitive.

- `symfony` — family entry point for broad or mixed work.
- `symfony-data-security` — Doctrine, transactions, security policy, voters, secrets.
- `symfony-operations` — workers, cache, environment and deployment.
- `backend`, `backend-architecture` — generic layering and service design.
- `php`, `php-language`, `php-composer` — language, types, autoloading.
- `database`, `database-transactions` — persistence concerns behind Doctrine.
- `testing`, `testing-integration`, `backend-testing` — test strategy and harness.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies, and nothing is installed, copied or bundled. First-party fallback: this skill, `symfony` and the selected sibling.

## Sources

- Symfony, *Service Container* (defaults, autowiring, autoconfiguration, private services, `debug:container`, `lint:container`, tagged iterators). https://symfony.com/doc/current/service_container.html — accessed 2026-12-08.
- Symfony, *Releases* (8.2.0 requires PHP 8.4.0; 7.4.25 requires PHP 8.2.0). https://symfony.com/releases — accessed 2026-12-08.
- Symfony, `releases.json` (`min_php_requirements`). https://symfony.com/releases.json — accessed 2026-12-08.
- Symfony, *Console* (`#[AsCommand]`, exit codes) and *Security* (`#[Route]`, `#[CurrentUser]`) for attribute examples. https://symfony.com/doc/current/console.html and https://symfony.com/doc/current/security.html — accessed 2026-12-08.

Dated register: [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Container](references/container.md) | Wiring, decoration, compiler passes, tagged iterators, lifecycle |
| [Bundles and routing](references/bundles-and-routing.md) | Bundle extension, `Configuration` trees, config precedence, routes |
| [Failure modes](references/failure-modes.md) | Diagnosing ambiguity, ordering, leakage, drift or state |
| [Sources](references/sources.md) | Confirming version, page or date behind a claim |
