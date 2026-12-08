# Sources

All pages below were opened on **2026-12-08** while authoring this skill. Versions are what each page reported that day; confirm the installed tool and runtime before relying on a flag or format.

| Source | URL | Version / date seen | Supports |
|---|---|---|---|
| Node.js, *Performance measurement APIs* (`node:perf_hooks`) | https://nodejs.org/api/perf_hooks.html | Node.js v26.14.0 docs; checked 2026-12-08 | Event-loop utilization and delay, histograms, marks and measures |
| Node.js, *Command-line API* | https://nodejs.org/api/cli.html | Node.js v26.14.0 docs; checked 2026-12-08 | `--cpu-prof`, `--heap-prof`, `--prof`, `--prof-process`, inspector security warning |
| Chrome DevTools, *Performance panel* | https://developer.chrome.com/docs/devtools/performance | Tutorial based on Chrome 129; checked 2026-12-08 | Recording, FPS/CPU charts, flame chart, long tasks, forced layout example |
| Chrome DevTools, *Memory panel* | https://developer.chrome.com/docs/devtools/memory | Checked 2026-12-08 | Heap snapshot, allocation instrumentation on timeline, allocation sampling, detached elements |
| Brendan Gregg, *Flame Graphs* | https://www.brendangregg.com/flamegraphs.html | Checked 2026-12-08 | Width as stack population, x-axis not time, variants and interpretation |
| Brendan Gregg, *The USE Method* | https://www.brendangregg.com/usemethod.html | Page last updated 2017-08-24; checked 2026-12-08 | Utilization, saturation, errors per resource |
| py-spy | https://github.com/benfred/py-spy | README: supports CPython 3.3–3.15; checked 2026-12-08 | Sampling profiler for Python; `record`, `top`, `dump`; low overhead |
| async-profiler | https://github.com/async-profiler/async-profiler | Stable release 4.6; checked 2026-12-08 | Sampling CPU/heap/lock profiler for Java; flame graph output |
| Go, `runtime/pprof` | https://pkg.go.dev/runtime/pprof | Go 1.27.5; checked 2026-12-08 | CPU, heap, allocs, block, mutex and goroutine profiles |
| Linux `perf(1)` manual page | https://man7.org/linux/man-pages/man1/perf.1.html | perf manual dated 2024-06-20; checked 2026-12-08 | Linux performance counters, tracepoints and perf subcommands |
| speedscope | https://github.com/jlfwong/speedscope | Checked 2026-12-08 | Viewing profiles from many runtimes; time-order, left-heavy and sandwich views |

## Version caveats

- Node.js profiling flags and `perf_hooks` APIs are runtime-version dependent; v26.14.0 is the documentation snapshot seen here.
- Chrome DevTools UI changes between Chrome releases; the Performance tutorial explicitly notes it is based on Chrome 129.
- py-spy, async-profiler, Go and perf behaviour depends on the installed version, platform and symbols; the versions above are a snapshot.
- Heap snapshot formats and allocation profiler features differ by runtime and browser version.
- Flame graph tools vary; the interpretation of width and axes is stable, the UI is not.

No profile, heap snapshot or trace was captured while authoring this skill. The sources describe tool capabilities and interpretation; they are not evidence about any particular application.
