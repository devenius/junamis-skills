# Composer manifest and CLI

## When to load this reference

Load this when editing `composer.json`, choosing a constraint, or interpreting Composer command output.

## Manifest shape

```json
{
  "name": "acme/orders",
  "type": "project",
  "require": {
    "php": "^8.2",
    "ext-mbstring": "*",
    "psr/log": "^3.0"
  },
  "require-dev": {
    "phpunit/phpunit": "^11.0",
    "phpstan/phpstan": "^2.0"
  },
  "config": {
    "platform": { "php": "8.2.0" },
    "sort-packages": true,
    "allow-plugins": { "some/plugin": true }
  },
  "autoload": {
    "psr-4": { "Acme\\Orders\\": "src/" }
  },
  "autoload-dev": {
    "psr-4": { "Acme\\Orders\\Tests\\": "tests/" }
  },
  "scripts": {
    "test": "phpunit"
  }
}
```

Key sections:

- `require` / `require-dev`: production vs development dependencies. Dev packages are excluded with `--no-dev`.
- `config.platform`: the PHP (and extension) version used during resolution, independent of the running interpreter.
- `config.allow-plugins`: explicit plugin permission for Composer 2.2+.
- `autoload` / `autoload-dev`: how the project's own classes map to files.
- `scripts`: named commands and lifecycle events.
- `extra`: plugin-specific data, including patches for patch plugins.
- `repositories`: private or path repositories; keep credentials out of it.
- `minimum-stability` / `prefer-stable`: how unstable versions are considered.

## Version constraints

| Syntax | Meaning |
|---|---|
| `1.2.3` | Exact version |
| `^1.2.3` | `>=1.2.3 <2.0.0` |
| `~1.2.3` | `>=1.2.3 <1.3.0` |
| `~1.2` | `>=1.2 <2.0.0` |
| `1.2.*` | `>=1.2.0 <1.3.0` |
| `>=1.2 <2.0` | Explicit range |
| `1.2 \|\| 2.0` | Either range |
| `dev-main` | A branch, usually with an alias |

Rules of thumb:

- Applications can be more conservative; libraries must allow the ranges their consumers can use.
- Do not pin an exact version unless a known defect requires it.
- A constraint on `php` is a compatibility statement; keep it equal to the real minimum.

## Commands

```bash
composer install            # install exactly from composer.lock
composer install --no-dev   # production
composer update             # resolve, install and rewrite the lock
composer update vendor/name --with-dependencies
composer require vendor/name:^2.0
composer remove vendor/name
composer show
composer show --platform
composer outdated --direct
composer why vendor/name
composer why-not vendor/name 2.0
composer validate --strict
composer audit
composer dump-autoload
composer diagnose
composer licenses
```

- `install` without a lock behaves like `update`.
- `update` is a deliberate, reviewable change; never run it implicitly in a deploy.
- `--no-scripts` avoids executing project scripts.
- `--no-interaction` is required in CI.
- `--ignore-platform-reqs` hides a real mismatch; use it only with a recorded reason.

## Scripts

Scripts can be custom names (`composer test`) or events (`pre-install-cmd`, `post-update-cmd`, `post-autoload-dump`). They run with Composer's PHP. Keep them short, deterministic and safe to run in CI; move real build logic into a versioned script.

## Plugins and patches

Plugins are packages that extend Composer and must be allowed explicitly. Patch support is not built into core Composer; it comes from a plugin such as `cweagans/composer-patches`, configured under `extra`. Treat plugins as executable supply-chain dependencies and review them like code.

## Reading output

- Resolution errors name the packages and the conflicting constraints; read the whole chain before changing anything.
- "Nothing to install, update or remove" means the lock was already satisfied.
- Warnings about abandoned packages are not errors; record the decision.
- `composer diagnose` checks connectivity, proxy, TLS and cache problems.
