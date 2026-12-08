# Debugging tools and techniques

Use this reference when the method is clear and you need the right instrument. Confirm every flag against the installed version; examples below use only documented behavior.

## History: `git bisect`

Use when a known-good and a known-bad revision exist and the failure is checkable automatically.

```bash
git bisect start
git bisect bad                 # current revision fails
git bisect good v2.6.13-rc2     # known good
# test the checked-out revision, then:
git bisect good | git bisect bad
git bisect reset               # return to the original HEAD
```

Automate it with a script that exits `0` for good, `1`–`127` (except `125`) for bad, and `125` when the revision cannot be tested:

```bash
git bisect start HEAD v1.2 --
git bisect run ./check-regression.sh
git bisect reset
```

Keep the script outside the repository when it can interact with the build. If a commit is untestable, `git bisect skip` is preferable to guessing. Record the first bad commit and the test used.

## Logs, traces and metrics

- Use a correlation ID across the request path; without it you are matching timestamps by eye.
- Prefer structured logs (key/value) over free text, and include version, tenant, request ID and outcome.
- Compare the same metric across time, instances and versions; annotate deployments on the graph.
- A log line is evidence only if it was emitted by the failing path. Raise verbosity deliberately and revert it.
- Sampling is fine for volume, but keep all errors and a sample of successes.
- Distinguish the three questions: *what* is happening, *where* (component/resource), *why* (the mechanism). Metrics answer what and where; traces answer where; a debugger or targeted log answers why.

## Debuggers and breakpoints

- **Python**: `breakpoint()` or `import pdb; pdb.set_trace()`; post-mortem with `pdb.pm()`; attach to a running process with `python -m pdb -p <pid>` on Python 3.14+. Commands: `b`, `c`, `n`, `s`, `r`, `p`, `pp`, `w`, `u`/`d`.
- **Go**: Delve (`dlv debug`, `dlv attach <pid>`, `dlv test`) is the recommended debugger; GDB support is limited by goroutine and runtime behavior. Build without optimizations when variables disappear: `go build -gcflags=all="-N -l"`.
- **Java**: JDWP via your IDE, `jdb`, or `jcmd <pid> Thread.print` for a thread dump.
- **Node.js**: `node --inspect-brk script.js` and a DevTools or IDE client; `node inspect script.js` for the CLI. Bind to localhost and tunnel rather than exposing the port.
- **Native**: GDB or LLDB: `break file:line`, `run`, `bt`, `frame N`, `p expr`, `info threads`, `thread N`, `attach <pid>`, then `gcore` or a core file for post-mortem.

Breakpoint discipline: set the fewest breakpoints that can distinguish your hypotheses; use conditions; remove them afterwards. A breakpoint that changes timing can hide a race (a "heisenbug") — note that and switch to instrumentation or a stress harness.

## Syscall and library tracing

`strace` shows the user/kernel boundary, which is ideal when code has no logs or you suspect a hang on I/O, a permission error or a network timeout.

```bash
strace -f -p <pid>                    # follow threads/forks on a running process
strace -f -e trace=network ./svc      # only network syscalls
strace -T -r -e trace=file ./cmd      # per-call duration and relative timestamps
strace -k -p <pid>                   # include user-space stack traces, if supported
strace -c ./cmd                      # summary of calls, errors and time
```

Read the last unfinished call to see where a process is blocked. On other platforms use `dtruss` (macOS) or Process Monitor (Windows); do not pretend the Linux flags exist there.

## Profilers

- **CPU**: `perf record`/`perf report` on Linux, Go `pprof` CPU profile (`go tool pprof`), Node `--cpu-prof`, Java Flight Recorder or async-profiler.
- **Memory**: heap profiles and snapshots; compare two snapshots to find retained growth.
- **Blocking/locks**: Go block and mutex profiles (need `SetBlockProfileRate` / `SetMutexProfileFraction`), Java thread dumps, `py-spy`.
- **Latency**: Go execution tracer (`go tool trace`) and distributed traces.

Profile the failing workload, not a synthetic one, and keep the workload identical before and after.

## Flaky bugs

1. Record the failure rate over N runs; "sometimes" is not a rate.
2. Fix the seed and save every failing seed.
3. Add invariant checks inside the loop, not only at the end.
4. Inject delays at suspected interleavings with a test hook.
5. Run under a race detector when one exists.
6. Quarantine only with a linked bug and the measured rate; never silently retry.
7. Distinguish test flake (harness, timing, shared resource) from product flake (real race) before closing.

## Production-only bugs

- Prefer existing metrics, traces and sampled logs; read-only first.
- Reproduce on a replica or with an anonymized data copy.
- If you must change the live system (log level, profiler, feature flag), state the exact action, its cost, and its rollback, and get approval where required.
- Capture evidence before restarting: stacks, heap, core, queue depth, configuration.
- Use a canary or a feature flag to test a hypothesis on a small fraction.
- Never connect a debugger to production casually; `--inspect` and `gdbserver` grant code execution.

## Postmortem handoff

Deliver a timeline, impact, evidence links, root cause with trigger and contributing factors, the fix and regression test, and follow-up action items with owners. State what remains unknown. A handoff that says "fixed" without the cause is not a handoff.
