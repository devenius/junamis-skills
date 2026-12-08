# Sources

Dated register for `symfony-data-security`. Opened 2026-12-08.

## Version facts

| Claim | Value checked | Source | Checked |
|---|---|---|---|
| Symfony stable | 8.2.0 (November 2026), PHP 8.4.0+ | https://symfony.com/releases | 2026-12-08 |
| Symfony LTS | 7.4.25, PHP 8.2.0+ | https://symfony.com/releases | 2026-12-08 |
| PHP supported | 8.2–8.6; 8.6 released 2026-11-19; 8.2 EOL 2026-12-31 | https://www.php.net/supported-versions.php | 2026-12-08 |

## Documentation

| Topic | Source | Checked |
|---|---|---|
| SecurityBundle: user, providers, `password_hashers`, firewalls, authenticators, `access_control`, CSRF, roles, `#[IsGranted]`, `#[CurrentUser]`, voters | https://symfony.com/doc/current/security.html | 2026-12-08 |
| Doctrine ORM: entities, attribute mapping, migrations, repositories, persist/flush/remove, validator auto-mapping | https://symfony.com/doc/current/doctrine.html | 2026-12-08 |

## Version caveats

- Symfony 8.x requires PHP 8.4; 7.4 LTS supports PHP 8.2. Security config keys and attributes differ across majors.
- Doctrine ORM 3 removed annotation mapping and changed unit-of-work and lazy-loading behavior from ORM 2. Doctrine Migrations has its own versioning.
- CSRF configuration for login forms changed across majors; verify `enable_csrf` and the token id against the installed version.
- PHP 8.6 is newly released; library support may lag.

## Not covered by the opened pages

Transactions, migration mechanics, voter internals and secret deployment are covered partly by the pages above and partly by the Doctrine project documentation (https://www.doctrine-project.org/projects/doctrine-orm/en/current/) and the Symfony secrets page (https://symfony.com/doc/current/configuration/secrets.html). These were not individually opened in this pass; verify a specific claim against the installed version before quoting it. Cross-domain theory lives in `database-transactions`, `database-migrations` and `security-secrets`.
