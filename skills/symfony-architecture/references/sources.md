# Sources

Dated register for `symfony-architecture`. Opened 2026-12-08.

## Version facts

| Claim | Value checked | Source | Checked |
|---|---|---|---|
| Symfony stable | 8.2.0 (November 2026), PHP 8.4.0+ | https://symfony.com/releases | 2026-12-08 |
| Symfony LTS | 7.4.25, PHP 8.2.0+ | https://symfony.com/releases | 2026-12-08 |
| PHP supported | 8.2–8.6 | https://www.php.net/supported-versions.php | 2026-12-08 |

## Documentation

| Topic | Source | Checked |
|---|---|---|
| Service defaults, autowiring, autoconfiguration, private services, tagged iterators, `debug:container`, `lint:container`, `debug:autowiring`, `debug:autoconfiguration` | https://symfony.com/doc/current/service_container.html | 2026-12-08 |
| `#[AsCommand]`, console exit codes | https://symfony.com/doc/current/console.html | 2026-12-08 |
| `#[Route]`, `#[CurrentUser]`, firewall and `access_control` examples | https://symfony.com/doc/current/security.html | 2026-12-08 |

## Version caveats

- Symfony 8.x requires PHP 8.4 and removes APIs deprecated in 7.x; 7.4 LTS supports PHP 8.2. Container and `Configuration` APIs differ across majors.
- Attribute configuration is current default; annotations are legacy and removed in newer majors.
- `prefix_seed` and cache internals changed across recent minors; verify against the installed release when quoting a default.
- PHP 8.6 is newly released; discover the project's actual PHP version.

## Not reviewed

Routing, compiler-pass, Messenger and event-dispatcher pages were not individually opened in this pass. They are well-established Symfony topics, but before quoting a specific key, default or API, open the page for the installed version. The service-container page above covers the container claims; routing and Messenger claims should be re-checked against https://symfony.com/doc/current/routing.html and https://symfony.com/doc/current/messenger.html.
