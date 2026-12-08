---
name: ruby-runtime
description: "Use when Ruby execution behaviour is the question: MRI internals, the GVL, threads, fibers and ractors, GC and memory growth, YJIT/ZJIT, C extensions, or profiling a slow or leaking process. A capability of the ruby family; it decides what the interpreter actually does rather than how the source reads."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ruby
  category: languages
  kind: capability
---

# Ruby runtime

## Purpose and activation

This capability owns what happens after Ruby source is parsed: the virtual machine and object representation, the global VM lock, concurrency primitives, garbage collection and memory, JIT compilation, native extensions and measurement.

Use it to explain or change execution behaviour with evidence, not folklore. The outcome is a bounded concurrency model, a memory profile, a JIT decision or an extension build that is reproducible and measured.

Activate when:

- CPU-bound threads do not scale, or a process hangs on shutdown;
- fibers, a fiber scheduler, ractors or forked workers are involved;
- heap or RSS grows without bound, or GC pauses dominate latency;
- YJIT/ZJIT is proposed and a measurement is needed;
- a native extension fails to build or crashes;
- a profile must distinguish allocation, CPU, I/O and GC time.

## When not to use

- **Syntax, blocks, modules, metaprogramming, exceptions or pattern matching:** use `ruby-language`.
- **Bundler, gems, test runners, lint or environment reproducibility:** use `ruby-tooling`.
- **Rails request flow, Active Record or autoloading:** use `rails` or `rails-*`.
- **Container limits, pipelines or rollout:** use `devops-*`; this capability explains the process, not the platform.
- **A language-agnostic concurrency or profiling method:** use `software-engineering-concurrency` or `performance-profiling`, and keep the Ruby-specific part here.
- **A live incident:** stabilise and roll back first (`reliability-*`), then profile.

## Project discovery

| Area | Evidence |
|---|---|
| Interpreter | `ruby -v`; `ruby -e 'p [RUBY_VERSION, RUBY_ENGINE, RUBY_PLATFORM, RUBY_DESCRIPTION]'`. |
| Build options | `ruby -e 'p RbConfig::CONFIG.values_at("CFLAGS", "configure_args", "CC")'`; whether YJIT/ZJIT/modular GC was compiled in. |
| JIT state | `ruby -e 'p defined?(RubyVM::YJIT) && RubyVM::YJIT.enabled?'`; `RUBY_YJIT_ENABLE`; `--yjit`/`--zjit` in the command. |
| GC | `ruby -e 'p GC.stat'`; `GC.config`; `RUBY_GC_*` environment variables; `RUBY_GC_LIBRARY` for modular GC. |
| Concurrency | Threads, fibers, ractors, forked workers, a job server (Sidekiq, GoodJob), server mode (Puma cluster vs single). |
| Workload | Request/worker shape, concurrency level, dataset size, warm-up, machine limits (CPU, memory, cgroup). |
| Extensions | Gems with native extensions, compiled platform, toolchain, Ruby headers. |
| Acceptance | A reproducible measurement: latency percentile, throughput, RSS ceiling, allocation rate, or a clean profile comparison. |

At authoring time (2026-12-08) Ruby 4.0.10 is current and 3.4.13 remains supported. Ruby 4.0 ships YJIT improvements and an experimental ZJIT (Rust 1.85+ to build; slower than YJIT in 4.0), removed RJIT, added `Ractor::Port`, and changed `rb_thread_call_with_gvl` to work with or without the GVL. Ruby 3.4 added YJIT memory options (`--yjit-mem-size`, default 128 MiB), `--yjit-log`, `GC.config` and modular GC. Confirm what the installed build actually includes before relying on any of it.

## Workflow

1. **Restate the observable.** "p99 under 200 ms at 50 concurrent requests", "RSS stable over 24 hours", "the extension loads on arm64".
2. **Discover the build.** Record version, engine, platform, JIT availability and GC configuration.
3. **Baseline before changing.** Reproduce with a script, benchmark or profile. Capture CPU vs wall time, allocation rate, GC time and RSS.
4. **Classify the bottleneck.** GVL-bound CPU, I/O wait, allocation/GC, lock contention, native extension, or JIT warm-up.
5. **Choose the smallest model.** Threads for I/O concurrency, processes for CPU parallelism, fibers for many I/O waits, ractors only with a concrete isolation need.
6. **Change one variable.** Keep the workload identical; state whether YJIT was on; run enough iterations to see variance.
7. **Verify and report.** Show before/after numbers from the same machine and method, plus what was not measured.

### Bottleneck classification

| Evidence | Likely cause | Direction |
|---|---|---|
| CPU saturated but wall time flat as threads rise | GVL serialising Ruby bytecode | Processes, or move work to C/another language |
| High wall, low CPU | Blocking I/O | Threads, fibers with a scheduler, connection pooling |
| Rising RSS with stable live set | Retained references, cache growth, fragmentation | Heap dump, `ObjectSpace`, bound caches |
| GC time a large share of wall | Allocation rate too high | Reduce allocations, tune only after evidence |
| Warm-up dominates | JIT not yet compiled | Longer run, `--yjit`, measure steady state |
| Crash inside `.so` | Native extension/ABI mismatch | Rebuild against the running Ruby |

## Correctness, security and operations

- **The GVL is not a lock on your data.** It serialises Ruby execution but threads still interleave at blocking points; shared mutable state needs `Mutex`, `Queue` or immutable data. Do not treat "MRI has a GVL" as thread safety.
- **Threads are for concurrency, not CPU parallelism.** In MRI, Ruby bytecode runs one thread at a time; blocking I/O and many C extensions release the GVL. CPU-bound scaling needs processes or a different implementation.
- **Fibers are cooperative.** They only yield where the code or scheduler yields. A blocking call without a scheduler blocks the thread. Use a scheduler-aware I/O library or keep fibers for structured streaming.
- **Ractors are experimental and isolating.** Objects crossing a boundary must be shareable (frozen) or moved. In Ruby 4.0 use `Ractor::Port` and `Ractor#join`/`value`; `Ractor.yield` and `Ractor#take` were removed. Do not assume the API from 3.x.
- **Forked servers share memory copy-on-write.** Preload before fork; be aware that GC writes and object mutation break sharing. Do not fork a process with live threads you cannot account for.
- **GC tuning is a last resort.** Fix retention and allocation first. Record the env vars and their effect; do not copy tuning numbers from another application.
- **JIT claims need JIT state.** Report whether YJIT was enabled, the build (`--yjit-stats` support), the warm-up and the workload. ZJIT is experimental; do not present it as production-ready.
- **Native extensions are ABI-bound.** A gem compiled for another Ruby version or platform may load but crash. Reinstall after upgrading Ruby; prefer precompiled platform gems when available.
- **Profiles can leak data.** Heap dumps and traces may contain secrets or personal data. Handle them as sensitive, and do not paste them into reports.
- **Protect the machine.** Benchmarks can saturate CPU or disk; run them in an isolated environment, not on a shared production host.

Version-dependent advice: YJIT memory/log options (3.4+), `GC.config` (3.4+), modular GC (3.4+), ZJIT and `Ractor::Port` (4.0), `ratio_in_yjit` requiring a stats build (4.0), RJIT removal (4.0), `rb_thread_call_with_gvl` behaviour (4.0). Confirm against the installed build.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Threads do not speed up CPU work | Wall time flat, CPU near one core | Use processes or move work out of Ruby |
| Deadlock | Threads stuck, no CPU | `Thread.list` + backtraces; lock ordering; timeouts |
| Fiber blocks the reactor | Whole process stalls on one call | Use scheduler-aware I/O; check the gem supports the scheduler |
| Ractor isolation error | "can not isolate" / non-shareable object | Freeze or copy the object; or do not use a Ractor |
| Memory growth | RSS rises while live objects are stable | Heap dump; find retained references; bound caches |
| GC pause spikes | `GC.stat[:time]`, `GC::Profiler` | Reduce allocations; consider incremental/compaction evidence |
| YJIT no gain | Stats show little compiled code or I/O-bound work | Measure the right workload; compare with and without |
| Native extension crash | Segfault or `undefined symbol` inside a `.so` | `bundle pristine`; rebuild with matching headers; check platform |
| Benchmark irreproducible | Variance larger than the effect | Pin CPU, warm up, repeat, report median and spread |

When a tool, profiler, extension or platform is unavailable, stop and report the blocker with the exact command. Never claim a benchmark, profile or memory measurement you did not run.

## Verification and completion criteria

```bash
ruby -v
ruby -e 'p [RUBY_VERSION, RUBY_ENGINE, RUBY_PLATFORM]'
ruby -e 'p defined?(RubyVM::YJIT) && RubyVM::YJIT.enabled?'
ruby -e 'p GC.stat'
# reproduce the workload, then compare:
#   with YJIT:    ruby --yjit benchmark.rb
#   without:      ruby --disable-yjit benchmark.rb
# profile (when the gems are available):
#   bundle exec stackprof --mode cpu --dump /tmp/profile.dump script.rb
#   bundle exec rbspy record -- ruby script.rb
# memory:
#   bundle exec ruby -robjspace -e 'p ObjectSpace.count_objects'
```

Complete when:

- the interpreter, engine, platform, JIT and GC configuration are recorded;
- the bottleneck class is supported by evidence (CPU, wall, allocations, GC time, RSS);
- the chosen concurrency model is justified against alternatives;
- before/after measurements come from the same workload and machine, or the limitation is stated;
- native extensions are rebuilt against the running Ruby;
- remaining risk and the next measurement are listed.

## Related first-party skills

- `ruby` — family entry when the task also spans language or dependencies.
- `ruby-language` — when semantics (blocks, exceptions, object model) are the cause, not execution.
- `ruby-tooling` — when the fix is a gem, lockfile, test runner or environment.
- `software-engineering-concurrency` — general race, cancellation and backpressure method.
- `performance`, `performance-profiling` and `performance-optimization` — measurement discipline beyond Ruby tools.
- `devops-deployment`, `devops-infrastructure` — container limits, worker topology and rollout.
- `testing-load` — load-test design for the workload you profile.
- `rails-operations` — Rails-specific server and job configuration.

## External recommendations

None. Ruby's documentation, release notes and the project's own measurements are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Ruby 4.0.0 release notes: YJIT/ZJIT changes, RJIT removal, `Ractor::Port`, C API/GVL notes, GC improvements. Posted 2025-12-25. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/
- Ruby 3.4.0 release notes: YJIT memory/log options, modular GC, `GC.config`, Ractor updates. Posted 2024-12-25. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/
- Ruby 4.0 documentation: `Thread`, `Fiber`, `Ractor`, `GC`, `ObjectSpace`. Accessed 2026-12-08. https://docs.ruby-lang.org/en/4.0/
- Ruby maintenance branches for supported-version context. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/branches/

## Reference map

| File | Load when |
|---|---|
| [Runtime model](references/runtime-model.md) | Understanding the MRI VM, object representation, GVL and the C-extension boundary |
| [Concurrency](references/concurrency.md) | Choosing threads, fibers, ractors or processes and synchronising shared state |
| [Memory and GC](references/memory-and-gc.md) | Diagnosing heap growth, GC pauses, fragmentation or tuning |
| [JIT and profiling](references/jit-and-profiling.md) | Deciding on YJIT/ZJIT and measuring CPU, allocation and I/O |
| [Sources](references/sources.md) | Dating a runtime claim or recording what the build supports |
