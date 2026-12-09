---
name: php
description: "Use when a PHP task is broad or mixed, or when it is unclear whether a defect belongs to the language, Composer/autoloading, or the runtime: for example a request that works in CLI but fails under PHP-FPM, a class that cannot be autoloaded, or a review that must separate a type guarantee from an opcache or deployment assumption. Family entry point that discovers the PHP branch, SAPI, extensions and Composer state, applies cross-cutting PHP rules, and selects php-language, php-composer or php-runtime without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: php
  category: languages
  kind: language
---

# PHP

## Purpose and activation

Use PHP when the task is about a PHP application or library and the failure class is not yet clear. This family connects three concerns that are usually handled separately: the language and type model (`php-language`), dependency and autoloading state (`php-composer`), and the request/runtime environment (`php-runtime`). The same symptom often crosses all three: a "class not found" error can be a PSR-4 mistake, a stale Composer autoloader, or a worker running an old opcache entry.

The outcome is a scoped decision or change that records the PHP branch, SAPI and loaded extensions, names the failure class, selects the narrowest matching capability, and is verified with the project's own commands. Never assume that the newest PHP release is installed; discover it from the interpreter, `composer.json` and the deployment configuration.

Activate when:

- the task names PHP but not a specific concern ("review this PHP service", "why is this endpoint slow");
- several concerns interact (a type error only appears under FPM, or a Composer upgrade changes runtime behaviour);
- a new PHP project, package boundary or deployment target must be assessed;
- the same symptom could be language, dependency or runtime (works in CLI, fails in the browser);
- a review must separate a language guarantee from an opcache, SAPI or deployment assumption.

Deactivate once the task resolves to one concern; load that capability directly.

## When not to use

- **Types, enums, readonly, closures, generators, attributes, match or version-gated syntax:** use `php-language`.
- **`composer.json`/`composer.lock`, PSR-4 autoloading, constraints, platform requirements, scripts, patches or upgrades:** use `php-composer`.
- **PHP-FPM pools and processes, opcache/JIT, memory, sessions, uploads, error logging or reloads:** use `php-runtime`.
- **WordPress platform work (hooks, plugins, themes, capabilities, WP-CLI):** use `wordpress` or `wordpress-plugins`; WordPress is a major consumer of the PHP runtime this family diagnoses.
- **Laravel application work:** use the matching `laravel*` skill (`laravel-architecture`, `laravel-data`, `laravel-security`, `laravel-background`, `laravel-frontend-deploy`).
- **Symfony application work:** use the matching `symfony*` skill (`symfony-architecture`, `symfony-data-security`, `symfony-operations`).
- **Web server, FastCGI plumbing, TLS or routing in front of PHP:** use `reverse-proxy*` (`reverse-proxy-implementations`, `reverse-proxy-routing`, `reverse-proxy-security`).
- **Containers, CI/CD, environments, infrastructure or release mechanics:** use `devops*` (`devops-deployment`, `devops-environments`, `devops-infrastructure`, `devops-ci-cd`, `devops-release`).
- **Schema, query plans, transactions or migrations:** use `database*`; this family only shapes the PHP-side data access.
- **Secrets, authorization or web-application threat modelling:** use `security-secrets`, `security-web-security`, `authentication-authorization` or `security-threat-modeling`.
- **Test strategy, fuzzing or integration topology:** use `testing*` (`testing-unit`, `testing-integration`).
- **General review, refactoring or delivery discipline:** use `software-engineering` or `software-engineering-code-review`.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts, and an unknown stays an unknown.

| Area | Evidence to collect |
|---|---|
| Interpreter | `php -v`; `PHP_VERSION`, `PHP_VERSION_ID`, `PHP_SAPI` via `php -r 'echo PHP_VERSION, " ", PHP_SAPI, PHP_EOL;'`. Check every interpreter that can run the code: CLI, FPM pool, CI image, container. |
| Configuration | `php --ini` (loaded file and scan directory); `php -i` for effective values. FPM and CLI may load different `php.ini` files and different pool `php_admin_value` overrides. |
| Extensions | `php -m`; `php --ri <extension>`; `php -r 'var_dump(extension_loaded("opcache"));'`. Distinguish compiled-in extensions from shared ones installed by the system package manager; shared extensions must match the PHP ABI and branch. |
| Composer | `composer --version`; presence of `composer.json`, `composer.lock` and `vendor/`; `composer show --platform`; `composer config platform.php`; `composer check-platform-reqs`. |
| Framework | `composer.json` framework packages and their constraints, `artisan`/`bin/console`, framework config directory, cached config (`bootstrap/cache` or `var/cache`). |
| Deployment | SAPI in production, web server and FastCGI socket, pool user, container image tag, PHP branch pinned in the image or platform config. |
| Checks | Exact lint, static-analysis, test, and Composer commands; which run in CI; the current result on an unmodified tree. |
| Acceptance | The observable guarantee: a request that returns the right status, a class that autoloads, a memory ceiling that holds, a test that fails before and passes after. |

At authoring time (2026-12-08) the supported PHP branches are 8.2 (security only, end of life 31 December 2026), 8.3 (security only), 8.4, 8.5 and 8.6, with 8.6.0 the newest stable release. Branch support and point releases change; re-check the official supported-versions page. A project pinned to an older branch still gets advice for that branch, plus an explicit upgrade note.

## Workflow

1. **Restate the outcome.** One or two sentences about what must be true for the user or operator and how it will be observed. "The checkout endpoint returns 200 under FPM and the queue worker stops leaking memory" is an outcome, not a request for more abstraction.
2. **Discover the interpreter, SAPI and dependencies.** Complete the table above. Capture a baseline with the project's own lint, analyser and test commands before editing.
3. **Classify the failure.** Use the selection table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository contains `.php` files.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, dependency and runtime changes separate where possible so each can be verified independently.
6. **Verify at the real edge.** Lint changed files, run the analyser and tests, reproduce under the SAPI that failed, and check the Composer platform and autoloader state. Record what was not checked.
7. **Report.** State the PHP branch, SAPI, extensions, Composer state, failure class, selected child (or fallback), evidence produced, and remaining risk.

## Correctness, security and operations

- **`strict_types` is per file and per call site.** `declare(strict_types=1);` governs argument checks for calls made *from* that file; it does not make the callee strict for other callers. Do not claim a codebase is "strict" because one file declares it.
- **Escape at the output boundary, parameterize at the query boundary.** Use `htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')` for HTML text, and prepared statements with bound parameters for SQL. Escaping is context-specific: HTML, attribute, URL, JSON, shell and SQL are different contexts.
- **Validate untrusted input explicitly.** `filter_input()` and validation libraries give shape and type, not authorization. Do not use `unserialize()` on untrusted data; prefer `json_decode()`.
- **Keep production errors out of responses.** `display_errors=Off`, `log_errors=On`, and a writable `error_log` in production; CLI development can differ. Never log secrets or full tokens.
- **Autoloading is a build input.** After adding a class or namespace, regenerate the autoloader and, in optimized deployments, the authoritative classmap. A missing class is often an autoload problem, not a language problem.
- **The lock file is the application's dependency truth.** Install from it in CI and production; update deliberately and review the diff.
- **Runtime settings are per SAPI and per pool.** `memory_limit`, `max_execution_time`, `upload_max_filesize`, `post_max_size`, sessions and opcache can differ between CLI, FPM and the web server. Read the effective value in the failing SAPI.
- **Cap workers by memory, not by hope.** Estimate peak resident memory per worker and keep `pm.max_children × per-worker memory` inside the host budget; leave room for opcache shared memory and the OS.
- **Treat a PHP upgrade as a behaviour change.** Read the migration guide for the target branch and check deprecations, changed defaults and removed extensions.

Version-dependent advice: the features listed in the selection table below and in `php-language` change per branch. Confirm the branch before recommending syntax, attributes or defaults.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong interpreter | `php -v` differs between shell, CI and FPM | Pin the branch in the image and `composer.json` `require.php`; re-run the baseline with the real one |
| Different `php.ini` per SAPI | CLI works, web fails | Compare `php --ini` for CLI and the FPM pool's effective config; set shared values deliberately |
| Missing or ABI-mismatched extension | `php -m` lacks it, or it fails to load | Install the extension package for that PHP branch; restart FPM; verify with `php --ri` |
| Class not found | Fatal error at runtime | Check PSR-4 path and case, run `composer dump-autoload`, clear cached config, rebuild the authoritative classmap |
| Stale opcache after deploy | Old code runs after files change | Invalidate or reset opcache through the deployment path; prefer atomic releases plus reset over editing in place |
| Platform mismatch | `composer check-platform-reqs` fails | Align `config.platform.php`, the CI image and the production runtime; do not silently ignore `ext-*` requirements |
| Memory exhaustion | Fatal error with a memory figure | Measure real peak usage, fix the leak or unbounded buffer, then adjust `memory_limit` deliberately |
| Timeout confused with a dead worker | Request hangs, worker killed | Compare `max_execution_time`, `request_terminate_timeout` and the proxy timeout; fix the slow dependency |
| Upload silently truncated | `$_FILES` empty or partial | Check `upload_max_filesize`, `post_max_size`, `max_file_uploads` and the proxy body limit together |
| Production change without rollback | Unverified edit on a live host | Use an atomic release, keep the previous artifact, verify health, and reload rather than restarting blindly |

When the required PHP branch, extension or environment is unavailable, stop and report the blocker with the exact command attempted. Never claim a lint, test, request or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
php -v
php --ini
php -m
php -r 'echo PHP_VERSION, " ", PHP_SAPI, PHP_EOL;'
composer --version
composer validate --strict
composer check-platform-reqs
php -l path/to/changed.php
# project checks, for example:
# composer exec phpunit
# vendor/bin/phpstan analyse
# vendor/bin/psalm
```

Complete when:

- the PHP branch, SAPI, loaded extensions and Composer state are recorded for every environment that matters;
- the failure class is named and the selected child (or documented fallback) is justified;
- lint, static analysis and the relevant tests pass with the recorded interpreter, or failures are reported;
- the original symptom is reproduced and re-checked under the SAPI that showed it;
- dependency changes are reflected in the lock file and reviewed;
- version-gated advice cites the branch that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are ready and independently selectable; never require all of them.

- `php-language` — type system, enums, readonly, closures, generators, attributes, match, null handling and version-gated syntax.
- `php-composer` — `composer.json`/lock, PSR-4 autoloading, platform requirements, scripts, constraints, patches and reproducible installs.
- `php-runtime` — PHP-FPM pools and processes, opcache/JIT, memory, sessions, uploads, error logging and graceful reload.
- `laravel*`, `symfony*` — framework ownership of architecture, data access, security and operations; this family keeps only the PHP seam.
- `wordpress`, `wordpress-plugins` — WordPress is a major PHP runtime consumer; load them for WordPress hooks, plugin architecture, capabilities and operations, and keep language, Composer and runtime diagnosis here.
- `reverse-proxy*`, `devops*` — the server and delivery layer around PHP, not PHP itself.
- `database*`, `security*`, `testing*`, `software-engineering*` — the cross-domain owners for data, security, tests and general change discipline.

## External recommendations

None. `catalog/external-skills.yaml` has no verified PHP-family recommendation, so no external skill is required, bundled or silently applied. Official PHP and Composer documentation are the authorities.

## Sources

- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php
- PHP 8.6 Release Announcement (released 2026-11-19). Accessed 2026-12-08. https://www.php.net/releases/8.6/en.php
- PHP 8.5 Release Announcement (released 2025-11-20). Accessed 2026-12-08. https://www.php.net/releases/8.5/en.php
- PHP Manual: OPcache runtime configuration. Accessed 2026-12-08. https://www.php.net/manual/en/opcache.configuration.php
- PHP Manual: FPM configuration. Accessed 2026-12-08. https://www.php.net/manual/en/install.fpm.configuration.php
- Composer documentation and download metadata, Composer 2.11.3 (released 2026-11-24). Accessed 2026-12-08. https://getcomposer.org/

## Reference map

| File | Load when |
|---|---|
| [Selection and boundaries](references/selection.md) | Routing a mixed task, choosing between the three children, or deciding whether a framework or cross-domain skill owns the work |
| [Discovery and environment](references/discovery.md) | Establishing the branch, SAPI, extensions and Composer state across CLI, FPM and CI |
| [Failure modes](references/failure-modes.md) | Diagnosing a symptom that could belong to the language, dependency or runtime layer |
| [Sources](references/sources.md) | Checking which official page or release supports a claim, or recording version evidence |
