# Architecture: bundles, configuration and the kernel

Deeper material for `symfony` when a change crosses bundle, container or request-path boundaries. Load it before editing `config/`, `src/Kernel.php` or service definitions.

## The Flex layout

A Flex-managed project has a recognizable shape:

| Path | Meaning |
|---|---|
| `bin/console` | Console entry point; boots the kernel for CLI. |
| `public/index.php` | Web entry point; builds the kernel and calls `handle()`. |
| `src/Kernel.php` | Application kernel: registers bundles, configures the container, sets the project dir. |
| `config/bundles.php` | Every active bundle and the environments it runs in. |
| `config/packages/*.yaml` | Per-bundle configuration, often with `when@<env>:` overrides. |
| `config/services.yaml` | Service defaults and resource loading for `src/`. |
| `config/routes.yaml`, `config/routes/` | Route imports and file-based routes. |
| `templates/` | Twig templates. |
| `migrations/` | Doctrine migrations. |
| `var/cache/<env>/` | Compiled container, routes, Twig cache per environment. |
| `var/log/` | Logs. |

Recipes are applied by Flex and recorded in `composer.json`; a project may deviate. Read the real files rather than assuming the recipe default.

## Bundles versus components

- **Component**: a plain Composer package such as `symfony/routing` or `symfony/messenger`, usable standalone.
- **Bundle**: a package that integrates into the framework, with a `Bundle` subclass, optional `DependencyInjection/Extension`, and configuration under a key. It is listed in `config/bundles.php`.

Third-party bundles (Doctrine, Maker, Debug, Profiler, Security, Twig, Monolog) are normal. Write architecture advice against the bundles actually installed.

## The kernel and request lifecycle

1. `public/index.php` instantiates `Kernel`, which loads bundles and builds the container for `APP_ENV`.
2. `Kernel::handle(Request)` delegates to `HttpKernel`.
3. `kernel.request` fires: the `RouterListener` matches the request; firewall listeners authenticate and enforce `access_control`.
4. `kernel.controller` and `kernel.controller_arguments` fire while the controller and its arguments are resolved (route params, `#[MapEntity]`, `#[CurrentUser]`, services).
5. The controller returns a `Response`; `kernel.view` lets listeners convert non-response values.
6. `kernel.response` fires; `kernel.finish_request` and finally `kernel.terminate` (after the response is sent, for post-response work).

Sub-requests (for example `render(controller(...))` or fragments) run a nested cycle with the same events. A listener that assumes it runs once per user request is a common bug.

## Configuration precedence

- Later files and `when@env` blocks override earlier ones; `config/services.yaml` definitions replace earlier definitions of the same id.
- Class attributes are read at compile time via autoconfiguration; for routing and Messenger, explicit configuration files take precedence over attributes.
- Environment variables use `%env(VAR)%` and are resolved at runtime; parameters use `%param%` and are resolved at compile time.
- In `prod`, the container is compiled once and cached; in `dev`, it rebuilds when files change. This is why "works in dev" is weak evidence.

## Container debugging

```bash
php bin/console debug:container <service-id>
php bin/console debug:container <service-id> --show-arguments
php bin/console debug:autowiring <type>
php bin/console debug:autoconfiguration
php bin/console lint:container
```

`lint:container` compiles the container and catches type mismatches and missing arguments without sending a request. Treat a failing `lint:container` as a blocker, not a warning.

## Route debugging

```bash
php bin/console debug:router
php bin/console debug:router <route-name>
php bin/console router:match /path/to/url
```

`router:match` shows which route a URL resolves to and why. Use it instead of reasoning about regex order by hand.

## Where a change belongs

| Symptom | Likely owner |
|---|---|
| "Service not found" or wrong implementation injected | `symfony-architecture` (wiring) |
| Query count, missing entity, failed migration | `symfony-data-security` |
| Access denied, redirect to login, voter not called | `symfony-data-security` (policy) or this skill (firewall order) |
| Messages not consumed, cache stale after deploy, worker restart | `symfony-operations` |
| PHP fatal error, type error unrelated to Symfony | `php` / `php-language` |

## Style discipline

Match the project: keep YAML if it uses YAML, keep attributes if it uses attributes. A refactor of configuration style is a separate change with its own tests and rollback, not a side effect of a feature fix.
