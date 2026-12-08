# Opcache and JIT

## When to load this reference

Load this when choosing opcache settings, investigating stale code after a deploy, sizing shared memory, or deciding whether to enable JIT or preloading.

## What opcache does

Opcache stores compiled bytecode in shared memory so that workers do not re-parse the same files on every request. It is enabled by default in the web SAPI (`opcache.enable=1`) and disabled by default for CLI (`opcache.enable_cli=0`).

## Defaults that matter

From the PHP manual (checked 2026-12-08):

| Directive | Default | Note |
|---|---|---|
| `opcache.enable` | 1 | Can be disabled at runtime, not enabled |
| `opcache.enable_cli` | 0 | Enable only when CLI performance matters |
| `opcache.memory_consumption` | 128 | Megabytes; minimum 8 |
| `opcache.interned_strings_buffer` | 8 | Megabytes; comes out of the same total |
| `opcache.max_accelerated_files` | 10000 | Rounded up to a prime; max 1,000,000 |
| `opcache.max_wasted_percentage` | 5 | Schedules a restart when wasted memory is exceeded |
| `opcache.validate_timestamps` | 1 | Checks files every `revalidate_freq` |
| `opcache.revalidate_freq` | 2 | Seconds; 0 checks every request |
| `opcache.save_comments` | 1 | Disabling can break annotation-based frameworks |
| `opcache.jit` | `disable` | Was `tracing` before PHP 8.4 |
| `opcache.jit_buffer_size` | 64M | Was 0 before PHP 8.4; 0 disables JIT |
| `opcache.preload` | "" | Preload script; requires `preload_user` when starting as root |

Always confirm the value for the installed branch rather than assuming these.

## Sizing

- `max_accelerated_files` should exceed the number of PHP files in the project plus dependencies. Too small causes cache thrashing and restarts.
- `memory_consumption` must hold bytecode plus interned strings. The interned-strings buffer is part of the total, so a large buffer leaves less for bytecode.
- Watch `opcache_get_status()['memory_usage']`, `opcache_statistics.num_cached_scripts` and `oom_restarts`/`hash_restarts`.

## Invalidation and deployment

Two strategies:

1. **Timestamps on** (`validate_timestamps=1`): changed files are picked up within `revalidate_freq` seconds. Convenient, with a stat cost and a window of mixed old/new code.
2. **Timestamps off** (`validate_timestamps=0`): maximum performance; the deploy must call `opcache_reset()` (for example through FPM reload or a protected script) or restart workers.

For atomic releases, reset opcache as part of the release, not by editing files in place. Mixed code from two releases is a real failure mode when several files change together.

## JIT

- JIT compiles hot code to machine code, using memory from `opcache.jit_buffer_size` inside the opcache budget.
- As of PHP 8.4 it is disabled by default; measured benefit varies by workload. I/O-bound applications often gain little; CPU-bound numeric code can gain more.
- Benchmark with a representative workload and compare p50/p99 latency and CPU, not a micro-benchmark.
- Some extensions or debug builds may limit JIT; check `opcache_get_status()['jit']`.

## Preloading

- `opcache.preload` compiles and executes a script at master start; its classes and functions become available to every request.
- Preloading runs as the configured user; preloading as root requires an explicit `preload_user` for security reasons.
- Paths must be absolute and updated on every release, which usually means an FPM reload.
- Preloaded classes are pinned; changing them requires a restart. Keep the preload list small and stable.

## File cache

`opcache.file_cache` adds a second-level cache on disk, useful when shared memory is full or across restarts. It is not a substitute for correct invalidation.

## Verification

```bash
php -r 'var_dump(function_exists("opcache_get_status"));'
# from a protected endpoint or CLI with enable_cli:
php -r 'print_r(opcache_get_status(false)["memory_usage"]);'
php -i | grep -E 'opcache\.(enable|memory_consumption|max_accelerated_files|validate_timestamps|jit)'
```

Do not leave a publicly reachable status script; it exposes paths and configuration.
