# Failure modes

Load this when a Go HTTP handler misbehaves under real traffic.

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Handler works after client disconnect | Context dropped or non-context call | Cancelled-context test | Pass `r.Context()`; check `ctx.Err()` |
| "superfluous WriteHeader" log | Two writes or a write after an error | Response status/body mismatch | Return after writing; centralise the response helper |
| 200 with an error body | Status written before validation | `httptest` assertion | Validate first, then write once |
| 500 for client aborts | `context.Canceled` classified as internal | Logs during aborts | Handle cancellation separately |
| Memory grows on upload | No body limit | Large-body test; heap profile | `MaxBytesReader`; 413 |
| Route never matches | Go version or `GODEBUG` mismatch | `go version`, `go` directive, env | Compatible pattern or router |
| Startup panic on routes | Ambiguous overlapping patterns | Panic names both patterns | Make one more specific |
| Auth bypassed | Middleware registered after the route or on the wrong group | 401/403 tests per route | Reorder; assert in tests |
| Spoofed client IP | `X-Forwarded-For` trusted from any peer | Logs show arbitrary IPs | Trusted-proxy configuration |
| Panic returns an empty 200 | Recovery missing or outside the writer | Panic test | Recovery middleware before the handler; 500 plus request ID |
| Requests hang during deploy | No shutdown or no deadline | Deploy repro; goroutine dump | `Shutdown(ctx)`; readiness drain |
| Goroutine growth | Background work outlives the request | Goroutine profile | Context-derived lifetime; bounded concurrency |
| Duplicate JSON silently accepted | No trailing-data check | Two-object body test | Decode again and require `io.EOF` |
| Error leaks SQL or paths | Raw error returned | Response review | Typed mapping; log only the cause |

## Reporting

Say what was observed, what was inferred and what was not checked. If the race detector, database or server could not run, report the exact command and blocker instead of claiming success.
