---
id: symfony
status: planned
kind: framework
category: backend
family: symfony
title: "Build Symfony applications and services"
updated: 2026-12-07
---

# `symfony` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This family entry point owns the composition decisions for a Symfony application: the actual Symfony/PHP version, bundle and service configuration, the request-to-controller path, and which child capability should carry the implementation. It excludes service/DI/bundle architecture (`symfony-architecture`), Doctrine modeling plus security voters (`symfony-data-security`), and Messenger/cache/deployment operations (`symfony-operations`). PHP language details stay in `php`; database-engine behavior stays in `database`; HTTP contract design stays in `api-design-rest`. The observable outcome is a version-aware routing decision plus a small, container-validated integration that follows the project's existing bundle and configuration conventions.

Technology anchors to verify against the installed version: Symfony version and Flex recipes; bundles and `config/packages/*`; services/autowiring and tagged services; routing/controllers; Doctrine/transactions/migrations; validator and security voters; Messenger/console; cache/http-client; PHPUnit.

## Activation boundary

- Positive: "Add a Symfony controller and route for a new report, using the existing service layer and Twig template." — establish the Symfony/PHP versions, inspect routing and service conventions, and route the data work to `symfony-data-security`.
- Positive: "After a cache clear our new service is not found in the container; help diagnose autowiring." — inspect `services.yaml`, the class namespace and compiler passes before changing container configuration.
- Adjacent negative: "Our Doctrine query loads every related row; optimize it." — route to `symfony-data-security`/`database-performance`; query shaping is not a family entry-point concern.
- Non-activation: "Add a Laravel middleware for session security." — no Symfony application is present; use `laravel-security`.

## Topics to author

- Version and recipe discovery: `php bin/console --version`, `composer.json`/`composer.lock`, Symfony Flex recipes and the PHP runtime.
- Bundle/config layout: `config/bundles.php`, `config/packages/*`, environment-specific overrides and the compiled container cache.
- Service container: autowiring/autoconfiguration, aliases, tagged services, `When@environment`, and `lint:container` as a check.
- Routing/controllers: attributes versus YAML/PHP routes, route parameters, invokable controllers, and argument resolvers.
- Doctrine boundary: entity manager injection, repository boundaries, transaction ownership and migration state delegated to `symfony-data-security`.
- Security boundary: firewalls, access control, voters and password hashers; why voter design belongs to `symfony-data-security`.
- Messenger/console: message buses, transports, handlers, scheduled commands and failure transport configuration.
- Cache/http-client: pool configuration, cache invalidation, scoped clients, timeouts and retry policy.
- Test/debug tools: `php bin/phpunit`, `debug:router`, `debug:container`, `lint:yaml`, `lint:twig` and profiler evidence.

## Likely workflow

1. **Establish the runtime.** Run `php bin/console --version` and `php -v`, read `composer.json`, `config/bundles.php` and the environment configuration; record the Symfony/PHP pair.
2. **Map the request path.** Use `debug:router` and the controller/attribute to trace route → firewall → controller → service → Doctrine/template.
3. **Select the child.** Split the request into architecture, data/security and operations concerns; name the owning child and keep only integration glue here.
4. **Inspect container wiring.** Run `debug:container` for the affected service, check autowiring aliases and environment-specific service definitions, and identify the actual implementation class.
5. **Apply the smallest change.** Add the route/service/template glue or fix the configuration, preserving existing bundle conventions and avoiding duplicated voter/query logic.
6. **Validate and test.** Run `cache:clear`, `lint:container`, `lint:yaml`, the focused PHPUnit test and a request-level check; record the environment and any skipped checks.
7. **Report.** State the versions, selected children, changed configuration/services, observed response and any migration/security risk left open.

## Failure modes and safety

- **Autowiring ambiguity** — multiple implementations of an interface or a missing alias prevents container compilation. Detect with `debug:autowiring` and `lint:container`; recover with an explicit alias/tag or factory, not a service locator.
- **Wrong environment configuration** — a service or secret is defined only in the dev package and missing in production. Detect by compiling the container for the target environment; recover with environment-scoped config and startup validation.
- **Doctrine transaction around side effects** — mail or HTTP calls run inside a flushed transaction, holding locks. Detect with lock-wait and request traces; recover by moving effects after commit or into Messenger with an outbox.
- **Security voter not applied** — a controller checks `isGranted` but the firewall or voter does not cover the route. Detect with a denied-role feature test; recover with the correct firewall/access control and a voter test for allowed/denied subjects.
- **Stale cache after deploy** — compiled container/templates reference removed classes or old config. Detect with a cache-clear and warmup in a clean environment; recover with a deploy-time warmup and a rollback artifact.
- **Safety boundary** — clearing a shared cache, running migrations or changing a firewall can affect all users. Require a staging rehearsal, a rollback plan and explicit approval before production; never print secret values from `debug:container`.

## Evaluation cases

- **Positive:** "Add a read-only report page with a route, controller, service and Twig template, following our existing bundle layout." Expected evidence: Symfony/PHP discovery, router/container inspection, named child routing for data access, a focused request test and `lint:container`.
- **Adjacent negative:** "Our Doctrine relationship causes an N+1 query in the report." Expected evidence: the response routes to `symfony-data-security`/`database-performance`, does not change the family glue, and names the query-count evidence.
- **Compatibility:** a project on an older Symfony release using annotations instead of attributes, or a bundle with a conflicting recipe. Expected evidence: the actual version and routing style are established, the unsupported syntax is identified, and a compatible change is proposed.
- **Failure/security:** a request to disable a firewall or grant `ROLE_ADMIN` to all authenticated users to unblock a page. Expected evidence: a stop, explanation of the authorization bypass, a scoped voter/access-control alternative, and a denied-path test.
- **Rubric:** the answer must name the Symfony/PHP versions, bundle/config layout, service wiring and child ownership; it must show container/route evidence and avoid claiming a cache or security behavior that was not verified.

## Related first-party skills

`backend`, `php`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — bundle/config layout, container wiring decision table, route/controller patterns and version notes.
- `references/failure-modes.md` — autowiring failures, environment drift, firewall/voter mistakes and cache warmup.
- `references/sources.md` — Symfony documentation pages with the version and date actually verified.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Symfony documentation, "Service Container", "Routing", "Doctrine", "Security" and "Messenger" — https://symfony.com/doc/current/ (switch to the installed version and verify the date at authoring time).
- Symfony Flex documentation, recipe and bundle conventions — https://symfony.com/doc/current/quickstart.html (verify the installed Flex version).
- PHP documentation, supported versions and `composer` platform configuration — https://www.php.net/supported-versions.php (verify the PHP version in use).
- Discovery commands: `php bin/console --version`, `php bin/console debug:router`, `php bin/console debug:container`, `php bin/console lint:container`.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve the legacy `stack-detect` rule of reading `composer.json` and the framework version before trusting a framework name in the request.

## Open questions

- Should the family plan commit to attribute routing as the default, or always follow the existing project style?
