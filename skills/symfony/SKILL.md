---
name: symfony
description: "Use for broad or mixed Symfony work: discovering the installed Symfony and PHP versions; reading a Symfony Flex project layout; separating bundles from attribute-driven configuration; tracing the kernel request path through firewall, router, controller and services; and selecting among the Symfony capabilities. Entry point to the Symfony family; it does not replace PHP language guidance, Laravel peer advice, database modeling, security review or deployment skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: symfony
  category: backend
  kind: framework
---

# Symfony

## Purpose and activation

Symfony is a full-stack PHP framework assembled from decoupled components (HttpKernel, Routing, DependencyInjection, Security, Doctrine bridge, Messenger, Console, Cache). A Symfony application is mostly a compiled service container plus configuration: bundles register services and configuration trees, `config/packages/*` tunes them per environment, and attributes attach metadata to your own classes. Most production defects sit at those seams — a service that autowires the wrong implementation, a firewall that never matches the route, a cache built for the wrong environment, or a worker consuming a transport nobody routed to.

The outcome is a version-aware decision about where a change belongs, a small validated integration that follows the project's existing bundle and configuration conventions, and evidence from the container, the router and a request-level test.

Activate when:

- the request names Symfony but the concern is not yet clear ("our page 500s after deploy", "make this production-ready");
- bundles, configuration, routing, services and security interact and must be untangled;
- a change may cross the architecture, data/security or operations boundary and must be routed;
- an upgrade changes the PHP floor, a recipe, or attribute versus config conventions;
- the same symptom could come from application code, container wiring, environment drift or a worker.

Deactivate once the task resolves to one capability; load that child directly.

Version anchor, verified 2026-12-08: Symfony 8.2.0 is the current stable release (November 2026) and requires PHP 8.4.0 or newer; Symfony 7.4 is the current LTS (7.4.25) and requires PHP 8.2.0; Symfony 8.1 is still maintained. PHP 8.2 through 8.6 are supported, with PHP 8.6 released 2026-11-19 and PHP 8.2 reaching end of life 2026-12-31. These are orientation points, not the project's versions.

## When not to use

- **PHP language, types, enums or Composer mechanics only**: use `php`, `php-language`, `php-composer` or `php-runtime`; this family owns Symfony, not PHP.
- **A Laravel application**: use `laravel` and its capabilities (`laravel-architecture`, `laravel-security`, `laravel-background`, `laravel-data`); Laravel is a peer, not a variant of Symfony, and its conventions are not interchangeable.
- **Service/DI/bundle/routing design only**: use `symfony-architecture`.
- **Doctrine mapping, migrations, transactions, voters or authentication hardening only**: use `symfony-data-security`.
- **Messenger workers, cache warmup, environment or deployment only**: use `symfony-operations`.
- **Database engine, query tuning or transaction semantics independent of Doctrine**: use `database`, `database-performance`, `database-transactions`.
- **CI/CD, containers, release and incident work**: use `devops`, `devops-deployment`, `devops-release`, `reliability-rollback`.
- **A live incident**: stabilize and roll back first, then resume design.

## Project discovery

Record evidence; "a typical Symfony app" is not evidence. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Runtime | `php -v`; `php bin/console --version`; `composer show symfony/framework-bundle symfony/http-kernel`; `composer.lock` |
| Layout | `bin/console`, `public/index.php`, `src/Kernel.php`, `config/`, `templates/`, `migrations/`, `tests/`, `var/` |
| Bundles | `config/bundles.php`, `composer.json` require/require-dev, which bundles are third-party versus Symfony components |
| Configuration style | Attributes versus YAML/XML/PHP in `config/packages/`, `config/services.yaml`, `config/routes/`; `when@env` blocks |
| Routing | `php bin/console debug:router`; `#[Route]` attributes, `config/routes.yaml` imports, prefixes and requirements |
| Container | `config/services.yaml` defaults (`autowire`, `autoconfigure`, `resource`, `exclude`), `php bin/console debug:autowiring`, `debug:container --parameters` |
| Security | `config/packages/security.yaml`: providers, firewalls, `access_control`, `password_hashers`, role hierarchy |
| Doctrine | `config/packages/doctrine.yaml`, `DATABASE_URL`, entity mapping style, migration table state |
| Messenger | `config/packages/messenger.yaml`: transports, routing, retry strategy, failure transport |
| Environment | `.env`, `.env.local`, `.env.<env>`, `APP_ENV`, `APP_DEBUG`, `composer dump-env` usage, secrets vault |
| Quality gates | Exact `php bin/phpunit`, static analysis (PHPStan/Psalm), code style and lint commands CI runs |
| Acceptance | One observable check per change: a failing test, a route/response pair, a container compile, or a worker drill |

Read-only discovery commands (run in the project; if the PHP binary or dependencies are unavailable, report "not run"):

```bash
php -v
php bin/console --version
php bin/console about
php bin/console debug:router
php bin/console debug:container --parameters
php bin/console debug:autowiring
php bin/console lint:container
php bin/console lint:yaml config
```

If the runtime, the kernel entrypoint or the target environment cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which user or caller must complete which task, and how success is observed.
2. **Establish the runtime.** Complete the discovery table. Record the Symfony major/minor, the PHP version and whether the project is Flex-managed. Never assume the newest version is installed.
3. **Map the request path.** Follow one representative request: `public/index.php` boots `Kernel`; the `HttpKernel` dispatches `kernel.request` (router listener matches, firewall listeners authenticate and apply access control), resolves the controller and its arguments, runs it, then dispatches `kernel.response` and finally `kernel.terminate`.
4. **Locate the boundary.** Decide whether the task is structural wiring, persistence/authorization, or runtime/operations, and name the owning child. Keep only integration glue in this skill.
5. **Inspect the container.** Run `debug:container <id>` and `debug:autowiring` for the affected service; identify the real implementation class, whether it is private, and any environment-specific override.
6. **Apply the smallest change.** Add the route, service, template or configuration in the project's existing style. Do not duplicate voter, query or worker logic that a child owns.
7. **Validate and test.** Run `cache:clear`, `lint:container`, `lint:yaml`, the focused PHPUnit test and a request-level check. Record the environment and any skipped check.
8. **Report.** State the versions, the selected children, the changed configuration/services, the observed response or error, and any migration or security risk left open.

### Child and cross-domain selection

All three children are ready and independently selectable. Never require all of them.

| Skill | Load when | Do not load when |
|---|---|---|
| `symfony-architecture` | Services/autowiring, decoration, compiler passes, bundle extensions, configuration trees, routing conflicts or service lifecycle dominate | The change is a query, an authz rule or a deploy step |
| `symfony-data-security` | Doctrine mapping and migrations, transactions, validation, firewalls, authenticators, voters, password hashing or secrets dominate | The question is container wiring or runtime |
| `symfony-operations` | Messenger transports/workers/scheduler, console commands, cache clear/warmup, environment config, deployment or health checks dominate | The change is application structure |

Cross-domain picks: `php`/`php-language` for syntax and types, `php-runtime` for PHP-FPM/OPcache, `php-composer` for autoloading and dependency resolution, `database*` for engine behavior, `devops*` for platform and release mechanics, `testing*` for strategy beyond the Symfony test client.

### Bundles versus attributes

A **bundle** is a reusable package with a class extending `Bundle`, optional services and a configuration extension; it is registered in `config/bundles.php`. Modern Symfony applications use few bundles: most features are plain Composer packages of Symfony components. **Attributes** (`#[Route]`, `#[AsCommand]`, `#[AsMessageHandler]`, `#[AsEventListener]`, `#[Autowire]`, `#[IsGranted]`, `#[Target]`) attach metadata directly to classes and methods and are read at container compile time thanks to autoconfiguration. Follow whichever style the project already uses; do not convert a working YAML setup to attributes as part of an unrelated change. Configuration files take precedence over class attributes for routing and Messenger, which is how per-environment overrides work.

### Request path and kernel events

The main events, in order, are `kernel.request`, `kernel.controller`, `kernel.controller_arguments`, `kernel.view`, `kernel.response`, `kernel.finish_request`, `kernel.terminate` and `kernel.exception`. The router listener matches the route during `kernel.request`; the firewall's authenticators and `access_control` also run there, before the controller. That ordering explains the common symptom "the controller is correct but the request is denied or redirected": the decision happened before the controller was reached. Inspect the profiler's Security and Routing panels rather than guessing.

## Correctness, security and operations

**Correctness.** The compiled container is authoritative: if a service is not found, read `debug:container` before editing YAML, because a class may be excluded, private, or shadowed by an alias. Route order matters when paths overlap; run `debug:router` and check the matched route name. Services are private by default and removed if unused, so a "missing" service is often simply never referenced. Environment-specific config (`when@prod:`) silently diverges from dev; compile for the target environment, not only dev.

**Security.** Firewalls match the first request pattern; a route outside the intended firewall is unprotected, and `access_control` rules also apply first-match. Authorization belongs in voters or `#[IsGranted]`, not in templates or controller conditionals. Never fetch secrets with `debug:container` in a way that prints values, and never commit `APP_SECRET` or database credentials. CSRF protection must be enabled for state-changing forms. See `symfony-data-security` for the policy details.

**Operations.** `APP_ENV` and `APP_DEBUG` change behavior drastically: `prod` caches the container, `dev` rebuilds it. Build cache and assets before switching a release, not during traffic. Messenger workers must be supervised and restarted on deploy. These are developed in `symfony-operations`.

**Version-dependent advice.** Symfony 8.x requires PHP 8.4 and removes APIs deprecated through 7.x; Symfony 7.4 LTS supports PHP 8.2 and is the safer target for older hosts. Attribute-based configuration is the default in current recipes, but legacy projects still use annotations (`@Route`) that were removed in later majors. Doctrine ORM 3 removed annotation mapping and some flush semantics. Always confirm against the installed version and read the matching `UPGRADE-*.md` before changing configuration.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Autowiring ambiguity | `lint:container` fails; two classes implement one interface; `debug:autowiring` shows no unique alias | Add an explicit alias, binding or `#[Autowire]`; do not inject the container as a locator |
| Wrong environment config | A service or secret exists in dev but not prod | Compile the container for the target environment; move definitions into `when@prod`/`when@dev`; validate at boot |
| Route not matched or shadowed | `debug:router` shows a different route name than expected | Reorder or constrain routes; add `requirements`/`methods`; test the exact URL |
| Firewall or access-control mismatch | A protected URL is reachable anonymously, or a public one redirects to login | Inspect the Security profiler; fix firewall pattern order and `access_control`; add a denied-path test |
| Stale cache after deploy | Removed classes or old config still referenced; 500s right after release | Warm the cache in the release before switching traffic; keep a rollback artifact |
| Doctrine work inside a request transaction | Locks held while mail or HTTP calls run | Move side effects after commit or into Messenger with an outbox |
| Shared cache namespace drift | Cache misses after every deploy to a new directory | Set a fixed `framework.cache.prefix_seed` |

The wider diagnostic catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
php bin/console cache:clear --env=prod
php bin/console lint:container
php bin/console lint:yaml config
php bin/console debug:router
php bin/phpunit tests/<area>
```

Add task-specific evidence adjusted to the project:

- a `WebTestCase` or kernel-browser request for success, validation failure and denied access;
- `debug:container <id> --show-arguments` proving the intended implementation is injected;
- a route table diff proving no route was unintentionally renamed or removed;
- a worker or failure-transport drill when the change touches async work;
- the exact environment (`APP_ENV`, `APP_DEBUG`) used for each check.

Complete when:

- the Symfony and PHP versions are recorded with evidence;
- the bundle/configuration layout and the request path are mapped;
- the owning child and the deliberately unloaded siblings are named;
- the container compiles for the target environment and the route table is unchanged or intentionally changed;
- success, failure and denied paths were exercised, and unrun checks are labeled;
- production-only behavior that was not exercised is listed as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `symfony-architecture`, `symfony-data-security`, `symfony-operations` — select with the table above.
- `php`, `php-language`, `php-runtime`, `php-composer` — the language, runtime and package manager Symfony builds on.
- `backend`, `backend-architecture`, `backend-http-api`, `backend-validation`, `backend-background-work` — server-side context Symfony implements.
- `database`, `database-modeling`, `database-transactions`, `database-migrations`, `database-performance` — persistence concerns behind Doctrine.
- `testing`, `testing-integration`, `backend-testing` — test strategy and harness design.
- `devops`, `devops-deployment`, `devops-release`, `devops-environments` — platform and release mechanics.
- `laravel` and its capabilities — the peer framework; load only for a Laravel project or a deliberate comparison.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to Symfony, and nothing is installed, copied or bundled. First-party fallback: this family, its references and the selected child.

## Sources

- Symfony, *Releases* (8.2.0 stable, requires PHP 8.4.0; 7.4.25 LTS, requires PHP 8.2.0). https://symfony.com/releases — accessed 2026-12-08.
- Symfony, `releases.json` (`supported_versions`, `maintained_versions`, `min_php_requirements`, `flex_supported_versions`). https://symfony.com/releases.json — accessed 2026-12-08.
- PHP, *Supported Versions* (8.2–8.6 supported; 8.6 released 2026-11-19; 8.2 end of life 2026-12-31). https://www.php.net/supported-versions.php — accessed 2026-12-08.
- Symfony, *Service Container* (defaults, autowiring, private services, `debug:container`, `lint:container`). https://symfony.com/doc/current/service_container.html — accessed 2026-12-08.
- Symfony, *Security* (firewalls, `access_control`, `password_hashers`, `#[Route]` with `firewall`, voters). https://symfony.com/doc/current/security.html — accessed 2026-12-08.
- Symfony, *Databases and the Doctrine ORM* (entities, migrations, repositories, `EntityManagerInterface`). https://symfony.com/doc/current/doctrine.html — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Architecture](references/architecture.md) | Deciding between bundles, attributes and config, or tracing the request/kernel path |
| [Data and security](references/data-and-security.md) | The request touches Doctrine, transactions, firewalls, voters or secrets |
| [Operations](references/operations.md) | The request touches Messenger, cache, environment, workers or deployment |
| [Failure modes](references/failure-modes.md) | A Symfony symptom needs a cause, a detection command and a safe recovery |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
