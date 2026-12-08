# Bundles, configuration and routing

Deep dive for `symfony-architecture` on how configuration is loaded, merged and validated, and how routes are declared.

## Bundle anatomy

A bundle is a package with:

- a class extending `Bundle` (for example `AcmeBundle`) registered in `config/bundles.php`;
- optionally `AcmeBundle\DependencyInjection\AcmeExtension` extending `Extension`;
- optionally a `Configuration` class implementing `ConfigurationInterface` built with a `TreeBuilder`.

In modern Symfony, most "bundles" are thin integration packages around components. Write advice against the bundles actually present.

## Configuration loading and precedence

Configuration is collected from `config/packages/*.{yaml,php,xml}` and merged by key. Later sources override earlier ones; `when@<env>:` blocks apply only in that environment.

Order, roughly:

1. Bundle defaults (the extension's `load()`).
2. Files imported by `config/packages/*` and `config/services.yaml` imports.
3. Environment-specific `when@env` blocks.
4. Environment variables resolved at runtime (`%env()%`).
5. Command-line overrides for console commands.

Parameters (`%foo%`) are resolved at compile time; env vars (`%env(FOO)%`) at runtime. A value that must change per environment without rebuilding the container belongs in an env var.

## Extension and Configuration tree

```php
// src/DependencyInjection/Configuration.php
final class Configuration implements ConfigurationInterface
{
    public function getConfigTreeBuilder(): TreeBuilder
    {
        $treeBuilder = new TreeBuilder('acme');
        $treeBuilder->getRootNode()
            ->children()
                ->scalarNode('endpoint')->isRequired()->cannotBeEmpty()->end()
                ->integerNode('timeout')->defaultValue(5)->min(1)->end()
            ->end();
        return $treeBuilder;
    }
}
```

With a validated tree, a typo or a missing required key fails at compile time instead of being silently ignored. This is the main reason to add a `Configuration` class rather than reading raw arrays.

```bash
php bin/console debug:config acme
php bin/console config:dump-reference acme
```

## Routing

Attribute routing:

```php
#[Route('/reports', name: 'report_', requirements: ['page' => '\d+'])]
final class ReportController
{
    #[Route('/{id}', name: 'show', methods: ['GET'])]
    public function show(Report $report): Response { /* ... */ }
}
```

- Class-level `#[Route]` prefixes child routes and their names.
- `requirements` constrain parameters; `methods` restrict verbs; `defaults` supply values.
- `#[MapEntity]` resolves route parameters to entities (Doctrine bridge).
- Route names are a public API: generated URLs and clients depend on them.

File-based routing:

```yaml
# config/routes.yaml
controllers:
    resource: ../src/Controller/
    type: attribute
    prefix: /app

report_admin:
    path: /admin/reports
    controller: App\Controller\AdminReportController
```

```bash
php bin/console debug:router
php bin/console debug:router report_show
php bin/console router:match /reports/42
```

`router:match` explains why a URL resolves to a route, which is faster than reasoning about pattern order.

## Route conflicts

When two routes match the same URL, the first registered wins. Symptoms: a `/reports/{id}` route swallowing `/reports/export`. Fix by ordering literal routes first, adding `requirements`, restricting `methods`, or giving the literal route a more specific prefix.

## Environment-specific configuration

```yaml
# config/packages/messenger.yaml
framework:
    messenger:
        transports:
            async: '%env(MESSENGER_TRANSPORT_DSN)%'

when@test:
    framework:
        messenger:
            transports:
                async: 'in-memory://'
```

This is the idiomatic way to swap a transport or adapter per environment. Confirm the block is actually applied by compiling for that environment (`APP_ENV=test php bin/console debug:config framework messenger`).

## Messenger and event architecture

- Message classes should be immutable value objects; handlers orchestrate, domain services decide.
- One handler per command; many listeners per event.
- Use `DispatchAfterCurrentBusStamp` when a handler's side effects must run after the current unit of work.
- Event listeners should declare priority and be narrow; a subscriber on every kernel event is a maintenance hazard.

## Config style decision

Keep one style per concern. If the project uses YAML for third-party bundles and attributes for its own controllers, follow that split. Converting style is a separate, reviewable change.
