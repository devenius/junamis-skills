# Profiling and observability

## When to load this reference

Load this when choosing a Go profile type, capturing or reading a profile, designing logs/metrics/traces, or securing a profiling endpoint.

## 1. Choose the profile by question

| Question | Profile | How to capture |
|---|---|---|
| Where is CPU time spent? | CPU | `go test -cpuprofile`, `pprof.StartCPUProfile`, `/debug/pprof/profile` |
| What allocates and retains memory? | Heap (allocation and in-use) | `go test -memprofile`, `pprof.WriteHeapProfile`, `/debug/pprof/heap` |
| Which goroutines exist and where are they blocked? | Goroutine | `pprof.Lookup("goroutine")`, `/debug/pprof/goroutine?debug=2` |
| Where do goroutines block? | Block | `go test -blockprofile`, `/debug/pprof/block` |
| Which locks are contended? | Mutex | `go test -mutexprofile`, `/debug/pprof/mutex` |
| Which goroutines are permanently leaked? | `goroutineleak` (Go 1.27+) | `runtime/pprof`, `/debug/pprof/goroutineleak` |
| How does execution interleave over time? | Execution trace | `runtime/trace`, `go tool trace` |

The CPU profiler samples running stacks; the official pprof article describes a sampling rate around 100 times per second in its example and explains flat versus cumulative columns. Heap profiles sample allocations; block and mutex profiles record waiting and contention. A profile over too short a window or an unrepresentative workload is not evidence.

## 2. Capture commands

```bash
# Benchmark or test
go test ./pkg -run '^$' -bench . -benchmem \
  -cpuprofile /tmp/cpu.out -memprofile /tmp/mem.out \
  -blockprofile /tmp/block.out -mutexprofile /tmp/mutex.out

# Inspect locally (use the binary that produced the profile)
go tool pprof -http=:0 /tmp/app /tmp/cpu.out
go tool pprof -top /tmp/app /tmp/mem.out

# Running process, local only
go tool pprof http://127.0.0.1:6060/debug/pprof/profile   # 30-second CPU profile
go tool pprof http://127.0.0.1:6060/debug/pprof/heap
```

- Keep the binary and the profile from the same build; symbols from another build mislead.
- Use `-benchmem` for allocation counts, and `B.Loop` on Go 1.24+ or a valid `b.N` loop.
- Compare like with like: same workload, data volume, concurrency and environment. Report the method, not only a number.
- A profile can change behaviour through sampling overhead; do not present it as a production latency measurement.

## 3. Read a profile

- **Flat** time is spent in the function itself; **cumulative** includes callees. A high cumulative parent with low flat time is a coordinator, not necessarily the hotspot.
- Look for the allocation site, not only the allocating function; inlining can move attribution.
- For heap, distinguish `alloc_space` (total allocated) from `inuse_space` (retained at sample time).
- For block and mutex, the profile shows delay and contention; a large value may be a symptom of a downstream stall.
- For goroutines, group by stack; a growing count of one stack is the leak signature.
- Use `-diff_base` to compare two profiles from the same binary when measuring a change.

## 4. Observability design

**Logs**

- Use `log/slog` (Go 1.21+) or the project's structured logger. Emit key-value fields, not interpolated prose.
- Include request/trace ID, route, status, duration and a stable error code. Do not log tokens, passwords, full request bodies or personal data.
- Log once at the boundary that decides the response. Do not log and return the same error at every layer.
- Log startup with the version, build settings, config source and listening address; log shutdown start, in-flight count and exit code.

**Metrics**

- RED for request paths: rate, errors, duration (histogram with explicit buckets).
- USE for resources: utilisation, saturation, errors. Go runtime metrics are available through `runtime/metrics`.
- Use bounded label sets. Do not put user IDs, raw URLs or error strings in labels.
- Alert on symptoms users feel and on saturation trends agreed with the owner; do not invent a threshold.

**Traces**

- Propagate the trace context through HTTP, RPC, database and queue calls. Use the organisation's OpenTelemetry or vendor SDK; it is a dependency, not a standard-library feature.
- Span names should be stable and low-cardinality. Record errors with status and a safe message.
- Sample deliberately; 100% tracing in production is a cost and privacy decision, not a default.

**Health and readiness**

- Liveness answers "should this process be restarted"; readiness answers "should it receive traffic".
- Do not include optional dependencies in liveness; a cache outage should not restart every instance.
- Make readiness fail before shutdown begins so the platform stops routing, then drain.

## 5. Security

- Never expose `/debug/pprof` on a public interface. Bind it to localhost, a Unix socket or an authenticated internal listener.
- Profiles, traces and heap dumps can contain request data, secrets and personal information. Restrict access, collect the minimum and delete artifacts on a schedule.
- Do not ship a profile endpoint enabled by default in production; gate it behind an explicit flag and access control.
- Redact logs and metric labels. A debug log that prints headers can leak authorization tokens.

## 6. Reporting

State the question, the profile type, the command, the binary version, the workload and the window. Distinguish a measured result from a documented general behaviour. If no profile was captured, say `unmeasured` and name the next step.

## Sources

- Profiling Go Programs: CPU and heap profiling, `go tool pprof`, `net/http/pprof` endpoints. Accessed 2026-12-08. https://go.dev/blog/pprof
- `runtime/pprof` package documentation: profile types and `Lookup`. Accessed 2026-12-08. https://pkg.go.dev/runtime/pprof
- `net/http/pprof` package documentation. Accessed 2026-12-08. https://pkg.go.dev/net/http/pprof
- `log/slog` package documentation. Accessed 2026-12-08. https://pkg.go.dev/log/slog
- `runtime/metrics` package documentation. Accessed 2026-12-08. https://pkg.go.dev/runtime/metrics
- Go 1.21 Release Notes: `log/slog`. Accessed 2026-12-08. https://go.dev/doc/go1.21
- Go 1.27 Release Notes: `goroutineleak` profile. Accessed 2026-12-08. https://go.dev/doc/go1.27
