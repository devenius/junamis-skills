# PHP failure modes

## When to load this reference

Load this when a PHP symptom could have several causes, or when a change might affect a shared or production environment.

## Symptom triage

| Symptom | First check | Likely owner |
|---|---|---|
| `Fatal error: Uncaught Error: Class "X" not found` | PSR-4 path and filename case; `composer dump-autoload`; cached config | `php-composer` or framework |
| `Allowed memory size ... exhausted` | Real peak usage, unbounded buffers, leaking workers | `php-runtime` plus application code |
| 502 Bad Gateway | FPM down, wrong socket, permission, pool exhausted | `php-runtime` plus `reverse-proxy*` |
| 504 Gateway Timeout | Upstream timeout vs `request_terminate_timeout` vs slow dependency | `php-runtime` plus `reverse-proxy*` |
| White page or 500 with no detail | `display_errors`, `log_errors`, `error_log`, framework log | `php-runtime` |
| Works in CLI, fails in browser | Different `php.ini`, SAPI, user, permissions, `$_SERVER` | `php-runtime` |
| `TypeError` on a coercion that used to work | `strict_types` in the calling file, changed signature, nullable deprecation | `php-language` |
| `Composer\...` platform error | `config.platform.php`, missing `ext-*`, CI vs local PHP | `php-composer` |
| Upload missing or empty | `upload_max_filesize`, `post_max_size`, `max_file_uploads`, proxy body limit | `php-runtime` plus proxy |
| Old code still running after deploy | Opcache not invalidated; non-atomic release | `php-runtime` plus `devops*` |

## Safety rules

- Reproduce on a copy or a staging environment; do not experiment on production traffic.
- Do not use production credentials, databases or customer data in tests.
- Read the effective configuration in the failing SAPI before changing it.
- Change one layer at a time so the result can be attributed.
- Keep the previous release artifact and a tested rollback.
- Confirm before destructive actions: dropping caches globally, restarting workers under load, running `composer update` in production, or deleting sessions/uploads.

## Recovery sequence

1. Capture the exact error, timestamp, SAPI, pool and release.
2. Compare configuration between a working and failing environment.
3. Check the simplest external causes first (disk full, socket permissions, proxy, database).
4. Reproduce with the real interpreter and SAPI.
5. Apply the smallest reversible change.
6. Verify the original symptom and a health check.
7. Record what was not verified.

## Escalation

Stop and report a blocker when:

- the required PHP branch or extension is unavailable and cannot be installed;
- the failure only reproduces in production and no safe reproduction exists;
- a change requires restarting a shared service under load without an approved window;
- evidence contradicts the assumed architecture.

State the command attempted, the output, and what decision is needed.
