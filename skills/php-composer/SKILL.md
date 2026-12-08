---
name: php-composer
description: "Use for Composer work in a PHP project: reading or changing composer.json and composer.lock, fixing PSR-4 autoloading, aligning platform requirements and extensions, choosing dependency constraints, running scripts safely, managing patches, and making installs reproducible across local, CI and production. Also use when a Composer error, autoload failure or unexpected package upgrade must be diagnosed."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: php
  category: languages
  kind: capability
---

# PHP Composer

## Purpose and activation

Use this skill when the PHP dependency graph, autoloader or lock file is the subject. Composer is the de facto package manager for PHP, and most "PHP is broken" incidents after a deploy are Composer-state incidents: the lock file does not match the manifest, the autoloader was not rebuilt, a platform requirement resolved against the wrong PHP, or a plugin script ran in an untrusted directory.

The outcome is a manifest and lock file that are consistent, an autoloader that resolves every class, a dependency change that is deliberate and reviewable, and an install that produces the same tree in local, CI and production. Verify with Composer's own commands and the project's test suite; never claim an install or audit ran when it did not.

Activate when:

- `composer.json` or `composer.lock` is read or changed;
- a class cannot be autoloaded or a new namespace must be registered;
- a constraint conflict, platform requirement or extension requirement blocks install;
- packages must be upgraded, downgraded or patched;
- scripts, plugins or `allow-plugins` are involved;
- CI and production resolve different dependency trees.

## When not to use

- **Language semantics, types or syntax:** use `php-language`.
- **PHP-FPM, opcache, memory or uploads:** use `php-runtime`.
- **A broad, mixed PHP task:** start at `php`.
- **Framework-specific package conventions (Laravel, Symfony):** use the matching `laravel*` or `symfony*` skill.
- **General dependency policy, versioning strategy or supply-chain review:** use `software-engineering-dependency-management` or `security-supply-chain`.
- **Vulnerability triage beyond running `composer audit`:** use `security-auditing` or `security-supply-chain`.
- **Deployment pipeline mechanics:** use `devops-ci-cd` or `devops-deployment`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Composer | `composer --version`; note the major (2.x) and whether the project pins a version in CI |
| Manifest | `composer.json`: `require`, `require-dev`, `config` (especially `platform`, `sort-packages`, `allow-plugins`), `autoload`, `autoload-dev`, `scripts`, `extra`, `repositories` |
| Lock | `composer.lock` exists; `content-hash` matches the manifest; the locked packages and their versions |
| Platform | `composer show --platform`; `composer config platform.php`; `composer check-platform-reqs`; the real `php -v` in every environment |
| Extensions | Required `ext-*` packages and whether they are installed in CI and production |
| Installed tree | `composer show`; `vendor/composer/installed.php`; whether `vendor/` is committed (usually it must not be) |
| Autoload | PSR-4 prefixes and directories; classmap/authoritative settings; generated files in `vendor/composer/` |
| Scripts/plugins | Every script event, every plugin, and `allow-plugins` decisions |
| Checks | `composer validate --strict`, `composer audit`, `composer install --dry-run`, test and static-analysis commands; which run in CI |
| Acceptance | A clean install from the lock, a class that autoloads, a passing test suite, an audit with no unaccepted advisories |

Never run `composer update` merely to discover the state. Read the manifest and lock first.

## Workflow

1. **Record the state.** Capture Composer version, PHP version, manifest and lock hash, platform config, and a baseline `composer validate --strict` and `composer audit`.
2. **Decide install vs update.** For an application or deployment, install from the lock. Update only when the task is explicitly to change versions, and review the resulting lock diff.
3. **Change the manifest deliberately.** Add the narrowest constraint that expresses intent; explain whether it is a direct requirement or a development tool; keep `require` and `require-dev` separate.
4. **Resolve with a platform in mind.** Set or confirm `config.platform.php` (and extensions) so resolution matches the lowest supported runtime, not the developer's machine.
5. **Regenerate and check the autoloader.** After moving or adding classes: `composer dump-autoload`, and for production `composer dump-autoload --optimize --classmap-authoritative`.
6. **Handle scripts and plugins explicitly.** Decide which scripts must run and which must not; declare `allow-plugins` rather than leaving it interactive.
7. **Patch only with a plan.** Patches are re-applied on install; record their source, keep them minimal, and have a path back to an upstream fix.
8. **Prove reproducibility.** Delete `vendor/` in a scratch copy and run a clean install from the lock; compare the package set. Then run the test suite.
9. **Report.** State the old and new versions, the reason, the platform used, the checks run, and anything not verified.

### Decision points

- **Install or update?** Deployments and applications install from the lock; only an explicit dependency task updates it.
- **Direct or dev?** Runtime code goes in `require`; test, analysis and build tools go in `require-dev`.
- **Widen or pin?** Libraries allow the ranges consumers need; applications may stay tighter.
- **Patch or upgrade?** Prefer an upstream release; a patch is a time-boxed bridge with an owner and a removal plan.
- **Scripts on or off?** Run project scripts only in a trusted tree; use `--no-scripts` elsewhere.

## Correctness, security and operations

- **The lock is the application's dependency truth.** Commit it for applications; in CI and production run `composer install`, never `composer update`. A library may choose to commit the lock for its own CI reproducibility, but consumers ignore it.
- **A constraint is a promise.** `^1.2` allows `<2.0.0` and `~1.2` allows `<2.0` for a two-part version (tilde is more restrictive as the number of parts grows). Do not widen a constraint to silence a conflict without understanding which package needs the change.
- **Platform config prevents accidental resolution.** Without it, Composer resolves against the machine's PHP and extensions, which may be newer than production. `composer check-platform-reqs` proves production satisfies the lock (add `--no-dev` for production).
- **PSR-4 is case-sensitive in practice.** The namespace prefix maps to a directory and the remainder of the class name maps to a path; the file name must match the class name exactly. Linux deployments expose case mistakes that a case-insensitive development filesystem hides.
- **Optimized autoloaders change failure modes.** `--classmap-authoritative` makes the classmap the only source; a newly generated class that is not in it will not autoload until the autoloader is rebuilt. `--apcu-autoloader` requires APCu.
- **Scripts are code execution.** Composer scripts and plugins run PHP in the project context. Use `--no-scripts` when inspecting an untrusted tree, and never run Composer as root on a directory prepared by someone else. Composer 2.11.3 includes a security fix for exactly such a bypass.
- **Declare `allow-plugins`.** Composer 2.2+ asks before running a plugin; encode the decision in `config.allow-plugins` so CI is non-interactive and auditable.
- **Audit and accept risk explicitly.** `composer audit` reports advisories from the lock; record accepted exceptions with a reason and an expiry.
- **Patches are a maintenance debt.** A patch plugin (for example `cweagans/composer-patches`) stores patches under `extra`; it is not a core Composer feature. Patches silently fail or stop applying after an upstream release, so pin, test and review them.
- **Do not commit `vendor/` or secrets.** Commit `composer.json` and `composer.lock`; authenticate private repositories through environment or `auth.json` outside the repository.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Lock out of date | `composer install` warns that the lock is not up to date | Decide: keep the manifest and update the lock, or revert the manifest; never delete the lock casually |
| Platform mismatch | `composer check-platform-reqs` fails; install refuses | Align `config.platform.php`, CI image and production; install the missing extension |
| Class not found | Fatal error, yet the file exists | Check PSR-4 prefix/path/case; `composer dump-autoload`; clear framework config cache |
| New class missing in production | Works locally, fails with authoritative classmap | Rebuild the optimized autoloader during the release |
| Constraint conflict | Resolution error naming packages | Read the full tree; adjust the narrowest direct constraint; avoid `--ignore-platform-reqs` as a habit |
| Memory limit during update | Composer exits with a memory error | Raise the limit for that command (for example `COMPOSER_MEMORY_LIMIT=-1`) and retry; do not change the application limit |
| Plugin blocked | "allow-plugins" prompt or error | Add an explicit allow/deny decision |
| Patch no longer applies | Install fails or skips the patch | Inspect the upstream change; update or drop the patch |
| `composer update` in production | Unexpected version changes | Roll back to the release artifact; redeploy with `composer install` from the lock |
| Audit advisory | `composer audit` reports a CVE | Check the affected range, upgrade or patch, or record an accepted exception |

When package resolution is impossible (no network, missing private repository credentials), stop and report the blocker with the exact command and output.

## Verification and completion criteria

```bash
composer --version
composer validate --strict
composer show --platform
composer check-platform-reqs
composer install --dry-run --no-interaction
composer audit
# clean-tree proof in a scratch copy:
# rm -rf vendor && composer install --no-interaction
# project checks:
# vendor/bin/phpunit
# vendor/bin/phpstan analyse
```

Complete when:

- the manifest validates strictly and the lock matches it;
- the platform used for resolution matches the lowest supported runtime;
- every required extension is present in the target environment;
- a clean install from the lock produces the expected package set;
- the autoloader resolves the changed classes, including under the production optimize flags;
- the audit result and any accepted risk are recorded;
- the test suite passes, or the failures are reported;
- nothing unverified is claimed as verified.

## Related first-party skills

- `php` — family entry for a broad task.
- `php-language` — when the dependency question is really a language-version or type question.
- `php-runtime` — when autoloading or opcache behaviour differs by SAPI.
- `laravel*` / `symfony*` — framework package conventions and lock/plugin expectations.
- `software-engineering-dependency-management` and `security-supply-chain` — policy, provenance and update strategy beyond Composer mechanics.
- `devops-ci-cd` / `devops-deployment` — how the lock is installed in the pipeline.
- `testing*` — the test suite that proves the dependency change.

## External recommendations

None. No verified PHP-family entry exists in `catalog/external-skills.yaml`; the Composer documentation is the authority.

## Sources

- Composer documentation: schema, CLI, autoloading, scripts, plugins, versions and stability. Accessed 2026-12-08. https://getcomposer.org/doc/
- Composer download page and changelog, Composer 2.11.3 (released 2026-11-24) and 2.2.33 LTS. Accessed 2026-12-08. https://getcomposer.org/download/
- Composer versions metadata. Accessed 2026-12-08. https://getcomposer.org/versions
- Packagist: composer/composer. Accessed 2026-12-08. https://packagist.org/packages/composer/composer
- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php

## Reference map

| File | Load when |
|---|---|
| [Composer manifest and CLI](references/composer.md) | Reading or editing `composer.json`, choosing constraints, or running install/update/show/audit |
| [Autoloading](references/autoloading.md) | Fixing class-not-found errors or designing PSR-4/classmap layout |
| [Reproducibility](references/reproducibility.md) | Making local, CI and production install the same tree |
| [Failure modes](references/failure-modes.md) | Diagnosing lock, platform, plugin, patch or autoload failures |
| [Sources](references/sources.md) | Checking which Composer page supports a claim, or recording versions |
