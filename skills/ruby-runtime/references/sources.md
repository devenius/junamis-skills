# Ruby runtime sources

## When to load this reference

Load this to date a runtime claim, check what the installed build supports, or record measurement provenance.

## Version anchors (checked 2026-12-08)

| Fact | Value | Source |
|---|---|---|
| Current stable Ruby | 4.0.10 (2026-11-18) | ruby-lang downloads |
| Supported branches | 4.0 and 3.4 normal; 3.3 legacy/security; 3.2 EOL | ruby-lang branches |
| YJIT | Stable JIT in MRI; memory/log options in 3.4 | Ruby 3.4 and 4.0 release notes |
| ZJIT | Experimental in 4.0; needs Rust 1.85+ to build; slower than YJIT | Ruby 4.0 release notes |
| RJIT | Removed in 4.0 | Ruby 4.0 release notes |
| Ractor::Port | Ruby 4.0 | Ruby 4.0 release notes |
| Modular GC | Ruby 3.4, opt-in at build time | Ruby 3.4 release notes |
| `GC.config` | Ruby 3.4 | Ruby 3.4 release notes |

These are orientation points, not proof of what a project's build includes. Check `RbConfig::CONFIG`, `defined?(RubyVM::YJIT)` and `GC.stat` on the actual interpreter.

## Claim-to-source map

| Claim | Primary source |
|---|---|
| MRI has a GVL that serialises Ruby bytecode | Ruby documentation (`Thread`), `runtime-model.md` |
| Threads release the GVL on blocking I/O | Ruby documentation (`Thread`) |
| Ractors are isolated and communicate by messages | Ruby documentation (`Ractor`); Ruby 4.0 release notes |
| `Ractor.yield`/`take` were removed in 4.0 | Ruby 4.0 release notes |
| YJIT has a unified memory limit since 3.4 | Ruby 3.4 release notes |
| ZJIT is experimental and slower than YJIT in 4.0 | Ruby 4.0 release notes |
| RJIT was removed in 4.0 | Ruby 4.0 release notes |
| Modular GC is opt-in and experimental | Ruby 3.4 release notes |
| `GC.config` exists since 3.4 | Ruby 3.4 release notes |
| `rb_thread_call_with_gvl` changed in 4.0 | Ruby 4.0 release notes |

## Verification dates

Runtime pages were checked on 2026-12-08. Measurements must record their own date, machine and workload; a source date does not make a benchmark reproducible.

## What not to cite

- Performance numbers from a blog or another machine as the user's result.
- "YJIT is faster" without a workload and an A/B measurement.
- Ractor guidance from a 3.x API after the 4.0 changes.
- GC tuning values copied from another application.
- A profile taken without stating the Ruby version and JIT state.

## Sources

- Ruby 4.0.0 release notes (2025-12-25). Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/
- Ruby 3.4.0 release notes (2024-12-25). Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/
- Ruby 4.0 documentation: `Thread`, `Fiber`, `Ractor`, `GC`, `ObjectSpace`, `RubyVM::YJIT`. Accessed 2026-12-08. https://docs.ruby-lang.org/en/4.0/
- Ruby maintenance branches. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/branches/
- Ruby downloads. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/
