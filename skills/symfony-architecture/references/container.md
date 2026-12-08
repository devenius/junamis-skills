# Container: services, autowiring, decoration and lifecycle

Deep dive for `symfony-architecture`. Confirm the Symfony version from `composer.lock` first; API details here have changed across majors.

## Defaults

A new Flex project's `config/services.yaml` is approximately:

```yaml
services:
    _defaults:
        autowire: true
        autoconfigure: true
    App\:
        resource: '../src/'
        exclude:
            - '../src/DependencyInjection/'
            - '../src/Entity/'
            - '../src/Kernel.php'
```

- `resource` registers every class under `src/` as a service whose id is the FQCN.
- `exclude` keeps DTOs, entities, kernel and DI extension classes out of the container.
- Unused private services are removed at compile time, so "registered" is not "present in the compiled container".

## Autowiring rules

- Arguments resolve by type-hint. One matching service → injected. Several → ambiguity unless an alias or `#[Target]` selects one.
- Scalar arguments cannot be autowired; supply them with `#[Autowire('%param%')]`, `#[Autowire(env: 'VAR')]`, a `bind`, or an explicit argument.
- `#[Autowire(service: 'id')]` pins a specific service; `#[Target('alias')]` selects among overlapping aliases.
- Named autowiring aliases (`#[Autowire(service: 'monolog.logger.request')]`) are the supported way to pick a variant.

```bash
php bin/console debug:autowiring
php bin/console debug:autowiring StorageInterface
```

## Autoconfiguration

`autoconfigure: true` inspects interfaces, base classes and attributes and applies tags:

| You write | Applied tag |
|---|---|
| implements `EventSubscriberInterface` | `kernel.event_subscriber` |
| `#[AsEventListener]` | `kernel.event_listener` |
| `#[AsCommand]` | `console.command` |
| `#[AsMessageHandler]` | `messenger.message_handler` |
| extends `AbstractType` (form) | `form.type` |
| implements a voter base class | `security.voter` |

`php bin/console debug:autoconfiguration` lists the active rules. If a service is not integrated, check whether it is excluded before adding a manual tag.

## Explicit configuration

```yaml
services:
    App\Service\ReportBuilder:
        arguments:
            $limit: 100
            $clock: '@app.clock'
        tags: ['app.report_builder']
```

Arguments can be positional or named (`$name`). Named arguments fail loudly if the constructor parameter is renamed, which is desirable.

## Decoration

```yaml
services:
    App\Mail\LoggingMailer:
        decorates: App\Mail\Mailer
        decoration_priority: 5
        arguments: ['@.inner']
```

- `decorates` replaces the decorated id with the decorator; the original becomes `<decorator>.inner` (or `decoration_inner_name`).
- Multiple decorators are ordered by `decoration_priority` (higher runs outer).
- Interface decoration requires the decorated id to exist; check with `debug:container`.

## Tags and tagged iterators

```yaml
services:
    App\Shipping\ShippingCostCalculator:
        arguments:
            - !tagged_iterator app.rate_provider
```

Consumers receive a lazy iterator; services are instantiated only as the loop reaches them. `#[AsTaggedItem]` can set index/priority on a tagged service. Compiler passes read tags at compile time.

## Compiler passes

A compiler pass implements `CompilerPassInterface` and runs during container compilation:

```php
final class RegisterReportPass implements CompilerPassInterface
{
    public function process(ContainerBuilder $container): void
    {
        foreach ($container->findTaggedServiceIds('app.report') as $id => $tags) {
            // inspect or replace a definition
        }
    }
}
```

Register it in the kernel's `build()` or via `#[AsCompilerPass]` where supported. Pass ordering matters: your pass may run before or after autoconfiguration tags are applied. `PassConfig` priorities control ordering.

## Lifecycle and reset

- Services are shared (one instance per container) by default. Shared state persists across requests in long-running workers.
- Stateful services should implement `ResetInterface` (or be tagged `kernel.reset`) so workers reset them between messages, or be declared non-shared (`shared: false`) when a fresh instance per injection is required.
- Factories and lazy services (`#[Lazy]`, `lazy: true`) delay instantiation; lazy proxies have their own pitfalls.

## Debugging checklist

```bash
php bin/console debug:container App\Service\ReportBuilder --show-arguments
php bin/console lint:container
php bin/console debug:autowiring ReportBuilder
php bin/console debug:autoconfiguration
```

Read the resolved arguments, not the YAML you intended to write.
