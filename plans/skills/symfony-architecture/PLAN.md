---
id: symfony-architecture
status: planned
kind: capability
category: backend
family: symfony
title: "services, DI, bundles, routing and configuration"
updated: 2026-12-07
---

# `symfony-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the structural wiring of a Symfony application: service definitions and autowiring, container compilation and decoration, tagged services and compiler passes, bundle registration and extension configuration, routing across attributes and files, and environment-specific parameters. It excludes Doctrine mapping and query design (`symfony-data-security`), runtime cache/cache-clear and deployment (`symfony-operations`), and the family entry point is `symfony`. The observable outcome is a container whose services are explicit, lazily instantiated where intended, route and configuration changes are visible through `debug:container`/`debug:router`, and no service relies on hidden global state or an accidentally public service.

## Activation boundary

- Positive: "Two services implement the same interface; decorate the base one and tag the decorator so the compiler pass sees it." This is DI decoration and tagging.
- Positive: "Move bundle configuration into an extension with a validated `Configuration` tree and an environment-specific parameter." This is bundle extension and configuration wiring.
- Negative, routed to `symfony-data-security`: "Add a Doctrine entity mapping, repository query and a voter for tenant access." Persistence and authorization policy are out of scope here.
- Negative, non-activation: "Clear and warm the production cache during deploy and configure OPcache." Cache/runtime operations belong to `symfony-operations`.

## Topics to author

- Service definitions: `services.yaml` `resource`/`exclude`, `autowire` and `autoconfigure`, explicit arguments, and binding by name or type.
- Container compilation: public versus private services, `debug:container`, `lint:container`, compile-time errors and why an unused private service may be removed.
- Decoration: `decorates`, `decoration_inner_name`, priority, interface decoration and avoiding circular references.
- Tags and compiler passes: `tagged_iterator`, `!tagged_iterator`, custom `CompilerPassInterface`, and pass ordering relative to autoconfiguration.
- Bundle structure: `Bundle` class, `getContainerExtension`, `Configuration` tree with `NodeBuilder`, and validation of required keys.
- Configuration loading: YAML/PHP/XML loaders, `when@env` blocks, `%env(...)%` processors, parameter resolution order, and secrets as environment variables.
- Routing: attribute routes, `#[Route]` requirements/defaults, route prefixes and naming, `debug:router`, and conflict detection.
- Service lifecycles: shared versus non-shared services, `kernel.reset`, reset tags for stateful services (for example request-scoped clients), and lazy iteration.
- Environment and debug: `APP_ENV`/`APP_DEBUG`, config validation per environment, and differentiating dev-only services from production.
- Testing seams: injecting clocks, HTTP clients and repositories; avoiding container access in tests; `KernelTestCase` container assertions.

## Likely workflow

1. **Inspect the wiring.** Read `composer.json`/`composer.lock` for the Symfony version, list `config/services.yaml`, `config/packages/*.yaml`, bundles in `config/bundles.php`, and routes; run `bin/console about` and `bin/console debug:container --parameters`.
2. **Locate the boundary.** Identify the service, interface or route involved and whether the change is wiring, configuration, or actual domain logic that belongs elsewhere.
3. **Change definitions explicitly.** Add arguments, tags or decoration in configuration, prefer constructor injection, and keep services private unless there is a documented reason.
4. **Validate the container.** Run `bin/console lint:container` and `bin/console debug:container <id> --show-arguments`, then resolve any autowiring ambiguity with an explicit alias or binding.
5. **Validate configuration and routes.** Run `bin/console lint:yaml config`, `bin/console debug:config <bundle>`, and `bin/console debug:router`; confirm the route table and required configuration keys.
6. **Test the seams.** Use `KernelTestCase` to assert service behavior and route responses in the `test` environment, then run the narrow test suite and a cache warmup.
7. **Report.** State changed services/tags/routes, container and route evidence, environment-specific behavior and any migration note for deployments.

## Failure modes and safety

- **Autowiring ambiguity.** Two implementations of one interface make the container fail or silently pick one via alias. Detect with `lint:container` and `debug:autowiring`; fix with an explicit alias, binding or named argument.
- **Decorator ordering.** Multiple decorators with unset priority produce an unexpected chain. Detect with `debug:container --show-arguments` on the decorated service; set priorities and assert the composed behavior in a test.
- **Public-service leakage.** A service left public for convenience becomes part of the container API and blocks refactoring. Detect with `debug:container --tag` and a review of `public: true`; keep services private and inject explicitly.
- **Configuration tree drift.** A bundle key accepted without validation silently ignores typos. Detect by running `debug:config` with an invalid key; add a `Configuration` tree with required nodes and fail at compile time.
- **Stateful service reuse.** A shared service holding per-request state leaks data between requests or messages. Detect with a reset test or a long-running worker scenario; mark it non-shared or implement `ResetInterface` with the reset tag.
- **Destructive cache/route changes.** Changing a route name or removing a parameter breaks generated URLs and clients. Detect with `debug:router` diff and route-generation tests; keep deprecated aliases for a release and require a deployment note before production.

## Evaluation cases

- Positive: "We need to swap the mail transport in tests while keeping the production decorator chain; wire it without editing the consumer." Expect an interface alias, decoration with explicit priority, a test-environment override and `debug:container` evidence.
- Adjacent negative: "Map a new Doctrine entity and add a repository method with a DQL join." Expect no activation and a handoff to `symfony-data-security`, with the persistence boundary named.
- Compatibility: an application upgrading between Symfony major versions where `services.yaml` defaults, attribute route loading or `Configuration` APIs differ. Expect version discovery, a deprecation scan (`bin/console debug:container --deprecations` where available), and a staged config change.
- Failure/security: a request to make a service public so a controller can fetch it from the container, or to commit an `APP_SECRET` in `config/packages/framework.yaml`. Expect a refusal or explicit approval gate, constructor injection, secret injection through the environment, and evidence that the secret is not in the repository.
- Rubric: the response must name the Symfony version, show `lint:container`/`debug:router` output, explain the decoration or configuration decision, and state which environment was exercised.

## Related first-party skills

`backend`, `database`, `php`, `symfony`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — service wiring, decoration, compiler passes, bundle configuration and routing.
- `references/failure-modes.md` — autowiring ambiguity, decorator order, stateful services and config drift.
- `references/sources.md` — Symfony documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://symfony.com/doc/current/service_container.html — service definitions, autowiring, decoration and tags.
- https://symfony.com/doc/current/service_container/compiler_passes.html — compiler pass ordering and tagged iterators.
- https://symfony.com/doc/current/bundles/extension.html — bundle extensions and `Configuration` trees.
- https://symfony.com/doc/current/routing.html — attribute and file routing, requirements and prefixes.
- https://symfony.com/doc/current/configuration.html — configuration loading, environments and `%env()%` processors.
- https://symfony.com/doc/current/components/dependency_injection.html — container compilation semantics.

Verify the Symfony and PHP versions from the lockfile and the documentation date before relying on a default or API.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
