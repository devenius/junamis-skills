---
name: php-runtime
description: "Use for the PHP execution environment rather than the language or dependencies: PHP-FPM master/worker process model and pools, opcache and JIT, memory limits and worker sizing, sessions, upload and POST limits, error logging, graceful reload, and differences between CLI and web configuration. Also use for 502/504 symptoms, memory-growth investigations, and production-readiness reviews of php.ini and pool settings."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: php
  category: languages
  kind: capability
---

# PHP runtime

## Purpose and activation

Use this skill when the question is how PHP is configured and executed, not what the code means. PHP-FPM is a process manager: a master process owns listeners and pools, and worker processes handle one request at a time each. Opcache shares compiled bytecode between those workers, and every limit (`memory_limit`, `max_execution_time`, upload sizes, sessions) is enforced per request in that model.

The outcome is an evidence-based configuration decision: the SAPI and pool identified, effective values read rather than assumed, worker capacity tied to a memory budget, opcache and JIT chosen deliberately, and a reload/verification path that does not drop requests. Verify with `php-fpm -t`, `php -i` in the right SAPI, the FPM status page and load tests; never claim a configuration is live when it has not been reloaded and checked.

Activate when:

- PHP-FPM pools, `pm.*`, `request_terminate_timeout` or worker recycling are discussed;
- 502 Bad Gateway, 504 timeouts, "pool exhausted" or worker crashes appear;
- opcache settings, JIT, preloading or "old code after deploy" is the issue;
- memory limits, memory growth or worker sizing must be decided;
- session storage, cookie flags, upload/POST limits or file uploads fail;
- production error logging, `display_errors` or log rotation must be configured;
- CLI behaviour differs from web behaviour.

## When not to use

- **Language semantics, types or syntax:** use `php-language`.
- **Composer, autoloading or dependency versions:** use `php-composer`.
- **A broad, mixed PHP task:** start at `php`.
- **Web server, FastCGI transport, TLS or upstream timeouts:** use `reverse-proxy*`; this skill owns the PHP side of the socket.
- **Container orchestration, pipelines or release mechanics:** use `devops*`.
- **Framework cache/queue/container configuration:** use `laravel*` or `symfony*`.
- **Session or data storage schema:** use `database*`.
- **A live incident:** stabilise and roll back first with `reliability-*`, then tune.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Interpreter | `php -v`, `php -r 'echo PHP_SAPI;'`, `php-fpm -v`; branch and build |
| Ini files | `php --ini` for CLI; the FPM pool's `php_admin_value`/`php_value`; web-server injected values |
| Effective values | `php -i` in the relevant SAPI; `php -r 'echo ini_get("memory_limit"), " ", ini_get("max_execution_time"), PHP_EOL;'` |
| Pool | `listen`, `user`/`group`, `pm`, `pm.max_children`, spare servers, `pm.max_requests`, `request_terminate_timeout`, `clear_env`, `security.limit_extensions` |
| Processes | `ps -o pid,rss,cmd -C php-fpm`; FPM status page if `pm.status_path` is set |
| Opcache | `opcache.enable`, `enable_cli`, `memory_consumption`, `max_accelerated_files`, `validate_timestamps`, `revalidate_freq`, `jit`, `jit_buffer_size`, `preload` |
| Memory | Worker RSS under realistic load; `memory_limit`; host/container limit |
| Sessions | `session.save_handler`, `save_path`, `use_strict_mode`, `cookie_httponly`, `cookie_samesite`, `cookie_secure`, garbage collection |
| Uploads | `upload_max_filesize`, `post_max_size`, `max_file_uploads`, `max_input_time`, proxy body limit |
| Errors | `display_errors`, `log_errors`, `error_log`, `error_reporting`, FPM `catch_workers_output`, log rotation |
| Web server | nginx/Apache FastCGI config, `fastcgi_read_timeout`, socket path and permissions |
| Checks | `php-fpm -t`, config diff, status page, a load test, the application health check |

Record the real production values, not the defaults from a remembered `php.ini`.

## Workflow

1. **Identify the SAPI and pool.** CLI, FPM and the built-in server read different configuration. Work on the one that shows the problem.
2. **Read effective configuration.** `php -i` in that SAPI, plus pool overrides and web-server parameters. Note which values come from `php_admin_value` (not runtime-changeable).
3. **Measure before changing.** Worker count, RSS, queue depth, request duration, 5xx rate, opcache hit rate and memory peak. A change without a baseline cannot be verified.
4. **Size the process model.** Estimate peak RSS per worker, reserve memory for opcache shared memory and the OS/container, and set `pm.max_children` from the budget. `pm = dynamic` trades latency for memory; `ondemand` saves idle memory; `static` is predictable.
5. **Separate the timeouts.** `max_execution_time` (PHP), `request_terminate_timeout` (FPM kills the worker), FastCGI/proxy read timeout, and database/HTTP client timeouts. The shortest one wins; align them deliberately.
6. **Tune opcache and JIT deliberately.** Size `opcache.memory_consumption` and `max_accelerated_files` for the codebase; decide whether `validate_timestamps` is acceptable or whether the release must reset opcache; benchmark JIT before enabling it.
7. **Set resource and security limits.** Memory, uploads, sessions and error display. Match `post_max_size` to `upload_max_filesize` and the proxy limit.
8. **Change safely.** Edit a versioned config, run `php-fpm -t`, reload gracefully, watch the status page and error log, and roll back if needed.
9. **Report.** State old and new values, evidence before and after, the reload performed, and what was not measured.

## Correctness, security and operations

- **Pools are not a security boundary.** The PHP documentation notes that pools do not provide full separation and that all pools share one OPcache instance. Use OS users, containers or separate services for real isolation.
- **The FastCGI listener is powerful.** An exposed FPM endpoint can execute arbitrary PHP. Prefer a Unix socket with restrictive `listen.owner`/`listen.group`/`listen.mode`; if using TCP, set `listen.allowed_clients` (unset by default means any address is accepted) and never publish the port.
- **Restrict executable extensions.** `security.limit_extensions` defaults to `.php .phar`; do not broaden it.
- **Run workers as a dedicated unprivileged user.** The master may start as root, but workers should not be root. `clear_env` defaults to yes, so pass required environment variables explicitly.
- **`display_errors` is a production hazard.** Turn it off and log instead; a stack trace can leak paths, queries and secrets. Keep `log_errors=On` with a writable, rotated `error_log`.
- **Memory math must include everything.** `memory_limit` is per request; total usage is roughly `pm.max_children × peak RSS` plus opcache shared memory plus the OS. A container limit below that sum causes OOM kills that look like random 502s.
- **Opcache invalidation is part of deployment.** With `validate_timestamps=1` (default) and `revalidate_freq=2`, changes appear within seconds; with it disabled, you must reset opcache or restart. Atomic releases plus an explicit reset are more predictable than editing live files.
- **JIT is not automatically faster.** As of PHP 8.4 `opcache.jit` defaults to `disable` (it was `tracing` before) and `opcache.jit_buffer_size` defaults to 64M. Measure with a representative workload before enabling; JIT memory comes out of the opcache budget.
- **`pm.max_requests` recycles workers.** It mitigates leaks but hides them; use it as a guard, not a substitute for fixing unbounded growth.
- **Sessions are files or a service.** The default file handler stores in `session.save_path`; ensure permissions and garbage collection, and configure `cookie_secure`, `cookie_httponly` and `cookie_samesite` for the deployment. PHP 8.6 changed session defaults towards stricter values (`use_strict_mode` and `cookie_httponly` enabled, `cookie_samesite=Lax`); older branches need explicit configuration.
- **Upload limits form a chain.** The smallest of `upload_max_filesize`, `post_max_size`, `max_input_time`, the proxy body limit and the application limit wins. A POST over `post_max_size` loses `$_POST` and `$_FILES` silently.
- **Reload, do not restart, when you can.** `php-fpm` supports graceful reload; on typical distributions `systemctl reload phpX.Y-fpm` sends it. Confirm the unit's reload action and watch in-flight requests. A hard restart drops them.
- **Pin and patch the branch.** Unsupported branches receive no security fixes; track the supported-versions page and plan upgrades before end of life.

Version-dependent advice: opcache and JIT defaults changed in PHP 8.4, session defaults in 8.6, and FPM directives have been added across 8.x. Read the manual for the installed branch.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| 502 Bad Gateway | FPM down, socket missing or wrong permissions, pool exhausted | Check the FPM error log, socket, worker count and proxy upstream; restore service before tuning |
| 504 Gateway Timeout | Request exceeded a proxy or FPM timeout | Compare all timeouts; fix the slow dependency, then align limits |
| Workers maxed out | Status page shows busy = max_children; queue grows | Reduce per-request latency or memory, then raise `max_children` only within the memory budget |
| Worker OOM-killed | Kernel/container OOM, RSS spike | Find the unbounded allocation; lower `pm.max_children` or raise the limit with evidence |
| Memory exhaustion | PHP fatal error naming a size | Measure the peak, fix the leak or large buffer, then decide the limit |
| Stale code after deploy | Old behaviour despite new files | Reset opcache (or rely on `validate_timestamps`), rebuild the autoloader, check the release symlink |
| Upload fails silently | Empty `$_FILES`, no error | Check all size limits and the proxy; read `$_FILES['x']['error']` |
| Session loss | Users logged out across workers | Shared `save_path` or session service; check permissions and GC |
| Session fixation | Cookie accepted from an attacker-chosen id | `use_strict_mode=1`, regenerate id on login |
| Errors not logged | Empty log, white page | Check `log_errors`, `error_log`, pool `catch_workers_output`, permissions and disk |
| Config not applied | Change has no effect | `php-fpm -t`, confirm the file is included, reload, and check `php -i` in the pool |

When you cannot read the production configuration or reproduce under FPM, stop and report the blocker rather than guessing at defaults.

## Verification and completion criteria

```bash
php -v
php --ini
php -r 'echo ini_get("memory_limit"), " ", ini_get("max_execution_time"), PHP_EOL;'
php -i | grep -E 'opcache.enable|opcache.jit|memory_limit|upload_max_filesize|post_max_size'
php-fpm -t
# after reload, from the host or through the app:
# curl -sS -o /dev/null -w '%{http_code}\n' https://app.example/health
# ps -o pid,rss,cmd -C php-fpm
# opcache status via a protected script using opcache_get_status(false)
```

Complete when:

- the SAPI, pool and effective configuration are recorded;
- the problem is reproduced or the baseline is measured;
- every changed value has a rationale tied to a memory or latency budget;
- `php-fpm -t` passes and the service was reloaded (or the reload is reported as not run);
- the health check and the originally failing scenario are re-checked;
- opcache invalidation, upload chain and session settings are consistent;
- rollback is possible and the old values are recorded;
- remaining risk and the next check are listed, and no unrun check is claimed as passed.

## Related first-party skills

- `php` — family entry for a broad task.
- `php-language` — when the failure is a type or language error surfacing at runtime.
- `php-composer` — when the runtime is loading a different dependency tree than expected.
- `laravel*` / `symfony*` — framework cache, queue and container configuration around the runtime.
- `reverse-proxy*` — the FastCGI upstream, timeouts, body limits and TLS in front of FPM.
- `devops*` — image build, deployment, resource limits and rollback.
- `reliability-incident-response` / `reliability-rollback` — during an active incident.
- `security-web-security`, `security-secrets` — exposure, cookies and secret handling.
- `database*` / `observability-*` — persistent sessions and runtime metrics.

## External recommendations

None. No verified PHP-family entry exists in `catalog/external-skills.yaml`; the PHP manual and FPM documentation are the authorities.

## Sources

- PHP Manual: FPM configuration (global and pool directives, defaults, security notes). Accessed 2026-12-08. https://www.php.net/manual/en/install.fpm.configuration.php
- PHP Manual: OPcache runtime configuration (defaults and version changes). Accessed 2026-12-08. https://www.php.net/manual/en/opcache.configuration.php
- PHP 8.6 Release Announcement (session defaults and new APIs, released 2026-11-19). Accessed 2026-12-08. https://www.php.net/releases/8.6/en.php
- PHP 8.5 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.5/en.php
- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php

## Reference map

| File | Load when |
|---|---|
| [Runtime configuration](references/runtime.md) | Reading effective ini values, memory limits, sessions, uploads, error logging, or CLI vs web differences |
| [PHP-FPM](references/fpm.md) | Designing pools, sizing workers, handling 502/504, or reloading safely |
| [Opcache and JIT](references/opcache.md) | Choosing opcache sizes, invalidation strategy, preloading or JIT settings |
| [Failure modes](references/failure-modes.md) | Diagnosing worker, memory, session or upload incidents |
| [Sources](references/sources.md) | Checking which manual page or release note supports a claim |
