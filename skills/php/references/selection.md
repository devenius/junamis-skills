# PHP selection and boundaries

## When to load this reference

Load this when a request mixes concerns, when it is unclear whether a PHP child or a framework skill owns the work, or when an agent is tempted to load the whole family.

## Selection rule

Discover the stack first, then load the narrowest skill that owns the decision.

| Evidence in the task | Owner | Why |
|---|---|---|
| A type error, enum, readonly class, closure, generator, attribute, `match`, null-handling or version-gated syntax question | `php-language` | Language semantics and the type model |
| `composer.json`, `composer.lock`, an autoload error, a constraint conflict, `composer update`, a script or a patch | `php-composer` | Dependency graph, autoloader and install reproducibility |
| PHP-FPM pools, worker counts, 502/504 from the proxy, opcache, memory limit, sessions, uploads, error logs, reload | `php-runtime` | Process model and per-request resources |
| A Laravel route, Eloquent model, queue job, Blade/Livewire page or Laravel deployment | `laravel*` | Framework owns the adaptation |
| A Symfony bundle, service container, Doctrine mapping or Symfony deployment | `symfony*` | Framework owns the adaptation |
| nginx/Apache/Traefik configuration, FastCGI transport, TLS or upstream routing | `reverse-proxy*` | The server layer, not PHP |
| Dockerfile, Kubernetes manifest, pipeline, environment promotion or release rollback | `devops*` | Delivery mechanics |
| SQL shape, indexes, transactions or migrations | `database*` | Data layer |
| A vulnerability class, secret handling or authz decision | `security*`, `authentication-authorization` | Security domain |
| Test strategy or test topology | `testing*` | Test domain |
| General refactor, review or delivery process | `software-engineering*` | Not PHP-specific |

## Mixed-task example

"The checkout endpoint intermittently returns 500 after deploy and the queue worker grows in memory."

1. `php-runtime`: read pool settings, opcache state, memory limit and logs for the 500s; check worker RSS growth.
2. `php-composer`: confirm the deployed lock file matches the built artifact and that the autoloader was rebuilt for the release.
3. `php-language`: only if a type error or unhandled exception in application code is the root cause.
4. `laravel*`/`symfony*`: if the framework's container, queue or cache layer is the actual owner.

Name each layer and stop when one skill clearly owns the fix.

## What this family does not own

- Framework conventions and directory layout: defer to `laravel*` or `symfony*`.
- Web-server configuration and TLS termination: defer to `reverse-proxy*`.
- Container orchestration and pipelines: defer to `devops*`.
- Database schema and transaction design: defer to `database*`.
- Generic code review: defer to `software-engineering-code-review`.

## Anti-patterns

- Loading `php-language`, `php-composer` and `php-runtime` for every PHP question.
- Treating a framework error as a language error.
- Blaming PHP for a proxy timeout or a container memory limit.
- Giving Composer advice without reading the lock file and platform configuration.
- Presenting a child's guidance as a substitute for a missing framework skill; record the gap instead.
