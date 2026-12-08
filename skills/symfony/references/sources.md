# Sources

Dated register for the `symfony` family. All pages were opened on 2026-12-08. Versions move; re-check before relying on a number.

## Version facts

| Claim | Value checked | Source | Checked |
|---|---|---|---|
| Symfony stable | 8.2.0 (November 2026), requires PHP 8.4.0+ | https://symfony.com/releases | 2026-12-08 |
| Symfony LTS | 7.4.25, requires PHP 8.2.0+ | https://symfony.com/releases | 2026-12-08 |
| Symfony maintained | 7.4, 8.1, 8.2 (8.3 in development); security-only 5.4, 6.4 | https://symfony.com/releases.json | 2026-12-08 |
| PHP supported | 8.2, 8.3, 8.4, 8.5, 8.6 | https://www.php.net/supported-versions.php | 2026-12-08 |
| PHP newest release | 8.6.0 (2026-11-19) | https://www.php.net/supported-versions.php | 2026-12-08 |
| PHP end of life | 8.2 on 2026-12-31 | https://www.php.net/supported-versions.php | 2026-12-08 |

`releases.json` reports `supported_versions` as 7.4, 8.1 and 8.2, `maintained_versions` including the in-development 8.3, and `security_maintained_versions` 5.4 and 6.4. Minimum PHP per branch comes from `min_php_requirements` in the same file: 8.0–8.3 require PHP 8.4.0, 7.0–7.4 require PHP 8.2.0, 6.x require PHP 8.1.0, 5.4 requires PHP 7.2.5.

## Documentation

| Topic | Source | Checked |
|---|---|---|
| Service container, autowiring, decoration, tags, `lint:container` | https://symfony.com/doc/current/service_container.html | 2026-12-08 |
| Routing, attributes, requirements, prefixes | https://symfony.com/doc/current/routing.html | 2026-12-08 |
| Security: providers, firewalls, `access_control`, password hashers, voters | https://symfony.com/doc/current/security.html | 2026-12-08 |
| Doctrine ORM: entities, migrations, repositories, `EntityManagerInterface` | https://symfony.com/doc/current/doctrine.html | 2026-12-08 |
| Messenger: transports, routing, workers, retries, failure transport | https://symfony.com/doc/current/messenger.html | 2026-12-08 |
| Cache: `cache.app`/`cache.system`, pools, `prefix_seed` | https://symfony.com/doc/current/cache.html | 2026-12-08 |
| Console: `#[AsCommand]`, arguments/options, exit codes | https://symfony.com/doc/current/console.html | 2026-12-08 |
| Deployment: vendors, env, cache clear/warmup, assets, migrations | https://symfony.com/doc/current/deployment.html | 2026-12-08 |

## Version caveats

- Symfony 8.x requires PHP 8.4 and drops APIs deprecated through 7.x. Advice that is correct for 7.4 may not compile on 8.2, and vice versa.
- Attribute configuration is the current default, but older projects still use annotations removed in later majors.
- Doctrine ORM 3 removed annotation mapping and changed some unit-of-work and flush semantics from ORM 2.
- Messenger gained several worker options across 8.1 and 8.2 (for example regular-expression transport names, `--fetch-size`, `--concurrency`, `--stop-when-empty`, and `sync` transport retry options). Confirm the installed minor before using them.
- PHP 8.6 is newly released; library and extension support may lag. Discover the project's actual PHP version rather than assuming 8.6.

## Not reviewed

The plans suggest additional pages (configuration, bundles extension, scheduler, secrets, testing). Only the pages listed above were opened for this pass; treat other topics as needing verification against the installed version before quoting a specific key or default.
