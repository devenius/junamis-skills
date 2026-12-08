# Failure modes

Load this when a Go HTTP service behaves differently from its source or its tests.

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Route never matches | Pattern requires Go 1.22+ but the project builds with an older version; braces treated literally | `go version`, `go` directive, `GODEBUG` | Use a compatible pattern or router; do not silently lower the directive |
| Two routes panic at startup | Overlapping patterns with no specificity winner | Startup stack trace naming the patterns | Make one pattern more specific or restructure the paths |
| `405` without `Allow` | Custom not-found handler swallowed the mux response | Request test for an unsupported method | Let `ServeMux` handle it or set the header explicitly |
| Handler keeps running after disconnect | Context dropped in a layer or a non-context query used | Cancelled-context test; upstream spans | Thread `r.Context()` through every call; check `ctx.Err()` |
| Cancellation logged as 500 | Error classifier treats `context.Canceled` as internal | Logs during client aborts | Map cancellation to a client-closed outcome and do not log it as a server fault |
| Memory grows with uploads | No body limit | Large-body test; heap profile | `MaxBytesReader`/`MaxBytesHandler`; return 413 |
| Slow clients exhaust connections | Zero timeouts | Connection counts, slowloris test | Set read-header, read, write and idle timeouts |
| Deploy returns 502s | Process exits before in-flight requests finish | Deploy timing and request logs | `Shutdown(ctx)` with a deadline, then close the pool |
| Requests wait on the database | Pool too small or rows not closed | `DBStats.WaitCount`, `InUse`, `Idle` | Bound the pool, close rows, shorten transactions |
| Goroutines grow per request | Background goroutine has no exit | Goroutine profile before/after load | Derive lifetime from the request context; bound concurrency |
| Duplicate logs or missing request ID | Middleware order | Panic and 401 tests | Reorder; keep the ID in the context and on the response |
| Unverified version claim | No command output recorded | Review the report | State `unverified` and the exact next command |

## Reporting blocked work

State:

- the command attempted and its output;
- the missing toolchain, dependency, credential or environment;
- what was still proven, and what was not;
- the next safe check.

Never claim a build, test, race run, profile, deploy or rollback succeeded when it was not executed.
