# PHP runtime configuration

## When to load this reference

Load this when you need effective ini values, are reconciling CLI and web behaviour, or are reviewing memory, sessions, uploads or error logging.

## Reading effective configuration

```bash
php --ini
php -i
php -r 'foreach (["memory_limit","max_execution_time","post_max_size","upload_max_filesize","max_file_uploads","session.save_handler","session.save_path","session.use_strict_mode","session.cookie_httponly","session.cookie_samesite","display_errors","log_errors","error_log","opcache.enable","opcache.enable_cli","opcache.jit"] as $k) printf("%s=%s\n", $k, var_export(ini_get($k), true));'
```

`php -i` shows the SAPI that produced it. For FPM, the pool's `php_admin_value` entries win over `ini_set()` and cannot be changed at runtime; read the pool file, not only `php.ini`.

## CLI versus web

| Setting | CLI | Web (FPM/Apache) |
|---|---|---|
| `max_execution_time` | 0 (unlimited) by default | 30 seconds by default |
| `opcache.enable_cli` | 0 by default | `opcache.enable` applies (default 1) |
| `display_errors` | Often on in development ini | Must be off in production |
| Loaded ini | `php --ini` for CLI | FPM's own ini and pool overrides |
| Working directory and `$_SERVER` | Shell context | Request context |

A bug that only exists on one side usually comes from one of these differences, or from file permissions under the worker user.

## Memory

- `memory_limit` caps a single request (default 128M in the standard ini files). It is not a per-process total when opcache shared memory is involved.
- Measure the real peak with `memory_get_peak_usage(true)` or the FPM access log `%M` placeholder, not a guess.
- Common causes of growth: loading whole files into memory, unbounded arrays, ORM identity maps, leaking static caches, long-running workers.
- `pm.max_children × per-worker RSS` plus opcache shared memory must fit the host or container budget.

## Sessions

- Default handler is files under `session.save_path`; ensure a dedicated directory with correct permissions and garbage collection.
- Multiple workers need a shared path or a session service; otherwise a user hits a different worker and appears logged out.
- `session.use_strict_mode=1` rejects uninitialised IDs; PHP 8.6 enables it by default.
- Cookie flags: `cookie_httponly`, `cookie_samesite` (`Lax` by default in 8.6), `cookie_secure` for HTTPS.
- Regenerate the ID on privilege change (`session_regenerate_id(true)`).
- Do not store large objects or secrets in the session; store an identifier and look up server-side state.

## Uploads and POST

The effective limit is the smallest of:

1. `upload_max_filesize` (default 2M);
2. `post_max_size` (default 8M);
3. `max_input_time`;
4. the web server or proxy body limit;
5. the application's own validation.

`max_file_uploads` (default 20) caps the number of files. When a POST exceeds `post_max_size`, `$_POST` and `$_FILES` may be empty; check `$_SERVER['CONTENT_LENGTH']` and `$_FILES['field']['error']` rather than assuming a form bug.

## Error logging

- Production: `display_errors=Off`, `log_errors=On`, `error_reporting` set to a deliberate level, `error_log` to a writable path.
- FPM workers' stdout/stderr is discarded unless `catch_workers_output=yes`.
- Rotate logs; an unrotated log can fill the disk and take the site down.
- Never log passwords, tokens, full card numbers or session IDs.

## Execution time

- `max_execution_time` counts CPU time on some platforms, not wall clock, and does not include time in system calls on all systems.
- `request_terminate_timeout` in FPM kills the worker regardless of what PHP is doing.
- Proxy read timeouts may be shorter than both.
- Long workers (queues, cron) belong in CLI with their own limits and graceful shutdown.
