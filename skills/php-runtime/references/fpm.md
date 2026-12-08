# PHP-FPM process model

## When to load this reference

Load this when designing or reviewing FPM pools, sizing workers, diagnosing 502/504 responses, or planning a reload.

## Model

- The **master** process reads configuration, binds listeners and manages workers.
- Each **pool** has its own listener, user/group and process manager settings.
- Each **worker** handles one request at a time. Concurrency is therefore bounded by the number of workers.
- Shared **opcache** memory is used by all workers and all pools in the same FPM instance.

## Required pool directives

| Directive | Meaning |
|---|---|
| `listen` | Unix socket path or `ip:port` |
| `user` / `group` | Worker identity |
| `pm` | `static`, `dynamic` or `ondemand` |
| `pm.max_children` | Hard cap on simultaneous workers |

With `pm=dynamic`, `pm.min_spare_servers` and `pm.max_spare_servers` are also required; `pm.start_servers` defaults to `(min + max) / 2`. `pm.process_idle_timeout` defaults to 10s for `ondemand`. `pm.max_requests` defaults to 0 (never recycle).

## Sizing

```
budget_for_workers = container_or_host_limit
                   - opcache_shared_memory
                   - database/other reserved memory
                   - OS overhead
max_children ≈ budget_for_workers / peak_RSS_per_worker
```

Measure `peak_RSS_per_worker` under realistic load (`ps -o rss`). Do not set `max_children` from CPU count alone: PHP workers are often I/O-bound, and the memory ceiling is the real constraint.

Guidance:

- `static` gives predictable latency at fixed memory cost.
- `dynamic` starts a pool and grows within spare-server bounds; good for steady traffic.
- `ondemand` spawns on demand and kills idle workers; good for low or bursty traffic at the cost of latency on the first request.
- `pm.max_requests` recycles workers to bound leaks; investigate the leak anyway.

## Timeouts

| Layer | Setting |
|---|---|
| PHP script | `max_execution_time` |
| FPM worker kill | `request_terminate_timeout` (default 0, off) |
| Proxy/FastCGI read | nginx `fastcgi_read_timeout`, Apache `ProxyTimeout`, etc. |
| Upstream client | Database or HTTP client timeouts |

Set them in a deliberate order (client < proxy < FPM < PHP is a common shape, or the reverse depending on who should report the error). A 504 with a healthy FPM log is usually the proxy; a 502 is usually FPM or the socket.

## Listener security

- Unix socket on the same host, with `listen.owner`, `listen.group` and `listen.mode` (default 0660) matching the web server user.
- If TCP is unavoidable, set `listen.allowed_clients` explicitly; unset means any address is accepted.
- Never expose FPM to the internet. FastCGI parameters can alter PHP settings.
- `security.limit_extensions` defaults to `.php .phar`; keep it narrow.

## Environment

`clear_env` defaults to yes, so workers get a clean environment. Pass only the variables the application needs via `env[...]` in the pool or the service manager.

## Pools and isolation

Pools separate users and php settings, but the documentation warns they are not a full security mechanism and share a single OPcache instance. For real isolation use separate containers or services.

## Status page

Set `pm.status_path = /status` (protected in the web server) to see:

- `pool`, `process manager`, `start time`
- `accepted conn`, `listen queue`, `listen queue len`
- `max children reached` (a useful saturation signal)
- `active processes`, `idle processes`, `total processes`
- per-process state and last request

Protect it: it can reveal paths and request data.

## Reload and shutdown

- Test configuration first: `php-fpm -t`.
- Reload gracefully so workers finish in-flight requests: on typical systemd distributions `systemctl reload phpX.Y-fpm`. Confirm the unit's reload action rather than assuming a signal.
- Watch the status page and error log during the reload.
- A hard `restart` drops in-flight requests; use it only when a reload cannot apply the change (for example some ini changes) and you accept the disruption.
- Emergency settings `emergency_restart_threshold` and `emergency_restart_interval` default to 0 (off) and can restart FPM after repeated crashes.

## Minimal pool example

```ini
[app]
user = app
group = app
listen = /run/php/app.sock
listen.owner = www-data
listen.group = www-data
listen.mode = 0660
pm = dynamic
pm.max_children = 20
pm.start_servers = 4
pm.min_spare_servers = 2
pm.max_spare_servers = 6
pm.max_requests = 500
request_terminate_timeout = 60s
clear_env = yes
catch_workers_output = yes
php_admin_value[memory_limit] = 256M
php_admin_flag[display_errors] = off
php_admin_flag[log_errors] = on
```

The numbers are an illustration to be replaced by measurements, not defaults.
