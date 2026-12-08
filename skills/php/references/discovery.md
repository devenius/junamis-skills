# PHP discovery and environment

## When to load this reference

Load this before advising on any PHP change whose branch, SAPI, extensions or Composer state are not already established.

## Interpreter and branch

```bash
php -v
php -r 'echo PHP_VERSION, " (", PHP_VERSION_ID, ") ", PHP_SAPI, PHP_EOL;'
which -a php
php-fpm -v        # when FPM is installed
```

Record every interpreter that can run the code: the shell, the CI image, the FPM pool, the queue worker and any container. They can differ in branch and extensions.

## Configuration sources

```bash
php --ini                    # loaded php.ini and scan directory
php -i                       # effective values
php -r 'echo ini_get("memory_limit"), PHP_EOL;'
```

- CLI and FPM may load different `php.ini` files.
- FPM pool files can override values with `php_value`, `php_flag`, `php_admin_value` and `php_admin_flag`; `php_admin_*` cannot be changed at runtime with `ini_set()`.
- The web server can also inject values through FastCGI parameters, so read the server configuration when a value is surprising.

## Extensions

```bash
php -m
php --ri opcache
php -r 'var_dump(extension_loaded("pdo_mysql"), extension_loaded("mbstring"));'
```

Shared extensions are built for a specific PHP ABI and branch. An extension from another branch may load with a warning or fail completely. Confirm the package version matches the interpreter.

## Composer state

```bash
composer --version
composer show --platform
composer config platform.php
composer check-platform-reqs
```

Also read:

- `composer.json`: `require`, `require-dev`, `config.platform`, `autoload`, `autoload-dev`, `scripts`, `extra`.
- `composer.lock`: whether it exists, whether it is in sync with the manifest, and which packages are pinned.
- `vendor/composer/installed.php` or `composer show` for what is actually installed.
- CI and deployment: whether they run `composer install` (lock) or `composer update` (resolve).

## SAPI differences

| SAPI (`PHP_SAPI`) | Typical use | What differs |
|---|---|---|
| `cli` | Scripts, queue workers, cron | `opcache.enable_cli` defaults to 0; no web request timeout; `max_execution_time` is effectively unlimited by default |
| `fpm-fcgi` | Web requests through PHP-FPM | Pool `pm.*`, `request_terminate_timeout`, per-pool ini overrides, worker recycling |
| `cli-server` | `php -S` local server | Development only; not a production server |
| `apache2handler` | mod_php | Apache module configuration applies |
| `cgi-fcgi` | CGI/FastCGI | Environment and headers come from the server |

Always reproduce a web bug under the real SAPI when possible; the CLI is a different runtime.

## Deployment and acceptance

- Which branch is pinned in the image or platform config?
- Is the deployment atomic (release directory plus symlink) or in place?
- Is opcache invalidated on release, or does `validate_timestamps` cover it?
- What is the health check, and what is the rollback?
- What is the measurable acceptance criterion (status code, latency, memory ceiling, test)?

## Record

Write down the branch, SAPI, extensions, Composer state, deployment model and acceptance check. Unknown values stay marked unknown; do not fill them with a remembered default.
