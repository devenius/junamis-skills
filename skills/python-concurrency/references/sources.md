# Sources

All pages were opened on **2026-12-08**. Versions move; re-check before quoting them.

| Source | URL | Version / note |
|---|---|---|
| `asyncio` | https://docs.python.org/3/library/asyncio.html | 3.15.2; `TaskGroup`/`timeout` from 3.11 |
| asyncio tasks | https://docs.python.org/3/library/asyncio-task.html | `TaskGroup`, `timeout`, cancellation |
| `threading` | https://docs.python.org/3/library/threading.html | 3.15.2 |
| `multiprocessing` | https://docs.python.org/3/library/multiprocessing.html | 3.15.2 |
| `concurrent.futures` | https://docs.python.org/3/library/concurrent.futures.html | 3.15.2 |
| Free-threading HOWTO | https://docs.python.org/3/howto/free-threading-python.html | 3.15.2 |
| PEP 703 | https://peps.python.org/pep-0703/ | Accepted |
| PEP 779 | https://peps.python.org/pep-0779/ | Final; supported from 3.14 |
| What's new in 3.14 (free-threading) | https://docs.python.org/3/whatsnew/3.14.html | 3.14.0 |
| Status of Python versions | https://devguide.python.org/versions/ | support branches at the check date |

## Caveats

- `asyncio.TaskGroup` and `asyncio.timeout` require Python 3.11+. On older versions use `gather`/`wait_for` with explicit cancellation handling.
- Free-threaded builds are supported but optional; most deployments still use the GIL build. Do not claim parallel speedup without measuring on the actual build.
- Third-party async frameworks (anyio, trio) have their own APIs; this skill describes the standard library.
- The default thread-pool size is an implementation detail and may change; set `max_workers` explicitly.
